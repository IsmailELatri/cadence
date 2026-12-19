// Realistic demo data, generated relative to today with a seeded random so it is stable between reloads.
import { addDays, parseKey, todayKey } from "../utils/date";

function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const at = (key, h, m = 0) => { const d = parseKey(key); d.setHours(h, m, 0, 0); return d.toISOString(); };

const TASKS = {
  study: [["Review React hooks notes", 45], ["Finish chapter of system design book", 60], ["Practice 3 algorithm problems", 50], ["Watch lecture on databases", 40], ["Flashcards: Spanish vocabulary", 20], ["Write summary of the article", 30]],
  work: [["Reply to client emails", 25], ["Prepare weekly status report", 40], ["Code review for teammate", 35], ["Fix login bug", 60], ["Team sync meeting", 30], ["Update project documentation", 45], ["Plan next sprint tasks", 30]],
  personal: [["Call mom", 20], ["Grocery shopping", 40], ["Clean the desk", 15], ["Pay electricity bill", 10], ["Plan weekend trip", 30], ["Laundry", 25]],
  fitness: [["Morning run 5 km", 35], ["Gym: upper body", 60], ["Stretching routine", 15], ["Yoga session", 30], ["Walk 8,000 steps", 50]],
  projects: [["Portfolio: build projects page", 90], ["Portfolio: write case study", 60], ["Side project: set up database", 75], ["Design landing page wireframe", 45], ["Deploy portfolio preview", 30]],
};
const CAT_KEYS = Object.keys(TASKS);
const PERIODS = ["morning", "afternoon", "evening"];

const REFLECT = {
  a: ["Finished the report early and had time to review code.", "Kept my morning run and studied for an hour.", "Shipped the projects page for my portfolio.", "Cleared my inbox and planned the week.", "Read 20 pages and finished all high-priority tasks.", "Had a focused deep-work block of 2 hours."],
  b: ["Got distracted by my phone in the afternoon.", "The meeting ran long and I skipped the gym.", "Underestimated the bug fix; it took twice as long.", "Went to bed late and started slow.", "Too many small tasks, no time for the big one."],
  c: ["Put the phone in another room during focus time.", "Start with the hardest task before checking messages.", "Plan one fewer task and protect the workout slot.", "Sleep before 23:30.", "Block 90 minutes for the portfolio before lunch."],
};

