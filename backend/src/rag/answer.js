// Bumubuo ng sagot mula sa mga chunk na nahanap.
// Kapag naka-on ang AI, Gemini ang sumasagot. Kapag wala, ipinapakita lang ang
// pinakamalapit na bahagi ng file (hindi gawang sagot).
import * as gemini from "../integrations/gemini.js";

const EXCERPT_LENGTH = 320;

function excerptOf(text) {
  return text.length <= EXCERPT_LENGTH ? text : text.slice(0, EXCERPT_LENGTH).trimEnd() + "…";
}

// Tinatanggal ang paulit-ulit na page; hanggang sa limit lang.
function uniqueSources(hits, limit) {
  const seen = new Set();
  const out = [];
  for (const hit of hits) {
    if (seen.has(hit.page)) continue;
    seen.add(hit.page);
    out.push({ page: hit.page, excerpt: excerptOf(hit.content) });
    if (out.length >= limit) break;
  }
  return out;
}

function excerptAnswer(hits) {
  const sources = uniqueSources(hits, 2);
  const pages = sources.map((s) => s.page).join(", ");
  return {
    found: true,
    mode: "excerpt",
    answer:
      `AI is off (no GEMINI_API_KEY). This is the closest part of your reviewer ` +
      `(page ${pages}). Read it and check the page:`,
    sources,
  };
}

function buildPrompt(question, hits) {
  const passages = hits.map((h) => `[Page ${h.page}]\n${h.content}`).join("\n\n");

  return [
    "You are a study assistant. Answer the student's question using ONLY the passages below.",
    "Rules:",
    '- If the passages do not contain the answer, set "found" to false.',
    "- Do not use outside knowledge. Do not invent facts or page numbers.",
    "- Reply in the same language mix as the question (Filipino/Taglish or English).",
    '- "pages" must list only page numbers that appear in the passages and support the answer.',
    "",
    'Return JSON with this shape:',
    '{"found": boolean, "answer": string, "pages": number[]}',
    "",
    "Passages:",
    passages,
    "",
    `Question: ${question}`,
  ].join("\n");
}

// deps ay para sa test: pinapalitan ang Gemini ng pekeng function.
export async function answerQuestion(question, hits, deps = gemini) {
  if (hits.length === 0) {
    return { found: false, answer: gemini.NOT_FOUND_MESSAGE, sources: [], mode: "none" };
  }

  if (!deps.geminiConfigured()) {
    return excerptAnswer(hits);
  }

  const raw = await deps.geminiJSON(buildPrompt(question, hits));

  const retrievedPages = new Set(hits.map((h) => h.page));
  const pages = Array.isArray(raw?.pages)
    ? raw.pages.filter((p) => typeof p === "number" && retrievedPages.has(p))
    : [];

  if (raw?.found !== true || typeof raw?.answer !== "string" || pages.length === 0) {
    return { found: false, answer: gemini.NOT_FOUND_MESSAGE, sources: [], mode: "none" };
  }

  const sources = uniqueSources(
    hits.filter((h) => pages.includes(h.page)),
    3,
  );

  return { found: true, answer: raw.answer.trim(), sources, mode: "ai" };
}
