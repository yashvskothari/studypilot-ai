import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, Pencil, Sparkles, Brain, LoaderCircle } from "lucide-react";
import api, { errMsg } from "../services/api";
import { Alert, Empty, Md, PageHead, Tag, fmtDate } from "../ui";

const blank = { title: "", subjectId: "", content: "" };

export default function Notes() {
  const nav = useNavigate();
  const [notes, setNotes] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [f, setF] = useState(blank);
  const [editId, setEditId] = useState(null);
  const [filter, setFilter] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const load = () =>
    Promise.all([api.get("/notes"), api.get("/subjects")])
      .then(([n, s]) => { setNotes(n.data); setSubjects(s.data); })
      .catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    const subjectId = f.subjectId || subjects[0]?._id;
    if (!subjectId) return setError("Create a subject first (Subjects page), then add notes to it.");
    try {
      const body = { title: f.title, content: f.content, subjectId };
      if (editId) await api.patch(`/notes/${editId}`, body); else await api.post("/notes", body);
      setF(blank); setEditId(null); load();
    } catch (err) { setError(errMsg(err, "Could not save note.")); }
  };
  const edit = (n) => {
    setEditId(n._id);
    setF({ title: n.title, content: n.content, subjectId: n.subjectId?._id || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const remove = async (n) => {
    if (!window.confirm(`Delete "${n.title}"?`)) return;
    try { await api.delete(`/notes/${n._id}`); load(); } catch (err) { setError(errMsg(err)); }
  };
  const summarize = async (n) => {
    setBusyId(n._id); setError("");
    try { await api.post("/ai/summarize", { notes: n.content, noteId: n._id }); await load(); }
    catch (err) { setError(errMsg(err, "Summary failed.")); }
    finally { setBusyId(null); }
  };

  const shown = filter ? notes.filter((n) => n.subjectId?._id === filter) : notes;

  return (
    <>
      <PageHead title="Notes" sub="Write once, then summarize or quiz yourself from it." />
      <Alert onClose={() => setError("")}>{error}</Alert>

      <form className="panel stack" onSubmit={save}>
        <div className="form-inline">
          <input className="wide" placeholder="Note title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required />
          <select value={f.subjectId || subjects[0]?._id || ""} onChange={(e) => setF({ ...f, subjectId: e.target.value })} disabled={!subjects.length} aria-label="Subject">
            {!subjects.length && <option value="">Create a subject first</option>}
            {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
        </div>
        <textarea rows={5} placeholder="Write your notes…" value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} required />
        <div className="actions">
          <button className="btn" type="submit" disabled={!subjects.length}><Plus size={16} /> {editId ? "Update note" : "Save note"}</button>
          {editId && <button type="button" className="btn ghost" onClick={() => { setEditId(null); setF(blank); }}>Cancel</button>}
        </div>
      </form>

      <div className="chips">
        <button className={!filter ? "on" : ""} onClick={() => setFilter("")}>All</button>
        {subjects.map((s) => <button key={s._id} className={filter === s._id ? "on" : ""} onClick={() => setFilter(s._id)}>{s.name}</button>)}
      </div>

      {shown.length ? (
        <div className="grid notes">
          {shown.map((n) => (
            <article className="card note" key={n._id}>
              <div className="meta"><Tag subject={n.subjectId} /><span className="due">{fmtDate(n.updatedAt)}</span></div>
              <h3>{n.title}</h3>
              <p className="body">{n.content}</p>
              {n.summary && <div className="summary"><b>AI summary</b><Md text={n.summary} /></div>}
              <div className="card-foot">
                <span>
                  <button className="btn small ghost" onClick={() => summarize(n)} disabled={busyId === n._id}>
                    {busyId === n._id ? <LoaderCircle className="spin" size={14} /> : <Sparkles size={14} />} {n.summary ? "Re-summarize" : "Summarize"}
                  </button>
                  <button className="btn small ghost" onClick={() => nav("/ai", { state: { tab: "quiz", note: n } })}><Brain size={14} /> Quiz me</button>
                </span>
                <span>
                  <button className="ico" title="Edit" onClick={() => edit(n)}><Pencil size={16} /></button>
                  <button className="ico danger" title="Delete" onClick={() => remove(n)}><Trash2 size={16} /></button>
                </span>
              </div>
            </article>
          ))}
        </div>
      ) : <Empty>No notes here yet.</Empty>}
    </>
  );
}
