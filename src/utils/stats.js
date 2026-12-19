// Every number the app shows is computed here from the saved data. Nothing is hard-coded.
import { addDays, addMonths, diffDays, endOfMonth, keyOf, parseKey, range, startOfMonth, startOfWeek, todayKey, weekdayShort } from "./date";

const clamp01 = (n) => Math.max(0, Math.min(1, n));
const pct = (n) => Math.round(clamp01(n) * 100);

/** Weighted mean of the parts that exist (null parts are skipped and their weight redistributed). */
function weighted(parts) {
  let sum = 0;
  let weights = 0;
  for (const { value, weight } of parts) {
    if (value === null || value === undefined) continue;
    sum += value * weight;
    weights += weight;
  }
  return weights ? Math.round((sum / weights) * 100) : 0;
}

// ---------- tasks ----------
export const tasksOn = (data, key) => data.tasks.filter((t) => t.date === key);
export const completedOn = (data, key) => data.tasks.filter((t) => t.done && keyOf(t.completedAt) === key);
export const isOverdue = (task, today = todayKey()) => !task.done && !task.dropped && ((task.deadline && task.deadline < today) || (!task.deadline && task.date < today));
export const overdueTasks = (data, today = todayKey()) => data.tasks.filter((t) => isOverdue(t, today));
export function upcomingDeadlines(data, today = todayKey(), days = 14) {
  const end = addDays(today, days);
  return data.tasks
    .filter((t) => !t.done && !t.dropped && t.deadline && t.deadline >= today && t.deadline <= end)
    .sort((a, b) => (a.deadline + (a.deadlineTime || "")).localeCompare(b.deadline + (b.deadlineTime || "")));
}
export const focusMinutesOn = (data, key) => data.sessions.filter((s) => keyOf(s.start) === key).reduce((n, s) => n + s.minutes, 0);

// ---------- habits ----------
const habitActive = (h, key) => keyOf(h.createdAt) <= key && !h.archived;
export const dailyHabitsDue = (data, key) => data.habits.filter((h) => h.frequency === "daily" && habitActive(h, key));

function weekCount(h, weekStart) {
  let n = 0;
  for (let i = 0; i < 7; i++) if (h.log[addDays(weekStart, i)]) n++;
  return n;
}

export function habitStreaks(h, today = todayKey()) {
  const created = keyOf(h.createdAt);
  if (h.frequency === "weekly") {
    const target = h.target || 1;
    const thisWeek = startOfWeek(today);
    let current = 0;
    let w = weekCount(h, thisWeek) >= target ? thisWeek : addDays(thisWeek, -7);
    while (w >= startOfWeek(created) && weekCount(h, w) >= target) { current++; w = addDays(w, -7); }
    let longest = 0;
    let run = 0;
    for (let wk = startOfWeek(created); wk <= thisWeek; wk = addDays(wk, 7)) {
      if (weekCount(h, wk) >= target) { run++; longest = Math.max(longest, run); } else if (wk !== thisWeek) run = 0;
    }
    return { current, longest, unit: "weeks" };
  }
  let current = 0;
  let k = h.log[today] ? today : addDays(today, -1);
  while (k >= created && h.log[k]) { current++; k = addDays(k, -1); }
  let longest = 0;
  let run = 0;
  for (const day of range(created, today)) {
    if (h.log[day]) { run++; longest = Math.max(longest, run); } else if (day !== today) run = 0;
  }
  return { current, longest, unit: "days" };
}

/** Share of expected check-ins done between from and to (inclusive), from the habit's creation day. */
export function habitRate(h, from, to) {
  const start = keyOf(h.createdAt) > from ? keyOf(h.createdAt) : from;
  if (start > to) return null;
  if (h.frequency === "weekly") {
    const target = h.target || 1;
    let expected = 0;
    let done = 0;
    for (let w = startOfWeek(start); w <= to; w = addDays(w, 7)) {
      expected += target;
      done += Math.min(target, weekCount(h, w));
    }
    return expected ? done / expected : null;
  }
  const days = range(start, to);
  return days.filter((d) => h.log[d]).length / days.length;
}

