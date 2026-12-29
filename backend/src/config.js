// Lahat ng setting ng backend, galing sa .env file (o sa environment ng computer).
// Kung may binago sa .env, i-restart ang server.
import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const config = {
  // Port ng API server.
  port: Number(process.env.PORT) || 3001,
  // Koneksyon sa PostgreSQL, halimbawa: postgres://postgres:password@localhost:5432/reviewa
  databaseUrl: process.env.DATABASE_URL || "",
  // Secret para sa session cookie. Kailangan ito.
  sessionSecret: process.env.SESSION_SECRET || "",
  // Gemini API key. Kung wala, naka-off ang AI (chat ay excerpt lang, walang quiz).
  geminiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  // Mga email na awtomatikong magiging admin kapag nag-sign up.
  adminEmails: (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  // Email (SMTP) para sa OTP. Kung walang SMTP_HOST, naka-log lang sa terminal ang OTP (development).
  smtp: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT) || 465,
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.SMTP_FROM || "",
  },
  // Google sign-in (OAuth Client ID na Web application galing sa Google Cloud Console).
  // Kung wala, naka-disable ang Google button at ang backend ay sasagot ng "not set up yet".
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
  },
  // Dito sine-save ang mga na-upload na PDF.
  // (here ay backend/src, kaya isang "..", pabalik sa backend/)
  uploadDir: path.join(here, "..", "uploads"),
  isProduction: process.env.NODE_ENV === "production",
};
