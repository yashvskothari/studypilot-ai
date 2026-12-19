import { useEffect, useState } from "react";
import { Plus, Trash2, Pencil, Check } from "lucide-react";
import api, { errMsg } from "../services/api";
import { Alert, Empty, PageHead } from "../ui";

const COLORS = ["#d86a1c", "#0f9d8a", "#c2410c", "#a63fb5", "#b7791f", "#2a7de1"];

export default function Subjects() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [editing, setEditing] = useState(null);
  const [editName, setEditName] = useState("");
  const [error, setError] = useState("");

  const load = () => api.get("/subjects").then((r) => setItems(r.data)).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    try {
      await api.post("/subjects", { name, description, color });
      setName(""); setDescription(""); load();
    } catch (err) { setError(errMsg(err, "Could not save subject.")); }
  };
  const rename = async (id) => {
    try { await api.patch(`/subjects/${id}`, { name: editName }); setEditing(null); load(); }
    catch (err) { setError(errMsg(err)); }
  };
  const remove = async (s) => {
    if (!window.confirm(`Delete "${s.name}"? Its ${s.noteCount} note(s) will be deleted too.`)) return;
    try { await api.delete(`/subjects/${s._id}`); load(); } catch (err) { setError(errMsg(err)); }
  };

  return (
    <>
      <PageHead title="Subjects" sub="The courses your notes and tasks belong to." />
      <Alert onClose={() => setError("")}>{error}</Alert>
      <form className="panel form-inline" onSubmit={add}>
        <input placeholder="Subject name, e.g. Data Structures" value={name} onChange={(e) => setName(e.target.value)} required />
        <input placeholder="Short description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="swatches" role="radiogroup" aria-label="Colour">
          {COLORS.map((c) => (
            <button type="button" key={c} role="radio" aria-checked={color === c} className={color === c ? "on" : ""} style={{ background: c }} onClick={() => setColor(c)} />
          ))}
        </div>
        <button className="btn" type="submit"><Plus size={16} /> Add</button>
      </form>

      {items.length ? (
        <div className="grid">
          {items.map((s) => (
            <article className="card subject" key={s._id} style={{ "--c": s.color }}>
              {editing === s._id ? (
                <div className="edit">
                  <input autoFocus value={editName} onChange={(e) => setEditName(e.target.value)} />
                  <button className="ico" title="Save" onClick={() => rename(s._id)}><Check size={18} /></button>
                </div>
              ) : <h3>{s.name}</h3>}
              <p>{s.description || "No description"}</p>
              <div className="card-foot">
                <span>{s.noteCount} note{s.noteCount === 1 ? "" : "s"}</span>
                <span>
                  <button className="ico" title="Rename" onClick={() => { setEditing(s._id); setEditName(s.name); }}><Pencil size={16} /></button>
                  <button className="ico danger" title="Delete" onClick={() => remove(s)}><Trash2 size={16} /></button>
                </span>
              </div>
            </article>
          ))}
        </div>
      ) : <Empty>No subjects yet. Add your first one above.</Empty>}
    </>
  );
}
