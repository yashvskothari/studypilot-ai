import nodemailer from "nodemailer";

// Google shows App passwords with spaces ("abcd efgh ijkl mnop"); remove them so a copy-paste always works.
const emailPass = () => String(process.env.EMAIL_PASS || "").replace(/\s+/g, "");
const configured = () => Boolean(process.env.EMAIL_USER && emailPass());

let transporter;
const getTransporter = () => {
  if (!transporter) {
    const auth = { user: process.env.EMAIL_USER, pass: emailPass() };
    // Default is Gmail. To use another provider (Brevo, Resend, ...) set EMAIL_HOST / EMAIL_PORT in .env.
    transporter = process.env.EMAIL_HOST
      ? nodemailer.createTransport({
          host: process.env.EMAIL_HOST,
          port: Number(process.env.EMAIL_PORT) || 587,
          secure: Number(process.env.EMAIL_PORT) === 465,
          auth,
        })
      : nodemailer.createTransport({ service: "gmail", auth });
  }
  return transporter;
};

const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const wrap = (title, bodyHtml) => `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:auto;border:1px solid #dfe2ee;border-radius:12px;overflow:hidden">
  <div style="background:#1c2452;color:#fff;padding:16px 22px;font-size:20px;font-weight:bold">StudyPilot <span style="color:#ffd84d">AI</span></div>
  <div style="padding:22px;color:#1d2236;line-height:1.55">
    <h2 style="margin:0 0 12px;font-size:20px">${title}</h2>
    ${bodyHtml}
  </div>
  <div style="background:#f4f5fa;color:#666c8c;font-size:12px;padding:12px 22px">If you didn't do this, you can ignore this email, or reset your password right away.</div>
</div>`;

async function send(to, subject, html, devNote) {
  if (!configured()) {
    // Development fallback: no email account set up yet, so print to the backend terminal instead.
    console.log("\n==================== EMAIL (not sent: EMAIL_USER / EMAIL_PASS missing in .env) ====================");
    console.log(`To: ${to}\nSubject: ${subject}\n${devNote}`);
    console.log("=====================================================================================================\n");
    return;
  }
  await getTransporter().sendMail({
    from: process.env.EMAIL_FROM || `"StudyPilot AI" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  });
}

const OTP_TEXT = {
  verify: { title: "Verify your email", intro: "Welcome! Use this code to finish creating your StudyPilot account." },
  reset: { title: "Reset your password", intro: "Use this code to reset your StudyPilot password." },
  delete: {
    title: "Confirm account deletion",
    intro: "Someone asked to <b>permanently delete</b> your StudyPilot account and all its subjects, notes, tasks and quizzes. Use this code only if it was you. This cannot be undone.",
  },
};

export function sendOtpEmail(to, name, otp, purpose) {
  const { title, intro } = OTP_TEXT[purpose] || OTP_TEXT.verify;
  const html = wrap(
    title,
    `<p>Hi ${esc(name)},</p><p>${intro}</p>
     <p style="font-size:32px;letter-spacing:8px;font-weight:bold;background:#fff9d6;border-left:4px solid #ffd84d;padding:12px 16px;border-radius:8px;text-align:center">${otp}</p>
     <p>This code expires in 10 minutes. Never share it with anyone.</p>`
  );
  return send(to, `${otp} is your StudyPilot code`, html, `Your ${purpose} code is: ${otp}`);
}

export function sendAccountCreatedEmail(to, name) {
  const html = wrap(
    "Your account is ready 🎉",
    `<p>Hi ${esc(name)},</p><p>Your StudyPilot account was created successfully. You can now organise subjects, write notes, track tasks and use the AI study tools.</p>`
  );
  return send(to, "Welcome to StudyPilot — account created", html, "Account created email.");
}

export function sendPasswordChangedEmail(to, name) {
  const html = wrap(
    "Your password was updated",
    `<p>Hi ${esc(name)},</p><p>The password on your StudyPilot account was just changed.</p>
     <p><b>Wasn't you?</b> Use "Forgot password" on the login page straight away to secure your account.</p>`
  );
  return send(to, "Your StudyPilot password was updated", html, "Password updated email.");
}

// Called once when the server starts: tells you straight away if the email login works.
export async function checkEmailSetup() {
  if (!configured()) {
    console.log("Email: EMAIL_USER / EMAIL_PASS not set -> codes will be printed here in the terminal instead of emailed.");
    return;
  }
  try {
    await getTransporter().verify();
    console.log(`Email: ready, sending from ${process.env.EMAIL_USER}`);
  } catch (e) {
    console.error("Email: could NOT log in to the mail account. Emails will fail until this is fixed.");
    console.error("       Reason:", e.message);
    console.error("       Check EMAIL_USER and the 16-letter App password (2-Step Verification must be ON).");
  }
}

export function sendAccountDeletedEmail(to, name) {
  const html = wrap(
    "Your account was deleted",
    `<p>Hi ${esc(name)},</p><p>Your StudyPilot account and all of its subjects, notes, tasks and quizzes have been permanently deleted.</p>
     <p>We're sorry to see you go. You're always welcome to create a new account later.</p>`
  );
  return send(to, "Your StudyPilot account was deleted", html, "Account deleted email.");
}
