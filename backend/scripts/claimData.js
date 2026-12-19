// One-time helper: gives all data saved BEFORE accounts existed (no owner) to one user.
// Usage:  npm run claim-data -- your@email.com
import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";
import Subject from "../models/Subject.js";
import Note from "../models/Note.js";
import Task from "../models/Task.js";
import Quiz from "../models/Quiz.js";

const email = (process.argv[2] || "").trim().toLowerCase();
if (!email) { console.error("Usage: npm run claim-data -- your@email.com"); process.exit(1); }

await mongoose.connect(process.env.MONGO_URI);
const user = await User.findOne({ email });
if (!user) { console.error(`No account found for ${email}. Create the account in the app first.`); process.exit(1); }

const orphan = { userId: { $exists: false } };
for (const [name, Model] of [["subjects", Subject], ["notes", Note], ["tasks", Task], ["quizzes", Quiz]]) {
  const r = await Model.collection.updateMany(orphan, { $set: { userId: user._id } });
  console.log(`${name}: ${r.modifiedCount} assigned to ${email}`);
}
await mongoose.disconnect();
