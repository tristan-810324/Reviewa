// Password reset gamit ang OTP, sa tatlong hakbang:
// 1) ilagay ang code galing sa email, 2) ilagay ang bagong password, 3) tapos na.
import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { api } from "../../api/client.js";
import { AuthLayout, AuthNotice } from "../../components/auth/AuthLayout.jsx";
import { OtpField, ResendCode } from "../../components/auth/OtpInput.jsx";
import { PasswordInput } from "../../components/auth/PasswordInput.jsx";
import { useCooldown } from "../../components/auth/useCooldown.js";
import { checkPassword } from "../../lib/validation.js";

export default function ResetPassword() {
  const location = useLocation();
  const email = location.state?.email ?? "";
  const [step, setStep] = useState("code"); // "code" | "password" | "done"
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, startCooldown] = useCooldown(60);

  // Walang email galing sa nakaraang pahina: ibalik sa "Forgot password".
  if (!email) return <Navigate to="/forgot-password" replace />;

  async function onVerifyCode(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code from your email.");

    setBusy(true);
    try {
      await api("/api/auth/verify-reset-code", { method: "POST", body: { email, code } });
      setStep("password");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function onSetPassword(e) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");

    const problem = checkPassword(password) || (password !== confirm ? "Passwords do not match." : "");
    if (problem) return setError(problem);

    setBusy(true);
    try {
      await api("/api/auth/reset-password", { method: "POST", body: { email, code, password } });
      setStep("done");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function onResend() {
    setError("");
    setInfo("");
    try {
      await api("/api/auth/forgot-password", { method: "POST", body: { email } });
      setInfo("If an account exists for that email, we sent a new code.");
      startCooldown();
    } catch (err) {
      setError(err.message);
      if (err.status === 429) startCooldown();
    }
  }

  if (step === "done") {
    return (
      <AuthLayout
        title="Password changed"
        subtitle="You can now sign in with your new password."
        footer={
          <Link to="/login" className="rv-auth__link rv-auth__link--cta">
            Go to sign in
          </Link>
        }
      >
        <AuthNotice kind="success">Your password has been reset.</AuthNotice>
      </AuthLayout>
    );
  }

  if (step === "password") {
    return (
      <AuthLayout
        title="Set a new password"
        subtitle="Enter and confirm your new password."
        footer={
          <Link to="/login" className="rv-auth__link rv-auth__link--cta">
            Back to sign in
          </Link>
        }
      >
        <form className="rv-auth__form" onSubmit={onSetPassword}>
          <label className="rv-auth__label" htmlFor="password">New password</label>
          <PasswordInput
            id="password"
            name="password"
            placeholder="Enter a new password (min. 8 characters)"
            minLength={8}
            autoComplete="new-password"
            required
          />

          <label className="rv-auth__label" htmlFor="confirm">Confirm new password</label>
          <PasswordInput
            id="confirm"
            name="confirm"
            placeholder="Re-enter your new password"
            minLength={8}
            autoComplete="new-password"
            required
          />

          {error ? <AuthNotice>{error}</AuthNotice> : null}

          <button className="rv-auth__submit" type="submit" disabled={busy}>
            {busy ? "Please wait…" : "Save new password"}
          </button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Enter the code"
      subtitle={
        <>
          We sent a 6-digit code to <strong>{email}</strong>.
        </>
      }
      footer={
        <Link to="/login" className="rv-auth__link rv-auth__link--cta">
          Back to sign in
        </Link>
      }
    >
      <form className="rv-auth__form" onSubmit={onVerifyCode}>
        <OtpField label="Reset code" value={code} onChange={setCode} disabled={busy} autoFocus />

        {error ? <AuthNotice>{error}</AuthNotice> : null}
        {info ? <AuthNotice kind="success">{info}</AuthNotice> : null}

        <button className="rv-auth__submit" type="submit" disabled={busy}>
          {busy ? "Please wait…" : "Continue"}
        </button>
      </form>

      <ResendCode cooldown={cooldown} onResend={onResend} disabled={busy} />
    </AuthLayout>
  );
}
