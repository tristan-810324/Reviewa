// Humingi ng OTP para i-reset ang password. Laging pareho ang sagot ng server,
// kaya hindi malalaman ng iba kung may account ang email.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../api/client.js";
import { AuthLayout, AuthNotice } from "../../components/auth/AuthLayout.jsx";
import { checkEmail } from "../../lib/validation.js";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();

    const problem = checkEmail(email);
    if (problem) return setError(problem);

    setBusy(true);
    try {
      await api("/api/auth/forgot-password", { method: "POST", body: { email } });
      // Dadalhin sa pahina ng code, kasama ang email.
      navigate("/reset-password", { state: { email } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a code to reset it."
      footer={
        <>
          Remember your password?{" "}
          <Link to="/login" className="rv-auth__link rv-auth__link--cta">
            Sign in
          </Link>
        </>
      }
    >
      <form className="rv-auth__form" onSubmit={onSubmit}>
        <label className="rv-auth__label" htmlFor="email">Email address</label>
        <input
          id="email"
          name="email"
          type="email"
          className="rv-auth__input"
          placeholder="Enter your email"
          autoComplete="email"
          required
        />

        {error ? <AuthNotice>{error}</AuthNotice> : null}

        <button className="rv-auth__submit" type="submit" disabled={busy}>
          {busy ? "Please wait…" : "Send reset code"}
        </button>
      </form>
    </AuthLayout>
  );
}
