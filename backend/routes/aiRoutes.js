import express from "express";
import { summarizeNotes, generateQuiz } from "../services/ai.js";
import Note from "../models/Note.js";
import Quiz from "../models/Quiz.js";

const router = express.Router();

const friendly = (err) => {
  const m = String(err?.message || "");
  if (/is missing/i.test(m)) return m;
  if (/API key|API_KEY|permission|403|401|unauthor/i.test(m)) return "Gemini rejected your API key. Check GEMINI_API_KEY in backend/.env.";
  if (/quota|429|rate/i.test(m)) return "Gemini free limit reached for now. Wait a minute and try again.";
  return m || "AI request failed";
};

router.post("/summarize", async (req, res) => {
  try {
    const { notes, noteId } = req.body;
    if (!notes?.trim()) return res.status(400).json({ message: "Notes are required" });
    const summary = await summarizeNotes(notes);
    if (noteId) await Note.findOneAndUpdate({ _id: noteId, userId: req.user._id }, { summary });
    res.json({ summary });
  } catch (err) {
    console.error("AI summarize error:", err.message);
    res.status(500).json({ message: friendly(err) });
  }
});

router.post("/quiz", async (req, res) => {
  try {
    const { topic, notes, count } = req.body;
    if (!topic?.trim() && !notes?.trim()) return res.status(400).json({ message: "Topic is required" });
    const questions = await generateQuiz(topic?.trim() || "Study notes", notes?.trim(), Math.min(Number(count) || 5, 10));
    const quiz = await Quiz.create({ userId: req.user._id, topic: topic?.trim() || "Study notes", questions });
    res.status(201).json(quiz);
  } catch (err) {
    console.error("AI quiz error:", err.message);
    res.status(500).json({ message: friendly(err) });
  }
});

export default router;
