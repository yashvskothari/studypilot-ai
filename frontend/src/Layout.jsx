import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X, LogOut, Info, Mail } from "lucide-react";
import { ThemeIconButton } from "./theme";

export const Brand = ({ to = "/" }) => (
  <Link to={to} className="brand-link">
    <span className="mark" aria-hidden="true" />
    <span className="brand-text">StudyPilot</span>
  </Link>
);

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Brand />
          <p>A calm place to organise your subjects, notes and deadlines, with AI to summarise and quiz you.</p>
        </div>
        <nav className="footer-links" aria-label="Footer">
          <Link to="/about"><Info size={14} /> About</Link>
          <a href="mailto:studypilot.app@gmail.com"><Mail size={14} /> Contact</a>
        </nav>
      </div>
      <p className="footer-copy">© {year} StudyPilot AI. Built for students.</p>
    </footer>
  );
}

// Logged-in layout: top bar with a three-line toggle, collapsible sidebar, footer.
export function AppShell({ links, user, logout, children }) {
  const KEY = "sp_side";
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(KEY) === "collapsed"; } catch { return false; }
  });
  const [open, setOpen] = useState(false); // mobile drawer
  const { pathname } = useLocation();

  // Close the mobile drawer whenever the route changes.
  // Adjusting state during render (instead of in an effect) avoids a cascading extra render.
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggle = () => {
    if (window.matchMedia("(max-width: 860px)").matches) { setOpen((o) => !o); return; }
    setCollapsed((c) => {
      try { localStorage.setItem(KEY, c ? "open" : "collapsed"); } catch { /* ignore */ }
      return !c;
    });
  };

  return (
    <div className={`shell${collapsed ? " collapsed" : ""}${open ? " drawer-open" : ""}`}>
      <aside className="side" id="sidebar" aria-label="Main navigation">
        <div className="side-head">
          <Brand />
          <button className="ico side-close" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>
        <nav>
          {links.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === "/"} className="nav" title={label}>
              <Icon size={18} /> <span className="nav-label">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <p className="who" title={user.email}>{user.name}</p>
          <button className="link" onClick={logout}><LogOut size={14} /> <span className="nav-label">Log out</span></button>
        </div>
      </aside>
      <div className="scrim" onClick={() => setOpen(false)} aria-hidden="true" />
      <div className="content">
        <header className="topbar">
          <button className="menu-btn" onClick={toggle} aria-label="Toggle menu" aria-controls="sidebar" aria-expanded={open || !collapsed}>
            <Menu size={22} />
          </button>
          <span className="topbar-brand"><Brand /></span>
          <div className="topbar-right">
            <ThemeIconButton />
            <Link to="/account" className="user-chip" title={user.email}>
              <span className="avatar">{(user.name || "?").trim().charAt(0).toUpperCase()}</span>
              <span className="user-name">{user.name}</span>
            </Link>
          </div>
        </header>
        <main className="main">{children}</main>
        <Footer />
      </div>
    </div>
  );
}

// Logged-out layout (About page, login pages): slim header + footer.
export function PublicShell({ children, bare = false }) {
  return (
    <div className="public">
      <header className="topbar public-bar">
        <Brand to="/login" />
        <div className="topbar-right">
          <Link to="/about" className="top-link">About</Link>
          <Link to="/login" className="top-link">Log in</Link>
          <ThemeIconButton />
        </div>
      </header>
      <div className={bare ? "public-body" : "public-body padded"}>{children}</div>
      <Footer />
    </div>
  );
}