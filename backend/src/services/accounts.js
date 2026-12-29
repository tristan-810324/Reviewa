// Mga account: sign up, verification, login, forgot password, at paghanap ng user.
// Lahat ng SQL sa users table ay nandito.
import { config } from "../config.js";
import { query } from "../db/pool.js";
import { toUser } from "../db/mappers.js";
import { AppError } from "../lib/errors.js";
import { hashPassword, newId, verifyPassword } from "./auth.js";
import { checkCode, deleteCodes, issueCode } from "./codes.js";

const WRONG_CODE = "That code is incorrect. Check your email and try again.";

// Hanapin ang user sa id. Ibinabalik ang raw row (may is_blocked), o null.
export async function findUserById(userId) {
  const [row] = await query("select * from users where id = $1", [userId]);
  return row ?? null;
}

// Hanapin ang user sa email. Ibinabalik ang raw row, o null.
async function findUserRowByEmail(email) {
  const [row] = await query("select * from users where email = $1", [email]);
  return row ?? null;
}

// Nagpapadala ng verification code, pero hindi nagrereklamo kung may cooldown pa.
// Ginagamit sa login, para hindi mag-error ang user dahil lang sa naunang code.
async function sendVerifyCodeIfDue(row) {
  try {
    await issueCode({ userId: row.id, email: row.email, purpose: "verify", respectCooldown: true });
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
  }
}

// Gumawa ng bagong account na hindi pa verified, at magpadala ng OTP sa email.
// Walang session dito: mag-login lang pagkatapos ng verification.
export async function signUp({ email, password, name }) {
  const existing = await findUserRowByEmail(email);
  if (existing) throw new AppError(409, "An account with this email already exists.");

  const role = config.adminEmails.includes(email) ? "admin" : "student";
  const passwordHash = await hashPassword(password);

  let row;
  try {
    [row] = await query(
      `insert into users (id, email, name, password_hash, role, age_confirmed, email_verified)
       values ($1, $2, $3, $4, $5, true, false) returning *`,
      [newId(), email, name, passwordHash, role],
    );
  } catch (err) {
    // 23505 = may kaparehong email na (sabay na nag-sign up).
    if (err.code === "23505") throw new AppError(409, "An account with this email already exists.");
    throw err;
  }

  await issueCode({ userId: row.id, email: row.email, purpose: "verify" });
  return { needsVerification: true, email: row.email };
}

// I-verify ang email gamit ang OTP. Ibinabalik ang user kapag tama, para makapag-login agad.
export async function verifyEmail({ email, code }) {
  const row = await findUserRowByEmail(email);
  if (!row) throw new AppError(400, WRONG_CODE);
  if (row.email_verified) {
    throw new AppError(400, "This email is already verified. You can log in now.");
  }

  await checkCode({ userId: row.id, purpose: "verify", code });
  await query("update users set email_verified = true where id = $1", [row.id]);
  await deleteCodes(row.id, "verify");
  return toUser(row);
}

// Magpadala ulit ng verification code. Laging pareho ang sagot kung walang account o verified na,
// para hindi malaman ng iba kung sino ang may account.
export async function resendVerificationCode(email) {
  const row = await findUserRowByEmail(email);
  if (!row || row.email_verified) return;
  await issueCode({ userId: row.id, email: row.email, purpose: "verify", respectCooldown: true });
}

// Mag-login. Mali ang email o password: parehong mensahe, para hindi malaman kung sino ang may account.
// Tama pero hindi pa verified: magpapadala ng OTP at ibabalik ang EMAIL_NOT_VERIFIED.
export async function logIn({ email, password }) {
  const row = await findUserRowByEmail(email);
  // Galing sa Google ang account na ito at walang password: sabihin ang tamang paraan ng pag-login.
  if (row && !row.password_hash) {
    throw new AppError(401, "This account uses Google sign-in. Use Continue with Google.");
  }
  const ok = row ? await verifyPassword(password, row.password_hash) : false;
  if (!row || !ok) {
    throw new AppError(401, "That email and password don't match. Please try again.");
  }
  if (row.is_blocked) {
    throw new AppError(403, "This account is blocked. Contact the admin.");
  }
  if (!row.email_verified) {
    await sendVerifyCodeIfDue(row);
    throw new AppError(
      403,
      "Please verify your email first. Enter the code we sent to your inbox.",
      "EMAIL_NOT_VERIFIED",
    );
  }
  return toUser(row);
}

