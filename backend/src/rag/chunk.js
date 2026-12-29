// Paghahati ng text ng bawat page sa chunks. Bawat chunk ay may page number,
// kaya may page reference ang sagot.

const DEFAULT_SIZE = 700;
const DEFAULT_OVERLAP = 100;

// Nililinis ang text: inaalis ang null character at sobrang espasyo.
export function normalizeText(input) {
  return input
    .replace(/\u0000/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// pages: [{page, text}] -> [{page, index, content}]
export function chunkPages(pages, size = DEFAULT_SIZE, overlap = DEFAULT_OVERLAP) {
  const out = [];

  for (const { page, text } of pages) {
    const clean = normalizeText(text);
    if (!clean) continue;

    let start = 0;
    let index = 0;
    while (start < clean.length) {
      let end = Math.min(clean.length, start + size);
      if (end < clean.length) {
        // Putulin sa huling espasyo para hindi maputol ang salita.
        const cut = clean.lastIndexOf(" ", end);
        if (cut > start + size / 2) end = cut;
      }

      const content = clean.slice(start, end).trim();
      if (content) out.push({ page, index, content });
      index += 1;

      if (end >= clean.length) break;
      // Umuusad palagi; hindi kailanman bumabalik ang start.
      start = Math.max(end - overlap, start + 1);
    }
  }

  return out;
}
