import React, { useMemo, useState } from "react";
import { ArrowRightLeft, ChevronLeft, ChevronRight, GripVertical, Plus } from "lucide-react";
import TaskForm from "../components/tasks/TaskForm";
import { Card, CardHeader, Checkbox, ProgressBar, TONE } from "../components/ui";
import { categoryOf, priorityOf } from "../data/constants";
import { useStore } from "../store/AppStore";
import { addDays, fmt, fmtShort, minutesLabel, range, startOfWeek } from "../utils/date";
import { parseQuickTask } from "../utils/quickParse";

const CAPACITY = 360; // minutes of planned work that fit in a day

function DayColumn({ day, tasks, today, onDrop, onEdit }) {
  const { actions } = useStore();
  const [over, setOver] = useState(false);
  const [text, setText] = useState("");
  const load = tasks.reduce((n, t) => n + (t.done ? 0 : t.estimate || 0), 0);
  const done = tasks.filter((t) => t.done).length;
  return (
    <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); onDrop(e.dataTransfer.getData("text/task"), day); }}
      className={`flex min-h-[180px] flex-col rounded-2xl border p-2 2xl:min-h-[260px] transition ${over ? "border-accent/60 bg-accent/5" : "border-line/10 bg-raised/20"} ${day === today ? "ring-1 ring-accent/40" : ""}`}>
      <div className="px-1 pb-2">
        <p className="flex items-baseline justify-between"><span className={`text-sm font-semibold ${day === today ? "text-accent" : ""}`}>{fmt(day, { weekday: "short" })} <span className="font-normal text-muted">{fmt(day, { day: "numeric" })}</span></span><span className="text-[11px] text-faint num">{done}/{tasks.length}</span></p>
        <ProgressBar value={load / CAPACITY} color={load > CAPACITY ? "rose" : load > CAPACITY * 0.8 ? "amber" : "teal"} height="h-1" className="mt-1.5" />
        <p className="mt-1 text-[10px] text-faint">{minutesLabel(load)} left{load > CAPACITY ? " · overloaded" : ""}</p>
      </div>
      <ul className="flex-1 space-y-1">
        {tasks.map((t) => (
          <li key={t.id} draggable onDragStart={(e) => { e.dataTransfer.setData("text/task", t.id); e.dataTransfer.effectAllowed = "move"; }}
            className={`group flex cursor-grab items-start gap-1.5 rounded-xl bg-surface/70 px-1.5 py-1.5 text-xs shadow-sm transition active:cursor-grabbing ${t.done ? "opacity-55" : ""}`}>
            <GripVertical size={12} className="mt-0.5 shrink-0 text-faint" />
            <Checkbox checked={t.done} onChange={() => actions.toggleTask(t.id)} color={categoryOf(t.category).color} size={16} label={t.title} />
            <button type="button" onClick={() => onEdit(t)} className={`min-w-0 flex-1 text-left leading-snug ${t.done ? "line-through" : ""}`}>
              <span className="line-clamp-2">{t.title}</span>
              <span className="mt-0.5 flex items-center gap-1 text-[10px] text-faint"><span className={`h-1 w-1 rounded-full ${TONE[priorityOf(t.priority).color].dot}`} />{minutesLabel(t.estimate)}</span>
            </button>
          </li>
        ))}
      </ul>
      <form className="mt-2" onSubmit={(e) => { e.preventDefault(); const p = parseQuickTask(text, day); if (p.title) { actions.addTask({ ...p, date: day }); setText(""); } }}>
        <label className="sr-only" htmlFor={`add-${day}`}>Add task for {fmtShort(day)}</label>
        <input id={`add-${day}`} value={text} onChange={(e) => setText(e.target.value)} placeholder="+ Add" className="w-full rounded-lg bg-transparent px-2 py-1.5 text-xs outline-none placeholder:text-faint focus:bg-raised/60" />
      </form>
    </div>
  );
}

