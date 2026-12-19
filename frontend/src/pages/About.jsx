import { Link } from "react-router-dom";
import { BookOpen, FileText, CheckSquare, Sparkles, ShieldCheck, Mail } from "lucide-react";
import { useAuth } from "../auth";

const features = [
  [BookOpen, "Subjects", "Group everything by subject, each with its own colour."],
  [FileText, "Notes", "Write notes on ruled-paper cards and find them by subject."],
  [CheckSquare, "Tasks & deadlines", "Track what is due, set priorities, and see what is overdue."],
  [Sparkles, "AI study tools", "Summarise a note in one click or turn it into a quiz with explanations."],
  [ShieldCheck, "Private by design", "Your account is verified by email and only you can see your data."],
  [Mail, "Helpful emails", "Verification codes, password reset and account notices, sent for real."],
];

const steps = [
  ["Add your subjects", "Create a subject for each course you study."],
  ["Write your notes", "Keep notes under the right subject so they are easy to find."],
  ["Let AI help you revise", "Summarise a note, then take a quiz to test yourself."],
  ["Stay on top of deadlines", "Add tasks with due dates and tick them off."],
];

export default function About() {
  const { user } = useAuth();
  return (
    <div className="about">
      <section className="about-hero">
        <p className="eyebrow">About StudyPilot AI</p>
        <h1>A calm place to study, with an assistant that keeps track.</h1>
        <p className="lead">
          StudyPilot AI helps students keep subjects, notes and deadlines in one place, and uses Google Gemini
          to summarise notes and create practice quizzes, so your time goes into learning instead of organising.
        </p>
        <div className="actions">
          {user
            ? <Link to="/" className="btn hi">Go to dashboard</Link>
            : <><Link to="/register" className="btn hi">Create free account</Link><Link to="/login" className="btn ghost">Log in</Link></>}
        </div>
      </section>

      <section>
        <h2 className="about-h">What you can do</h2>
        <div className="grid about-grid">
          {features.map(([Icon, title, text]) => (
            <div className="card" key={title}>
              <span className="feat-ico"><Icon size={20} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="about-h">How it works</h2>
        <ol className="steps">
          {steps.map(([t, d], i) => (
            <li key={t}><span className="step-n">{i + 1}</span><div><b>{t}</b><p>{d}</p></div></li>
          ))}
        </ol>
      </section>

      <section className="panel about-note">
        <h2>Your data stays yours</h2>
        <p>
          Every subject, note, task and quiz belongs to one account. Passwords are stored only as secure hashes,
          and nothing you write is shown to other students.
        </p>
      </section>

      <section className="cta">
        <div>
          <h2>Questions or feedback?</h2>
          <p>We would love to hear how StudyPilot can be more useful to you.</p>
        </div>
        <a
  className="btn hi"
  href="https://mail.google.com/mail/?view=cm&fs=1&to=y41786558@gmail.com"
  target="_blank"
  rel="noopener noreferrer"
>
  <Mail size={16} /> Contact us
</a>
      </section>
    </div>
  );
}
