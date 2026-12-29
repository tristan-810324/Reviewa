# Auth Flow ng Reviewa

Ito ang plano ng authentication: sign up, email verification gamit ang OTP, login, at forgot password.
Ang Google sign-up ay gagawin pagkatapos nito.

Ang OTP ay 6-digit na code na ipinapadala sa email. Mag-e-expire ito sa 10 minuto, at 5 maling
subok lang ang papayagan bago kailangang humingi ng bago.

---

## Phase 1: Sign up

**Nangyayari:**
1. Pinupunan ng user ang email, password, at pangalan, at kinukumpirma na 18 pataas siya.
2. Gumagawa ang backend ng account na **hindi pa verified** (`email_verified = false`).
3. Nagpapadala ang backend ng OTP sa email.
4. Dinadala ang user sa pahina ng "Verify your email". **Walang login pa dito.**

**Mga error:**
- Kung may account na sa email: "An account with this email already exists."
- Kung mali ang format ng email o masyadong maikli ang password: mensaheng nagsasabi kung ano ang mali.

---

## Phase 2: Email verification (OTP)

**Nangyayari:**
1. Ina-input ng user ang 6-digit na code galing sa email.
2. Kung tama at hindi pa expired, nagiging `email_verified = true` ang account.
3. Nalilikha ang login session, at dinadala ang user sa dashboard.
4. Kapag mali, may friendly na mensahe, at may binibilang na subok.
5. Kung hindi dumating ang code, may **Resend code** na button. May 60 segundong pagitan bago ito muling gumana.

**Mga error:**
- Mali ang code: "That code is incorrect. Check your email and try again."
- Expired na ang code: "That code has expired. Request a new one."
- Sobra ang maling subok: "Too many wrong attempts. Request a new code."

---

## Phase 3: Login

**Nangyayari:**
1. Ina-input ng user ang email at password.
2. Kung mali ang email o password: "That email and password don't match. Please try again."
3. Kung tama pero hindi pa verified: hindi papapasukin ang user. Magpapadala ulit ng OTP, at dadalhin siya sa
   pahina ng verification (Phase 2).
4. Kung blocked ang account: "This account is blocked. Contact the admin."
5. Kung tama at verified: may login session, at dadalhin ang user sa **dashboard**.

Ang mga error na ito ay may `code` sa response, para malaman ng frontend kung ano ang gagawin:
- `EMAIL_NOT_VERIFIED`: dalhin sa verification page.

---

## Phase 4: Forgot password

**Nangyayari:**
1. Ina-input ng user ang email.
2. Nagpapadala ang backend ng OTP sa email **kung may verified na account**. Laging pareho ang sagot,
   kaya hindi malalaman ng iba kung may account ang email.
3. Dinadala ang user sa pahina ng code.
4. Ina-input ng user ang OTP. Tinitingnan ng backend kung tama ito, pero **hindi pa ito nauubos** (consumed).
5. Ina-input ng user ang bagong password at kinukumpirma ito.
6. Pinapalitan ng backend ang password, binubura ang lahat ng OTP ng user, at dinadala ang user sa login.

**Mga error:**
- Parehong mga error ng Phase 2 para sa maling o expired na code.
- Mahina ang password: "Password must be at least 8 characters."

---

## Phase 5: Session at dashboard

- Ang login session ay nasa cookie na `reviewa_session` (httpOnly, 7 araw).
- Ang `RequireUser` sa frontend ay nagbabalik sa `/login` kung walang session.
- Ang `RequireGuest` ay nagdadala sa `/dashboard` kung naka-login na ang user.

---

## Mga endpoint

| Phase | Method | Path | Ano ang ginagawa |
|---|---|---|---|
| 1 | POST | `/api/auth/signup` | Gumawa ng unverified account, magpadala ng OTP |
| 2 | POST | `/api/auth/verify-email` | Tingnan ang OTP, i-verify, at mag-login |
| 2 | POST | `/api/auth/resend-code` | Magpadala ulit ng verification OTP (may 60 segundong pagitan) |
| 3 | POST | `/api/auth/login` | Mag-login, o ibalik ang `EMAIL_NOT_VERIFIED` |
| 4 | POST | `/api/auth/forgot-password` | Magpadala ng reset OTP kung may verified na account |
| 4 | POST | `/api/auth/verify-reset-code` | Tingnan ang reset OTP nang hindi ito inuubos |
| 4 | POST | `/api/auth/reset-password` | Tingnan ang OTP at palitan ang password |
| 5 | POST | `/api/auth/logout` | Burahin ang session cookie |
| 5 | GET | `/api/auth/me` | Ibalik ang naka-login na user |

---

## Database

- `users.email_verified` (boolean, default `true`): ang mga lumang account ay mananatiling verified.
  Ang mga bagong sign-up ay `false` hanggang mag-verify.
- `email_codes`: isang row bawat OTP. Naka-hash ang code, hindi plain text.
  - `purpose`: `verify` o `reset`
  - `attempts`: bilang ng maling subok
  - `expires_at`: 10 minuto mula nang gawin

---

## Email

- Kapag may `SMTP_HOST` sa `.env`, ipinapadala ang OTP sa email gamit ang SMTP (Gmail App Password ang gamit).
- Kapag wala, naka-log sa terminal ng backend ang OTP. Para sa development lang ito.

---

## Hindi pa kasama (susunod)

- **Google sign-up** (OAuth). Gagawin pagkatapos ng email/OTP auth.
- **Rate limit sa buong IP** (halimbawa, express-rate-limit). Ngayon, per-account lang ang cooldown at bilang ng subok.
- **Pagbura ng lumang login session** kapag nagpalit ng password. Stateless ang session token, kaya hindi pa ito
  nababawi agad.
