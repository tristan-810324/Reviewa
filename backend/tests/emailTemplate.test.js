// Mga test ng itsura ng OTP email. Walang database at walang email na ipinapadala.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOGO_CID, buildOtpEmail } from "../src/services/emailTemplate.js";

test("verification email has the subject, the code, and the inline logo", () => {
  const { subject, html, text } = buildOtpEmail({ purpose: "verify", code: "449776" });
  assert.equal(subject, "Your Reviewa verification code");
  assert.ok(html.includes("449776"));
  assert.ok(html.includes(`cid:${LOGO_CID}`));
  assert.ok(text.includes("449776"));
});

test("reset email uses the reset wording, not the verification wording", () => {
  const { subject, html } = buildOtpEmail({ purpose: "reset", code: "123456" });
  assert.equal(subject, "Your Reviewa password reset code");
  assert.ok(html.includes("Reset your password"));
  assert.ok(!html.includes("Verify your email"));
});

test("the expiry time is stated in the email", () => {
  const { html } = buildOtpEmail({ purpose: "verify", code: "000001", expiresMinutes: 10 });
  assert.ok(html.includes("10 minutes"));
});
