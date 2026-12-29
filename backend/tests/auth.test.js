// Mga test ng password hash at session token. Walang database dito.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { config } from "../src/config.js";
import {
  createSessionToken,
  hashPassword,
  readSessionUserId,
  verifyPassword,
} from "../src/services/auth.js";

config.sessionSecret = "test-secret";
const USER_ID = "11111111-2222-3333-4444-555555555555";

test("a password verifies against its own hash", async () => {
  const stored = await hashPassword("correct horse");
  assert.ok(stored.startsWith("scrypt$"));
  assert.equal(await verifyPassword("correct horse", stored), true);
});

test("a wrong password does not verify", async () => {
  const stored = await hashPassword("correct horse");
  assert.equal(await verifyPassword("wrong", stored), false);
});

test("a value that is not a scrypt hash never verifies", async () => {
  assert.equal(await verifyPassword("x", "plain-text"), false);
  assert.equal(await verifyPassword("x", null), false);
});

test("a session token gives back the same user id", () => {
  const token = createSessionToken(USER_ID);
  assert.equal(readSessionUserId(token), USER_ID);
});

test("a token with a changed character is rejected", () => {
  const token = createSessionToken(USER_ID);
  const tampered = token.slice(0, -1) + (token.endsWith("0") ? "1" : "0");
  assert.equal(readSessionUserId(tampered), null);
});

test("a token whose expiry has passed is rejected", () => {
  const payload = `${USER_ID}.${Date.now() - 1000}`;
  const sig = createHmac("sha256", config.sessionSecret).update(payload).digest("hex");
  assert.equal(readSessionUserId(`${payload}.${sig}`), null);
});

test("garbage input is rejected", () => {
  assert.equal(readSessionUserId(undefined), null);
  assert.equal(readSessionUserId("a.b"), null);
});
