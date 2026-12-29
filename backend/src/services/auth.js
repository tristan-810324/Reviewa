// Login: password hash (scrypt) at signed session token (HMAC).
// Walang database dito; ang routes ang tumatawag sa database.
import { createHmac, randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { config } from "../config.js";

const scrypt = promisify(scryptCb);

export const SESSION_COOKIE = "reviewa_session";
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

// Ginagawang hash ang password. Ang sine-save ay "scrypt$salt$key".
export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

// Tinitingnan kung tama ang password laban sa naka-save na hash.
export async function verifyPassword(password, stored) {
  const [alg, saltB64, keyB64] = String(stored).split("$");
  if (alg !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const actual = await scrypt(password, Buffer.from(saltB64, "base64"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function secret() {
  if (!config.sessionSecret) {
    throw new Error("SESSION_SECRET is missing. Add SESSION_SECRET to your .env file.");
  }
  return config.sessionSecret;
}

function sign(payload) {
  return createHmac("sha256", secret()).update(payload).digest("hex");
}

// Format ng token: userId.expiryMs.signature
export function createSessionToken(userId) {
  const exp = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  const payload = `${userId}.${exp}`;
  return `${payload}.${sign(payload)}`;
}

// Ibinabalik ang user id kung valid ang token, o null kung hindi.
export function readSessionUserId(token) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expRaw, sig] = parts;
  const expected = sign(`${userId}.${expRaw}`);
  if (sig.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (Number(expRaw) < Date.now()) return null;
  return userId;
}

export function newId() {
  return randomUUID();
}
