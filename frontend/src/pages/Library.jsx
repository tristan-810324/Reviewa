// My Reviewers: listahan ng PDF, upload, retry, at delete.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import { formatDate, formatSize } from "../lib/format.js";
import { Icon } from "../components/ui/Icon.jsx";
import { StatusBadge } from "../components/ui/StatusBadge.jsx";

const MAX_MB = 10;

export default function Library() {
  const inputRef = useRef(null);
  const searchRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  // dialog: null, {kind:"upload"}, {kind:"delete", doc}, o {kind:"message", title, text}
  const [dialog, setDialog] = useState(null);
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");

  async function load() {
    try {
      const data = await api("/api/documents");
      setDocuments(data.documents);
    } catch (err) {
      setLoadError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Galing sa ibang page: buksan agad ang upload, o ilagay ang cursor sa search.
  // Binubura ang state pagkatapos, para hindi maulit kapag ni-refresh ang page.
  useEffect(() => {
    if (documents === null || !location.state) return;
    if (location.state.upload) setDialog({ kind: "upload" });
    if (location.state.search) searchRef.current?.focus();
    navigate(location.pathname, { replace: true, state: null });
  }, [documents, location, navigate]);

  const list = useMemo(
    () =>
      (documents ?? []).filter(
        (d) =>
          (filter === "all" || d.status === filter) &&
          d.filename.toLowerCase().includes(search.toLowerCase()),
      ),
    [documents, filter, search],
  );

  function pickFile(f) {
    setFile(null);
    setFileError("");
    if (!f) return;
    if (!/\.pdf$/i.test(f.name)) return setFileError("This is not a PDF. Choose a PDF.");
    if (f.size === 0) return setFileError("The file is empty.");
    if (f.size > MAX_MB * 1024 * 1024) return setFileError(`Too large. Up to ${MAX_MB} MB only.`);
    setFile(f);
  }

  async function upload() {
    if (!file) return;
    setBusy(true);
    const form = new FormData();
    form.append("file", file);
    try {
      const data = await api("/api/documents", { method: "POST", form });
      setDialog(null);
      if (data.document?.status === "failed") {
        setDialog({
          kind: "message",
          title: "Reviewer could not be processed",
          text: data.document.errorMessage ?? "The PDF could not be processed.",
        });
      }
    } catch (err) {
      setDialog({ kind: "message", title: "Upload failed", text: err.message });
    } finally {
      setBusy(false);
      setFile(null);
      load();
    }
  }

  async function retry(id) {
    setBusy(true);
    try {
      const data = await api(`/api/documents/${id}/retry`, { method: "POST" });
      if (data.document?.status === "failed") {
        setDialog({
          kind: "message",
          title: "Still not processed",
          text: data.document.errorMessage ?? "The PDF could not be processed.",
        });
      }
    } catch (err) {
      setDialog({ kind: "message", title: "Action failed", text: err.message });
    } finally {
      setBusy(false);
      load();
    }
  }

  async function remove(doc) {
    setBusy(true);
    try {
      await api(`/api/documents/${doc.id}`, { method: "DELETE" });
      setDialog(null);
    } catch (err) {
      setDialog({ kind: "message", title: "Delete failed", text: err.message });
    } finally {
      setBusy(false);
      load();
    }
  }

  if (loadError) return <div className="card"><p className="error-note"><b>Something went wrong.</b> {loadError}</p></div>;
  if (documents === null) return <p className="helper">Loading…</p>;

  return (
    <>
      <div className="heading">
        <div>
          <h1>My Reviewers</h1>
          <p>Your uploaded study materials, organized in one place.</p>
        </div>
        <button className="btn primary" onClick={() => setDialog({ kind: "upload" })}>
          <Icon name="plus" />
          Upload PDF
        </button>
      </div>

      <div className="card">
        <div className="filters">
          <div className="input-wrap">
            <Icon name="search" />
            <input
              ref={searchRef}
              className="field"
              placeholder="Search reviewers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search reviewers"
            />
          </div>
          <select className="select" aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="ready">Ready</option>
            <option value="processing">Processing</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        {list.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Size</th>
                  <th>Uploaded</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <div className="file-cell">
                        <div className="file-icon"><Icon name="file" /></div>
                        <div>
                          <b>{d.filename}</b>
                          <span>{d.pageCount ? `${d.pageCount} pages` : "Page count unavailable"}</span>
                        </div>
                      </div>
                    </td>
                    <td>{formatSize(d.sizeBytes)}</td>
                    <td>{formatDate(d.createdAt)}</td>
                    <td>
                      <StatusBadge status={d.status} />
                    </td>
                    <td>
                      <div className="table-actions">
                        {d.status === "ready" ? (
                          <Link className="btn secondary small-btn" to={`/chat?doc=${d.id}`}>
                            <Icon name="chat" />
                            Study
                          </Link>
                        ) : d.status === "failed" ? (
                          <button className="btn secondary small-btn" disabled={busy} onClick={() => retry(d.id)}>
                            <Icon name="retry" />
                            Retry
                          </button>
                        ) : (
                          <span className="helper">Please wait</span>
                        )}
                        <button
                          className="icon-button"
                          aria-label={`Delete ${d.filename}`}
                          onClick={() => setDialog({ kind: "delete", doc: d })}
                        >
                          <Icon name="trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty">
            <img src="/assets/mascots/13_empty_library.webp" alt="" loading="lazy" />
            <h3>{search || filter !== "all" ? "No matching reviewers" : "Your library is empty"}</h3>
            <p>
              {search || filter !== "all"
                ? "Try a different search or filter."
                : "Upload a typed PDF and make it your personal study material."}
            </p>
            {search || filter !== "all" ? (
              <button className="btn secondary" onClick={() => { setSearch(""); setFilter("all"); }}>
                Clear filters
              </button>
            ) : (
              <button className="btn primary" onClick={() => setDialog({ kind: "upload" })}>
                <Icon name="plus" />
                Upload PDF
              </button>
            )}
          </div>
        )}
      </div>

      <div className="usage-note">
        <Icon name="info" />
        Only typed PDFs are supported. Scanned pages or images can't be read.
      </div>

      {dialog ? (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && !busy && setDialog(null)}>
          <section className="dialog" role="dialog" aria-modal="true">
            {dialog.kind === "upload" ? (
              <>
                <div className="dialog-head">
                  <div>
                    <h2>Upload a reviewer</h2>
                    <p>Add a typed PDF to your study library.</p>
                  </div>
                  <button className="icon-button" aria-label="Close dialog" onClick={() => setDialog(null)} disabled={busy}>
                    <Icon name="x" />
                  </button>
                </div>

                <div
                  className="upload-box"
                  role="button"
                  tabIndex={0}
                  onClick={() => inputRef.current?.click()}
                  onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    pickFile(e.dataTransfer.files[0]);
                  }}
                >
                  <img src="/assets/mascots/02_upload_pdf.webp" alt="" />
                  <h3>Drag and drop your PDF</h3>
                  <p>PDF files only · Up to {MAX_MB} MB</p>
                  <span className="btn secondary">
                    <Icon name="folder" />
                    Choose file
                  </span>
                </div>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  hidden
                  onChange={(e) => pickFile(e.target.files?.[0])}
                />

                {fileError ? (
                  <div className="error-note"><b>Unsupported file.</b> {fileError}</div>
                ) : file ? (
                  <div className="success-note">
                    <Icon name="file" /> {file.name} · {formatSize(file.size)}
                  </div>
                ) : null}

                <div className="warning-note">
                  Don't upload personal or confidential material.
                </div>

                <div className="dialog-footer">
                  <button className="btn secondary" onClick={() => setDialog(null)} disabled={busy}>Cancel</button>
                  <button className="btn primary" onClick={upload} disabled={!file || busy}>
                    <Icon name="upload" />
                    {busy ? "Pinoproseso…" : "Upload reviewer"}
                  </button>
                </div>
              </>
            ) : dialog.kind === "delete" ? (
              <>
                <div className="dialog-head">
                  <div>
                    <h2>Remove reviewer?</h2>
                    <p>The file, its chunks, and its related chat will be deleted. This cannot be undone.</p>
                  </div>
                </div>
                <p className="helper">{dialog.doc.filename}</p>
                <div className="dialog-footer">
                  <button className="btn secondary" onClick={() => setDialog(null)} disabled={busy}>Cancel</button>
                  <button className="btn danger" onClick={() => remove(dialog.doc)} disabled={busy}>
                    <Icon name="trash" />
                    Remove reviewer
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="dialog-head">
                  <div>
                    <h2>{dialog.title}</h2>
                    <p>{dialog.text}</p>
                  </div>
                </div>
                <div className="dialog-footer">
                  <button className="btn primary" onClick={() => setDialog(null)}>Got it</button>
                </div>
              </>
            )}
          </section>
        </div>
      ) : null}
    </>
  );
}
