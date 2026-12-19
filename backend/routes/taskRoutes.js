import express from "express";
import Task from "../models/Task.js";
import validateId from "../middleware/validateId.js";
import { ownsSubject } from "../middleware/ownership.js";

const router = express.Router();
const pick = (body) => {
  const o = {};
  for (const k of ["title", "priority", "completed"]) if (body[k] !== undefined) o[k] = body[k];
  if ("subjectId" in body) o.subjectId = body.subjectId || null;
  if ("dueDate" in body) o.dueDate = body.dueDate || null;
  if (o.completed !== undefined) o.completedAt = o.completed ? new Date() : null;
  return o;
};

router.get("/", async (req, res) => {
  try {
    res.json(await Task.find({ userId: req.user._id }).populate("subjectId", "name color").sort({ completed: 1, dueDate: 1, createdAt: -1 }));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const data = pick(req.body);
    if (!(await ownsSubject(req.user._id, data.subjectId))) return res.status(400).json({ message: "Please choose one of your subjects." });
    const t = await Task.create({ ...data, userId: req.user._id });
    res.status(201).json(await t.populate("subjectId", "name color"));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.patch("/:id", validateId, async (req, res) => {
  try {
    const data = pick(req.body);
    if (!(await ownsSubject(req.user._id, data.subjectId))) return res.status(400).json({ message: "Please choose one of your subjects." });
    const t = await Task.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, data, { new: true, runValidators: true })
      .populate("subjectId", "name color");
    if (!t) return res.status(404).json({ message: "Task not found" });
    res.json(t);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.delete("/:id", validateId, async (req, res) => {
  try {
    const t = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!t) return res.status(404).json({ message: "Task not found" });
    res.json({ message: "Task deleted successfully" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