// ---------- goals ----------
export function goalProgress(goal, data) {
  if (goal.milestones.length) return goal.milestones.filter((m) => m.done).length / goal.milestones.length;
  const linked = data.tasks.filter((t) => t.goalId === goal.id);
  return linked.length ? linked.filter((t) => t.done).length / linked.length : goal.completedAt ? 1 : 0;
}
export function goalStatus(goal, data, today = todayKey()) {
  if (goal.completedAt || goalProgress(goal, data) >= 1) return "completed";
  if (goal.targetDate && goal.targetDate < today) return "delayed";
  return "active";
}

// ---------- challenges ----------
export function challengeStats(ch, today = todayKey()) {
  const end = addDays(ch.startDate, ch.length - 1);
  const last = today < end ? today : end;
  const days = range(ch.startDate, end).map((key, i) => ({
    key,
    day: i + 1,
    state: ch.log[key] ? "done" : key < today ? "missed" : key === today ? "today" : "upcoming",
  }));
  const done = days.filter((d) => d.state === "done").length;
  const missed = days.filter((d) => d.state === "missed").length;
  let streak = 0;
  let k = ch.log[last] ? last : addDays(last, -1);
  while (k >= ch.startDate && ch.log[k]) { streak++; k = addDays(k, -1); }
  let best = 0;
  let run = 0;
  for (const d of days) { if (d.state === "done") { run++; best = Math.max(best, run); } else if (d.state !== "today") run = 0; }
  const elapsed = Math.max(0, Math.min(ch.length, diffDays(last, ch.startDate) + 1));
  return {
    days, done, missed, streak, best, end, elapsed,
    progress: done / ch.length,
    rate: elapsed ? done / elapsed : 0,
    finished: today > end,
    started: today >= ch.startDate,
  };
}

// ---------- days, weeks, months ----------
export function dayStats(data, key) {
  const scheduled = tasksOn(data, key);
  const done = scheduled.filter((t) => t.done).length;
  const habits = dailyHabitsDue(data, key);
  const habitsDone = habits.filter((h) => h.log[key]).length;
  const focus = focusMinutesOn(data, key);
  const completed = completedOn(data, key);
  const milestones = data.goals.reduce((n, g) => n + g.milestones.filter((m) => m.done && keyOf(m.doneAt) === key).length, 0);
  const challengeDays = data.challenges.filter((c) => c.log[key]).length;
  const habitChecks = data.habits.filter((h) => h.log[key]).length;
  const journaled = data.journal[key] ? 1 : 0;
  const taskRate = scheduled.length ? done / scheduled.length : null;
  const habitRateValue = habits.length ? habitsDone / habits.length : null;
  const hasAnything = scheduled.length || habitChecks || focus;
  const score = hasAnything ? weighted([
    { value: taskRate, weight: 0.5 },
    { value: habitRateValue, weight: 0.35 },
    { value: clamp01(focus / 90), weight: 0.15 },
  ]) : 0;
  return {
    key,
    scheduled: scheduled.length,
    done,
    remaining: scheduled.length - done,
    taskRate,
    habitsDue: habits.length,
    habitsDone,
    habitRate: habitRateValue,
    focus,
    completedCount: completed.length,
    minutes: completed.reduce((n, t) => n + (t.spent || t.estimate || 0), 0),
    activity: completed.length + habitChecks + milestones + challengeDays + journaled,
    score,
  };
}

/** Consecutive days (ending today, or yesterday if today is still open) with at least 75% of daily habits done. */
export function habitDayStreak(data, today = todayKey()) {
  const ok = (k) => { const due = dailyHabitsDue(data, k); return due.length > 0 && due.filter((h) => h.log[k]).length / due.length >= 0.75; };
  let k = ok(today) ? today : addDays(today, -1);
  let n = 0;
  while (ok(k) && n < 3650) { n++; k = addDays(k, -1); }
  return n;
}

