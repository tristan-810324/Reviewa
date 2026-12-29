// Mga patakaran sa input ng account. Pareho ang mga ito sa backend (routes/auth.js),
// para agad makita ng user ang mali bago pa mag-send. Ang backend pa rin ang pangunahing tagapagbantay.

export const PASSWORD_MIN = 8;
export const NAME_MAX = 60;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Ibinabalik ang mensahe ng error, o "" kung tama.
export function checkEmail(email) {
  return EMAIL_RE.test(email.trim()) ? "" : "Enter a valid email address.";
}

export function checkPassword(password) {
  return password.length >= PASSWORD_MIN ? "" : "Password must be at least 8 characters.";
}

export function checkName(name) {
  const length = name.trim().length;
  return length >= 1 && length <= NAME_MAX ? "" : "Enter a name (1 to 60 characters).";
}
