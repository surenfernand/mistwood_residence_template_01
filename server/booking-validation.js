const EMAIL_PATTERN = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$/i;

export function isEmail(value) {
  const email = String(value || "").trim();
  if (!email || email.length > 200 || email.includes("..")) return false;
  return EMAIL_PATTERN.test(email);
}

export function isDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const [year, month, day] = String(value).split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function nightCount(arrive, depart) {
  if (!isDay(arrive) || !isDay(depart)) return 0;
  const [arriveYear, arriveMonth, arriveDay] = arrive.split("-").map(Number);
  const [departYear, departMonth, departDay] = depart.split("-").map(Number);
  return Math.round((Date.UTC(departYear, departMonth - 1, departDay) - Date.UTC(arriveYear, arriveMonth - 1, arriveDay)) / 86400000);
}

export function readGuestCount(value) {
  if (value == null || value === "") return "1";
  if (typeof value === "number" && Number.isInteger(value)) return String(value);
  if (typeof value === "string") return value.trim();
  return "";
}

export function parseGuestCount(value, { fallback = null } = {}) {
  const raw = readGuestCount(value);
  if (!/^[1-9]\d*$/.test(raw)) return fallback;
  return Number.parseInt(raw, 10);
}
