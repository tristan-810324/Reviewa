// Paghahanap ng pinakamalapit na chunks sa tanong gamit ang BM25 (keyword search).
// Walang AI o embeddings dito; simpleng pagbilang ng salita.

// Mga salitang hindi nakakatulong sa paghahanap (English at Tagalog).
const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "of", "to", "in", "on", "at", "by", "for", "with",
  "is", "are", "was", "were", "be", "it", "this", "that", "these", "those", "as",
  "what", "which", "who", "how", "why", "when", "where", "do", "does", "did", "can",
  "ang", "ang", "ng", "mga", "sa", "na", "ay", "at", "o", "si", "ni", "ano", "ito",
  "iyon", "yung", "ung", "paano", "bakit", "saan", "kung", "may", "ba", "po", "ko",
  "mo", "siya", "ito", "kay", "para", "daw", "raw", "rin", "din", "lang", "lamang",
]);

// Pinakasimpleng stemming: plural at -ing, para magtugma ang "tables" at "table".
function stem(token) {
  if (token.length > 4 && token.endsWith("ing")) return token.slice(0, -3);
  if (token.length > 3 && token.endsWith("s") && !token.endsWith("ss")) {
    return token.slice(0, -1);
  }
  return token;
}

// Ginagawang listahan ng salita ang text: maliit ang letra, walang accent, walang bantas.
export function tokenize(text) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t))
    .map(stem);
}

// chunks: [{id, page, content}]
// Ibinabalik ang {found, hits}. Ang found ay true lang kung sapat ang tumamang keyword.
export function retrieve(question, chunks, options = {}) {
  const { topK = 4, minCoverage = 0.6, k1 = 1.2, b = 0.75 } = options;

  const queryTerms = [...new Set(tokenize(question))];
  if (queryTerms.length === 0 || chunks.length === 0) {
    return { found: false, hits: [] };
  }

  const docs = chunks.map((c) => tokenize(c.content));
  const totalLength = docs.reduce((sum, d) => sum + d.length, 0);
  const avgLength = totalLength / docs.length || 1;

  // Ilang chunk ang may bawat term (document frequency).
  const df = new Map();
  for (const term of queryTerms) {
    let count = 0;
    for (const doc of docs) if (doc.includes(term)) count += 1;
    df.set(term, count);
  }

  const N = chunks.length;
  const scored = [];

  docs.forEach((doc, i) => {
    let score = 0;
    let matched = 0;
    for (const term of queryTerms) {
      const tf = doc.reduce((n, t) => (t === term ? n + 1 : n), 0);
      if (tf === 0) continue;
      matched += 1;
      const n = df.get(term) ?? 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      const norm = (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (doc.length / avgLength)));
      score += idf * norm;
    }
    if (matched > 0) {
      scored.push({ ...chunks[i], score, matched });
    }
  });

  scored.sort((a, b2) => b2.score - a.score || a.page - b2.page);
  const top = scored[0];

  // Ituring na "nasa file" lang kung ang top chunk ay may sapat na keyword ng tanong.
  // Ang absolute score ay hindi maaasahan dahil nagbabago ito sa laki ng file.
  const needed = Math.max(1, Math.ceil(queryTerms.length * minCoverage));
  const found = Boolean(top) && top.matched >= needed;

  const hits = found
    ? scored.slice(0, topK).map(({ matched: _matched, ...rest }) => rest)
    : [];
  return { found, hits };
}
