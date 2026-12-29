// Mga test ng quiz logic: pagpili ng chunks, prompt, at pagsusuri ng sagot ng AI.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildQuizPrompt, sampleChunks, validateQuiz } from "../src/quiz/questions.js";

test("sampleChunks returns everything when there are few chunks", () => {
  const chunks = [1, 2, 3].map((n) => ({ id: String(n), page: n, content: "x" }));
  assert.equal(sampleChunks(chunks, 12).length, 3);
});

test("sampleChunks spreads picks across a long file", () => {
  const chunks = Array.from({ length: 30 }, (_, i) => ({ id: String(i), page: i + 1, content: "x" }));
  const picked = sampleChunks(chunks, 12);
  assert.equal(picked.length, 12);
  assert.equal(picked[0].page, 1);
  assert.ok(picked[11].page > 20);
});

test("buildQuizPrompt asks for the requested number of questions", () => {
  const prompt = buildQuizPrompt([{ id: "a", page: 2, content: "text" }], 5);
  assert.ok(prompt.includes("Create 5 multiple-choice"));
  assert.ok(prompt.includes("[Page 2]"));
});

test("validateQuiz drops bad items and trims good ones", () => {
  const raw = {
    questions: [
      { question: "  Q1 ", choices: [" a", "b ", "c", "d"], correct: 1, explanation: " e ", page: 4 },
      { question: "Q2", choices: ["a", "b", "c", "d"], correct: 4, explanation: "e", page: 4 },
      { question: "Q3", choices: ["a", "b", "c"], correct: 0, explanation: "e", page: 4 },
      { question: "Q4", choices: ["a", "b", "c", "d"], correct: 0, explanation: "e", page: 99 },
    ],
  };
  const valid = validateQuiz(raw, new Set([4]));
  assert.equal(valid.length, 1);
  assert.equal(valid[0].question, "Q1");
  assert.deepEqual(valid[0].choices, ["a", "b", "c", "d"]);
  assert.equal(valid[0].explanation, "e");
});

test("validateQuiz returns nothing for a malformed reply", () => {
  assert.deepEqual(validateQuiz({ nope: true }, new Set([1])), []);
  assert.deepEqual(validateQuiz(null, new Set([1])), []);
});
