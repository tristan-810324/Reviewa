// Admin Preview: bilang ng users at usage, mag-block/unblock, at magtakda ng limit.
// Walang nakikitang files o chat dito.
import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { Icon } from "../components/ui/Icon.jsx";

export default function Admin() {
  const [data, setData] = useState(null);
  const [limit, setLimit] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");

  async function load() {
    try {
      const res = await api("/api/admin/users");
      setData(res);
      setLimit(String(res.questionLimit));
    } catch (err) {
      setLoadError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function toggle(u) {
    setBusy(true);
    setMessage("");
    try {
      await api(`/api/admin/users/${u.id}`, { method: "POST", body: { isBlocked: !u.isBlocked } });
      setMessage("Account updated.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
      load();
    }
  }

  async function saveLimit() {
    setMessage("");
    const value = Number(limit);
    if (!Number.isInteger(value) || value < 1 || value > 1000) {
      setMessage("Enter a limit from 1 to 1000.");
      return;
    }
    setBusy(true);
    try {
      await api("/api/admin/settings", { method: "POST", body: { questionLimit: value } });
      setMessage("Limit saved.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
      load();
    }
  }

  if (loadError) return <div className="card"><p className="error-note"><b>Something went wrong.</b> {loadError}</p></div>;
  if (!data) return <p className="helper">Loading…</p>;

  const users = data.users;
  const blocked = users.filter((u) => u.isBlocked).length;
  const totalQuestions = users.reduce((s, u) => s + u.questions, 0);

  return (
    <>
      <div className="heading">
        <div>
          <h1>Admin Preview</h1>
          <p>Monitor account usage and set the limit.</p>
        </div>
      </div>

      <div className="admin-note">
        <Icon name="shield" />
        Admin view only. Files, chat messages, and quiz contents are not shown here.
      </div>

      <div className="metrics">
        <div className="metric">
          <div className="metric-icon"><Icon name="users" /></div>
          <div><small>Accounts</small><strong>{users.length}</strong><p>All registered users</p></div>
        </div>
        <div className="metric">
          <div className="metric-icon green"><Icon name="chart" /></div>
          <div><small>Total questions</small><strong>{totalQuestions}</strong><p>Aggregate usage</p></div>
        </div>
        <div className="metric">
          <div className="metric-icon coral"><Icon name="lock" /></div>
          <div><small>Blocked accounts</small><strong>{blocked}</strong><p>Account restrictions</p></div>
        </div>
      </div>

      <div className="admin-grid">
        <div className="card">
          <div className="card-head"><h2>Users</h2></div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Usage</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <b>{u.name}</b>
                      <div className="helper" style={{ fontSize: 11 }}>{u.email}</div>
                    </td>
                    <td>{u.questions} questions · {u.files} files</td>
                    <td>
                      <span className={`status ${u.isBlocked ? "failed" : "ready"}`}>
                        {u.isBlocked ? "blocked" : "active"}
                      </span>
                    </td>
                    <td>
                      {u.id === data.currentUserId ? (
                        <span className="helper">You</span>
                      ) : (
                        <button
                          className={`btn ${u.isBlocked ? "secondary" : "danger"} small-btn`}
                          disabled={busy}
                          onClick={() => toggle(u)}
                        >
                          {u.isBlocked ? "Unblock" : "Block"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card settings-card">
          <h3>Usage limits</h3>
          <p className="helper" style={{ marginBottom: 17 }}>Number of questions each user can ask.</p>
          <label className="form-label" htmlFor="limit">Questions per user</label>
          <input
            id="limit"
            className="field"
            type="number"
            min={1}
            max={1000}
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
          />
          <button className="btn primary" style={{ marginTop: 12 }} disabled={busy} onClick={saveLimit}>
            <Icon name="check" />
            Save limit
          </button>
          {message ? <p className="helper" style={{ marginTop: 12 }}>{message}</p> : null}
        </div>
      </div>
    </>
  );
}
