// 6-digit na code na may hiwalay na kahon para sa bawat digit.
// Kusang lumilipat sa susunod na kahon, tumatanggap ng paste, at gumagana ang Backspace at arrow keys.
// Ang value ay laging magkakasunod na digit (walang butas), kaya isang string lang ang kailangan ng parent.
import { Fragment, useRef } from "react";

export function OtpInput({ id = "code", value, onChange, length = 6, disabled = false, autoFocus = false }) {
  const refs = useRef([]);
  // Huling value na nakita, para tama ang check sa onFocus kahit hindi pa nare-render ulit.
  const valueRef = useRef(value);
  valueRef.current = value;

  function update(next, focusAt) {
    valueRef.current = next;
    onChange(next);
    refs.current[focusAt]?.focus();
  }

  function handleChange(i, e) {
    const incoming = e.target.value.replace(/\D/g, "");
    // Kapag may laman na ang kahon, ang bagong digit ang nasa dulo ng input.
    const added = value[i] && incoming.length > 1 ? incoming.slice(1) : incoming;
    if (!added) return;

    // Paste o autofill (maraming digit nang sabay).
    if (added.length > 1) {
      const next = (value.slice(0, i) + added).slice(0, length);
      return update(next, Math.min(next.length, length - 1));
    }

    const next = (value.slice(0, i) + added + value.slice(i + 1)).slice(0, length);
    update(next, Math.min(i + 1, length - 1));
  }

  function handleKeyDown(i, e) {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (value[i]) update(value.slice(0, i) + value.slice(i + 1), i);
      else if (i > 0) update(value.slice(0, i - 1) + value.slice(i), i - 1);
    } else if (e.key === "ArrowLeft" && i > 0) {
      e.preventDefault();
      refs.current[i - 1]?.focus();
    } else if (e.key === "ArrowRight" && i < Math.min(value.length, length - 1)) {
      e.preventDefault();
      refs.current[i + 1]?.focus();
    }
  }

  function handlePaste(i, e) {
    e.preventDefault();
    const digits = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!digits) return;
    const next = (value.slice(0, i) + digits).slice(0, length);
    update(next, Math.min(next.length, length - 1));
  }

  // Huwag payagang mapunta sa kahon na lampas sa susunod na bakante.
  function handleFocus(i) {
    const firstOpen = Math.min(valueRef.current.length, length - 1);
    if (i > firstOpen) refs.current[firstOpen]?.focus();
  }

  return (
    <div className="rv-auth__otp" role="group" aria-label={`${length}-digit code`}>
      {Array.from({ length }, (_, i) => (
        <Fragment key={i}>
          <input
            ref={(el) => (refs.current[i] = el)}
            id={i === 0 ? id : undefined}
            className={`rv-auth__otp-box${value[i] ? " is-filled" : ""}`}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`Digit ${i + 1}`}
            value={value[i] ?? ""}
            onChange={(e) => handleChange(i, e)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={(e) => handlePaste(i, e)}
            onFocus={() => handleFocus(i)}
            disabled={disabled}
            autoFocus={autoFocus && i === 0}
          />
          {i === Math.floor(length / 2) - 1 ? <span className="rv-auth__otp-sep" aria-hidden="true" /> : null}
        </Fragment>
      ))}
    </div>
  );
}

// Buong bahagi ng OTP: icon ng email, label, mga kahon, at hint. Nakasentro lahat.
export function OtpField({ id = "code", label, value, onChange, disabled = false, autoFocus = false }) {
  return (
    <div className="rv-auth__otp-field">
      <label className="rv-auth__label" htmlFor={id}>{label}</label>
      <OtpInput id={id} value={value} onChange={onChange} disabled={disabled} autoFocus={autoFocus} />
      <p className="rv-auth__otp-hint">The code expires in 10 minutes.</p>
    </div>
  );
}

// "Hindi mo natanggap ang code?" na may resend button at countdown.
export function ResendCode({ cooldown, onResend, disabled = false }) {
  const waiting = cooldown > 0;
  return (
    <div className="rv-auth__resend">
      <button
        type="button"
        className="rv-auth__resend-btn"
        onClick={onResend}
        disabled={waiting || disabled}
      >
        {waiting ? `Resend in ${cooldown}s` : "Resend code"}
      </button>
    </div>
  );
}
