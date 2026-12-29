// Score History: lahat ng quiz attempts, average, at best score.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { formatDate } from "../lib/format.js";
import { Icon } from "../components/ui/Icon.jsx";

export default function Progress() {
  const [attempts, setAttempts] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/attempts")
      .then((data) => setAttempts(data.attempts))
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="card"><p className="error-note"><b>Something went wrong.</b> {error}</p></div>;
  if (attempts === null) return <p className="helper">Loading…</p>;

  const avg = attempts.length
    ? Math.round(attempts.reduce((s, a) => s + a.score, 0) / attempts.length)
    : null;
  const best = attempts.length ? Math.max(...attempts.map((a) => a.score)) : null;
  // Pinakabago 6 lang ang nasa chart, pinakaluma muna sa kaliwa.
  const recent = attempts.slice(0, 6).reverse();

  return (
    <>
      <div className="heading">
        <div>
          <h1>Score History</h1>
          <p>Track your practice results and learning progress.</p>
        </div>
        <Link to="/quiz" className="btn primary">
          <Icon name="quiz" />
          Practice quiz
        </Link>
      </div>

      <div className="metrics">
        <div className="metric">
          <div className="metric-icon"><Icon name="quiz" /></div>
          <div><small>Completed quizzes</small><strong>{attempts.length}</strong><p>Saved to your account</p></div>
        </div>
        <div className="metric">
          <div className="metric-icon green"><Icon name="chart" /></div>
          <div><small>Average score</small><strong>{avg === null ? "—" : `${avg}%`}</strong><p>All attempts</p></div>
        </div>
        <div className="metric">
          <div className="metric-icon coral"><Icon name="trophy" /></div>
          <div><small>Best score</small><strong>{best === null ? "—" : `${best}%`}</strong><p>Personal best</p></div>
        </div>
      </div>

      <div className="progress-layout">
        <div className="card chart-card">
          <h3>Recent quiz results</h3>
          {recent.length ? (
            <>
              <div className="chart-bars">
                {recent.map((a) => (
                  <div className="chart-col" key={a.id}>
                    <b>{a.score}%</b>
                    <div className="bar" style={{ height: `${a.score}%` }} />
                  </div>
                ))}
              </div>
              <div className="chart-labels">
                {recent.map((_, i) => (
                  <span key={i}>Quiz {i + 1}</span>
                ))}
              </div>
            </>
          ) : (
            <div className="empty">
              <h3>No results yet</h3>
              <p>Complete your first quiz to start seeing scores.</p>
            </div>
          )}
        </div>
        <div className="card score-side">
          <img src="/assets/mascots/11_score_progress.webp" alt="" />
          <h3>Build a review habit</h3>
          <p>Every practice attempt is a chance to learn. Focus on your understanding, not just your score.</p>
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-head"><h2>Quiz attempts</h2></div>
        {attempts.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Reviewer</th>
                  <th>Date</th>
                  <th>Correct answers</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td><b>{a.documentName}</b></td>
                    <td>{formatDate(a.createdAt)}</td>
                    <td>{a.correct} / {a.total}</td>
                    <td><span className={`status ${a.score >= 70 ? "ready" : "processing"}`}>{a.score}%</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty">
            <h3>No quiz attempts yet</h3>
            <p>Your results will appear here after practice.</p>
          </div>
        )}
      </div>
    </>
  );
}
