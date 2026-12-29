// Ang balangkas ng app: sidebar, topbar, at ang lugar ng bawat page.
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { api } from "../../api/client.js";
import { useUser } from "../../context/UserContext.jsx";
import { Icon } from "../ui/Icon.jsx";
import { Responsive } from "../ui/Responsive.jsx";
import { MobileNav } from "./MobileNav.jsx";

// Ang "tablet" ay ang icon at maikling pangalan sa makitid na sidebar ng tablet.
const NAV = [
  { href: "/dashboard", icon: "home", label: "Overview", title: "Overview", tablet: { icon: "home", label: "Home" } },
  { href: "/library", icon: "folder", label: "My Reviewers", title: "My Reviewers", tablet: { icon: "book", label: "Library" } },
  { href: "/chat", icon: "chat", label: "AI Study Chat", title: "AI Study Chat", tablet: { icon: "chat", label: "AI Chat" } },
  { href: "/quiz", icon: "quiz", label: "Practice Quiz", title: "Practice Quiz", tablet: { icon: "checkSquare", label: "Quiz" } },
  { href: "/progress", icon: "chart", label: "Score History", title: "Score History", tablet: { icon: "history", label: "History" } },
];

const ACCOUNT_NAV = [
  { href: "/settings", icon: "settings", label: "Settings", title: "Settings" },
  { href: "/admin", icon: "shield", label: "Admin", title: "Admin", adminOnly: true },
];

export function AppShell({ children }) {
  const { user, setUser } = useUser();
  const location = useLocation();
  const navigate = useNavigate();

  const current = [...NAV, ...ACCOUNT_NAV].find((n) => location.pathname.startsWith(n.href));
  const accountNav = ACCOUNT_NAV.filter((item) => !item.adminOnly || user.role === "admin");
  // Mga page na wala sa menu sa ibaba ng cellphone: nasa "More" ang mga ito.
  const moreItems = [...NAV.filter((item) => item.href === "/progress"), ...accountNav];
  const initial = user.name.slice(0, 1).toUpperCase();

  async function signOut() {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
    navigate("/login");
  }

  function navLink(item) {
    return (
      <NavLink key={item.href} to={item.href}>
        <Responsive
          desktop={<><Icon name={item.icon} />{item.label}</>}
          tablet={item.tablet ? <><Icon name={item.tablet.icon} />{item.tablet.label}</> : undefined}
        />
      </NavLink>
    );
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link to="/dashboard" className="brand">
          <img className="brand-logo" src="/assets/mascots/01_welcome.webp" alt="Reviewa" />
          <strong>Reviewa</strong>
        </Link>

        <nav className="nav" aria-label="Workspace">{NAV.map(navLink)}</nav>

        <div className="side-sep" />
        <nav className="nav" aria-label="Account">
          {accountNav.map(navLink)}
        </nav>

        <div className="side-foot">
          <Link to="/settings" className="avatar" aria-label="Account settings">{initial}</Link>
          <div className="side-user">
            <b title={user.name}>{user.name}</b>
            <small>{user.role === "admin" ? "Admin" : "Student"}</small>
          </div>
          <button className="icon-button" onClick={signOut} title="Sign out" aria-label="Sign out">
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <Link to="/dashboard" className="brand topbar-brand">
            <img className="brand-logo" src="/assets/mascots/01_welcome.webp" alt="" />
            <strong>Reviewa</strong>
          </Link>
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="slash">/</span>
            <strong>{current?.title ?? "Reviewa"}</strong>
          </div>
          <div className="top-actions">
            <Link to="/library" state={{ search: true }} className="icon-button topbar-search" title="Search reviewers" aria-label="Search reviewers">
              <Icon name="search" />
            </Link>
            <span className="demo-chip" title="Local dev mode"><Responsive desktop="Dev mode" mobile="Dev" /></span>
            <Link to="/settings" className="avatar" style={{ cursor: "pointer", border: 0 }} aria-label="Account settings">
              {initial}
            </Link>
          </div>
        </header>

        <main className="body" id="main-content">
          {children}
        </main>
      </div>

      <MobileNav moreItems={moreItems} onSignOut={signOut} />
    </div>
  );
}
