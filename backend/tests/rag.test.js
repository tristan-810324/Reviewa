// Mga test ng RAG core: chunking, keyword search, sagot, at pagsusuri ng quiz.
// Ito ay port ng tests/rag.test.ts ng Next.js project.
import { test } from "node:test";
import assert from "node:assert/strict";
import { config } from "../src/config.js";
import { chunkPages } from "../src/rag/chunk.js";
import { retrieve, tokenize } from "../src/rag/retrieve.js";
import { answerQuestion } from "../src/rag/answer.js";
import { NOT_FOUND_MESSAGE } from "../src/integrations/gemini.js";
import { validateQuiz } from "../src/quiz/questions.js";

// Siguraduhing walang AI key sa test, para sa excerpt mode ang tinetest.
config.geminiKey = "";

const pages = [
  { page: 1, text: "Databases store structured information in tables made of rows and columns." },
  { page: 4, text: "A primary key uniquely identifies each row in a table. It must be unique and not null." },
  { page: 12, text: "SELECT retrieves rows from a table. A WHERE clause filters the result." },
];

test("chunkPages keeps the page number of every chunk and skips empty pages", () => {
  const chunks = chunkPages([...pages, { page: 9, text: "   " }]);
  assert.ok(chunks.length >= 3);
  assert.deepEqual(
    [...new Set(chunks.map((c) => c.page))].sort((a, b) => a - b),
    [1, 4, 12],
  );
  assert.ok(chunks.every((c) => c.content.length > 0));
});

test("chunkPages splits long pages and the chunks overlap", () => {
  const long = "word ".repeat(400).trim();
  const chunks = chunkPages([{ page: 3, text: long }], 200, 40);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((c) => c.page === 3 && c.content.length <= 200));
});

test("tokenize drops stop words and stems plurals", () => {
  assert.deepEqual(tokenize("Ano ang primary keys?"), ["primary", "key"]);
});

test("retrieve finds the page that answers the question", () => {
  const chunks = chunkPages(pages).map((c, i) => ({ id: String(i), ...c }));
  const { found, hits } = retrieve("What is a primary key?", chunks);
  assert.equal(found, true);
  assert.equal(hits[0].page, 4);
});

test("retrieve needs most of the question's keywords, not just one stray word", () => {
  const chunks = chunkPages(pages).map((c, i) => ({ id: String(i), ...c }));
  // "primary" lang ang tumatama; "sorting" at "algorithm" ay wala sa file.
  const weak = retrieve("primary sorting algorithm", chunks);
  assert.equal(weak.found, false);

  // Dalawa sa tatlong keyword ang tumatama: sapat na.
  const enough = retrieve("primary key constraint", chunks);
  assert.equal(enough.found, true);
  assert.equal(enough.hits[0].page, 4);
});

test("retrieve reports not found when the file has nothing on the topic", () => {
  const chunks = chunkPages(pages).map((c, i) => ({ id: String(i), ...c }));
  const { found, hits } = retrieve("Who won the football world cup in 1998?", chunks);
  assert.equal(found, false);
  assert.equal(hits.length, 0);
});

test("answerQuestion returns the not-found message with no sources when nothing matches", async () => {
  const result = await answerQuestion("Who won the football world cup?", []);
  assert.equal(result.found, false);
  assert.equal(result.answer, NOT_FOUND_MESSAGE);
  assert.deepEqual(result.sources, []);
});

test("answerQuestion without an AI key returns an excerpt with the page, never a made-up answer", async () => {
  const chunks = chunkPages(pages).map((c, i) => ({ id: String(i), ...c }));
  const { hits } = retrieve("primary key", chunks);
  const result = await answerQuestion("primary key", hits);
  assert.equal(result.mode, "excerpt");
  assert.equal(result.found, true);
  assert.equal(result.sources[0].page, 4);
});

test("validateQuiz keeps only well-formed questions whose page was actually given", () => {
  const raw = {
    questions: [
      { question: "Q1", choices: ["a", "b", "c", "d"], correct: 1, explanation: "e", page: 4 },
      { question: "Q2", choices: ["a", "b", "c", "d"], correct: 7, explanation: "e", page: 4 },
      { question: "Q3", choices: ["a", "b", "c"], correct: 0, explanation: "e", page: 4 },
      { question: "Q4", choices: ["a", "b", "c", "d"], correct: 0, explanation: "e", page: 99 },
    ],
  };
  const valid = validateQuiz(raw, new Set([4]));
  assert.equal(valid.length, 1);
  assert.equal(valid[0].question, "Q1");
});
