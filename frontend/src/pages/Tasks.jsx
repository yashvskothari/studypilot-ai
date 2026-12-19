import { useEffect, useState } from "react";
import { Plus, Trash2, Circle, CheckCircle2 } from "lucide-react";
import api, { errMsg } from "../services/api";
import { Alert, Empty, PageHead, Tag, dueInfo } from "../ui";

const FILTERS = ["All", "Pending", "Overdue", "Done"];

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [f, setF] = useState({ title: "", subjectId: "", dueDate: "", priority: "medium" });
  const [filter, setFilter] = useState("Pending");
  const [error, setError] = useState("");

  const load = () =>
    Promise.all([api.get("/tasks"), api.get("/subjects")])
      .then(([t, s]) => { setTasks(t.data); setSubjects(s.data); })
      .catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    try {
      await api.post("/tasks", { ...f, subjectId: f.subjectId || null, dueDate: f.dueDate || null });
      setF({ ...f, title: "" }); load();
    } catch (err) { setError(errMsg(err, "Could not save task.")); }
  };
  const toggle = async (t) => {
    try { await api.patch(`/tasks/${t._id}`, { completed: !t.completed }); load(); } catch (err) { setError(errMsg(err)); }
  };
  const remove = async (t) => {
    try { await api.delete(`/tasks/${t._id}`); load(); } catch (err) { setError(errMsg(err)); }
  };

  const shown = tasks.filter((t) => {
    if (filter === "Pending") return !t.completed;
    if (filter === "Done") return t.completed;
    if (filter === "Overdue") return dueInfo(t)?.tone === "late" && !t.completed;
    return true;
  });

  return (
    <>
      <PageHead title="Tasks" sub="Assignments, revision and deadlines." />
      <Alert onClose={() => setError("")}>{error}</Alert>
      <form className="panel form-inline" onSubmit={add}>
        <input className="wide" placeholder="What do you need to do?" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required />
        <select value={f.subjectId} onChange={(e) => setF({ ...f, subjectId: e.target.value })} aria-label="Subject">
          <option value="">No subject</option>
          {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
        <input type="date" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} aria-label="Due date" />
        <select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })} aria-label="Priority">
          <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
        </select>
        <button className="btn" type="submit"><Plus size={16} /> Add</button>
      </form>

      <div className="chips">
        {FILTERS.map((x) => <button key={x} className={filter === x ? "on" : ""} onClick={() => setFilter(x)}>{x}</button>)}
      </div>

      <section className="panel">
        {shown.length ? shown.map((t) => {
          const d = dueInfo(t);
          return (
            <div className={`row ${t.completed ? "done" : ""}`} key={t._id}>
              <button className="ico" title={t.completed ? "Mark not done" : "Mark done"} onClick={() => toggle(t)}>
                {t.completed ? <CheckCircle2 size={20} /> : <Circle size={20} />}
              </button>
              <div className="grow">
                <span className="t-title">{t.title}</span>
                <div className="meta">
                  <Tag subject={t.subjectId} />
                  {d && <span className={`due ${d.tone}`}>{d.text}</span>}
                  <span className={`prio ${t.priority}`}>{t.priority}</span>
                </div>
              </div>
              <button className="ico danger" title="Delete" onClick={() => remove(t)}><Trash2 size={16} /></button>
            </div>
          );
        }) : <Empty>{filter === "Pending" ? "You're all caught up." : "Nothing here."}</Empty>}
      </section>
    </>
  );
}
