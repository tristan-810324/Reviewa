// Balangkas ng lahat ng auth page: eksena ng library sa kaliwa, form sa kanan.
// Ang mascot at tagline ay nakapatong sa larawan ng eksena (wala sa mismong file ng larawan).
import "./auth.css";

export function AuthLayout({ title, subtitle, footer, note, children }) {
  return (
    <div className="rv-auth">
      <section className="rv-auth__visual" aria-hidden="true">
        <img className="rv-auth__logo" src="/assets/mascots/reviewa-wordmark.webp" alt="" />
        <img className="rv-auth__mascot" src="/assets/mascots/01_welcome.webp" alt="" />
        <div className="rv-auth__hero">
          <h2>
            Study smarter.
            <br />
            Remember more.
          </h2>
          <p>Turn your reviewers into meaningful learning.</p>
          <span className="rv-auth__hero-bar" />
        </div>
      </section>

      <section className="rv-auth__panel">
        <div className="rv-auth__inner">
          <img className="rv-auth__mobile-logo" src="/assets/mascots/reviewa-wordmark.webp" alt="Reviewa" />
          <h1 className="rv-auth__title">{title}</h1>
          {subtitle ? <p className="rv-auth__subtitle">{subtitle}</p> : null}

          {children}

          {footer ? <p className="rv-auth__switch">{footer}</p> : null}

          {note ? (
            <div className="rv-auth__note">
              <InfoIcon />
              <span>{note}</span>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}

// Mensahe sa itaas ng form. Tagumpay (success) o error.
export function AuthNotice({ kind = "error", children }) {
  const tone = kind === "success" ? "rv-auth__alert--success" : "rv-auth__alert--error";
  return (
    <div className={`rv-auth__alert ${tone}`} role={kind === "success" ? "status" : "alert"}>
      {children}
    </div>
  );
}

function InfoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4M12 8h.01" strokeLinecap="round" />
    </svg>
  );
}
