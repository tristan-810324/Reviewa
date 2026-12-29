// I-verify ang email gamit ang 6-digit na OTP. Dinadala dito ang user pagkatapos mag-sign up,
// o kapag sinubukan niyang mag-login bago mag-verify.
import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { api } from "../../api/client.js";
import { AuthLayout, AuthNotice } from "../../components/auth/AuthLayout.jsx";
import { OtpField, ResendCode } from "../../components/auth/OtpInput.jsx";
import { useCooldown } from "../../components/auth/useCooldown.js";
import { useUser } from "../../context/UserContext.jsx";

export default function VerifyEmail() {
  const { setUser } = useUser();
  const location = useLocation();
  const email = location.state?.email ?? "";
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, startCooldown] = useCooldown(60);

  // Walang email galing sa nakaraang pahina: ibalik sa login.
  if (!email) return <Navigate to="/login" replace />;

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code from your email.");

    setBusy(true);
    try {
      const data = await api("/api/auth/verify-email", { method: "POST", body: { email, code } });
      // Naka-login na ang user; ang RequireGuest ang maglilipat sa dashboard.
      setUser(data.user);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function onResend() {
    setError("");
    setInfo("");
    try {
      const data = await api("/api/auth/resend-code", { method: "POST", body: { email } });
      setInfo(data.message);
      startCooldown();
    } catch (err) {
      setError(err.message);
      if (err.status === 429) startCooldown();
    }
  }

  return (
    <AuthLayout
      title="Check your email"
      subtitle={
        <>
          Enter the 6-digit code we sent to <strong>{email}</strong>.
        </>
      }
      footer={
        <>
          Wrong email?{" "}
          <Link to="/register" className="rv-auth__link rv-auth__link--cta">
            Sign up again
          </Link>
        </>
      }
    >
      <form className="rv-auth__form" onSubmit={onSubmit}>
        <OtpField label="Verification code" value={code} onChange={setCode} disabled={busy} autoFocus />

        {error ? <AuthNotice>{error}</AuthNotice> : null}
        {info ? <AuthNotice kind="success">{info}</AuthNotice> : null}

        <button className="rv-auth__submit" type="submit" disabled={busy}>
          {busy ? "Please wait…" : "Verify email"}
        </button>
      </form>

      <ResendCode cooldown={cooldown} onResend={onResend} disabled={busy} />
    </AuthLayout>
  );
}
