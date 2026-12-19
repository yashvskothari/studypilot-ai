import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    options: { type: [String], required: true },
    answerIndex: { type: Number, required: true },
    explanation: { type: String, default: "" },
  },
  { _id: false }
);

const quizSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    topic: { type: String, required: true, trim: true },
    questions: { type: [questionSchema], required: true },
    attempts: { type: Number, default: 0 },
    lastScore: { type: Number, default: null },
    bestScore: { type: Number, default: null },
  },
  { timestamps: true }
);

export default mongoose.model("Quiz", quizSchema);
