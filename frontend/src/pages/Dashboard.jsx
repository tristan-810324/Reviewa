// Overview: buod ng mga reviewer, quiz, at score ng user.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { useUser } from "../context/UserContext.jsx";
import { displayName, formatShortDate, greetingName } from "../lib/format.js";
import { Icon } from "../components/ui/Icon.jsx";
import { Responsive } from "../components/ui/Responsive.jsx";
import { StatusBadge } from "../components/ui/StatusBadge.jsx";
import "./dashboard.css";

// Ilang item lang ang ipinapakita sa bawat listahan.
const MAX_ITEMS = 3;
// Kapag mas mahaba rito ang pangalan, nasa sarili nitong linya ito sa cellphone.
const LONG_NAME = 10;

export default function Dashboard() {
  const { user } = useUser();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api("/api/documents"), api("/api/attempts")])
      .then(([docs, attempts]) => setData({ documents: docs.documents, attempts: attempts.attempts }))
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="card"><p className="error-note"><b>Something went wrong.</b> {error}</p></div>;
  if (!data) return <p className="helper">Loading…</p>;

  const { documents, attempts } = data;
  const readyCount = documents.filter((d) => d.status === "ready").length;
  const average = attempts.length
    ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length)
    : null;
  const firstName = greetingName(user.name);
  const isLongName = firstName.length > LONG_NAME;

  return (
    <>
      <div className={`ov-heading ${isLongName ? "long-name" : ""}`}>
        <div>
          <h1>
            <Responsive
              desktop={`Welcome back, ${firstName}`}
              mobile={isLongName ? <><small>Hi there, </small>{firstName}</> : `Hi, ${firstName}!`}
            />
          </h1>
          <p><Responsive desktop="Ready for your next study session?" mobile="Ready to study?" /></p>
        </div>
        <Link to="/library" state={{ upload: true }} className="btn primary">
          <Icon name="plus" />
          <Responsive desktop="Upload reviewer" mobile="Upload" />
        </Link>
      </div>

      <section className="ov-hero">
        <svg className="ov-hero-waves" viewBox="0 0 950 180" preserveAspectRatio="none" aria-hidden="true">
          <path d="M250 180C330 130 420 170 520 130S640 10 760 0H950V180Z" fill="#e9e0fb" />
          <path d="M550 180C620 120 700 130 780 90S880 40 950 35V180Z" fill="#dfd3f8" />
        </svg>
        <div className="ov-hero-content">
          <div className="ov-hero-label">
            <Icon name="sparkle" />
            Your personal AI study companion
          </div>
          <h2><Responsive desktop="Make every study session count." mobile="Your study buddy" /></h2>
          <p>
            <Responsive
              desktop="Find answers in your reviewers and test what you know."
              mobile="Learn from your reviewers."
            />
          </p>
          <Link to="/chat" className="btn primary">
            <Icon name="play" />
            Start studying
          </Link>
        </div>
        <span className="ov-spark" aria-hidden="true">✦</span>
        <span className="ov-spark two" aria-hidden="true">✦</span>
        <img className="ov-hero-mascot" src="/assets/mascots/reviewa-dashboard-mascot.webp" width="1536" height="1024" alt="" />
      </section>

      <div className="ov-stats">
        <Stat
          icon="folder"
          tabletIcon="book"
          mobileIcon="file"
          label="Reviewers"
          value={documents.length}
          note={`${readyCount} ready to study`}
        />
        <Stat
          icon="quiz"
          tabletIcon="checkCircle"
          mobileIcon="playBox"
          color="coral"
          label={<Responsive desktop="Quizzes completed" mobile="Quizzes" />}
          value={attempts.length}
          note={attempts.length ? "Keep up the practice" : "Start your first quiz"}
        />
        <Stat
          icon="bars"
          tabletIcon="barsOnly"
          mobileIcon="target"
          color="green"
          label={<Responsive desktop="Average score" mobile="Avg. score" />}
          value={average === null ? "—" : `${average}%`}
          note={average === null ? "Take a quiz to see your score" : "Across completed quizzes"}
        />
      </div>

      <div className="ov-grid">
        <section className="ov-card">
          <div className="ov-card-head">
            <div>
              <h2><Responsive desktop="Continue studying" tablet={<><Icon name="book" />Continue studying</>} /></h2>
              <p>Pick up where you left off or keep practicing.</p>
            </div>
            {documents.length ? (
              <Link to="/library" className="ov-link">
                <Responsive
                  desktop={<>View all reviewers <Icon name="arrow" /></>}
                  tablet={<>View all <Icon name="chevron" /></>}
                  mobile="See all"
                />
              </Link>
            ) : null}
          </div>

          {documents.length ? (
            <div className="ov-docs">
              {documents.slice(0, MAX_ITEMS).map((doc) => (
                <DocumentRow key={doc.id} doc={doc} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <img src="/assets/mascots/13_empty_library.webp" alt="" loading="lazy" />
              <h3>No reviewers yet</h3>
              <p>Upload your first reviewer to get started.</p>
              <Link to="/library" state={{ upload: true }} className="btn secondary">
                <Icon name="upload" />
                Upload PDF
              </Link>
            </div>
          )}
        </section>

        <StudyActivity attempts={attempts} />
      </div>
    </>
  );
}

function Stat({ icon, tabletIcon, mobileIcon, color = "", label, value, note }) {
  return (
    <div className="ov-stat">
      <div className={`ov-stat-icon ${color}`}>
        <Responsive
          desktop={<Icon name={icon} />}
          tablet={<Icon name={tabletIcon} />}
          mobile={<Icon name={mobileIcon} />}
        />
      </div>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
        <p>{note}</p>
      </div>
    </div>
  );
}

// Isang reviewer. Ang Ask AI at Practice quiz ay lumalabas lang kapag ready na ang file.
function DocumentRow({ doc }) {
  const pages = doc.pageCount ? `${doc.pageCount} ${doc.pageCount === 1 ? "page" : "pages"} · ` : "";
  return (
    <div className="ov-doc">
      <div className="ov-doc-icon"><PdfIcon /></div>
      <div className="ov-doc-info">
        <strong title={doc.filename}>{displayName(doc.filename)}</strong>
        <span>{pages}<Responsive desktop="Added " tablet="" mobile="" />{formatShortDate(doc.createdAt)}</span>
      </div>
      <StatusBadge status={doc.status} />
      <div className="ov-doc-actions">
        {doc.status === "ready" ? (
          <>
            <Link to={`/chat?doc=${doc.id}`} className="btn ov-soft">
              <Responsive desktop={<Icon name="chat" />} mobile={<Icon name="sparkle" />} />
              Ask AI
            </Link>
            <Link to={`/quiz?doc=${doc.id}`} className="btn primary">
              <Icon name="play" />
              Practice quiz
            </Link>
          </>
        ) : (
          <Link to="/library" className="btn ov-soft">View in library</Link>
        )}
      </div>
    </div>
  );
}

// Mga pinakabagong score, o paanyaya kung wala pang quiz.
function StudyActivity({ attempts }) {
  return (
    <section className="ov-card ov-activity">
      <h2>
        <Responsive
          desktop="Your study activity"
          tablet={<><Icon name="barsOnly" />Study activity</>}
          mobile="Study activity"
        />
      </h2>
      {attempts.length ? (
        <div className="ov-activity-list">
          <ul className="ov-scores">
            {attempts.slice(0, MAX_ITEMS).map((a) => (
              <li key={a.id}>
                <div>
                  <b>{displayName(a.documentName || "Practice quiz")}</b>
                  <span>{a.correct} of {a.total} correct · {formatShortDate(a.createdAt)}</span>
                </div>
                <strong>{a.score}%</strong>
              </li>
            ))}
          </ul>
          <Link to="/progress" className="ov-link">
            View score history
            <Icon name="arrow" />
          </Link>
        </div>
      ) : (
        <div className="ov-activity-empty">
          <span className="ov-activity-icon">
            <Responsive desktop={<Icon name="checklist" />} tablet={<ClipboardArt />} mobile={<Icon name="cap" />} />
          </span>
          <h3>No quizzes yet</h3>
          <p>
            <Responsive
              desktop="Complete a practice quiz to track your progress."
              tablet="Take a quiz to track your progress and see your results here."
            />
          </p>
          <Link to="/quiz" className="btn ov-soft">
            <Responsive
              desktop={<>Start a quiz <Icon name="arrow" /></>}
              tablet={<><Icon name="play" /> Start a quiz</>}
              mobile={<>Start a quiz <Icon name="chevron" /></>}
            />
          </Link>
        </div>
      )}
    </section>
  );
}

// Maliit na drawing ng clipboard, sa tablet lang.
function ClipboardArt() {
  return (
    <svg className="ov-clipboard" viewBox="0 0 96 76" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <ellipse cx="46" cy="45" rx="42" ry="28" fill="#ece5fc" />
      <rect x="27" y="15" width="40" height="52" rx="6" fill="#fff" stroke="#8a6fd6" strokeWidth="3" />
      <rect x="38" y="9" width="18" height="11" rx="4" fill="#cdbcf5" stroke="#8a6fd6" strokeWidth="2.5" />
      <path d="m34 33 3 3 5-6M34 45l3 3 5-6M34 57l3 3 5-6M48 34h11M48 46h11M48 58h11" stroke="#8a6fd6" strokeWidth="2.5" />
      <path d="M74 14l2-9M80 19l7-7M83 27l9-2" stroke="#a78ee6" strokeWidth="3" />
    </svg>
  );
}

function PdfIcon() {
  return (
    <svg viewBox="0 0 30 38" aria-hidden="true">
      <path d="M4 1h15l9 9v24a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3z" fill="#fff" stroke="#e0555f" strokeWidth="1.6" />
      <path d="M19 1v9h9" fill="#fbd5d8" stroke="#e0555f" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M1 21h28v13a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3z" fill="#e0555f" />
      <text x="15" y="32.5" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#fff">PDF</text>
    </svg>
  );
}
