import { Fragment, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "";

export function dueInfo(task) {
  if (!task.dueDate) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const due = new Date(task.dueDate); due.setHours(0, 0, 0, 0);
  const days = Math.round((due - today) / 86400000);
  if (task.completed) return { text: fmtDate(task.dueDate), tone: "" };
  if (days < 0) return { text: `${-days}d overdue`, tone: "late" };
  if (days === 0) return { text: "Due today", tone: "soon" };
  if (days === 1) return { text: "Due tomorrow", tone: "soon" };
  return { text: `Due ${fmtDate(task.dueDate)}`, tone: "" };
}

export const Tag = ({ subject }) =>
  subject ? (
    <span className="tag" style={{ "--c": subject.color || "#3b4cca" }}>{subject.name}</span>
  ) : null;

export const Alert = ({ children, onClose }) =>
  children ? (
    <div className="alert" role="alert">
      <span>{children}</span>
      {onClose && <button className="link" onClick={onClose}>Dismiss</button>}
    </div>
  ) : null;

export const Empty = ({ children }) => <p className="empty">{children}</p>;

export const PageHead = ({ title, sub, children }) => (
  <header className="page-head">
    <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
    {children}
  </header>
);

// Tiny markdown renderer for AI answers (bullets, **bold**, headings)
const inline = (t) =>
  t.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>
  );

export function Md({ text }) {
  const out = []; let list = [];
  const flush = () => { if (list.length) { out.push(<ul key={out.length}>{list}</ul>); list = []; } };
  text.split("\n").forEach((raw, i) => {
    const line = raw.trim();
    if (/^[*-]\s+/.test(line)) list.push(<li key={i}>{inline(line.replace(/^[*-]\s+/, ""))}</li>);
    else {
      flush();
      if (/^#{1,4}\s/.test(line)) out.push(<h4 key={i}>{inline(line.replace(/^#+\s/, ""))}</h4>);
      else if (line) out.push(<p key={i}>{inline(line)}</p>);
    }
  });
  flush();
  return <div className="md">{out}</div>;
}

// Password box with a "show / hide password" eye button
export function PasswordInput({ value, onChange, placeholder = "Password", autoComplete = "current-password", id, minLength }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input
        id={id} type={show ? "text" : "password"} value={value} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} minLength={minLength} required
      />
      <button type="button" className="ico" onClick={() => setShow((v) => !v)}
        aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export const passwordHint = "At least 8 characters, with a letter and a number.";
