import { Navigate, Route, Routes } from "react-router-dom";
import { LayoutDashboard, BookOpen, FileText, CheckSquare, Sparkles, UserCircle, Info } from "lucide-react";
import { useAuth } from "./auth";
import { AppShell, PublicShell } from "./Layout";
import Dashboard from "./pages/Dashboard";
import Subjects from "./pages/Subjects";
import Notes from "./pages/Notes";
import Tasks from "./pages/Tasks";
import AiTools from "./pages/AiTools";
import Account from "./pages/Account";
import About from "./pages/About";
import { Login, Register, VerifyEmail, ForgotPassword } from "./pages/Auth";

const links = [
  ["/", "Dashboard", LayoutDashboard],
  ["/subjects", "Subjects", BookOpen],
  ["/notes", "Notes", FileText],
  ["/tasks", "Tasks", CheckSquare],
  ["/ai", "AI Study Tools", Sparkles],
  ["/account", "Account", UserCircle],
  ["/about", "About", Info],
];

export default function App() {
  const { user, loading, logout } = useAuth();

  if (loading) return <p className="boot">Loading…</p>;

  // Not logged in: only the login-related pages and About exist
  if (!user) {
    return (
      <PublicShell>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify" element={<VerifyEmail />} />
          <Route path="/forgot" element={<ForgotPassword />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </PublicShell>
    );
  }

  return (
    <AppShell links={links} user={user} logout={logout}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/subjects" element={<Subjects />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/ai" element={<AiTools />} />
        <Route path="/account" element={<Account />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<Dashboard />} />
      </Routes>
    </AppShell>
  );
}
