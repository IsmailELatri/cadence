import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createEmptyData, createSampleData } from "../data/sample";
import { todayKey } from "../utils/date";
import { uid } from "../utils/ids";

const STORAGE_KEY = "cadence:v1";
const Store = createContext(null);

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.tasks)) return { ...createEmptyData(), ...data, settings: { ...createEmptyData().settings, ...data.settings } };
    }
  } catch { /* fall through to sample data */ }
  return createSampleData();
}

export function isValidBackup(data) {
  return data && typeof data === "object" && Array.isArray(data.tasks) && Array.isArray(data.habits) && Array.isArray(data.goals);
}

export function AppStoreProvider({ children }) {
  const [data, setData] = useState(load);
  const [toasts, setToasts] = useState([]);
  const [today, setToday] = useState(todayKey);
  const saveTimer = useRef(null);

  // Persist (debounced) after every change.
  useEffect(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* storage full or blocked */ }
    }, 150);
    return () => clearTimeout(saveTimer.current);
  }, [data]);

  // Roll over at midnight.
  useEffect(() => {
    const id = setInterval(() => setToday((t) => (t === todayKey() ? t : todayKey())), 30000);
    return () => clearInterval(id);
  }, []);

  /** Mutate a deep copy of the data. */
  const update = useCallback((recipe) => {
    setData((prev) => {
      const next = structuredClone(prev);
      recipe(next);
      return next;
    });
  }, []);

  const toast = useCallback((message, options = {}) => {
    const id = uid("toast");
    setToasts((list) => [...list.slice(-3), { id, message, ...options }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), options.duration || 4200);
  }, []);
  const dismissToast = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const actions = useMemo(() => {
    const now = () => new Date().toISOString();
    /** Delete with a 5-second undo. */
    const removeWithUndo = (listName, id, label) => {
      let removed = null;
      let index = -1;
      update((d) => { index = d[listName].findIndex((x) => x.id === id); if (index >= 0) [removed] = d[listName].splice(index, 1); });
      toast(`${label} deleted`, { action: { label: "Undo", run: () => update((d) => { if (removed) d[listName].splice(Math.max(0, index), 0, removed); }) } });
    };
    return {
      // tasks
      addTask: (task) => {
        const t = { id: uid("t"), title: "", notes: "", category: "personal", priority: "medium", period: "morning", date: todayKey(), deadline: null, deadlineTime: null, estimate: 30, spent: 0, done: false, completedAt: null, goalId: null, createdAt: now(), ...task };
        update((d) => { d.tasks.push(t); });
        return t;
      },
      updateTask: (id, patch) => update((d) => { const t = d.tasks.find((x) => x.id === id); if (t) Object.assign(t, patch); }),
      toggleTask: (id) => update((d) => { const t = d.tasks.find((x) => x.id === id); if (t) { t.done = !t.done; t.completedAt = t.done ? now() : null; if (t.done) t.dropped = false; if (t.done && !t.spent) t.spent = t.estimate || 0; } }),
      deleteTask: (id) => removeWithUndo("tasks", id, "Task"),
      // habits
      addHabit: (habit) => update((d) => { d.habits.push({ id: uid("h"), name: "", icon: "Sparkles", color: "blue", frequency: "daily", target: 1, log: {}, archived: false, createdAt: now(), ...habit }); }),
      updateHabit: (id, patch) => update((d) => { const h = d.habits.find((x) => x.id === id); if (h) Object.assign(h, patch); }),
      toggleHabit: (id, key) => update((d) => { const h = d.habits.find((x) => x.id === id); if (!h) return; if (h.log[key]) delete h.log[key]; else h.log[key] = true; }),
      deleteHabit: (id) => removeWithUndo("habits", id, "Habit"),
      // goals
      addGoal: (goal) => { const g = { id: uid("g"), title: "", description: "", horizon: "short", targetDate: null, milestones: [], completedAt: null, createdAt: now(), ...goal }; update((d) => { d.goals.push(g); }); return g; },
      updateGoal: (id, patch) => update((d) => { const g = d.goals.find((x) => x.id === id); if (g) Object.assign(g, patch); }),
      deleteGoal: (id) => { update((d) => { d.tasks.forEach((t) => { if (t.goalId === id) t.goalId = null; }); }); removeWithUndo("goals", id, "Goal"); },
      addMilestone: (goalId, title) => update((d) => { const g = d.goals.find((x) => x.id === goalId); if (g) { g.milestones.push({ id: uid("m"), title, done: false, doneAt: null }); g.completedAt = null; } }),
      toggleMilestone: (goalId, mid) => update((d) => {
        const g = d.goals.find((x) => x.id === goalId); if (!g) return;
        const m = g.milestones.find((x) => x.id === mid); if (!m) return;
        m.done = !m.done; m.doneAt = m.done ? now() : null;
        g.completedAt = g.milestones.length && g.milestones.every((x) => x.done) ? now() : null;
      }),
      removeMilestone: (goalId, mid) => update((d) => { const g = d.goals.find((x) => x.id === goalId); if (g) g.milestones = g.milestones.filter((m) => m.id !== mid); }),
      // challenges
      addChallenge: (ch) => { const c = { id: uid("c"), title: "", objective: "", action: "", startDate: todayKey(), length: 30, log: {}, createdAt: now(), ...ch }; update((d) => { d.challenges.unshift(c); }); return c; },
      toggleChallengeDay: (id, key) => update((d) => { const c = d.challenges.find((x) => x.id === id); if (!c) return; if (c.log[key]) delete c.log[key]; else c.log[key] = true; }),
      deleteChallenge: (id) => removeWithUndo("challenges", id, "Challenge"),
      // journal
      saveJournal: (key, entry) => update((d) => { d.journal[key] = { ...d.journal[key], ...entry, savedAt: now() }; }),
      deleteJournal: (key) => update((d) => { delete d.journal[key]; }),
      // focus sessions
      logSession: (taskId, minutes) => update((d) => {
        d.sessions.push({ id: uid("s"), taskId, start: now(), minutes });
        const t = d.tasks.find((x) => x.id === taskId); if (t) t.spent = (t.spent || 0) + minutes;
      }),
      // weekly plan
      saveWeekPlan: (weekStart, patch) => update((d) => { d.weekPlans[weekStart] = { focus: "", priorities: ["", "", ""], ...d.weekPlans[weekStart], ...patch }; }),
      // settings & data
      setSettings: (patch) => update((d) => { Object.assign(d.settings, patch); }),
      replaceAll: (next) => setData({ ...createEmptyData(), ...next, settings: { ...createEmptyData().settings, ...next.settings } }),
      loadSample: () => setData(createSampleData()),
      clearAll: () => setData((prev) => ({ ...createEmptyData(), settings: { ...prev.settings } })),
    };
  }, [update, toast]);

  /** Switch theme with a circular reveal from the clicked point (falls back to an instant switch). */
  const setTheme = useCallback((theme, origin) => {
    const apply = () => { document.documentElement.dataset.theme = theme; flushSync(() => actions.setSettings({ theme })); };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) return apply();
    const x = origin?.x ?? window.innerWidth - 40;
    const y = origin?.y ?? 40;
    const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const transition = document.startViewTransition(apply);
    transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
      );
    }).catch(() => {});
  }, [actions]);

  useEffect(() => { document.documentElement.dataset.theme = data.settings.theme; }, [data.settings.theme]);

  const value = useMemo(() => ({ data, update, actions, toast, toasts, dismissToast, today, setTheme }), [data, update, actions, toast, toasts, dismissToast, today, setTheme]);
  return <Store.Provider value={value}>{children}</Store.Provider>;
}

export function useStore() {
  const ctx = useContext(Store);
  if (!ctx) throw new Error("useStore must be used inside AppStoreProvider");
  return ctx;
}
