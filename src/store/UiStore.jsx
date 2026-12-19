import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "./AppStore";

const Ui = createContext(null);

function chime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.18, 0.36].forEach((t, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = [660, 880, 990][i];
      g.gain.setValueAtTime(0.12, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.32);
    });
  } catch { /* audio blocked */ }
}

/** UI state shared across pages: time travel, command palette, mobile nav, focus mode and the Pomodoro timer. */
export function UiProvider({ children }) {
  const { data, actions, toast } = useStore();
  const [viewDate, setViewDate] = useState(null); // null = live (today)
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  // ----- Pomodoro -----
  const focusMin = data.settings.focusMinutes || 25;
  const breakMin = data.settings.breakMinutes || 5;
  const [timer, setTimer] = useState({ mode: "focus", running: false, endsAt: null, left: focusMin * 60, taskId: null, rounds: 0 });
  const timerRef = useRef(timer);
  timerRef.current = timer;

  useEffect(() => {
    if (!timer.running) setTimer((t) => (t.running ? t : { ...t, left: (t.mode === "focus" ? focusMin : breakMin) * 60 }));
  }, [focusMin, breakMin]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!timer.running) return undefined;
    const id = setInterval(() => {
      const t = timerRef.current;
      const left = Math.max(0, Math.round((t.endsAt - Date.now()) / 1000));
      if (left > 0) return setTimer((s) => ({ ...s, left }));
      chime();
      if (t.mode === "focus") {
        if (t.taskId) actions.logSession(t.taskId, focusMin);
        toast(`Focus session done: ${focusMin} min logged. Take a ${breakMin}-minute break.`);
        if (document.hidden && "Notification" in window && Notification.permission === "granted") new Notification("Focus session complete", { body: "Time for a short break." });
        setTimer((s) => ({ ...s, mode: "break", running: false, endsAt: null, left: breakMin * 60, rounds: s.rounds + 1 }));
      } else {
        toast("Break is over. Ready for the next round?");
        setTimer((s) => ({ ...s, mode: "focus", running: false, endsAt: null, left: focusMin * 60 }));
      }
    }, 250);
    return () => clearInterval(id);
  }, [timer.running, actions, toast, focusMin, breakMin]);

  const timerControls = useMemo(() => ({
    start: (taskId) => setTimer((t) => ({ ...t, taskId: taskId === undefined ? t.taskId : taskId, running: true, endsAt: Date.now() + t.left * 1000 })),
    pause: () => setTimer((t) => ({ ...t, running: false, endsAt: null })),
    reset: () => setTimer((t) => ({ ...t, running: false, endsAt: null, left: (t.mode === "focus" ? focusMin : breakMin) * 60 })),
    skip: () => setTimer((t) => {
      const mode = t.mode === "focus" ? "break" : "focus";
      return { ...t, mode, running: false, endsAt: null, left: (mode === "focus" ? focusMin : breakMin) * 60 };
    }),
    setTask: (taskId) => setTimer((t) => ({ ...t, taskId })),
  }), [focusMin, breakMin]);

  // ----- keyboard shortcuts -----
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPaletteOpen((o) => !o); }
      const typing = /input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable;
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "n") { e.preventDefault(); setQuickAddOpen(true); }
      if (e.key === "f") { e.preventDefault(); setFocusOpen(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const goLive = useCallback(() => setViewDate(null), []);
  const value = useMemo(() => ({
    viewDate, setViewDate, goLive,
    paletteOpen, setPaletteOpen, navOpen, setNavOpen, focusOpen, setFocusOpen, quickAddOpen, setQuickAddOpen,
    timer, timerControls, focusMin, breakMin,
  }), [viewDate, goLive, paletteOpen, navOpen, focusOpen, quickAddOpen, timer, timerControls, focusMin, breakMin]);
  return <Ui.Provider value={value}>{children}</Ui.Provider>;
}

export function useUi() {
  const ctx = useContext(Ui);
  if (!ctx) throw new Error("useUi must be used inside UiProvider");
  return ctx;
}
