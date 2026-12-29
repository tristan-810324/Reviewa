import { useEffect, useRef, useState } from "react";

// Google button na ginagamit sa login at register. Nagbubukas ng popup ng Google (Google Identity Services),
// at ang authorization code ay ipinapasa sa onCode para ipalit sa backend.
// Naka-disable kung wala pang VITE_GOOGLE_CLIENT_ID, o kung hindi pa na-load ang script ng Google.
const GIS_SRC = "https://accounts.google.com/gsi/client";
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export function GoogleButton({ label = "Continue with Google", onCode, onError, beforeStart }) {
  const [ready, setReady] = useState(false);
  const clientRef = useRef(null);
  // Laging ang pinakabagong callback ang tatawagin.
  const handlers = useRef({ onCode, onError, beforeStart });
  useEffect(() => {
    handlers.current = { onCode, onError, beforeStart };
  }, [onCode, onError, beforeStart]);

  useEffect(() => {
    if (!CLIENT_ID) return undefined;
    let active = true;

    function init() {
      if (!active || clientRef.current || !window.google?.accounts?.oauth2) return;
      clientRef.current = window.google.accounts.oauth2.initCodeClient({
        client_id: CLIENT_ID,
        scope: "openid email profile",
        ux_mode: "popup",
        callback: (response) => {
          if (response.error || !response.code) {
            handlers.current.onError?.("Google sign-in was cancelled.");
            return;
          }
          handlers.current.onCode?.(response.code);
        },
        error_callback: () => handlers.current.onError?.("Couldn't open Google sign-in. Please try again."),
      });
      setReady(true);
    }

    if (window.google?.accounts?.oauth2) {
      init();
      return () => {
        active = false;
      };
    }

    let script = document.querySelector(`script[src="${GIS_SRC}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = GIS_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", init);
    return () => {
      active = false;
      script.removeEventListener("load", init);
    };
  }, []);

  function onClick() {
    if (handlers.current.beforeStart && handlers.current.beforeStart() === false) return;
    clientRef.current?.requestCode();
  }

  const unavailable = !CLIENT_ID;
  return (
    <button
      type="button"
      className="rv-auth__google"
      onClick={onClick}
      disabled={unavailable || !ready}
      title={unavailable ? "Google sign-in is not set up yet" : undefined}
    >
      <span className="rv-auth__google-icon" aria-hidden="true">
        <GoogleIcon />
      </span>
      {label}
    </button>
  );
}

// Linya na may text sa gitna, halimbawa: "or sign in with email".
export function AuthDivider({ children }) {
  return (
    <div className="rv-auth__divider">
      <span>{children}</span>
    </div>
  );
}

// Opisyal na kulay na Google "G".
function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
