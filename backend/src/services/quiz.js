// Lohika ng quiz: gumawa mula sa file ng user, tanggapin ang sagot, at i-save ang score.
import { geminiJSON } from "../integrations/gemini.js";
import { query } from "../db/pool.js";
import { toAttempt } from "../db/mappers.js";
import { AppError } from "../lib/errors.js";
import { buildQuizPrompt, sampleChunks, validateQuiz } from "../quiz/questions.js";

// Gumagawa ng quiz mula sa file ng user. Ibinabalik ang mga tanong NANG WALANG tamang sagot.
export async function createQuiz(userId, documentId, count) {
  const [doc] = await query("select * from documents where id = $1 and user_id = $2", [documentId, userId]);
  if (!doc) throw new AppError(404, "Reviewer not found.");
  if (doc.status !== "ready") throw new AppError(409, "This reviewer isn't ready yet.");

  const rows = await query(
    `select id, page, chunk_index, content from chunks
     where document_id = $1 and user_id = $2 order by page, chunk_index`,
    [doc.id, userId],
  );
  const all = rows.map((c) => ({ id: c.id, page: c.page, index: c.chunk_index, content: c.content }));
  const passages = sampleChunks(all, 12);
  const allowedPages = new Set(passages.map((p) => p.page));

  let questions;
  try {
    const raw = await geminiJSON(buildQuizPrompt(passages, count));
    questions = validateQuiz(raw, allowedPages);
  } catch (err) {
    console.error("Quiz generation failed:", err);
    throw new AppError(502, "Can't reach the AI right now. Please try again later.");
  }

  if (questions.length < count) {
    throw new AppError(502, "Couldn't create enough questions from the file. Please try again.");
  }

  const picked = questions.slice(0, count);
  const documentName = doc.filename.replace(/\.pdf$/i, "");
  const [quiz] = await query(
    `insert into quizzes (user_id, document_id, document_name, questions)
     values ($1, $2, $3, $4) returning *`,
    [userId, doc.id, documentName, JSON.stringify(picked)],
  );

  // Walang tamang sagot sa ibinabalik sa browser; sa server lang ito ico-check.
  const publicQuestions = picked.map(({ question, choices, page }) => ({ question, choices, page }));
  return { quizId: quiz.id, documentName, questions: publicQuestions };
}

// Tinatanggap ang sagot ng user, saka ibinabalik ang score at ang tamang sagot.
export async function submitQuiz(userId, quizId, answersInput) {
  const [quiz] = await query("select * from quizzes where id = $1 and user_id = $2", [quizId, userId]);
  if (!quiz) throw new AppError(404, "Quiz not found.");

  const questions = quiz.questions;
  const answers = Array.isArray(answersInput) ? answersInput : null;
  const valid =
    answers !== null &&
    answers.length === questions.length &&
    answers.every((a) => Number.isInteger(a) && a >= 0 && a <= 3);
  if (!valid) throw new AppError(400, "Please answer every question.");

  const correct = questions.reduce((n, q, i) => n + (answers[i] === q.correct ? 1 : 0), 0);
  const total = questions.length;
  const score = Math.round((correct / total) * 100);

  const [row] = await query(
    `insert into attempts (user_id, quiz_id, document_name, answers, correct, total, score)
     values ($1, $2, $3, $4, $5, $6, $7) returning *`,
    [userId, quiz.id, quiz.document_name, JSON.stringify(answers), correct, total, score],
  );

  const review = questions.map((q, i) => ({
    question: q.question,
    choices: q.choices,
    page: q.page,
    correct: q.correct,
    picked: answers[i],
    explanation: q.explanation,
  }));
  return { attempt: toAttempt(row), review };
}

// Lahat ng attempts ng user, pinakabago muna.
export async function listAttempts(userId) {
  const rows = await query("select * from attempts where user_id = $1 order by created_at desc", [userId]);
  return rows.map(toAttempt);
}