export function periodStats(data, from, to, today = todayKey()) {
  const last = to > today ? today : to;
  const days = last >= from ? range(from, last).map((k) => dayStats(data, k)) : [];
  const scheduled = days.reduce((n, d) => n + d.scheduled, 0);
  const done = days.reduce((n, d) => n + d.done, 0);
  let habitExpected = 0;
  let habitDone = 0;
  for (const h of data.habits) {
    if (h.archived || keyOf(h.createdAt) > last || last < from) continue;
    const start = keyOf(h.createdAt) > from ? keyOf(h.createdAt) : from;
    if (h.frequency === "daily") {
      const ks = range(start, last);
      habitExpected += ks.length;
      habitDone += ks.filter((k) => h.log[k]).length;
    } else {
      for (let w = startOfWeek(start); w <= last; w = addDays(w, 7)) {
        habitExpected += h.target || 1;
        habitDone += Math.min(h.target || 1, weekCount(h, w));
      }
    }
  }
  const milestones = data.goals.reduce((n, g) => n + g.milestones.filter((m) => m.done && keyOf(m.doneAt) >= from && keyOf(m.doneAt) <= last).length, 0);
  const goalTasks = data.tasks.filter((t) => t.goalId && t.done && keyOf(t.completedAt) >= from && keyOf(t.completedAt) <= last).length;
  const activeGoals = data.goals.filter((g) => keyOf(g.createdAt) <= last && (!g.completedAt || keyOf(g.completedAt) >= from));
  const weeks = Math.max(1, days.length / 7);
  const momentum = activeGoals.length ? clamp01((milestones * 2 + goalTasks) / (6 * weeks)) : null;
  const taskRate = scheduled ? done / scheduled : null;
  const habitRateValue = habitExpected ? habitDone / habitExpected : null;
  const score = days.length ? weighted([
    { value: taskRate, weight: 0.45 },
    { value: habitRateValue, weight: 0.35 },
    { value: momentum, weight: 0.2 },
  ]) : 0;
  const completedTasks = data.tasks.filter((t) => t.done && keyOf(t.completedAt) >= from && keyOf(t.completedAt) <= last);
  return {
    from, to, days, score, scheduled, done,
    taskRate, habitRate: habitRateValue, momentum,
    habitDone, habitExpected, milestones, goalTasks,
    completed: completedTasks.length,
    minutes: completedTasks.reduce((n, t) => n + (t.spent || t.estimate || 0), 0),
    focus: days.reduce((n, d) => n + d.focus, 0),
    avgDayScore: days.length ? Math.round(days.reduce((n, d) => n + d.score, 0) / days.length) : 0,
    activeDays: days.filter((d) => d.activity > 0).length,
  };
}

export const weekStats = (data, weekStart, today) => periodStats(data, weekStart, addDays(weekStart, 6), today);
export const monthStats = (data, monthKey, today) => periodStats(data, startOfMonth(monthKey), endOfMonth(monthKey), today);

/** The month before `monthKey`. While `monthKey` is still running, only its first N days, so the comparison is fair. */
export function previousMonthStats(data, monthKey, today) {
  const prevStart = addMonths(monthKey, -1);
  const running = endOfMonth(monthKey) > today;
  if (!running) return { ...monthStats(data, prevStart, today), partial: false };
  const elapsed = diffDays(today, startOfMonth(monthKey));
  const end = addDays(prevStart, elapsed) < endOfMonth(prevStart) ? addDays(prevStart, elapsed) : endOfMonth(prevStart);
  return { ...periodStats(data, prevStart, end, today), partial: true };
}

/** Plain-language reasons behind a weekly score, comparing it with the week before. */
export function explainScore(cur, prev) {
  const out = [];
  const diff = (a, b) => (a === null || b === null ? null : Math.round((a - b) * 100));
  const t = diff(cur.taskRate, prev.taskRate);
  const h = diff(cur.habitRate, prev.habitRate);
  const g = diff(cur.momentum, prev.momentum);
  if (cur.taskRate !== null) out.push({ label: "Task completion", value: pct(cur.taskRate), delta: t, weight: 45, note: `${cur.done} of ${cur.scheduled} planned tasks done` });
  if (cur.habitRate !== null) out.push({ label: "Habit consistency", value: pct(cur.habitRate), delta: h, weight: 35, note: `${cur.habitDone} of ${cur.habitExpected} check-ins` });
  if (cur.momentum !== null) out.push({ label: "Goal momentum", value: pct(cur.momentum), delta: g, weight: 20, note: `${cur.milestones} milestones, ${cur.goalTasks} goal tasks` });
  return out;
}

export function weekdayProfile(data, from, to, today) {
  const buckets = Array.from({ length: 7 }, () => ({ score: 0, n: 0, done: 0 }));
  for (const d of periodStats(data, from, to, today).days) {
    const i = (parseKey(d.key).getDay() + 6) % 7;
    buckets[i].score += d.score; buckets[i].n++; buckets[i].done += d.completedCount;
  }
  const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return buckets.map((b, i) => ({ day: names[i], score: b.n ? Math.round(b.score / b.n) : 0, tasks: b.n ? +(b.done / b.n).toFixed(1) : 0 }));
}

