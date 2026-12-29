// Pagpapadala ng email. Kapag may SMTP_HOST sa .env, totoong email ang ipinapadala.
// Kung wala (development), naka-log lang sa terminal ang OTP.
// Ang itsura ng email ay nasa emailTemplate.js.
import { fileURLToPath } from "node:url";
import path from "node:path";
import nodemailer from "nodemailer";
import { config } from "../config.js";
import { LOGO_CID, buildOtpEmail } from "./emailTemplate.js";

const here = path.dirname(fileURLToPath(import.meta.url));
// backend/assets/email/reviewa-logo.png (here ay backend/src/services)
const LOGO_PATH = path.join(here, "..", "..", "assets", "email", "reviewa-logo.png");

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      // Port 465 ay naka-SSL na agad; ang iba (587) ay STARTTLS.
      secure: config.smtp.port === 465,
      auth: { user: config.smtp.user, pass: config.smtp.pass },
    });
  }
  return transporter;
}

// purpose: "verify" (pag-verify ng email) o "reset" (pag-reset ng password).
export async function sendOtpEmail({ to, code, purpose }) {
  const { subject, html, text } = buildOtpEmail({ purpose, code });

  if (!config.smtp.host) {
    if (config.isProduction) {
      throw new Error("SMTP_HOST is missing. Email cannot be sent in production.");
    }
    console.log(`[mailer] SMTP not set. ${purpose} code for ${to}: ${code}`);
    return;
  }

  // Kung walang email sa SMTP_FROM (halimbawa, "Reviewa" lang), gagamitin ang SMTP_USER bilang sender.
  const from = config.smtp.from.includes("@") ? config.smtp.from : `Reviewa <${config.smtp.user}>`;

  await getTransporter().sendMail({
    from,
    to,
    subject,
    text,
    html,
    attachments: [{ filename: "reviewa-logo.png", path: LOGO_PATH, cid: LOGO_CID }],
  });
}
