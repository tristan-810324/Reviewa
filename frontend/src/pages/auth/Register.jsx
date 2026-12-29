// Gumawa ng account. Kapag tama, ang RequireGuest sa App.jsx ang maglilipat sa dashboard.
import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../../api/client.js";
import { AuthLayout, AuthNotice } from "../../components/auth/AuthLayout.jsx";
import { PasswordInput } from "../../components/auth/PasswordInput.jsx";
import { GoogleButton } from "../../components/auth/SocialAuth.jsx";
import { useUser } from "../../context/UserContext.jsx";
import { checkEmail, checkPassword } from "../../lib/validation.js";

const AGE_MESSAGE = "You must confirm you are 18 or older.";

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useUser();
  const formRef = useRef(null);
  const [error, setError] = useState(location.state?.notice ?? "");
  const [busy, setBusy] = useState(false);

  function isAgeConfirmed() {
    return formRef.current?.elements.namedItem("ageConfirmed")?.checked === true;
  }

  // Bago buksan ang Google popup: kailangan munang i-check ang 18+ confirmation.
  function beforeGoogle() {
    if (isAgeConfirmed()) return true;
    setError(AGE_MESSAGE);
    return false;
  }

  // Galing sa Google ang account, kaya verified na agad at diretso sa dashboard.
  async function onGoogleCode(code) {
    setError("");
    setBusy(true);
    try {
      const data = await api("/api/auth/google", {
        method: "POST",
        body: { code, ageConfirmed: isAgeConfirmed() },
      });
      setUser(data.user);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    // Walang name field sa form: kinukuha ang name sa unahan ng email (bago ang @).
    const name = email.split("@")[0].slice(0, 60);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    const ageConfirmed = form.get("ageConfirmed") === "on";

    // Unang tingin ng mali bago mag-send sa server.
    const problem =
      checkEmail(email) ||
      checkPassword(password) ||
      (password !== confirm ? "Passwords do not match." : "") ||
      (!ageConfirmed ? "You must confirm you are 18 or older." : "");
    if (problem) return setError(problem);

    setBusy(true);
    try {
      await api("/api/auth/signup", {
        method: "POST",
        body: { name, email, password, ageConfirmed },
      });
      // Walang login pa: kailangan muna ng OTP galing sa email.
      navigate("/verify-email", { state: { email } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start your personal study workspace."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="rv-auth__link rv-auth__link--cta">
            Sign in
          </Link>
        </>
      }
    >
      <GoogleButton
        label="Sign up with Google"
        onCode={onGoogleCode}
        onError={setError}
        beforeStart={beforeGoogle}
      />

      <form className="rv-auth__form" onSubmit={onSubmit} ref={formRef}>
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

        <label className="rv-auth__label" htmlFor="password">Password</label>
        <PasswordInput
          id="password"
          name="password"
          placeholder="Create a password (min. 8 characters)"
          minLength={8}
          autoComplete="new-password"
          required
        />

        <label className="rv-auth__label" htmlFor="confirm">Confirm password</label>
        <PasswordInput
          id="confirm"
          name="confirm"
          placeholder="Re-enter your password"
          minLength={8}
          autoComplete="new-password"
          required
        />

        <label className="rv-auth__check">
          <input type="checkbox" name="ageConfirmed" required />
          <span>I confirm that I am 18 years old or older.</span>
        </label>

        {error ? <AuthNotice>{error}</AuthNotice> : null}

        <button className="rv-auth__submit" type="submit" disabled={busy}>
          {busy ? "Please wait…" : "Create account"}
        </button>
      </form>
    </AuthLayout>
  );
}
