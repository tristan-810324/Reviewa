// Mga helper sa pagpapakita ng laki ng file at petsa.

export function formatSize(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// Maikling petsa na walang taon, halimbawa: "Dec 29".
export function formatShortDate(iso) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// Mas malinis na pangalan ng file: walang ".pdf", at space ang kapalit ng "_".
export function displayName(filename) {
  return filename.replace(/\.pdf$/i, "").replace(/_/g, " ");
}

// Pangalan para sa pagbati: unang salita lang, walang numero sa dulo, at malaki ang unang letra.
// Halimbawa: "tristan81" ay magiging "Tristan". Sa display lang ito; hindi nababago ang naka-save na pangalan.
export function greetingName(name) {
  const first = name.trim().split(/\s+/)[0];
  const clean = first.replace(/[\d._-]+$/, "") || first;
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}
