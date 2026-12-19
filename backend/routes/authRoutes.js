import express from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import requireAuth, { signToken } from "../middleware/auth.js";
import { sendOtpEmail, sendAccountCreatedEmail, sendPasswordChangedEmail, sendAccountDeletedEmail } from "../services/mailer.js";
import Subject from "../models/Subject.js";
import Note from "../models/Note.js";
import Task from "../models/Task.js";
import Quiz from "../models/Quiz.js";

const router = express.Router();

const OTP_MINUTES = 10;
const OTP_RESEND_SECONDS = 60;
const OTP_MAX_ATTEMPTS = 5;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normEmail = (e) => String(e || "").trim().toLowerCase();
const passwordProblem = (p) => {
  if (typeof p !== "string" || p.length < 8) return "Password must be at least 8 characters.";
  if (p.length > 72) return "Password must be 72 characters or fewer.";
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return "Password must contain at least one letter and one number.";
  return null;
};

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email });
const hashOtp = (userId, purpose, code) =>
  crypto.createHmac("sha256", process.env.JWT_SECRET).update(`${userId}:${purpose}:${code}`).digest("hex");

// Create a fresh 6-digit code, store its hash, and email it.
async function issueOtp(user, purpose) {
  const fresh = await User.findById(user._id).select("+otp");
  const last = fresh.otp?.sentAt;
  if (last && Date.now() - last.getTime() < OTP_RESEND_SECONDS * 1000) {
    const wait = Math.ceil((OTP_RESEND_SECONDS * 1000 - (Date.now() - last.getTime())) / 1000);
    const err = new Error(`Please wait ${wait}s before asking for another code.`);
    err.status = 429;
    throw err;
  }
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
  fresh.otp = {
    hash: hashOtp(fresh._id, purpose, code),
    purpose,
    expiresAt: new Date(Date.now() + OTP_MINUTES * 60 * 1000),
    attempts: 0,
    sentAt: new Date(),
  };
  await fresh.save();
  try {
    await sendOtpEmail(fresh.email, fresh.name, code, purpose);
  } catch (e) {
    console.error("Could not send email:", e.message);
    // Let the person try again straight away instead of waiting 60 seconds.
    fresh.otp = undefined;
    await fresh.save();
    const err = new Error("We couldn't send the email right now. Please try again in a moment.");
    err.status = 502;
    throw err;
  }
}

// Returns null if the code is right, otherwise a message explaining the problem.
async function checkOtp(userId, purpose, code) {
  const user = await User.findById(userId).select("+otp");
  const o = user?.otp;
  if (!o?.hash || o.purpose !== purpose) return "No active code. Please request a new one.";
  if (o.expiresAt < new Date()) return "This code has expired. Please request a new one.";
  if (o.attempts >= OTP_MAX_ATTEMPTS) return "Too many wrong attempts. Please request a new code.";

  const given = Buffer.from(hashOtp(userId, purpose, String(code || "").trim()));
  const real = Buffer.from(o.hash);
  const ok = given.length === real.length && crypto.timingSafeEqual(given, real);
  if (!ok) {
    user.otp.attempts += 1;
    await user.save();
    return `Incorrect code. ${Math.max(OTP_MAX_ATTEMPTS - user.otp.attempts, 0)} attempt(s) left.`;
  }
  return null;
}

const handle = (fn) => async (req, res) => {
  try {
    req.body = req.body || {};
    await fn(req, res);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ message: e.message });
    console.error("Auth error:", e.message);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
};

// ---- Create account (step 1): saves the user as "not verified" and emails an OTP ----
router.post("/register", handle(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = normEmail(req.body.email);
  const { password } = req.body;
  if (!name) return res.status(400).json({ message: "Please enter your name." });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ message: "Please enter a valid email address." });
  const pw = passwordProblem(password);
  if (pw) return res.status(400).json({ message: pw });

  const passwordHash = await bcrypt.hash(password, 12);
  let user = await User.findOne({ email });
  if (user?.verified) return res.status(409).json({ message: "An account with this email already exists. Try logging in." });

  if (user) { // signed up before but never verified: let them start over
    user.name = name;
    user.passwordHash = passwordHash;
    await user.save();
  } else {
    user = await User.create({ name, email, passwordHash });
  }
  await issueOtp(user, "verify");
  res.status(201).json({ message: "We sent a 6-digit code to your email.", email });
}));

