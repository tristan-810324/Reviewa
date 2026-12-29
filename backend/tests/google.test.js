// Mga test ng Google sign-in, kumokonekta sa totoong PostgreSQL.
// Hindi tumatawag sa Google: ang profile (na sine-verify ng services/google.js) ay gawa-gawa rito.
import { describe, test, after } from "node:test";
import assert from "node:assert/strict";
import { pool, query } from "../src/db/pool.js";
import { logIn, signInWithGoogle } from "../src/services/accounts.js";
import { hashPassword, newId } from "../src/services/auth.js";

const SKIP = !process.env.DATABASE_URL;

describe("Google sign-in", { skip: SKIP }, () => {
  const suffix = Date.now().toString(36);
  const emails = [];

  function makeProfile(label) {
    const email = `google-${label}-${suffix}@example.com`;
    emails.push(email);
    return { sub: `sub-${label}-${suffix}`, email, name: "Google User" };
  }

  async function addPasswordUser(email, verified) {
    await query(
      `insert into users (id, email, name, password_hash, role, age_confirmed, email_verified)
       values ($1, $2, 'Old Name', $3, 'student', true, $4)`,
      [newId(), email, await hashPassword("password123"), verified],
    );
  }

  after(async () => {
    await query("delete from users where email = any($1)", [emails]);
    await pool.end();
  });

  test("a new user needs the 18+ confirmation, then signs in to the same account", async () => {
    const profile = makeProfile("new");
    await assert.rejects(signInWithGoogle({ profile, ageConfirmed: false }), {
      status: 403,
      code: "GOOGLE_SIGNUP_REQUIRED",
    });

    const created = await signInWithGoogle({ profile, ageConfirmed: true });
    const again = await signInWithGoogle({ profile, ageConfirmed: false });
    assert.equal(again.id, created.id);
  });

  test("a verified account keeps its password when Google is linked", async () => {
    const profile = makeProfile("verified");
    await addPasswordUser(profile.email, true);
    const user = await signInWithGoogle({ profile, ageConfirmed: false });
    assert.equal((await logIn({ email: profile.email, password: "password123" })).id, user.id);
  });

  test("a password set before the email was verified stops working when the owner uses Google", async () => {
    const profile = makeProfile("unverified");
    await addPasswordUser(profile.email, false);
    await signInWithGoogle({ profile, ageConfirmed: false });
    await assert.rejects(logIn({ email: profile.email, password: "password123" }), { status: 401 });
  });

  test("a blocked account cannot use Google", async () => {
    const profile = makeProfile("blocked");
    await addPasswordUser(profile.email, true);
    await query("update users set is_blocked = true where email = $1", [profile.email]);
    await assert.rejects(signInWithGoogle({ profile, ageConfirmed: true }), { status: 403 });
  });
});
