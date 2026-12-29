// Maliit na badge na nagpapakita ng status ng file: Ready, Processing, o Failed.
const LABELS = {
  ready: "Ready",
  processing: "Processing",
  failed: "Failed",
};

export function StatusBadge({ status }) {
  return <span className={`status ${status}`}>{LABELS[status] ?? status}</span>;
}
