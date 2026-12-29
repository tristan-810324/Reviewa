// Mga route ng auth: sign up, email verification (OTP), login, forgot password (OTP), logout, at kung sino ang naka-login.
// Tingnan ang docs/AUTH-FLOW.md para sa buong flow.
import { Router } from "express";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, createSessionToken } from "../services/auth.js";
import {
  logIn,
  requestPasswordReset,
  resendVerificationCode,
  resetPassword,
  signInWithGoogle,
  signUp,
  verifyEmail,
  verifyResetCode,
} from "../services/accounts.js";
import { isGoogleConfigured, profileFromCode } from "../services/google.js";
import { config } from "../config.js";
import { fail } from "../lib/http.js";
import { requireUser } from "../middleware/guards.js";

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_RE = /^\d{6}$/;

function setSessionCookie(res, userId) {
  res.cookie(SESSION_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: config.isProduction,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS * 1000,
  });
}

function readEmail(body) {
  return String(body.email ?? "").trim().toLowerCase();
}

function readCode(body) {
  return String(body.code ?? "").trim();
}

// Phase 1: gumawa ng account, at magpadala ng OTP. Walang login hangga't hindi verified.
router.post("/auth/signup", async (req, res, next) => {
  try {
    const body = req.body;
    if (!body || typeof body !== "object") return fail(res, "Invalid request.");

    const email = readEmail(body);
    const password = String(body.password ?? "");
    const name = String(body.name ?? "").trim();

    if (!EMAIL_RE.test(email)) return fail(res, "Enter a valid email address.");
    if (password.length < 8) return fail(res, "Password must be at least 8 characters.");
    if (name.length < 1 || name.length > 60) return fail(res, "Enter a name (1 to 60 characters).");
    // Plano: 18 pataas lang ang puwedeng gumamit.
    if (body.ageConfirmed !== true) {
      return fail(res, "You must confirm you are 18 or older.", 403);
    }

    const result = await signUp({ email, password, name });
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
});

// Phase 2: i-verify ang OTP ng email. Kapag tama, naka-login na ang user.
router.post("/auth/verify-email", async (req, res, next) => {
  try {
    const body = req.body;
    if (!body || typeof body !== "object") return fail(res, "Invalid request.");

    const email = readEmail(body);
    const code = readCode(body);
    if (!EMAIL_RE.test(email)) return fail(res, "Enter a valid email address.");
    if (!CODE_RE.test(code)) return fail(res, "Enter the 6-digit code from your email.");

    const user = await verifyEmail({ email, code });
    setSessionCookie(res, user.id);
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
});

// Phase 2: magpadala ulit ng verification code.
router.post("/auth/resend-code", async (req, res, next) => {
  try {
    const body = req.body;
    if (!body || typeof body !== "object") return fail(res, "Invalid request.");

    const email = readEmail(body);
    if (!EMAIL_RE.test(email)) return fail(res, "Enter a valid email address.");

    await resendVerificationCode(email);
    return res.json({ ok: true, message: "If that account needs verification, we sent a new code." });
  } catch (err) {
    return next(err);
  }
});

// Phase 3: mag-login. Mali ang email/password, o hindi pa verified, ay may friendly na error.
router.post("/auth/login", async (req, res, next) => {
  try {
    const body = req.body;
    if (!body || typeof body !== "object") return fail(res, "Invalid request.");

    const email = readEmail(body);
    const password = String(body.password ?? "");

    const user = await logIn({ email, password });
    setSessionCookie(res, user.id);
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
});

// Phase 4: humingi ng reset code. Laging pareho ang sagot.
router.post("/auth/forgot-password", async (req, res, next) => {
  try {
    const body = req.body;
    if (!body || typeof body !== "object") return fail(res, "Invalid request.");

    const email = readEmail(body);
    if (!EMAIL_RE.test(email)) return fail(res, "Enter a valid email address.");

    await requestPasswordReset(email);
    return res.json({ ok: true, message: "If an account exists for that email, we sent a code." });
  } catch (err) {
    return next(err);
  }
});

// Phase 4: tingnan ang reset code bago ipakita ang field ng bagong password.
router.post("/auth/verify-reset-code", async (req, res, next) => {
  try {
    const body = req.body;
    if (!body || typeof body !== "object") return fail(res, "Invalid request.");

    const email = readEmail(body);
    const code = readCode(body);
    if (!EMAIL_RE.test(email)) return fail(res, "Enter a valid email address.");
    if (!CODE_RE.test(code)) return fail(res, "Enter the 6-digit code from your email.");

    await verifyResetCode({ email, code });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

// Phase 4: palitan ang password gamit ang reset code.
router.post("/auth/reset-password", async (req, res, next) => {
  try {
    const body = req.body;
    if (!body || typeof body !== "object") return fail(res, "Invalid request.");

    const email = readEmail(body);
    const code = readCode(body);
    const password = String(body.password ?? "");
    if (!EMAIL_RE.test(email)) return fail(res, "Enter a valid email address.");
    if (!CODE_RE.test(code)) return fail(res, "Enter the 6-digit code from your email.");
    if (password.length < 8) return fail(res, "Password must be at least 8 characters.");

    await resetPassword({ email, code, password });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

// Phase 5: mag-logout.
router.post("/auth/logout", (req, res) => {
  res.cookie(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res.json({ ok: true });
});

// Phase 5: kung sino ang naka-login.
router.get("/auth/me", requireUser, (req, res) => {
  return res.json({ user: req.user });
});

// Google sign-in: ang frontend ang kumukuha ng authorization code sa popup ng Google,
// at dito ito pinapalitan ng profile. Kapag tama, naka-login na ang user (cookie ng session).
router.post("/auth/google", async (req, res, next) => {
  try {
    if (!isGoogleConfigured()) return fail(res, "Google sign-in is not set up yet.", 503);
    const body = req.body;
    if (!body || typeof body !== "object") return fail(res, "Invalid request.");

    const code = String(body.code ?? "").trim();
    if (!code) return fail(res, "Google sign-in could not be verified. Please try again.");

    const profile = await profileFromCode(code);
    const user = await signInWithGoogle({ profile, ageConfirmed: body.ageConfirmed === true });
    setSessionCookie(res, user.id);
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
});

export default router;
