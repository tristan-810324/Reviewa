// Ang balangkas ng app: sidebar, topbar, at ang lugar ng bawat page.
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { api } from "../../api/client.js";
import { useUser } from "../../context/UserContext.jsx";
import { Icon } from "../ui/Icon.jsx";

const NAV = [
  { href: "/dashboard", icon: "home", label: "Overview", title: "Overview" },
  { href: "/library", icon: "folder", label: "My Reviewers", title: "My Reviewers" },
  { href: "/chat", icon: "chat", label: "AI Study Chat", title: "AI Study Chat" },
  { href: "/quiz", icon: "quiz", label: "Practice Quiz", title: "Practice Quiz" },
  { href: "/progress", icon: "chart", label: "Score History", title: "Score History" },
];

const ACCOUNT_NAV = [
  { href: "/settings", icon: "settings", label: "Settings", title: "Settings" },
  { href: "/admin", icon: "shield", label: "Admin Preview", title: "Admin Preview" },
];

export function AppShell({ children }) {
  const { user, setUser } = useUser();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [docCount, setDocCount] = useState(0);

  // Binibilang ulit ang reviewers kapag lumipat ng page (halimbawa, pagkatapos mag-upload).
  useEffect(() => {
    api("/api/documents")
      .then((data) => setDocCount(data.documents.length))
      .catch(() => setDocCount(0));
  }, [location.pathname]);

  const current = [...NAV, ...ACCOUNT_NAV].find((n) => location.pathname.startsWith(n.href));
  const initial = user.name.slice(0, 1).toUpperCase();

  async function signOut() {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
    navigate("/login");
  }

  function navLink(item) {
    return (
      <NavLink key={item.href} to={item.href} onClick={() => setMenuOpen(false)}>
        <Icon name={item.icon} />
        {item.label}
        {item.href === "/library" ? <span className="count">{docCount}</span> : null}
      </NavLink>
    );
  }

  return (
    <div className="shell">
      <aside className={`sidebar ${menuOpen ? "mobile-open" : ""}`}>
        <Link to="/dashboard" className="brand" onClick={() => setMenuOpen(false)}>
          <img className="brand-logo" src="/assets/mascots/01_welcome.webp" alt="Reviewa" />
          <div>
            <strong>Reviewa</strong>
            <small>AI study workspace</small>
          </div>
        </Link>

        <div className="navlabel">Workspace</div>
        <nav className="nav">{NAV.map(navLink)}</nav>

        <div className="side-sep" />
        <div className="navlabel">Account</div>
        <nav className="nav">{ACCOUNT_NAV.map(navLink)}</nav>

        <div className="side-card">
          <h4>Learn at your own pace.</h4>
          <p>Your study buddy is ready whenever you are.</p>
          <img src="/assets/mascots/10_review_answer.webp" alt="" loading="lazy" />
          <Link to="/chat">Ask a question</Link>
        </div>

        <div className="side-foot">
          <div className="avatar">{initial}</div>
          <div>
            <b>{user.name}</b>
            <small>{user.role === "admin" ? "Admin" : "Student"}</small>
          </div>
          <button className="icon-button" onClick={signOut} title="Sign out" aria-label="Sign out">
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <div className={`mobile-overlay ${menuOpen ? "show" : ""}`} onClick={() => setMenuOpen(false)} />

      <div className="workspace">
        <header className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
            <button className="icon-button menu-toggle" onClick={() => setMenuOpen((v) => !v)} aria-label="Open menu">
              <Icon name="menu" />
            </button>
            <div className="breadcrumb">
              <span className="desktop-crumb">Workspace</span>
              <span className="slash desktop-crumb">/</span>
              <strong>{current?.title ?? "Reviewa"}</strong>
            </div>
          </div>
          <div className="top-actions">
            <span className="demo-chip" title="Local dev mode">Dev mode</span>
            <Link to="/settings" className="avatar" style={{ cursor: "pointer", border: 0 }} aria-label="Account settings">
              {initial}
            </Link>
          </div>
        </header>

        <main className="body" id="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}
