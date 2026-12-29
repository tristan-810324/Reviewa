// Settings: impormasyon ng account at status ng AI.
import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { useUser } from "../context/UserContext.jsx";
import { Icon } from "../components/ui/Icon.jsx";
import { LogoutButton } from "../components/layout/LogoutButton.jsx";

export default function Settings() {
  const { user } = useUser();
  const [aiEnabled, setAiEnabled] = useState(null);

  useEffect(() => {
    api("/api/usage").then((data) => setAiEnabled(data.aiEnabled)).catch(() => setAiEnabled(false));
  }, []);

  return (
    <>
      <div className="heading">
        <div>
          <h1>Settings</h1>
          <p>Your account and app status on this computer.</p>
        </div>
      </div>

      <div className="card settings-card" style={{ maxWidth: 650 }}>
        <h3>Account</h3>
        <div className="form-group">
          <label className="form-label">Name</label>
          <input className="field" readOnly value={user.name} />
        </div>
        <div className="form-group">
          <label className="form-label">Email</label>
          <input className="field" readOnly value={user.email} />
          <p className="fieldhelp">Role: {user.role}. Login is local in dev mode.</p>
        </div>

        <div className="side-sep" />
        <h3>AI status</h3>
        {aiEnabled === null ? null : (
          <>
            <p className="helper" style={{ marginBottom: 12 }}>
              {aiEnabled
                ? "Gemini is on. Answers and quizzes come from your file."
                : "Gemini is off (no GEMINI_API_KEY). You'll see the closest part of your file; no AI will write answers or quizzes."}
            </p>
            <span className={`status ${aiEnabled ? "ready" : "processing"}`}>
              <Icon name="sparkle" /> {aiEnabled ? "On" : "Off"}
            </span>
          </>
        )}

        <div className="side-sep" />
        <LogoutButton />
      </div>
    </>
  );
}
