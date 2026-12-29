// Mag-sign in. Kapag tama ang login, ang RequireGuest sa App.jsx ang maglilipat sa dashboard.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../api/client.js";
import { AuthLayout, AuthNotice } from "../../components/auth/AuthLayout.jsx";
import { PasswordInput } from "../../components/auth/PasswordInput.jsx";
import { AuthDivider, GoogleButton } from "../../components/auth/SocialAuth.jsx";
import { useUser } from "../../context/UserContext.jsx";

export default function Login() {
  const { setUser } = useUser();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();

    try {
      const data = await api("/api/auth/login", {
        method: "POST",
        body: {
          email,
          password: String(form.get("password") ?? ""),
        },
      });
      setUser(data.user);
    } catch (err) {
      // Tama ang password pero hindi pa verified: dalhin sa pahina ng OTP.
      if (err.data?.code === "EMAIL_NOT_VERIFIED") {
        navigate("/verify-email", { state: { email } });
        return;
      }
      setError(err.message);
      setBusy(false);
    }
  }

  // Galing sa Google popup ang code: ipapalit ito ng backend at magla-login ang user.
  async function onGoogleCode(code) {
    setError("");
    setBusy(true);
    try {
      const data = await api("/api/auth/google", { method: "POST", body: { code } });
      setUser(data.user);
    } catch (err) {
      // Wala pang account: dalhin sa sign up, kung saan may 18+ confirmation.
      if (err.data?.code === "GOOGLE_SIGNUP_REQUIRED") {
        navigate("/register", { state: { notice: err.message } });
        return;
      }
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your study workspace."
      footer={
        <>
          New to Reviewa?{" "}
          <Link to="/register" className="rv-auth__link rv-auth__link--cta">
            Create an account
          </Link>
        </>
      }
    >
      <GoogleButton onCode={onGoogleCode} onError={setError} />

      <AuthDivider>or sign in with email</AuthDivider>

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

        <div className="rv-auth__label-row">
          <label className="rv-auth__label" htmlFor="password">Password</label>
          <Link to="/forgot-password" className="rv-auth__link rv-auth__link--small">
            Forgot password?
          </Link>
        </div>
        <PasswordInput
          id="password"
          name="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          required
        />

        {error ? <AuthNotice>{error}</AuthNotice> : null}

        <button className="rv-auth__submit" type="submit" disabled={busy}>
          {busy ? "Please wait…" : "Sign in"}
        </button>
      </form>
    </AuthLayout>
  );
}
