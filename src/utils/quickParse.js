import { addDays } from "./date";
import { partOfDay } from "./date";

const CATS = { study: "study", work: "work", personal: "personal", fitness: "fitness", gym: "fitness", project: "projects", projects: "projects" };
const PRI = { high: "high", h: "high", "1": "high", medium: "medium", med: "medium", m: "medium", "2": "medium", low: "low", l: "low", "3": "low" };
const PER = { morning: "morning", am: "morning", afternoon: "afternoon", pm: "afternoon", evening: "evening", night: "evening" };

/** "Write report #work !high 45m tomorrow @evening" → task fields. */
export function parseQuickTask(text, baseDate) {
  let title = ` ${text} `;
  const out = { category: "personal", priority: "medium", period: partOfDay(), date: baseDate, estimate: 30 };
  title = title.replace(/\s#(\w+)/g, (m, w) => { const c = CATS[w.toLowerCase()]; if (c) { out.category = c; return " "; } return m; });
  title = title.replace(/\s!(\w+)/g, (m, w) => { const p = PRI[w.toLowerCase()]; if (p) { out.priority = p; return " "; } return m; });
  title = title.replace(/\s@(\w+)/g, (m, w) => { const p = PER[w.toLowerCase()]; if (p) { out.period = p; return " "; } return m; });
  title = title.replace(/\s(\d{1,3})\s?(m|min|h|hr)\b/gi, (m, n, u) => { out.estimate = /h/i.test(u) ? Number(n) * 60 : Number(n); return " "; });
  title = title.replace(/\s(today|tomorrow|tmr)\b/gi, (m, w) => { out.date = /today/i.test(w) ? baseDate : addDays(baseDate, 1); return " "; });
  out.title = title.replace(/\s+/g, " ").trim();
  return out;
}
