// Practice Quiz: gumawa ng quiz mula sa reviewer, sagutin, at tingnan ang resulta.
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import { Icon } from "../components/ui/Icon.jsx";

const LETTERS = ["A", "B", "C", "D"];

export default function Quiz() {
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState(null);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [step, setStep] = useState("setup"); // setup | loading | active | result
  const [docId, setDocId] = useState("");
  const [count, setCount] = useState(5);
  const [error, setError] = useState("");

  const [quizId, setQuizId] = useState("");
  const [docName, setDocName] = useState("");
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selected, setSelected] = useState(null);

  const [attempt, setAttempt] = useState(null);
  const [review, setReview] = useState([]);

  useEffect(() => {
    Promise.all([api("/api/documents"), api("/api/usage")])
      .then(([docs, usage]) => {
        const ready = docs.documents.filter((d) => d.status === "ready");
        setDocuments(ready);
        // Piliin ang reviewer mula sa URL (?doc=...), o ang una sa listahan.
        const wanted = ready.find((d) => d.id === searchParams.get("doc")) ?? ready[0];
        setDocId(wanted?.id ?? "");
        setAiEnabled(usage.aiEnabled);
      })
      .catch((err) => setLoadError(err.message));
  }, []);

  if (loadError) return <div className="card"><p className="error-note"><b>Something went wrong.</b> {loadError}</p></div>;
  if (documents === null) return <p className="helper">Loading…</p>;

  async function generate() {
    setError("");
    setStep("loading");
    try {
      const data = await api("/api/quiz", { method: "POST", body: { documentId: docId, count } });
      setQuizId(data.quizId);
      setDocName(data.documentName ?? "");
      setQuestions(data.questions);
      setAnswers([]);
      setIndex(0);
      setSelected(null);
      setStep("active");
    } catch (err) {
      setError(err.message);
      setStep("setup");
    }
  }

  async function finish(finalAnswers) {
    setError("");
    try {
      const data = await api(`/api/quiz/${quizId}`, { method: "POST", body: { answers: finalAnswers } });
      setAttempt(data.attempt);
      setReview(data.review);
      setStep("result");
    } catch (err) {
      setError(err.message);
    }
  }

  function next() {
    if (selected === null) return;
    const updated = [...answers, selected];
    setAnswers(updated);
    if (index === questions.length - 1) {
      finish(updated);
    } else {
      setIndex(index + 1);
      setSelected(null);
    }
  }

  if (documents.length === 0) {
    return (
      <>
        <div className="heading">
          <div>
            <h1>Practice Quiz</h1>
            <p>Test your understanding with a practice session.</p>
          </div>
        </div>
        <div className="card empty">
          <img src="/assets/mascots/13_empty_library.webp" alt="" loading="lazy" />
          <h3>Ready for a quiz?</h3>
          <p>Upload a reviewer and wait until it is ready.</p>
          <Link to="/library" className="btn primary">Upload PDF</Link>
        </div>
      </>
    );
  }

  if (step === "loading") {
    return (
      <>
        <div className="heading">
          <div>
            <h1>Practice Quiz</h1>
            <p>Creating questions from your file…</p>
          </div>
        </div>
        <div className="card" style={{ maxWidth: 700, margin: "auto" }}>
          <div className="empty">
            <h3>Preparing your quiz…</h3>
            <p>This only takes a few seconds.</p>
          </div>
        </div>
      </>
    );
  }

  if (step === "result" && attempt) {
    return (
      <>
        <div className="heading">
          <div>
            <h1>Quiz completed</h1>
            <p>Your result is saved in Score History.</p>
          </div>
        </div>
        <div className="card result-card">
          <img src="/assets/mascots/19_quiz_completed.webp" alt="" />
          <h2>Practice complete!</h2>
          <div className="score">{attempt.score}%</div>
          <p>
            You got {attempt.correct} of {attempt.total} questions right.
            <br />
            Review the wrong answers below.
          </p>
          <div className="result-actions">
            <Link to="/progress" className="btn primary">
              <Icon name="chart" />
              View score history
            </Link>
            <button className="btn secondary" onClick={() => setStep("setup")}>
              <Icon name="retry" />
              New quiz
            </button>
          </div>
        </div>

        <div className="card" style={{ marginTop: 20 }}>
          <h3>Review</h3>
          {review.map((r, i) => (
            <div key={i} className="source-block" style={{ marginTop: 12 }}>
              <b>{i + 1}. {r.question}</b>
              <div style={{ marginTop: 6 }}>
                Correct answer: {LETTERS[r.correct]}. {r.choices[r.correct]}
                {r.picked !== r.correct ? <> · Your answer: {LETTERS[r.picked]}. {r.choices[r.picked]}</> : null}
              </div>
              <div style={{ marginTop: 6 }}>{r.explanation}</div>
              <div className="helper" style={{ marginTop: 6 }}>Page {r.page}</div>
            </div>
          ))}
        </div>
      </>
    );
  }

  if (step === "active" && questions.length) {
    const q = questions[index];
    return (
      <>
        <div className="heading">
          <div>
            <h1>Practice Quiz</h1>
            <p>{docName} · Practice questions</p>
          </div>
        </div>
        <div className="card quiz-question">
          <div className="q-kicker">
            <span>QUESTION {index + 1} OF {questions.length}</span>
            <span>{Math.round((index / questions.length) * 100)}% complete</span>
          </div>
          <div className="quiz-progress">
            <span style={{ width: `${(index / questions.length) * 100}%` }} />
          </div>
          <h2>{q.question}</h2>
          <div className="choices">
            {q.choices.map((c, i) => (
              <button key={i} className={`choice ${selected === i ? "selected" : ""}`} onClick={() => setSelected(i)}>
                <span className="choice-letter">{LETTERS[i]}</span>
                {c}
              </button>
            ))}
          </div>
          {error ? <div className="error-note" role="alert"><b>Something went wrong.</b> {error}</div> : null}
          <div className="quiz-actions">
            <button className="btn secondary" onClick={() => setStep("setup")}>
              <Icon name="x" />
              End quiz
            </button>
            <button className="btn primary" disabled={selected === null} onClick={next}>
              {index === questions.length - 1 ? "Finish quiz" : "Next question"}
            </button>
          </div>
        </div>
      </>
    );
  }

  // Setup
  return (
    <>
      <div className="heading">
        <div>
          <h1>Build confidence by testing what you remember.</h1>
          <p>Practice a short multiple-choice quiz from your file.</p>
        </div>
      </div>
      <div className="quiz-setup">
        <section className="card quiz-graphic">
          <img src="/assets/mascots/08_quiz.webp" alt="" />
          <h2>Small steps, big progress.</h2>
          <p>Each question includes an explanation and a page reference after the quiz.</p>
        </section>
        <section className="card quiz-form">
          <h2 style={{ fontSize: 21, marginBottom: 22 }}>Create a practice quiz</h2>
          <div className="form-group">
            <label className="form-label" htmlFor="quiz-doc">Reviewer</label>
            <select id="quiz-doc" className="select" value={docId} onChange={(e) => setDocId(e.target.value)}>
              {documents.map((d) => (
                <option key={d.id} value={d.id}>{d.filename}</option>
              ))}
            </select>
            <p className="fieldhelp">Only ready reviewers are shown.</p>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="quiz-length">Number of questions</label>
            <select id="quiz-length" className="select" value={count} onChange={(e) => setCount(Number(e.target.value) === 3 ? 3 : 5)}>
              <option value={3}>3 questions</option>
              <option value={5}>5 questions</option>
            </select>
          </div>

          {!aiEnabled ? (
            <div className="warning-note">
              A GEMINI_API_KEY is needed to create a quiz from your file. See the README.
            </div>
          ) : null}
          {error ? <div className="error-note" role="alert"><b>Something went wrong.</b> {error}</div> : null}

          <button className="btn primary" style={{ width: "100%" }} disabled={!aiEnabled || !docId} onClick={generate}>
            <Icon name="sparkle" />
            Generate quiz
          </button>
        </section>
      </div>
    </>
  );
}
