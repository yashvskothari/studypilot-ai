import Subject from "../models/Subject.js";

// True if the subject exists AND belongs to this user (or no subject was given).
export async function ownsSubject(userId, subjectId) {
  if (!subjectId) return true;
  return Boolean(await Subject.exists({ _id: subjectId, userId }));
}
