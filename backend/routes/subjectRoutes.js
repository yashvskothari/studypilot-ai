import express from "express";
import Subject from "../models/Subject.js";
import Note from "../models/Note.js";
import Task from "../models/Task.js";
import validateId from "../middleware/validateId.js";

const router = express.Router();
const pick = ({ name, description, color }) => ({ name, description, color });

router.get("/", async (req, res) => {
  try {
    const userId = req.user._id;
    const subjects = await Subject.find({ userId }).sort({ name: 1 }).lean();
    const counts = await Note.aggregate([{ $match: { userId } }, { $group: { _id: "$subjectId", n: { $sum: 1 } } }]);
    const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
    res.json(subjects.map((s) => ({ ...s, noteCount: map[String(s._id)] || 0 })));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/", async (req, res) => {
  try {
    res.status(201).json(await Subject.create({ ...pick(req.body), userId: req.user._id }));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.patch("/:id", validateId, async (req, res) => {
  try {
    const s = await Subject.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, pick(req.body), { new: true, runValidators: true });
    if (!s) return res.status(404).json({ message: "Subject not found" });
    res.json(s);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Deleting a subject also deletes its notes and un-links its tasks
router.delete("/:id", validateId, async (req, res) => {
  try {
    const userId = req.user._id;
    const s = await Subject.findOneAndDelete({ _id: req.params.id, userId });
    if (!s) return res.status(404).json({ message: "Subject not found" });
    await Note.deleteMany({ subjectId: s._id, userId });
    await Task.updateMany({ subjectId: s._id, userId }, { subjectId: null });
    res.json({ message: "Subject deleted successfully" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
