import React, { useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Check, Pause, Play, RotateCcw, SkipForward, X } from "lucide-react";
import { categoryOf } from "../../data/constants";
import { useStore } from "../../store/AppStore";
import { useUi } from "../../store/UiStore";
import { minutesLabel } from "../../utils/date";
import { focusMinutesOn } from "../../utils/stats";
import { useThemeColors } from "../ui";

const PRI = { high: 0, medium: 1, low: 2 };

/** Distraction-free screen: one task and the Pomodoro timer. */
export default function FocusOverlay() {
  const { data, actions, today } = useStore();
  const { focusOpen, setFocusOpen, timer, timerControls, focusMin, breakMin } = useUi();
  const colors = useThemeColors();

  const candidates = useMemo(() => data.tasks
    .filter((t) => !t.done && !t.dropped && t.date <= today)
    .sort((a, b) => (b.date === today) - (a.date === today) || PRI[a.priority] - PRI[b.priority])
    .slice(0, 12), [data.tasks, today]);
  const task = data.tasks.find((t) => t.id === timer.taskId) || null;

  useEffect(() => {
    if (focusOpen && !task && candidates[0]) timerControls.setTask(candidates[0].id);
  }, [focusOpen, task, candidates, timerControls]);

  useEffect(() => {
    if (!focusOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setFocusOpen(false);
      if (e.key === " " && !/input|select|textarea|button/i.test(e.target.tagName)) { e.preventDefault(); timer.running ? timerControls.pause() : timerControls.start(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusOpen, timer.running, timerControls, setFocusOpen]);

  if (!focusOpen) return null;
  const total = (timer.mode === "focus" ? focusMin : breakMin) * 60;
  const progress = 1 - timer.left / total;
  const size = 280;
  const r = 128;
  const c = 2 * Math.PI * r;
  const mm = String(Math.floor(timer.left / 60)).padStart(2, "0");
  const ss = String(timer.left % 60).padStart(2, "0");
  const ringColor = timer.mode === "focus" ? colors.rose : colors.teal;

  return createPortal(
    <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-y-auto bg-[rgb(var(--base)/.88)] p-6 backdrop-blur-2xl animate-scale-in" role="dialog" aria-modal="true" aria-label="Focus mode">
      <button type="button" className="icon-btn absolute right-5 top-5" onClick={() => setFocusOpen(false)} aria-label="Leave focus mode"><X size={16} /></button>
      <p className="text-xs font-semibold uppercase tracking-[.2em] text-muted">{timer.mode === "focus" ? "Focus" : "Break"} · round {timer.rounds + 1}</p>

      <div className="mt-4 w-full max-w-md text-center">
        {task ? (
          <>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{task.title}</h1>
            <p className="mt-2 text-sm text-muted">{categoryOf(task.category).label} · estimated {minutesLabel(task.estimate)} · {minutesLabel(task.spent || 0)} spent</p>
          </>
        ) : <h1 className="text-2xl font-semibold">Nothing pending. Enjoy the calm.</h1>}
      </div>

      <div className="relative my-8 grid place-items-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors.track} strokeWidth="10" />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={ringColor} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - progress)} style={{ transition: "stroke-dashoffset .3s linear", filter: `drop-shadow(0 0 18px ${ringColor})` }} />
        </svg>
        <div className="absolute text-center">
          <p className="text-6xl font-semibold num" aria-live="off">{mm}:{ss}</p>
          <p className="mt-1 text-sm text-muted">{timer.running ? (timer.mode === "focus" ? "Stay with it" : "Breathe") : "Paused"}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button type="button" className="icon-btn h-12 w-12" onClick={timerControls.reset} aria-label="Reset timer"><RotateCcw size={18} /></button>
        <button type="button" className="btn-primary h-16 w-16 rounded-full p-0" onClick={() => (timer.running ? timerControls.pause() : timerControls.start())} aria-label={timer.running ? "Pause" : "Start"}>
          {timer.running ? <Pause size={24} /> : <Play size={24} className="ml-1" />}
        </button>
        <button type="button" className="icon-btn h-12 w-12" onClick={timerControls.skip} aria-label="Skip to next phase"><SkipForward size={18} /></button>
      </div>

      <div className="mt-8 flex w-full max-w-md flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="focus-task">Task</label>
        <select id="focus-task" className="field flex-1" value={task?.id || ""} onChange={(e) => timerControls.setTask(e.target.value || null)}>
          <option value="">No task</option>
          {task && !candidates.includes(task) && <option value={task.id}>{task.title}</option>}
          {candidates.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
        {task && !task.done && <button type="button" className="btn-ghost" onClick={() => { actions.toggleTask(task.id); timerControls.setTask(candidates.find((t) => t.id !== task.id)?.id || null); }}><Check size={15} />Mark done</button>}
      </div>
      <p className="mt-6 text-xs text-faint">Focused today: {minutesLabel(focusMinutesOn(data, today))} · Space to start/pause · Esc to leave</p>
    </div>,
    document.body,
  );
}
