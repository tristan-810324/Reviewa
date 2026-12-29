// Menu sa ibaba ng screen, sa cellphone lang. Ang "More" ay nagbubukas ng iba pang page at Sign out.
import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Icon } from "../ui/Icon.jsx";
import "./mobile-nav.css";

const TABS = [
  { href: "/dashboard", icon: "home", label: "Home" },
  { href: "/library", icon: "file", label: "Library" },
  { href: "/chat", icon: "chatDots", label: "AI Chat" },
  { href: "/quiz", icon: "playBox", label: "Quiz" },
];

export function MobileNav({ moreItems, onSignOut }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const moreActive = open || moreItems.some((item) => pathname.startsWith(item.href));

  // Isara ang More kapag pinindot ang Escape.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="mnav">
      {open ? (
        <>
          <div className="mnav-backdrop" onClick={() => setOpen(false)} />
          <nav className="mnav-sheet" id="more-menu" aria-label="More">
            {moreItems.map((item) => (
              <NavLink key={item.href} to={item.href} onClick={() => setOpen(false)}>
                <Icon name={item.icon} />
                {item.label}
              </NavLink>
            ))}
            <button type="button" onClick={onSignOut}>
              <Icon name="logout" />
              Sign out
            </button>
          </nav>
        </>
      ) : null}

      <nav className="mnav-bar" aria-label="Main">
        {TABS.map((tab) => (
          <NavLink key={tab.href} to={tab.href} onClick={() => setOpen(false)}>
            <Icon name={tab.icon} />
            {tab.label}
          </NavLink>
        ))}
        <button
          type="button"
          className={moreActive ? "active" : ""}
          aria-expanded={open}
          aria-controls="more-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <Icon name="more" />
          More
        </button>
      </nav>
    </div>
  );
}