export function categoryBreakdown(data, from, to) {
  const map = {};
  for (const t of data.tasks) {
    const k = keyOf(t.completedAt);
    if (!t.done || k < from || k > to) continue;
    map[t.category] = map[t.category] || { tasks: 0, minutes: 0 };
    map[t.category].tasks++;
    map[t.category].minutes += t.spent || t.estimate || 0;
  }
  return map;
}

export function monthInsights(cur, prev, data, monthKey, today) {
  const tips = [];
  const better = [];
  const worse = [];
  const cmp = (label, a, b, fmt = (v) => `${pct(v)}%`) => {
    if (a === null || b === null) return;
    const d = Math.round((a - b) * 100);
    if (d >= 5) better.push(`${label} up ${d} pts (${fmt(b)} → ${fmt(a)})`);
    if (d <= -5) worse.push(`${label} down ${-d} pts (${fmt(b)} → ${fmt(a)})`);
  };
  cmp("Task completion", cur.taskRate, prev.taskRate);
  cmp("Habit consistency", cur.habitRate, prev.habitRate);
  if (cur.score - prev.score >= 5) better.push(`Average score rose from ${prev.score} to ${cur.score}`);
  if (prev.score - cur.score >= 5) worse.push(`Average score fell from ${prev.score} to ${cur.score}`);

  const from = startOfMonth(monthKey);
  const to = endOfMonth(monthKey) > today ? today : endOfMonth(monthKey);
  const cats = categoryBreakdown(data, from, to);
  const planned = {};
  for (const t of data.tasks) if (t.date >= from && t.date <= to) { planned[t.category] = planned[t.category] || { n: 0, done: 0 }; planned[t.category].n++; if (t.done) planned[t.category].done++; }
  const weakCat = Object.entries(planned).filter(([, v]) => v.n >= 4).sort((a, b) => a[1].done / a[1].n - b[1].done / b[1].n)[0];
  if (weakCat && weakCat[1].done / weakCat[1].n < 0.7) worse.push(`${weakCat[0][0].toUpperCase() + weakCat[0].slice(1)} tasks: only ${pct(weakCat[1].done / weakCat[1].n)}% finished`);

  const weakHabit = data.habits.filter((h) => !h.archived).map((h) => ({ h, r: habitRate(h, from, to) })).filter((x) => x.r !== null).sort((a, b) => a.r - b.r)[0];
  if (weakHabit && weakHabit.r < 0.6) { worse.push(`"${weakHabit.h.name}" kept only ${pct(weakHabit.r)}% of the time`); tips.push(`Attach "${weakHabit.h.name}" to something you already do daily, and keep it small enough to do on a bad day.`); }

  const profile = weekdayProfile(data, from, to, today).filter((d) => d.score > 0);
  if (profile.length >= 5) {
    const best = [...profile].sort((a, b) => b.score - a.score)[0];
    const worst = [...profile].sort((a, b) => a.score - b.score)[0];
    const full = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };
    if (best.score - worst.score >= 15) tips.push(`${full[best.day]} is your strongest day (${best.score}) and ${full[worst.day]} your weakest (${worst.score}). Plan deep work for ${full[best.day]}s and keep ${full[worst.day]}s lighter.`);
  }
  if (cur.taskRate !== null && cur.taskRate < 0.7) tips.push("You finish under 70% of planned tasks. Plan 1–2 fewer tasks a day and mark one as the must-do.");
  const overdue = overdueTasks(data, today).length;
  if (overdue >= 3) tips.push(`${overdue} tasks are overdue. Spend 15 minutes on Monday rescheduling or deleting them.`);
  if (!tips.length) tips.push("Keep the same rhythm and raise one target slightly next month, like one more habit check-in a week.");
  return { better, worse, tips };
}

export const lastNDays = (today, n) => range(addDays(today, -(n - 1)), today);
export const lastNWeeks = (today, n) => Array.from({ length: n }, (_, i) => addDays(startOfWeek(today), -7 * (n - 1 - i)));
export const lastNMonths = (today, n) => Array.from({ length: n }, (_, i) => addMonths(today, -(n - 1 - i)));
export { pct, weekdayShort };
