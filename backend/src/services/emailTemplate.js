// HTML at text ng OTP email ng Reviewa. Pure na function: walang database, walang network.
// Table-based ang layout at inline ang style para tama ang itsura sa Gmail at iba pang email app.
// Ang logo ay naka-attach bilang inline image (cid), kaya hindi kailangan ng public URL.

export const LOGO_CID = "reviewa-logo";

const COPY = {
  verify: {
    subject: "Your Reviewa verification code",
    eyebrow: "Email verification",
    heading: "Verify your email",
    intro: "Welcome to Reviewa! Enter this code to finish creating your account.",
    note: "If you did not sign up for Reviewa, you can safely ignore this email.",
    text: "Use this code to verify your Reviewa account:",
  },
  reset: {
    subject: "Your Reviewa password reset code",
    eyebrow: "Password reset",
    heading: "Reset your password",
    intro: "We received a request to reset your Reviewa password. Enter this code to continue.",
    note: "If you did not request a password reset, ignore this email. Your password will stay the same.",
    text: "Use this code to reset your Reviewa password:",
  },
};

// purpose: "verify" o "reset". expiresMinutes: gaano katagal bago mag-expire ang code.
export function buildOtpEmail({ purpose, code, expiresMinutes = 10 }) {
  const c = COPY[purpose] ?? COPY.verify;
  const expires = `${expiresMinutes} minutes`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${c.subject}</title>
</head>
<body style="margin:0;padding:0;background:#f3f0fa;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">Your code is ${code}. It expires in ${expires}.</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f0fa;">
    <tr>
      <td align="center" style="padding:32px 12px;">
        <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="max-width:560px;width:100%;background:#fbf9f6;border-radius:16px;overflow:hidden;">

          <tr>
            <td align="center" style="background:#e9e2f8;padding:28px 32px;">
              <img src="cid:${LOGO_CID}" width="200" alt="Reviewa" style="display:block;border:0;outline:none;text-decoration:none;width:200px;height:auto;">
            </td>
          </tr>

          <tr>
            <td style="padding:36px 40px 8px;font-family:Arial,Helvetica,sans-serif;">
              <div style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#5b3fb0;font-weight:700;">${c.eyebrow}</div>
              <h1 style="margin:10px 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.2;color:#1f1538;">${c.heading}</h1>
              <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4360;">${c.intro}</p>
            </td>
          </tr>

          <tr>
            <td style="padding:24px 40px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center" style="background:#ffffff;border:1px solid #d9d0f0;border-radius:12px;padding:22px 16px;font-family:Arial,Helvetica,sans-serif;">
                    <div style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#6b6480;">Your code</div>
                    <div style="margin-top:10px;font-family:'Courier New',Courier,monospace;font-size:36px;font-weight:700;letter-spacing:0.32em;color:#5b3fb0;">${code}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:0 40px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#4a4360;">
              This code expires in <strong style="color:#1f1538;">${expires}</strong>. Never share it with anyone, including Reviewa staff.
            </td>
          </tr>

          <tr>
            <td style="padding:22px 40px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="border-top:1px solid #ebe6f5;padding-top:18px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.6;color:#8a8398;">
                    ${c.note}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td align="center" style="background:#1f1538;padding:20px 32px;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#cfc6ea;">
              Reviewa &middot; Your personal review space
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    c.heading,
    "",
    c.text,
    "",
    code,
    "",
    `The code expires in ${expires}. Never share it with anyone, including Reviewa staff.`,
    "",
    c.note,
    "",
    "Reviewa - Your personal review space",
  ].join("\n");

  return { subject: c.subject, html, text };
}
