// Logic ng quiz: pumipili ng chunks, gumagawa ng prompt, at sinusuri ang sagot ng AI.

// Pumipili ng pantay-pantay na chunks sa buong file para sakop ang lahat ng page.
export function sampleChunks(chunks, maxCount) {
  if (chunks.length <= maxCount) return chunks;
  const step = chunks.length / maxCount;
  const out = [];
  for (let i = 0; i < maxCount; i += 1) {
    out.push(chunks[Math.floor(i * step)]);
  }
  return out;
}

export function buildQuizPrompt(passages, count) {
  const text = passages.map((p) => `[Page ${p.page}]\n${p.content}`).join("\n\n");
  return [
    `Create ${count} multiple-choice practice questions using ONLY the passages below.`,
    "Rules:",
    "- Each question has exactly 4 choices, one correct answer, and one clear explanation.",
    '- "correct" is the zero-based index (0 to 3) of the correct choice.',
    '- "page" must be the page number of the passage the question is based on.',
    "- Do not use outside knowledge. Do not invent facts.",
    "",
    "Return JSON with this shape:",
    '{"questions": [{"question": string, "choices": [string, string, string, string], "correct": number, "explanation": string, "page": number}]}',
    "",
    "Passages:",
    text,
  ].join("\n");
}

// Itinatapon ang sirang tanong; tinitiyak na ang page ay galing talaga sa mga passages.
export function validateQuiz(raw, allowedPages) {
  const list = raw?.questions;
  if (!Array.isArray(list)) return [];

  const valid = [];
  for (const q of list) {
    if (!q || typeof q !== "object") continue;
    const choices = Array.isArray(q.choices) ? q.choices : [];
    const okChoices =
      choices.length === 4 && choices.every((c) => typeof c === "string" && c.trim().length > 0);
    const okCorrect = Number.isInteger(q.correct) && q.correct >= 0 && q.correct <= 3;
    const okPage = typeof q.page === "number" && allowedPages.has(q.page);

    if (
      typeof q.question === "string" &&
      q.question.trim().length > 0 &&
      okChoices &&
      okCorrect &&
      okPage &&
      typeof q.explanation === "string"
    ) {
      valid.push({
        question: q.question.trim(),
        choices: choices.map((c) => c.trim()),
        correct: q.correct,
        explanation: q.explanation.trim(),
        page: q.page,
      });
    }
  }
  return valid;
}
