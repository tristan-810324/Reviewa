// Mga test ng OTP: format ng code, hash, at paghahambing. Walang database dito.
import { test } from "node:test";
import assert from "node:assert/strict";
import { config } from "../src/config.js";
import { codesMatch, generateCode, hashCode } from "../src/services/codes.js";

config.sessionSecret = "test-secret";
const USER_ID = "11111111-2222-3333-4444-555555555555";

test("generated codes are always six digits", () => {
  for (let i = 0; i < 200; i++) {
    assert.match(generateCode(), /^\d{6}$/);
  }
});

test("the same code hashes to the same value for the same user and purpose", () => {
  const a = hashCode({ userId: USER_ID, purpose: "verify", code: "123456" });
  const b = hashCode({ userId: USER_ID, purpose: "verify", code: "123456" });
  assert.equal(codesMatch(a, b), true);
});

test("a code does not work for another purpose or another user", () => {
  const verify = hashCode({ userId: USER_ID, purpose: "verify", code: "123456" });
  const reset = hashCode({ userId: USER_ID, purpose: "reset", code: "123456" });
  const otherUser = hashCode({ userId: "99999999-2222-3333-4444-555555555555", purpose: "verify", code: "123456" });
  assert.equal(codesMatch(verify, reset), false);
  assert.equal(codesMatch(verify, otherUser), false);
});

test("a wrong code does not match", () => {
  const right = hashCode({ userId: USER_ID, purpose: "verify", code: "123456" });
  const wrong = hashCode({ userId: USER_ID, purpose: "verify", code: "654321" });
  assert.equal(codesMatch(right, wrong), false);
});

test("values of different length never match", () => {
  assert.equal(codesMatch("abc", "abcd"), false);
});
