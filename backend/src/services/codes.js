// OTP (6-digit na code) para sa email verification at password reset.
// Naka-hash ang code sa database. Ang mga function na walang SQL (generate, hash, compare)
// ay nasa itaas para ma-test nang walang database.
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { config } from "../config.js";
import { query } from "../db/pool.js";
import { AppError } from "../lib/errors.js";
import { sendOtpEmail } from "./mailer.js";

export const CODE_TTL_MS = 10 * 60 * 1000;
export const MAX_ATTEMPTS = 5;
export const RESEND_COOLDOWN_MS = 60 * 1000;

const WRONG_CODE = "That code is incorrect. Check your email and try again.";
const TOO_MANY = "Too many wrong attempts. Request a new code.";

// Random na 6-digit na code, may leading zero kung kailangan (halimbawa: "042917").
export function generateCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

// HMAC ng code, kasama ang purpose at user id, para hindi magamit ang code sa ibang user o purpose.
export function hashCode({ userId, purpose, code }) {
  if (!config.sessionSecret) {
    throw new Error("SESSION_SECRET is missing. Add SESSION_SECRET to your .env file.");
  }
  return createHmac("sha256", config.sessionSecret)
    .update(`${purpose}:${userId}:${code}`)
    .digest("hex");
}

// Paghahambing na hindi naaapektuhan ng oras ng pag-check (timing-safe).
export function codesMatch(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

// Gumawa ng bagong OTP, papalitan ang luma, at ipapadala sa email.
// respectCooldown: kung true, may 429 kung kakagawa lang ng code sa nakaraang 60 segundo.
export async function issueCode({ userId, email, purpose, respectCooldown = false }) {
  if (respectCooldown) {
    const [last] = await query(
      "select created_at from email_codes where user_id = $1 and purpose = $2 order by created_at desc limit 1",
      [userId, purpose],
    );
    if (last && Date.now() - new Date(last.created_at).getTime() < RESEND_COOLDOWN_MS) {
      throw new AppError(429, "Please wait a minute before requesting another code.");
    }
  }

  const code = generateCode();
  await query("delete from email_codes where user_id = $1 and purpose = $2", [userId, purpose]);
  await query(
    "insert into email_codes (user_id, purpose, code_hash, expires_at) values ($1, $2, $3, $4)",
    [userId, purpose, hashCode({ userId, purpose, code }), new Date(Date.now() + CODE_TTL_MS)],
  );
  await sendOtpEmail({ to: email, code, purpose });
}

// Tinitingnan kung tama ang code. Hindi ito umuubos ng code, kaya puwedeng gamitin ulit
// (halimbawa: sa pag-check bago ang password reset).
// Kapag mali, dinadagdagan ang bilang ng subok; kapag sobra, binubura ang code.
export async function checkCode({ userId, purpose, code }) {
  const [row] = await query(
    "select * from email_codes where user_id = $1 and purpose = $2 order by created_at desc limit 1",
    [userId, purpose],
  );
  if (!row) throw new AppError(400, "That code is no longer valid. Request a new one.");

  if (new Date(row.expires_at).getTime() < Date.now()) {
    await query("delete from email_codes where id = $1", [row.id]);
    throw new AppError(400, "That code has expired. Request a new one.");
  }
  if (row.attempts >= MAX_ATTEMPTS) {
    await query("delete from email_codes where id = $1", [row.id]);
    throw new AppError(429, TOO_MANY);
  }

  const expected = hashCode({ userId, purpose, code });
  if (!codesMatch(expected, row.code_hash)) {
    const [updated] = await query(
      "update email_codes set attempts = attempts + 1 where id = $1 returning attempts",
      [row.id],
    );
    if (updated.attempts >= MAX_ATTEMPTS) {
      await query("delete from email_codes where id = $1", [row.id]);
      throw new AppError(429, TOO_MANY);
    }
    throw new AppError(400, WRONG_CODE);
  }
}

// Binubura ang lahat ng OTP ng user. Kung walang purpose, lahat ng uri.
export async function deleteCodes(userId, purpose = null) {
  if (purpose) {
    await query("delete from email_codes where user_id = $1 and purpose = $2", [userId, purpose]);
  } else {
    await query("delete from email_codes where user_id = $1", [userId]);
  }
}