// ---- Create account (step 2): enter the OTP, account is activated, welcome email, auto login ----
router.post("/verify-email", handle(async (req, res) => {
  const email = normEmail(req.body.email);
  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ message: "Incorrect code or email." });
  if (user.verified) return res.status(400).json({ message: "This account is already verified. Please log in." });

  const problem = await checkOtp(user._id, "verify", req.body.otp);
  if (problem) return res.status(400).json({ message: problem });

  user.verified = true;
  user.otp = undefined;
  await user.save();
  sendAccountCreatedEmail(user.email, user.name).catch((e) => console.error("Welcome email failed:", e.message));
  res.json({ token: signToken(user), user: publicUser(user) });
}));

router.post("/resend-otp", handle(async (req, res) => {
  const email = normEmail(req.body.email);
  const purpose = req.body.purpose === "reset" ? "reset" : "verify";
  const user = await User.findOne({ email });
  // Same answer whether or not the account exists, so nobody can probe which emails are registered.
  if (user && (purpose === "verify" ? !user.verified : user.verified)) await issueOtp(user, purpose);
  res.json({ message: "If that email can receive a code, we've sent a new one." });
}));

// ---- Login ----
router.post("/login", handle(async (req, res) => {
  const email = normEmail(req.body.email);
  const password = String(req.body.password || "");
  const user = await User.findOne({ email }).select("+passwordHash");
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) return res.status(401).json({ message: "Incorrect email or password." });

  if (!user.verified) {
    try { await issueOtp(user, "verify"); } catch { /* cooldown: a code was just sent already */ }
    return res.status(403).json({ message: "Please verify your email first. We sent you a code.", needsVerification: true, email });
  }
  res.json({ token: signToken(user), user: publicUser(user) });
}));

// ---- Forgot password (step 1): email an OTP ----
router.post("/forgot-password", handle(async (req, res) => {
  const email = normEmail(req.body.email);
  if (!EMAIL_RE.test(email)) return res.status(400).json({ message: "Please enter a valid email address." });
  const user = await User.findOne({ email });
  if (user?.verified) {
    try { await issueOtp(user, "reset"); }
    catch (e) { if (e.status === 429) return res.status(429).json({ message: e.message }); throw e; }
  }
  res.json({ message: "If an account exists for that email, we've sent a 6-digit code." });
}));

// ---- Forgot password (step 2): OTP + new password ----
router.post("/reset-password", handle(async (req, res) => {
  const email = normEmail(req.body.email);
  const pw = passwordProblem(req.body.newPassword);
  if (pw) return res.status(400).json({ message: pw });
  const user = await User.findOne({ email });
  if (!user || !user.verified) return res.status(400).json({ message: "Incorrect code or email." });

  const problem = await checkOtp(user._id, "reset", req.body.otp);
  if (problem) return res.status(400).json({ message: problem });

  user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
  user.passwordChangedAt = new Date();
  user.otp = undefined;
  await user.save();
  sendPasswordChangedEmail(user.email, user.name).catch((e) => console.error("Password email failed:", e.message));
  res.json({ message: "Password updated. You can now log in." });
}));

// ---- Logged-in routes ----
router.get("/me", requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

router.post("/change-password", requireAuth, handle(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!(await bcrypt.compare(String(currentPassword || ""), user.passwordHash)))
    return res.status(400).json({ message: "Your current password is incorrect." });
  const pw = passwordProblem(newPassword);
  if (pw) return res.status(400).json({ message: pw });
  if (currentPassword === newPassword) return res.status(400).json({ message: "New password must be different from the current one." });

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.passwordChangedAt = new Date();
  await user.save();
  sendPasswordChangedEmail(user.email, user.name).catch((e) => console.error("Password email failed:", e.message));
  res.json({ message: "Password updated.", token: signToken(user) }); // fresh token so this device stays logged in
}));

// ---- Delete account (step 1): confirm with password, then we email a code ----
router.post("/delete-account/request", requireAuth, handle(async (req, res) => {
  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!(await bcrypt.compare(String(req.body.password || ""), user.passwordHash)))
    return res.status(400).json({ message: "Your password is incorrect." });
  await issueOtp(user, "delete");
  res.json({ message: "We sent a 6-digit code to your email to confirm deletion." });
}));

// ---- Delete account (step 2): enter the code, everything is erased, goodbye email ----
router.post("/delete-account/confirm", requireAuth, handle(async (req, res) => {
  const problem = await checkOtp(req.user._id, "delete", req.body.otp);
  if (problem) return res.status(400).json({ message: problem });

  const { _id, email, name } = req.user;
  await Promise.all([
    Subject.deleteMany({ userId: _id }),
    Note.deleteMany({ userId: _id }),
    Task.deleteMany({ userId: _id }),
    Quiz.deleteMany({ userId: _id }),
  ]);
  await User.deleteOne({ _id });
  sendAccountDeletedEmail(email, name).catch((e) => console.error("Goodbye email failed:", e.message));
  res.json({ message: "Your account and all your data were deleted." });
}));

export default router;
