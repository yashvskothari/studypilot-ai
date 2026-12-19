import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Sparkles, Brain, LoaderCircle, Trash2, RotateCcw } from "lucide-react";
import api, { errMsg } from "../services/api";
import { Alert, Empty, Md, PageHead } from "../ui";

export default function AiTools() {
  const { state } = useLocation();
  const [tab, setTab] = useState(state?.tab || "summary");
  const [notes, setNotes] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => { api.get("/notes").then((r) => setNotes(r.data)).catch((e) => setError(errMsg(e))); }, []);

  return (
    <>
      <PageHead title="AI study tools" sub="Powered by Google Gemini." />
      <Alert onClose={() => setError("")}>{error}</Alert>
      <div className="chips">
        <button className={tab === "summary" ? "on" : ""} onClick={() => setTab("summary")}><Sparkles size={14} /> Summarizer</button>
        <button className={tab === "quiz" ? "on" : ""} onClick={() => setTab("quiz")}><Brain size={14} /> Quiz</button>
      </div>
      {tab === "summary" ? <Summarizer notes={notes} setError={setError} /> : <QuizTab notes={notes} initial={state?.note} setError={setError} />}
    </>
  );
}

function NotePicker({ notes, value, onPick }) {
  return (
    <select value={value} onChange={(e) => onPick(e.target.value)} aria-label="Pick a saved note">
      <option value="">Or pick a saved note…</option>
      {notes.map((n) => <option key={n._id} value={n._id}>{n.title}</option>)}
    </select>
  );
}

function Summarizer({ notes, setError }) {
  const [text, setText] = useState("");
  const [noteId, setNoteId] = useState("");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);

  const pick = (id) => { setNoteId(id); const n = notes.find((x) => x._id === id); if (n) setText(n.content); };
  const run = async () => {
    if (!text.trim()) return setError("Paste some notes or pick a saved note first.");
    setBusy(true); setError("");
    try { setOut((await api.post("/ai/summarize", { notes: text, noteId: noteId || undefined })).data.summary); }
    catch (e) { setError(errMsg(e, "Summary failed.")); }
    finally { setBusy(false); }
  };

  return (
    <section className="panel stack">
      <NotePicker notes={notes} value={noteId} onPick={pick} />
      <textarea rows={8} placeholder="Paste your study notes here…" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="actions"><button className="btn hi" onClick={run} disabled={busy}>{busy ? <><LoaderCircle className="spin" size={16} /> Reading…</> : "Summarize"}</button></div>
      {out && <div className="summary"><b>Summary{noteId && " (saved to the note)"}</b><Md text={out} /></div>}
    </section>
  );
}

function QuizTab({ notes, initial, setError }) {
  const [topic, setTopic] = useState(initial?.title || "");
  const [noteId, setNoteId] = useState(initial?._id || "");
  const [content, setContent] = useState(initial?.content || "");
  const [count, setCount] = useState(5);
  const [quiz, setQuiz] = useState(null);
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);

  const loadHistory = () => api.get("/quizzes").then((r) => setHistory(r.data)).catch(() => {});
  useEffect(() => { loadHistory(); }, []);

  const pick = (id) => {
    setNoteId(id);
    const n = notes.find((x) => x._id === id);
    setContent(n ? n.content : ""); if (n) setTopic(n.title);
  };
  const run = async () => {
    if (!topic.trim() && !content.trim()) return setError("Enter a topic or pick a note.");
    setBusy(true); setError("");
    try { setQuiz((await api.post("/ai/quiz", { topic, notes: content, count })).data); loadHistory(); }
    catch (e) { setError(errMsg(e, "Quiz generation failed.")); }
    finally { setBusy(false); }
  };
  const del = async (id) => { await api.delete(`/quizzes/${id}`).catch(() => {}); loadHistory(); };

  if (quiz) return <QuizRunner key={quiz._id + quiz.attempts} quiz={quiz} onExit={() => { setQuiz(null); loadHistory(); }} setError={setError} />;

  return (
    <>
      <section className="panel stack">
        <div className="form-inline">
          <input className="wide" placeholder="Topic, e.g. Binary search trees" value={topic} onChange={(e) => { setTopic(e.target.value); setContent(""); setNoteId(""); }} />
          <select value={count} onChange={(e) => setCount(+e.target.value)} aria-label="Questions"><option value={5}>5 questions</option><option value={8}>8 questions</option><option value={10}>10 questions</option></select>
        </div>
        <NotePicker notes={notes} value={noteId} onPick={pick} />
        {content && <p className="hint">Questions will be based on your note.</p>}
        <div className="actions"><button className="btn hi" onClick={run} disabled={busy}>{busy ? <><LoaderCircle className="spin" size={16} /> Writing questions…</> : "Generate quiz"}</button></div>
      </section>

      <section className="panel">
        <h2>Your quizzes</h2>
        {history.length ? history.map((q) => (
          <div className="row" key={q._id}>
            <div className="grow"><strong>{q.topic}</strong>
              <div className="meta"><span className="due">{q.questions.length} questions</span>
                <span className="due">{q.bestScore == null ? "Not attempted" : `Best ${q.bestScore}/${q.questions.length}`}</span></div></div>
            <button className="btn small ghost" onClick={() => setQuiz(q)}><RotateCcw size={14} /> {q.attempts ? "Retake" : "Start"}</button>
            <button className="ico danger" title="Delete" onClick={() => del(q._id)}><Trash2 size={16} /></button>
          </div>
        )) : <Empty>Generated quizzes are saved here so you can retake them.</Empty>}
      </section>
    </>
  );
}

function QuizRunner({ quiz, onExit, setError }) {
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);
  const total = quiz.questions.length;
  const score = quiz.questions.filter((q, i) => answers[i] === q.answerIndex).length;

  const submit = async () => {
    setDone(true);
    try { await api.patch(`/quizzes/${quiz._id}/score`, { score }); } catch (e) { setError(errMsg(e)); }
  };

  return (
    <section className="panel stack">
      <div className="quiz-head"><h2>{quiz.topic}</h2>
        {done && <span className="score">{score}/{total}</span>}</div>
      {quiz.questions.map((q, i) => (
        <fieldset className="q" key={i} disabled={done}>
          <legend>{i + 1}. {q.question}</legend>
          {q.options.map((o, j) => {
            const state = done ? (j === q.answerIndex ? "right" : answers[i] === j ? "wrong" : "") : "";
            return (
              <label key={j} className={`opt ${answers[i] === j ? "picked" : ""} ${state}`}>
                <input type="radio" name={`q${i}`} checked={answers[i] === j} onChange={() => setAnswers({ ...answers, [i]: j })} /> {o}
              </label>
            );
          })}
          {done && q.explanation && <p className="explain">{q.explanation}</p>}
        </fieldset>
      ))}
      <div className="actions">
        {!done && <button className="btn hi" onClick={submit} disabled={Object.keys(answers).length < total}>Check answers</button>}
        <button className="btn ghost" onClick={onExit}>{done ? "Back to quizzes" : "Quit"}</button>
      </div>
    </section>
  );
}
