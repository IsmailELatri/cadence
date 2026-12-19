import { addDays } from "./date";
import { challengeStats, dailyHabitsDue, overdueTasks } from "./stats";

/** Reminders derived from the data: overdue work, deadlines today/tomorrow, open habits, evening reflection. */
export function buildNotifications(data, today, now = new Date()) {
  const list = [];
  const overdue = overdueTasks(data, today);
  if (overdue.length) list.push({ id: `overdue-${today}-${overdue.length}`, tone: "rose", title: `${overdue.length} overdue ${overdue.length === 1 ? "task" : "tasks"}`, text: overdue.slice(0, 2).map((t) => t.title).join(", "), to: "/tasks?view=overdue" });
  for (const t of data.tasks) {
    if (t.done || t.dropped || !t.deadline) continue;
    if (t.deadline === today) list.push({ id: `due-${t.id}-${today}`, tone: "amber", title: `Due today${t.deadlineTime ? ` at ${t.deadlineTime}` : ""}`, text: t.title, to: "/tasks" });
    else if (t.deadline === addDays(today, 1)) list.push({ id: `due-${t.id}-${today}`, tone: "blue", title: "Due tomorrow", text: t.title, to: "/tasks" });
  }
  const open = dailyHabitsDue(data, today).filter((h) => !h.log[today]);
  if (open.length && now.getHours() >= 17) list.push({ id: `habits-${today}`, tone: "violet", title: `${open.length} habits left today`, text: open.map((h) => h.name).join(", "), to: "/habits" });
  for (const c of data.challenges) {
    const s = challengeStats(c, today);
    if (s.started && !s.finished && !c.log[today]) list.push({ id: `ch-${c.id}-${today}`, tone: "teal", title: `Challenge day ${s.elapsed}`, text: `${c.title}: not checked yet`, to: "/challenges" });
  }
  if (now.getHours() >= 19 && !data.journal[today]) list.push({ id: `journal-${today}`, tone: "green", title: "Evening reflection", text: "Three questions about your day are waiting.", to: "/journal" });
  return list;
}
