// Mga test ng pagbuo ng sagot, gamit ang pekeng Gemini para hindi tumawag sa internet.
import { test } from "node:test";
import assert from "node:assert/strict";
import { answerQuestion } from "../src/rag/answer.js";
import { NOT_FOUND_MESSAGE } from "../src/integrations/gemini.js";

const hitOn = (page) => ({ id: `c${page}`, page, content: `Passage on page ${page}.`, score: 1 });

test("no hits gives the not-found message and no sources", async () => {
  const result = await answerQuestion("anything", []);
  assert.equal(result.found, false);
  assert.equal(result.mode, "none");
  assert.equal(result.answer, NOT_FOUND_MESSAGE);
});

test("AI off gives excerpts for the first two different pages", async () => {
  const fakeAi = { geminiConfigured: () => false, geminiJSON: async () => ({}) };
  const result = await answerQuestion("q", [hitOn(3), hitOn(3), hitOn(5)], fakeAi);
  assert.equal(result.mode, "excerpt");
  assert.equal(result.found, true);
  assert.deepEqual(result.sources.map((s) => s.page), [3, 5]);
});

test("AI answer citing a page that was not retrieved is rejected", async () => {
  const fakeAi = {
    geminiConfigured: () => true,
    geminiJSON: async () => ({ found: true, answer: "x", pages: [99] }),
  };
  const result = await answerQuestion("q", [hitOn(3)], fakeAi);
  assert.equal(result.found, false);
  assert.equal(result.answer, NOT_FOUND_MESSAGE);
});

test("AI answer citing a retrieved page is accepted with that source", async () => {
  const fakeAi = {
    geminiConfigured: () => true,
    geminiJSON: async () => ({ found: true, answer: "  Sagot.  ", pages: [3] }),
  };
  const result = await answerQuestion("q", [hitOn(3), hitOn(5)], fakeAi);
  assert.equal(result.found, true);
  assert.equal(result.mode, "ai");
  assert.equal(result.answer, "Sagot.");
  assert.deepEqual(result.sources.map((s) => s.page), [3]);
});
