// Overview: buod ng mga reviewer, quiz, at paggamit ng tanong.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { useUser } from "../context/UserContext.jsx";
import { formatDate } from "../lib/format.js";
import { Icon } from "../components/ui/Icon.jsx";
import { StatusBadge } from "../components/ui/StatusBadge.jsx";

export default function Dashboard() {
  const { user } = useUser();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api("/api/documents"), api("/api/attempts"), api("/api/usage")])
      .then(([docs, attempts, usage]) =>
        setData({
          documents: docs.documents,
          attempts: attempts.attempts,
          questionsUsed: usage.questionsUsed,
          questionLimit: usage.questionLimit,
          aiEnabled: usage.aiEnabled,
        }),
      )
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="card"><p className="error-note"><b>Something went wrong.</b> {error}</p></div>;
  if (!data) return <p className="helper">Loading…</p>;

  const ready = data.documents.filter((d) => d.status === "ready");
  const latest = data.documents.slice(0, 4);
  const avg = data.attempts.length
    ? Math.round(data.attempts.reduce((s, a) => s + a.score, 0) / data.attempts.length)
    : null;
  const usagePct = Math.min(100, (data.questionsUsed / data.questionLimit) * 100);
  const firstName = user.name.split(" ")[0];

  return (
    <>
      <div className="heading">
        <div>
          <h1>Welcome back, {firstName}!</h1>
          <p>Ready to turn today&apos;s review into tomorrow&apos;s knowledge?</p>
        </div>
        <Link to="/library" className="btn primary">
          <Icon name="plus" />
          Upload reviewer
        </Link>
      </div>

      <section className="hero">
        <div className="hero-content">
          <div className="hero-label">
            <Icon name="sparkle" />
            Your personal AI study companion
          </div>
          <h2>Study smarter, one page at a time.</h2>
          <p>Upload your reviewer, ask questions, and practice with quizzes based on your study material.</p>
          <Link to="/chat" className="btn primary">
            <Icon name="chat" />
            Start studying
          </Link>
        </div>
        <span className="hero-spark">✦</span>
        <span className="hero-spark two">✧</span>
        <img className="hero-mascot" src="/assets/mascots/01_welcome.webp" alt="" />
      </section>

      <div className="metrics">
        <div className="metric">
          <div className="metric-icon"><Icon name="folder" /></div>
          <div>
            <small>Your reviewers</small>
            <strong>{data.documents.length}</strong>
            <p>{ready.length} ready to study</p>
          </div>
        </div>
        <div className="metric">
          <div className="metric-icon coral"><Icon name="quiz" /></div>
          <div>
            <small>Quizzes completed</small>
            <strong>{data.attempts.length}</strong>
            <p>Practice at your own pace</p>
          </div>
        </div>
        <div className="metric">
          <div className="metric-icon green"><Icon name="chart" /></div>
          <div>
            <small>Average score</small>
            <strong>{avg === null ? "—" : `${avg}%`}</strong>
            <p>Across completed quizzes</p>
          </div>
        </div>
      </div>

      <section className="dashboard-grid">
        <div className="card">
          <div className="card-head">
            <div>
              <h2>Recent reviewers</h2>
              <p>Pick up where you left off.</p>
            </div>
            <Link className="text-btn" to="/library">View all</Link>
          </div>

          {latest.length ? (
            <div className="files">
              {latest.map((d) => (
                <div className="file-row" key={d.id}>
                  <div className="file-icon"><Icon name="file" /></div>
                  <div className="file-info">
                    <strong>{d.filename}</strong>
                    <span>
                      {d.pageCount ? `${d.pageCount} pages · ` : ""}
                      {formatDate(d.createdAt)}
                    </span>
                  </div>
                  <StatusBadge status={d.status} />
                  {d.status === "ready" ? (
                    <Link className="icon-button" to={`/chat?doc=${d.id}`} aria-label="Open reviewer">
                      <Icon name="chevron" />
                    </Link>
                  ) : (
                    <Link className="icon-button" to="/library" aria-label="Go to library">
                      <Icon name="chevron" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="empty">
              <img src="/assets/mascots/13_empty_library.webp" alt="No reviewers yet" loading="lazy" />
              <h3>No reviewers yet</h3>
              <p>Upload your first reviewer to get started.</p>
              <Link to="/library" className="btn secondary">
                <Icon name="upload" />
                Upload PDF
              </Link>
            </div>
          )}
        </div>

        <div>
          <div className="card learning-card">
            <h3>Ready for a little practice?</h3>
            <p>Test your knowledge with a quick review quiz.</p>
            <Link to="/quiz" className="btn primary small-btn">Take a quiz</Link>
            <img src="/assets/mascots/08_quiz.webp" alt="" loading="lazy" />
          </div>

          <div className="card progress-mini">
            <h3>Your study activity</h3>
            <div className="line-item">
              <span>Questions asked</span>
              <strong>{data.questionsUsed} / {data.questionLimit}</strong>
            </div>
            <div className="progressbar"><div style={{ width: `${usagePct}%` }} /></div>
            <div className="line-item">
              <span>Reviewers ready</span>
              <strong>{ready.length}</strong>
            </div>
          </div>
        </div>
      </section>

      <div className="usage-note">
        <Icon name="info" />
        {data.aiEnabled
          ? "AI is on: answers come only from your file, with a page reference."
          : "AI is off (no GEMINI_API_KEY): you'll see the closest part of your file, but no AI will write the answer."}
      </div>
    </>
  );
}
