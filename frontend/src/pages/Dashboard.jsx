import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Circle, CheckCircle2 } from "lucide-react";
import api, { errMsg } from "../services/api";
import { Alert, Empty, PageHead, Tag, dueInfo } from "../ui";

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [error, setError] = useState("");

  const load = () =>
    api.get("/stats").then((r) => setS(r.data)).catch((e) => setError(errMsg(e, "Could not load your dashboard.")));
  useEffect(() => { load(); }, []);

  const complete = async (t) => {
    try { await api.patch(`/tasks/${t._id}`, { completed: true }); load(); }
    catch (e) { setError(errMsg(e)); }
  };

  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <>
      <PageHead title={greet} sub="Here's what needs you today." />
      <Alert onClose={() => setError("")}>{error}</Alert>
      {!s ? (!error && <p className="empty">Loading…</p>) : (
        <>
          <div className="figures">
            <div><b>{s.pending}</b><span>tasks to do</span></div>
            <div className={s.overdue ? "late" : ""}><b>{s.overdue}</b><span>overdue</span></div>
            <div><b>{s.notes}</b><span>notes in {s.subjects} subjects</span></div>
            <div><b>{s.quizzes}</b><span>quizzes taken or ready</span></div>
          </div>

          <div className="two">
            <section className="panel">
              <h2>Up next</h2>
              {s.upcoming.length ? s.upcoming.map((t) => {
                const d = dueInfo(t);
                return (
                  <div className="row" key={t._id}>
                    <button className="ico" title="Mark done" onClick={() => complete(t)}><Circle size={20} /></button>
                    <div className="grow">{t.title}<div className="meta"><Tag subject={t.subjectId} />{d && <span className={`due ${d.tone}`}>{d.text}</span>}</div></div>
                  </div>
                );
              }) : <Empty><CheckCircle2 size={16} /> Nothing pending. <Link to="/tasks">Add a task</Link></Empty>}
              <Link className="more" to="/tasks">All tasks</Link>
            </section>

            <section className="panel">
              <h2>Recent notes</h2>
              {s.recentNotes.length ? s.recentNotes.map((n) => (
                <div className="row" key={n._id}>
                  <div className="grow"><strong>{n.title}</strong><div className="meta"><Tag subject={n.subjectId} /></div></div>
                </div>
              )) : <Empty>No notes yet. <Link to="/notes">Write your first one</Link></Empty>}
              <Link className="more" to="/notes">All notes</Link>
            </section>
          </div>

          <section className="cta">
            <div><h2>Test yourself</h2><p>Turn any note or topic into a 5-question quiz, or condense a long note into key points.</p></div>
            <Link className="btn hi" to="/ai">Open AI study tools</Link>
          </section>
        </>
      )}
    </>
  );
}