export default function Planner() {
  const { data, actions, toast, today } = useStore();
  const [week, setWeek] = useState(startOfWeek(today));
  const [editing, setEditing] = useState(null);
  const days = useMemo(() => range(week, addDays(week, 6)), [week]);
  const plan = { focus: "", priorities: ["", "", ""], ...data.weekPlans[week] };
  const byDay = useMemo(() => Object.fromEntries(days.map((d) => [d, data.tasks.filter((t) => t.date === d && !t.dropped).sort((a, b) => a.done - b.done || ["morning", "afternoon", "evening"].indexOf(a.period) - ["morning", "afternoon", "evening"].indexOf(b.period))])), [days, data.tasks]);
  const all = Object.values(byDay).flat();
  const lastWeekOpen = data.tasks.filter((t) => !t.done && !t.dropped && t.date >= addDays(week, -7) && t.date < week);

  const move = (id, day) => { if (!id) return; const t = data.tasks.find((x) => x.id === id); if (t && t.date !== day) { actions.updateTask(id, { date: day }); toast(`Moved to ${fmt(day, { weekday: "long" })}`); } };
  const setPriority = (i, v) => { const p = [...plan.priorities]; p[i] = v; actions.saveWeekPlan(week, { priorities: p }); };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 animate-fade-up">
        <div><h1 className="text-2xl font-semibold tracking-tight">Weekly plan</h1><p className="text-sm text-muted">Decide the week on Sunday or Monday. Drag tasks between days to rebalance.</p></div>
        <div className="flex items-center gap-1">
          <button type="button" className="icon-btn" onClick={() => setWeek(addDays(week, -7))} aria-label="Previous week"><ChevronLeft size={16} /></button>
          <button type="button" className="btn-ghost h-9" onClick={() => setWeek(startOfWeek(today))}>This week</button>
          <button type="button" className="icon-btn" onClick={() => setWeek(addDays(week, 7))} aria-label="Next week"><ChevronRight size={16} /></button>
        </div>
      </div>

      <div className="grid gap-3 xl:grid-cols-12">
        <Card delay={0} className="xl:col-span-5">
          <CardHeader title={`${fmtShort(week)} – ${fmtShort(addDays(week, 6))}`} extra={`${all.filter((t) => t.done).length}/${all.length} done`} />
          <label className="mb-1.5 block text-xs font-semibold text-muted" htmlFor="week-focus">Theme of the week</label>
          <input id="week-focus" className="field" value={plan.focus} onChange={(e) => actions.saveWeekPlan(week, { focus: e.target.value })} placeholder="e.g. Ship the portfolio, protect morning workouts" />
          <p className="mb-1.5 mt-4 text-xs font-semibold text-muted">Top 3 priorities</p>
          <ol className="space-y-2">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent/15 text-xs font-bold text-accent">{i + 1}</span>
                <label className="sr-only" htmlFor={`prio-${i}`}>Priority {i + 1}</label>
                <input id={`prio-${i}`} className="field py-2" value={plan.priorities[i] || ""} onChange={(e) => setPriority(i, e.target.value)} placeholder={["The one thing that matters most", "Second", "Third"][i]} />
              </li>
            ))}
          </ol>
        </Card>
        <Card delay={40} className="xl:col-span-7">
          <CardHeader title="Week load" />
          <div className="grid grid-cols-7 items-end gap-2" style={{ height: 120 }}>
            {days.map((d) => {
              const est = byDay[d].reduce((n, t) => n + (t.estimate || 0), 0);
              const done = byDay[d].filter((t) => t.done).reduce((n, t) => n + (t.estimate || 0), 0);
              return (
                <div key={d} className="flex h-full flex-col justify-end" title={`${fmt(d, { weekday: "long" })}: ${minutesLabel(est)} planned`}>
                  <div className="relative w-full overflow-hidden rounded-lg bg-line/10" style={{ height: `${Math.min(100, (est / CAPACITY) * 100) || 4}%` }}>
                    <span className={`absolute inset-x-0 bottom-0 ${est > CAPACITY ? "bg-rose" : "bg-teal"}`} style={{ height: `${est ? (done / est) * 100 : 0}%` }} />
                  </div>
                  <p className={`mt-1 text-center text-[11px] ${d === today ? "font-bold text-accent" : "text-muted"}`}>{fmt(d, { weekday: "narrow" })}</p>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted">Bar height = planned time against a {CAPACITY / 60}-hour day; the filled part is done. Red means overloaded.</p>
          {lastWeekOpen.length > 0 && week >= startOfWeek(today) && (
            <button type="button" className="btn-ghost mt-3 text-xs" onClick={() => { lastWeekOpen.forEach((t) => actions.updateTask(t.id, { date: week < today ? today : week })); toast(`${lastWeekOpen.length} tasks carried over`); }}>
              <ArrowRightLeft size={13} />Carry over {lastWeekOpen.length} unfinished from last week
            </button>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        {days.map((d) => <DayColumn key={d} day={d} tasks={byDay[d]} today={today} onDrop={move} onEdit={setEditing} />)}
      </div>
      <p className="flex items-center gap-1.5 text-xs text-faint"><Plus size={12} />Type in “+ Add” under a day to plan a task there. Quick-add shortcuts like #work and !high work here too.</p>
      <TaskForm open={!!editing} onClose={() => setEditing(null)} task={editing} />
    </div>
  );
}