// Forgot password: magpapadala ng OTP kung may verified na account. Laging pareho ang sagot.
export async function requestPasswordReset(email) {
  const row = await findUserRowByEmail(email);
  if (!row || !row.email_verified) return;
  try {
    await issueCode({ userId: row.id, email: row.email, purpose: "reset", respectCooldown: true });
  } catch (err) {
    // May cooldown pa: tahimik lang, para pareho ang sagot sa browser.
    if (!(err instanceof AppError)) throw err;
  }
}

// Tinitingnan ang reset code nang hindi ito inuubos. Ginagamit bago ipakita ang field ng bagong password.
export async function verifyResetCode({ email, code }) {
  const row = await findUserRowByEmail(email);
  if (!row) throw new AppError(400, WRONG_CODE);
  await checkCode({ userId: row.id, purpose: "reset", code });
}

// Palitan ang password gamit ang reset code. Binubura ang lahat ng OTP pagkatapos.
export async function resetPassword({ email, code, password }) {
  const row = await findUserRowByEmail(email);
  if (!row) throw new AppError(400, WRONG_CODE);

  await checkCode({ userId: row.id, purpose: "reset", code });
  const passwordHash = await hashPassword(password);
  await query("update users set password_hash = $1 where id = $2", [passwordHash, row.id]);
  await deleteCodes(row.id);
}

// Mag-sign in gamit ang Google. Kung may account na sa email o sa Google ID, iyon ang gagamitin
// (at ikakabit ang Google ID). Kung wala pa, gagawa ng bagong account; kailangan ang 18+ confirmation dito.
// Verified na ang email dahil galing sa Google, kaya walang OTP.
export async function signInWithGoogle({ profile, ageConfirmed }) {
  const [byGoogle] = await query("select * from users where google_id = $1", [profile.sub]);
  const row = byGoogle ?? (await findUserRowByEmail(profile.email));

  if (row) {
    if (row.is_blocked) throw new AppError(403, "This account is blocked. Contact the admin.");
    if (!row.email_verified) {
      // Hindi pa napatunayan kung kanino ang email, kaya puwedeng ibang tao ang naglagay ng password.
      // Burahin ang password at mga OTP: ang may-ari ng Google account lang ang makakapasok.
      const [claimed] = await query(
        `update users set google_id = $1, email_verified = true, password_hash = null, name = $2
         where id = $3 returning *`,
        [profile.sub, profile.name, row.id],
      );
      await deleteCodes(row.id);
      return toUser(claimed);
    }
    if (!row.google_id) {
      const [updated] = await query(
        "update users set google_id = $1 where id = $2 returning *",
        [profile.sub, row.id],
      );
      return toUser(updated);
    }
    return toUser(row);
  }

  if (!ageConfirmed) {
    throw new AppError(
      403,
      "You don't have a Reviewa account yet. Confirm you are 18 or older, then sign up with Google.",
      "GOOGLE_SIGNUP_REQUIRED",
    );
  }

  const role = config.adminEmails.includes(profile.email) ? "admin" : "student";
  let created;
  try {
    [created] = await query(
      `insert into users (id, email, name, password_hash, role, age_confirmed, email_verified, google_id)
       values ($1, $2, $3, null, $4, true, true, $5) returning *`,
      [newId(), profile.email, profile.name, role, profile.sub],
    );
  } catch (err) {
    if (err.code === "23505") throw new AppError(409, "An account with this email already exists.");
    throw err;
  }
  return toUser(created);
}
