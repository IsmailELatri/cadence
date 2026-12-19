// Dates are stored as local "YYYY-MM-DD" keys so a day means the user's own calendar day.
const pad = (n) => String(n).padStart(2, "0");

export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseKey = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d, 12); };
export const todayKey = () => toKey(new Date());
export const addDays = (key, n) => { const d = parseKey(key); d.setDate(d.getDate() + n); return toKey(d); };
export const diffDays = (a, b) => Math.round((parseKey(a) - parseKey(b)) / 86400000);
export const keyOf = (iso) => (iso ? toKey(new Date(iso)) : null);

/** Monday of the week that holds `key`. */
export const startOfWeek = (key) => { const d = parseKey(key); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day); return toKey(d); };
export const startOfMonth = (key) => `${key.slice(0, 7)}-01`;
export const endOfMonth = (key) => { const d = parseKey(startOfMonth(key)); d.setMonth(d.getMonth() + 1, 0); return toKey(d); };
export const addMonths = (key, n) => { const d = parseKey(startOfMonth(key)); d.setMonth(d.getMonth() + n); return toKey(d); };

export function range(from, to) {
  const out = [];
  for (let k = from; k <= to; k = addDays(k, 1)) out.push(k);
  return out;
}

const fmtCache = new Map();
export function fmt(key, options) {
  const id = JSON.stringify(options);
  if (!fmtCache.has(id)) fmtCache.set(id, new Intl.DateTimeFormat("en-US", options));
  return fmtCache.get(id).format(parseKey(key));
}
export const fmtShort = (key) => fmt(key, { month: "short", day: "numeric" });
export const fmtLong = (key) => fmt(key, { weekday: "long", month: "long", day: "numeric" });
export const fmtMonth = (key) => fmt(key, { month: "long", year: "numeric" });
export const weekdayShort = (key) => fmt(key, { weekday: "short" });

export function relativeDay(key, today = todayKey()) {
  const d = diffDays(key, today);
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d === -1) return "Yesterday";
  if (d < 0) return `${-d} days ago`;
  if (d < 7) return `In ${d} days`;
  return fmtShort(key);
}

export function partOfDay(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
}

export const minutesLabel = (m) => {
  if (!m) return "0m";
  const h = Math.floor(m / 60);
  const r = Math.round(m % 60);
  return h ? (r ? `${h}h ${r}m` : `${h}h`) : `${r}m`;
};
