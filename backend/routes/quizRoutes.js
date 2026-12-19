import express from "express";
import Quiz from "../models/Quiz.js";
import validateId from "../middleware/validateId.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    res.json(await Quiz.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(30));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.patch("/:id/score", validateId, async (req, res) => {
  try {
    const score = Number(req.body.score);
    const quiz = await Quiz.findOne({ _id: req.params.id, userId: req.user._id });
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    quiz.attempts += 1;
    quiz.lastScore = score;
    quiz.bestScore = Math.max(quiz.bestScore ?? 0, score);
    res.json(await quiz.save());
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.delete("/:id", validateId, async (req, res) => {
  try {
    await Quiz.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ message: "Quiz deleted" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
