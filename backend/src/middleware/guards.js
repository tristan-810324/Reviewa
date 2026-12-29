// Mga bantay ng route: kailangan ng login, at kailangan ng admin.
import { readSessionUserId, SESSION_COOKIE } from "../services/auth.js";
import { findUserById } from "../services/accounts.js";
import { readCookie } from "../lib/http.js";
import { toUser } from "../db/mappers.js";

// Kung walang valid na session, o naka-block ang user, 401.
// Kapag tama, inilalagay ang user sa req.user.
export async function requireUser(req, res, next) {
  try {
    const userId = readSessionUserId(readCookie(req, SESSION_COOKIE));
    if (!userId) return res.status(401).json({ error: "Please log in." });

    const row = await findUserById(userId);
    if (!row || row.is_blocked) return res.status(401).json({ error: "Please log in." });

    req.user = toUser(row);
    return next();
  } catch (err) {
    return next(err);
  }
}

// Dapat nakalagay pagkatapos ng requireUser.
export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Only admins can do this." });
  }
  return next();
}
