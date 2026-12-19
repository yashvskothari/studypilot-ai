import express from "express";
import Subject from "../models/Subject.js";
import Note from "../models/Note.js";
import Task from "../models/Task.js";
import Quiz from "../models/Quiz.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const now = new Date();
    const userId = req.user._id;
    const [subjects, notes, quizzes, pending, completed, overdue, upcoming, recentNotes] = await Promise.all([
      Subject.countDocuments({ userId }),
      Note.countDocuments({ userId }),
      Quiz.countDocuments({ userId }),
      Task.countDocuments({ userId, completed: false }),
      Task.countDocuments({ userId, completed: true }),
      Task.countDocuments({ userId, completed: false, dueDate: { $lt: now } }),
      Task.find({ userId, completed: false }).populate("subjectId", "name color").sort({ dueDate: 1, createdAt: -1 }).limit(6),
      Note.find({ userId }).populate("subjectId", "name color").sort({ updatedAt: -1 }).limit(4),
    ]);
    res.json({ subjects, notes, quizzes, pending, completed, overdue, upcoming, recentNotes });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
