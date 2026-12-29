// Maliliit na helper para sa HTTP.

// Nagpapadala ng error sa browser sa format na {"error": "mensahe"}.
export function fail(res, message, status = 400) {
  return res.status(status).json({ error: message });
}

// Kinukuha ang isang cookie sa request, o null kung wala.
export function readCookie(req, name) {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

// Para hindi mag-error ang database kapag hindi uuid ang id sa URL.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(value) {
  return typeof value === "string" && UUID_RE.test(value);
}
