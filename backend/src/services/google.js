// Google sign-in: pinapalitan ang authorization code galing sa popup ng Google ng profile ng user.
// Hindi tayo nagtitiwala sa browser: ang ID token ay sine-verify (pirma ng Google, audience, expiry).
import { OAuth2Client } from "google-auth-library";
import { config } from "../config.js";
import { AppError } from "../lib/errors.js";

export function isGoogleConfigured() {
  return Boolean(config.google.clientId && config.google.clientSecret);
}

// "postmessage" ang redirect URI ng popup flow ng Google Identity Services.
function client() {
  return new OAuth2Client(config.google.clientId, config.google.clientSecret, "postmessage");
}

// Ibinabalik ang { sub, email, name } ng Google account, o nagtatapon ng AppError.
export async function profileFromCode(code) {
  if (!isGoogleConfigured()) {
    throw new AppError(503, "Google sign-in is not set up yet.");
  }

  let payload;
  try {
    const oauth = client();
    const { tokens } = await oauth.getToken(code);
    if (!tokens.id_token) throw new Error("No ID token");
    const ticket = await oauth.verifyIdToken({
      idToken: tokens.id_token,
      audience: config.google.clientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError(400, "Google sign-in could not be verified. Please try again.");
  }

  if (!payload?.sub || !payload.email) {
    throw new AppError(400, "Google did not share your email. Please try again.");
  }
  if (!payload.email_verified) {
    throw new AppError(400, "Your Google email must be verified first.");
  }

  return {
    sub: payload.sub,
    email: payload.email.trim().toLowerCase(),
    name: (payload.name || payload.email.split("@")[0]).slice(0, 60),
  };
}