export function createSampleData(today = todayKey()) {
  const r = rng(20261219);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const HISTORY = 200;
  const start = addDays(today, -HISTORY);

  const goals = [
    { id: "g_portfolio", title: "Launch my portfolio website", description: "A personal site with 3 case studies, live on my own domain.", horizon: "short", targetDate: addDays(today, 20), createdAt: at(addDays(today, -45), 9),
      milestones: [["Pick a design direction", -40], ["Build the home page", -30], ["Build the projects page", -12], ["Write 3 case studies", null], ["Buy domain and deploy", null]] },
    { id: "g_marathon", title: "Run a half marathon", description: "Build up from 5 km to 21 km without injury.", horizon: "long", targetDate: addDays(today, 110), createdAt: at(addDays(today, -90), 9),
      milestones: [["Run 5 km without stopping", -80], ["Run 10 km", -38], ["Run 15 km", null], ["Sign up for a race", null], ["Run 21 km", null]] },
    { id: "g_books", title: "Read 24 books this year", description: "Two books a month, mixing fiction and non-fiction.", horizon: "long", targetDate: addDays(today, 200), createdAt: at(addDays(today, -170), 9),
      milestones: [["Books 1–4", -140], ["Books 5–8", -95], ["Books 9–12", -40], ["Books 13–16", null], ["Books 17–20", null], ["Books 21–24", null]] },
    { id: "g_react", title: "Finish the advanced React course", description: "All modules and the final project.", horizon: "short", targetDate: addDays(today, -15), createdAt: at(addDays(today, -75), 9),
      milestones: [["Modules 1–3", -60], ["Modules 4–6", -40], ["Final project", -22]] },
    { id: "g_spanish", title: "Hold a 10-minute conversation in Spanish", description: "Practise vocabulary daily and speak with a tutor weekly.", horizon: "short", targetDate: addDays(today, -4), createdAt: at(addDays(today, -60), 9),
      milestones: [["Learn 500 common words", -20], ["First tutor session", null], ["10-minute conversation", null]] },
  ].map((g) => ({
    ...g,
    milestones: g.milestones.map(([title, off], i) => ({ id: `${g.id}_m${i}`, title, done: off !== null, doneAt: off !== null ? at(addDays(today, off), 19) : null })),
    completedAt: g.id === "g_react" ? at(addDays(today, -22), 19) : null,
  }));

  const habits = [
    { id: "h_read", name: "Read 10 pages", icon: "BookOpen", color: "violet", frequency: "daily", base: 0.62 },
    { id: "h_meditate", name: "Meditate 10 min", icon: "Brain", color: "teal", frequency: "daily", base: 0.5 },
    { id: "h_water", name: "Drink 2 L of water", icon: "Droplets", color: "blue", frequency: "daily", base: 0.7 },
    { id: "h_nosocial", name: "No social media before noon", icon: "SmartphoneNfc", color: "rose", frequency: "daily", base: 0.45 },
    { id: "h_workout", name: "Workout", icon: "Dumbbell", color: "green", frequency: "weekly", target: 4, base: 0.55 },
    { id: "h_review", name: "Weekly review", icon: "ClipboardCheck", color: "amber", frequency: "weekly", target: 1, base: 0.2 },
  ].map((h) => ({ ...h, createdAt: at(start, 8), log: {}, archived: false }));

  const tasks = [];
  const sessions = [];
  let n = 0;
  for (let i = HISTORY; i >= -12; i--) {
    const key = addDays(today, -i);
    const dow = parseKey(key).getDay();
    const weekend = dow === 0 || dow === 6;
    const trend = Math.min(1, (HISTORY - i) / HISTORY); // users get better over time
    const vacation = i > 120 && i < 128;
    const past = i > 0;

    // habits
    if (past || i === 0) {
      for (const h of habits) {
        if (vacation && r() < 0.8) continue;
        if (i === 0 && r() < 0.5) continue;
        if (h.frequency === "daily") {
          const p = h.base + trend * 0.28 - (weekend ? 0.08 : 0);
          if (r() < p) h.log[key] = true;
        } else if (h.id === "h_workout") {
          if ([1, 2, 4, 6].includes(dow) && r() < h.base + trend * 0.35) h.log[key] = true;
        } else if (dow === 0 && r() < 0.45 + trend * 0.45) h.log[key] = true;
      }
    }

    // tasks
    const count = i === 0 ? 7 : weekend ? 2 + Math.floor(r() * 2) : 3 + Math.floor(r() * 4);
    if (i < 0 && r() < 0.45) continue;
    for (let j = 0; j < (i < 0 ? 1 + Math.floor(r() * 2) : count); j++) {
      const category = weekend ? pick(["personal", "fitness", "projects", "study"]) : pick(CAT_KEYS);
      const [title, estimate] = pick(TASKS[category]);
      const period = PERIODS[Math.min(2, Math.floor((j / Math.max(1, count)) * 3))];
      const priority = r() < 0.25 ? "high" : r() < 0.65 ? "medium" : "low";
      let done = false;
      if (past) done = !vacation && r() < 0.6 + trend * 0.28 + (priority === "high" ? 0.06 : 0);
      if (i === 0) done = j < 3;
      const hour = period === "morning" ? 9 : period === "afternoon" ? 14 : 19;
      const spent = done ? Math.round(estimate * (0.7 + r() * 0.7)) : 0;
      const task = {
        id: `t_${n++}`, title, notes: "", category, priority, period,
        date: key,
        deadline: (i <= 0 ? r() < 0.75 : r() < 0.3) ? addDays(key, Math.floor(r() * 3)) : null,
        deadlineTime: null,
        estimate, spent, done,
        completedAt: done ? at(key, hour + Math.floor(r() * 3), Math.floor(r() * 59)) : null,
        goalId: category === "projects" ? "g_portfolio" : category === "fitness" && r() < 0.4 ? "g_marathon" : category === "study" && title.includes("Spanish") ? "g_spanish" : null,
        createdAt: at(addDays(key, -1), 20),
      };
      tasks.push(task);
      if (done && r() < 0.55) sessions.push({ id: `s_${n}`, taskId: task.id, start: at(key, hour, 5), minutes: 25 * (1 + Math.floor(r() * 2)) });
    }
  }
  // Old unfinished tasks were let go ("dropped"); only the last few days stay overdue.
  tasks.forEach((t) => { if (!t.done && t.date < addDays(today, -6)) t.dropped = true; });
  // Pending work left on a few past days (shows up as overdue).
  tasks.filter((t) => !t.done && t.date < today && t.date >= addDays(today, -6)).slice(0, 4).forEach((t) => { t.priority = "high"; });
  // Today: a deadline this evening and a clear plan.
  const todays = tasks.filter((t) => t.date === today);
  if (todays[3]) { todays[3].deadline = today; todays[3].deadlineTime = "18:00"; todays[3].priority = "high"; }

  const challengeStart = addDays(today, -17);
  const active = { id: "c_study", title: "Study 2 hours every day", objective: "Build a daily deep-study habit for the React certification.", action: "2 hours of focused study (4 pomodoros)", startDate: challengeStart, length: 30, log: {}, createdAt: at(challengeStart, 8) };
  for (let i = 0; i < 18; i++) { const k = addDays(challengeStart, i); if (i === 17 ? false : r() < 0.82) active.log[k] = true; }
  const pastStart = addDays(today, -70);
  const finished = { id: "c_read", title: "Read 10 pages daily", objective: "Get back into reading every day.", action: "Read at least 10 pages", startDate: pastStart, length: 30, log: {}, createdAt: at(pastStart, 8) };
  for (let i = 0; i < 30; i++) if (r() < 0.86) finished.log[addDays(pastStart, i)] = true;

  const journal = {};
  for (let i = 60; i >= 1; i--) {
    if (r() < 0.35) continue;
    const key = addDays(today, -i);
    journal[key] = { accomplished: pick(REFLECT.a), notWell: pick(REFLECT.b), improve: pick(REFLECT.c), notes: r() < 0.3 ? "Felt good about the progress this week." : "", mood: 2 + Math.floor(r() * 3) + (i < 20 && r() < 0.5 ? 1 : 0), savedAt: at(key, 22) };
  }

  const weekPlans = {};
  return {
    version: 1,
    settings: { name: "Ismail", theme: "glass", focusMinutes: 25, breakMinutes: 5, notifications: false, dailyGoal: 5 },
    tasks, habits: habits.map(({ base, ...h }) => h), goals, challenges: [active, finished], journal, sessions, weekPlans,
  };
}

export function createEmptyData() {
  return {
    version: 1,
    settings: { name: "", theme: "glass", focusMinutes: 25, breakMinutes: 5, notifications: false, dailyGoal: 5 },
    tasks: [], habits: [], goals: [], challenges: [], journal: {}, sessions: [], weekPlans: {},
  };
}
