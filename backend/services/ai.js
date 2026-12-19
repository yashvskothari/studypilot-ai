import { GoogleGenAI } from "@google/genai";

let client;
const getClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing. Add it to backend/.env and restart the backend.");
  }
  return (client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }));
};

// Uses GEMINI_MODEL from .env if set, otherwise gemini-3.8-flash. If the first one is unavailable, the second is tried.
const models = () =>
  [...new Set([process.env.GEMINI_MODEL, "gemini-3.8-flash"].filter(Boolean))];

async function generate(prompt, json = false) {
  const ai = getClient();
  let lastError;
  for (const model of models()) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        ...(json && { config: { responseMimeType: "application/json" } }),
      });
      if (!response.text) throw new Error("The AI returned an empty answer.");
      return response.text;
    } catch (err) {
      lastError = err;
      const msg = String(err?.message || "");
      const modelProblem = /not found|404|not supported|no longer available/i.test(msg);
      if (!modelProblem) break; // key/quota/network problems won't be fixed by another model
    }
  }
  throw lastError;
}

export const summarizeNotes = (notes) =>
  generate(`You are a study assistant. Summarize the following study notes for a college student.
Use clear markdown: a one-line overview, then concise bullet points of key ideas, then a short "Remember" list of definitions/formulas if any.

NOTES:
${notes}`);

export async function generateQuiz(topic, notes = "", count = 5) {
  const source = notes
    ? `Base the questions ONLY on these study notes:\n${notes}`
    : `Topic: ${topic}`;
  const text = await generate(
    `Create ${count} multiple-choice questions for a college student.
${source}
Return ONLY JSON in exactly this shape:
{"questions":[{"question":"...","options":["A","B","C","D"],"answerIndex":0,"explanation":"short reason"}]}
Rules: exactly 4 options per question; answerIndex is 0-3; vary the position of the correct answer.`,
    true
  );
  const data = JSON.parse(text.replace(/```json|```/g, "").trim());
  const questions = (data.questions || []).filter(
    (q) => q.question && Array.isArray(q.options) && q.options.length === 4 && q.answerIndex >= 0 && q.answerIndex <= 3
  );
  if (!questions.length) throw new Error("The AI did not return a usable quiz. Please try again.");
  return questions;
}
