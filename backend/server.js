import "dotenv/config";
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";

import connectDB from "./config/db.js";
import subjectRoutes from "./routes/subjectRoutes.js";
import noteRoutes from "./routes/noteRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import quizRoutes from "./routes/quizRoutes.js";
import statsRoutes from "./routes/statsRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import requireAuth from "./middleware/auth.js";
import { checkEmailSetup } from "./services/mailer.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error("JWT_SECRET is missing or too short. Add a long random text to backend/.env (see .env.example).");
  process.exit(1);
}

const app = express();
// When hosted behind Render/Railway etc., this makes rate limiting see the real visitor IP.
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(cors({ origin: process.env.CLIENT_URL?.split(",") || true }));
app.use(express.json({ limit: "2mb" }));

app.get("/", (req, res) => res.send("StudyPilot AI Backend is running"));
app.get("/api/health", (req, res) => res.json({ ok: true }));

// Slow down password-guessing and email-spamming
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please wait a few minutes and try again." },
});
// Protect your Gemini quota: 20 AI requests per minute per user
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  keyGenerator: (req) => String(req.user._id),
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "You're going a bit fast. Wait a minute and try the AI again." },
});

app.use("/api/auth", authLimiter, authRoutes);

// Everything below needs a logged-in user
app.use("/api/subjects", requireAuth, subjectRoutes);
app.use("/api/notes", requireAuth, noteRoutes);
app.use("/api/tasks", requireAuth, taskRoutes);
app.use("/api/ai", requireAuth, aiLimiter, aiRoutes);
app.use("/api/quizzes", requireAuth, quizRoutes);
app.use("/api/stats", requireAuth, statsRoutes);

app.use((req, res) => res.status(404).json({ message: "Route not found" }));

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  checkEmailSetup();
});
