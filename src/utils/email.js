const EMAIL_PATTERN = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$/i;

export function isEmail(value) {
  const email = String(value || "").trim();
  if (!email || email.length > 200 || email.includes("..")) return false;
  return EMAIL_PATTERN.test(email);
}
