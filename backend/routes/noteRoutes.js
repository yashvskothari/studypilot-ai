import express from "express";
import Note from "../models/Note.js";
import validateId from "../middleware/validateId.js";
import { ownsSubject } from "../middleware/ownership.js";

const router = express.Router();
const pick = ({ title, content, subjectId, summary }) => {
  const o = { title, content, subjectId, summary };
  Object.keys(o).forEach((k) => o[k] === undefined && delete o[k]);
  return o;
};

router.get("/", async (req, res) => {
  try {
    const filter = { userId: req.user._id };
    if (req.query.subjectId) filter.subjectId = req.query.subjectId;
    res.json(await Note.find(filter).populate("subjectId", "name color").sort({ updatedAt: -1 }));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const data = pick(req.body);
    if (!(await ownsSubject(req.user._id, data.subjectId)) || !data.subjectId)
      return res.status(400).json({ message: "Please choose one of your subjects." });
    const note = await Note.create({ ...data, userId: req.user._id });
    res.status(201).json(await note.populate("subjectId", "name color"));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.patch("/:id", validateId, async (req, res) => {
  try {
    const data = pick(req.body);
    if (data.subjectId && !(await ownsSubject(req.user._id, data.subjectId)))
      return res.status(400).json({ message: "Please choose one of your subjects." });
    const note = await Note.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, data, { new: true, runValidators: true })
      .populate("subjectId", "name color");
    if (!note) return res.status(404).json({ message: "Note not found" });
    res.json(note);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.delete("/:id", validateId, async (req, res) => {
  try {
    const note = await Note.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!note) return res.status(404).json({ message: "Note not found" });
    res.json({ message: "Note deleted successfully" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
