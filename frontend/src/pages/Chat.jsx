// AI Study Chat: magtanong tungkol sa isang reviewer, may page reference.
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import { Icon } from "../components/ui/Icon.jsx";

export default function Chat() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [documents, setDocuments] = useState(null);
  const [allMessages, setAllMessages] = useState([]);
  const [used, setUsed] = useState(0);
  const [limit, setLimit] = useState(25);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [openSource, setOpenSource] = useState(null);
  const listRef = useRef(null);

  useEffect(() => {
    Promise.all([api("/api/documents"), api("/api/messages"), api("/api/usage")])
      .then(([docs, msgs, usage]) => {
        setDocuments(docs.documents.filter((d) => d.status === "ready"));
        setAllMessages(msgs.messages);
        setUsed(usage.questionsUsed);
        setLimit(usage.questionLimit);
      })
      .catch((err) => setLoadError(err.message));
  }, []);

  if (loadError) return <div className="card"><p className="error-note"><b>Something went wrong.</b> {loadError}</p></div>;
  if (documents === null) return <p className="helper">Loading…</p>;

  // Piliin ang reviewer mula sa URL (?doc=...), o ang una sa listahan.
  const docParam = searchParams.get("doc");
  const selected = documents.find((d) => d.id === docParam) ?? documents[0];

  if (!selected) {
    return (
      <>
        <div className="heading">
          <div>
            <h1>AI Study Chat</h1>
            <p>Ask questions based on a reviewer.</p>
          </div>
        </div>
        <div className="card empty">
          <img src="/assets/mascots/13_empty_library.webp" alt="" loading="lazy" />
          <h3>Upload a reviewer first</h3>
          <p>Once your PDF is ready, you can start asking questions.</p>
          <Link to="/library" className="btn primary">Upload PDF</Link>
        </div>
      </>
    );
  }

  const messages = allMessages
    .filter((m) => m.documentId === selected.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const latestSources =
    [...messages].reverse().find((m) => m.role === "ai" && m.sources.length)?.sources ?? null;

  async function onSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const question = String(new FormData(form).get("question") ?? "").trim();
    if (!question || sending) return;

    setError("");
    setSending(true);
    try {
      const data = await api("/api/chat", {
        method: "POST",
        body: { documentId: selected.id, question },
      });
      setAllMessages((prev) => [...prev, data.userMessage, data.aiMessage]);
      setUsed((n) => n + 1);
      form.reset();
      // Pababa sa pinakabagong mensahe.
      requestAnimationFrame(() => {
        if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  const limitReached = used >= limit;

  return (
    <>
      <div className="heading">
        <div>
          <h1>AI Study Chat</h1>
          <p>Make sense of your reviewer, with source references.</p>
        </div>
        <div className="demo-chip" title="Questions you've used so far">
          {used} / {limit} questions
        </div>
      </div>

      <div className="chat-layout">
        <div className="card chat-card">
          <div className="chat-header">
            <div className="file-icon"><Icon name="file" /></div>
            <select
              className="select"
              aria-label="Choose reviewer"
              value={selected.id}
              onChange={(e) => setSearchParams({ doc: e.target.value })}
            >
              {documents.map((d) => (
                <option key={d.id} value={d.id}>{d.filename}</option>
              ))}
            </select>
            <span className="status ready source-state">Ready</span>
          </div>

          <div id="messages" className="messages" ref={listRef}>
            {messages.length === 0 ? (
              <div className="chat-welcome">
                <img src="/assets/mascots/05_ai_chat.webp" alt="" />
                <h2>What would you like to learn?</h2>
                <p>
                  Ask about {selected.filename}. The AI only answers from the file's contents, with a page reference.
                  If it isn't in the file, I'll say: &quot;This isn't in your reviewer.&quot;
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`bubble-row ${m.role}`}>
                  {m.role === "ai" ? (
                    <img className="chat-avatar" src="/assets/mascots/05_ai_chat.webp" alt="" />
                  ) : (
                    <div className="avatar" style={{ width: 35, height: 35, fontSize: 12 }}>You</div>
                  )}
                  <div className="bubble">
                    {m.content}
                    {m.sources.length ? (
                      <div>
                        {m.sources.map((s) => (
                          <button
                            key={s.page}
                            className="citation"
                            onClick={() => setOpenSource(openSource === `${m.id}-${s.page}` ? null : `${m.id}-${s.page}`)}
                          >
                            <Icon name="book" /> Page {s.page}
                          </button>
                        ))}
                        {m.sources.map((s) =>
                          openSource === `${m.id}-${s.page}` ? (
                            <div key={`x-${s.page}`} className="source-block">
                              <b>Page {s.page}</b>
                              {s.excerpt}
                            </div>
                          ) : null,
                        )}
                      </div>
                    ) : null}
                    {m.role === "ai" && m.notFound ? (
                      <div className="helper" style={{ marginTop: 6 }}>No page reference because it isn't in the file.</div>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="chat-compose">
            {error ? <div className="error-note" role="alert"><b>Something went wrong.</b> {error}</div> : null}
            <form onSubmit={onSubmit}>
              <div className="compose-row">
                <input
                  name="question"
                  autoComplete="off"
                  placeholder="Ask about your reviewer…"
                  aria-label="Chat question"
                  required
                  maxLength={1000}
                  disabled={sending || limitReached}
                />
                <button className="btn primary" type="submit" aria-label="Send message" disabled={sending || limitReached}>
                  <Icon name="send" />
                </button>
              </div>
            </form>
            <p className="chat-note">
              {limitReached
                ? "You've reached the question limit. Contact the admin."
                : "Always check the page before trusting the answer."}
            </p>
          </div>
        </div>

        <aside className="card source-panel">
          <h3>Source material</h3>
          <div className="source-banner">
            <div className="file-icon"><Icon name="file" /></div>
            <div>
              <strong>{selected.filename}</strong>
              <small>{selected.pageCount ? `${selected.pageCount} pages` : "Uploaded file"}</small>
            </div>
          </div>
          <p>The sources for the latest answer will appear here.</p>
          {latestSources ? (
            latestSources.map((s) => (
              <div key={s.page} className="source-block">
                <b>Page {s.page}</b>
                {s.excerpt}
              </div>
            ))
          ) : (
            <p className="helper">No answers with sources yet.</p>
          )}
        </aside>
      </div>
    </>
  );
}
