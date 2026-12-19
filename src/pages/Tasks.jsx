import React, { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertTriangle, CalendarDays, ChevronLeft, ChevronRight, List, ListChecks, Plus, Search } from "lucide-react";
import QuickAdd from "../components/tasks/QuickAdd";
import TaskForm from "../components/tasks/TaskForm";
import TaskRow from "../components/tasks/TaskRow";
import { Card, CardHeader, Empty, ProgressBar, Ring, Segmented, TONE } from "../components/ui";
import { CATEGORIES, PERIODS, PRIORITIES, categoryOf } from "../data/constants";
import { useStore } from "../store/AppStore";
import { addDays, addMonths, endOfMonth, fmt, fmtLong, fmtMonth, minutesLabel, range, relativeDay, startOfMonth, startOfWeek } from "../utils/date";
import { isOverdue, pct } from "../utils/stats";

const PRI_ORDER = { high: 0, medium: 1, low: 2 };

export default function Tasks() {
  const { data, actions, today } = useStore();
  const [params, setParams] = useSearchParams();
  const date = params.get("date") || today;
  const view = params.get("view") || "list";
  const [q, setQ] = useState(params.get("q") || "");
  const [status, setStatus] = useState(view === "overdue" ? "overdue" : "all");
  const [priority, setPriority] = useState("all");
  const [cats, setCats] = useState([]);
  const [month, setMonth] = useState(startOfMonth(date));
  const [editing, setEditing] = useState(null);

  const setParam = (patch) => { const next = new URLSearchParams(params); Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k))); setParams(next, { replace: true }); };
  const setDate = (k) => { setParam({ date: k === today ? null : k }); setMonth(startOfMonth(k)); };

  const matches = (t) => {
    if (priority !== "all" && t.priority !== priority) return false;
    if (cats.length && !cats.includes(t.category)) return false;
    if (status === "pending" && t.done) return false;
    if (status === "done" && !t.done) return false;
    if (status === "overdue" && !isOverdue(t, today)) return false;
    if (q.trim()) { const s = q.trim().toLowerCase(); if (!t.title.toLowerCase().includes(s) && !(t.notes || "").toLowerCase().includes(s)) return false; }
    return true;
  };

  const searching = q.trim() || status === "overdue";
  const dayTasks = data.tasks.filter((t) => t.date === date);
  const shown = (searching ? data.tasks : dayTasks).filter(matches).sort((a, b) => a.done - b.done || PRI_ORDER[a.priority] - PRI_ORDER[b.priority] || b.date.localeCompare(a.date));
  const overdue = data.tasks.filter((t) => isOverdue(t, today));
  const done = dayTasks.filter((t) => t.done).length;
  const estimate = dayTasks.reduce((n, t) => n + (t.estimate || 0), 0);
  const spent = dayTasks.reduce((n, t) => n + (t.spent || 0), 0);

  const calendar = useMemo(() => {
    const first = startOfWeek(month);
    const last = addDays(startOfWeek(endOfMonth(month)), 6);
    const byDay = {};
    for (const t of data.tasks) if (t.date >= first && t.date <= last && matches(t)) (byDay[t.date] = byDay[t.date] || []).push(t);
    return { days: range(first, last), byDay };
  }, [data.tasks, month, q, status, priority, cats]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 animate-fade-up">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
          <p className="text-sm text-muted">{fmtLong(date)} · {relativeDay(date, today)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <button type="button" className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day"><ChevronLeft size={16} /></button>
            <button type="button" className="btn-ghost h-9" onClick={() => setDate(today)}>Today</button>
            <button type="button" className="icon-btn" onClick={() => setDate(addDays(date, 1))} aria-label="Next day"><ChevronRight size={16} /></button>
            <label className="sr-only" htmlFor="task-date">Pick a date</label>
            <input id="task-date" type="date" className="field h-9 w-[150px] py-1" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </div>
          <Segmented label="View" value={view === "calendar" ? "calendar" : "list"} onChange={(v) => setParam({ view: v === "list" ? null : v })} options={[{ id: "list", label: "List" }, { id: "calendar", label: "Calendar" }]} size="md" />
          <button type="button" className="btn-primary" onClick={() => setEditing({ preset: { date } })}><Plus size={15} />New task</button>
        </div>
      </div>

      {/* Filters */}
      <Card delay={40} className="!p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <label className="sr-only" htmlFor="task-search">Search tasks</label>
            <input id="task-search" className="field pl-9" placeholder="Search all tasks…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Segmented label="Status" value={status} onChange={setStatus} options={[{ id: "all", label: "All" }, { id: "pending", label: "Pending" }, { id: "done", label: "Done" }, { id: "overdue", label: `Overdue${overdue.length ? ` ${overdue.length}` : ""}` }]} />
          <label className="sr-only" htmlFor="task-priority">Priority</label>
          <select id="task-priority" className="field w-auto py-2" value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="all">Any priority</option>
            {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => {
            const on = cats.includes(c.id);
            return (
              <button key={c.id} type="button" aria-pressed={on} onClick={() => setCats((list) => (on ? list.filter((x) => x !== c.id) : [...list, c.id]))}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${on ? `${TONE[c.color].soft} ${TONE[c.color].border}` : "border-line/15 text-muted hover:text-ink"}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${TONE[c.color].dot}`} />{c.label}
              </button>
            );
          })}
          {(cats.length || priority !== "all" || status !== "all" || q) ? <button type="button" className="text-xs font-semibold text-accent" onClick={() => { setCats([]); setPriority("all"); setStatus("all"); setQ(""); }}>Clear filters</button> : null}
        </div>
      </Card>

      {view === "calendar" ? (
        <Card delay={80}>
          <CardHeader title={fmtMonth(month)} extra={<>
            <button type="button" className="icon-btn h-8 w-8" onClick={() => setMonth(addMonths(month, -1))} aria-label="Previous month"><ChevronLeft size={15} /></button>
            <button type="button" className="icon-btn h-8 w-8" onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month"><ChevronRight size={15} /></button>
          </>} />
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-faint">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d}>{d}</span>)}
          </div>
          <div className="mt-1.5 grid grid-cols-7 gap-1.5">
            {calendar.days.map((k) => {
              const list = calendar.byDay[k] || [];
              const d = list.filter((t) => t.done).length;
              const inMonth = k.slice(0, 7) === month.slice(0, 7);
              const late = list.some((t) => isOverdue(t, today));
              return (
                <button key={k} type="button" onClick={() => { setDate(k); setParam({ date: k === today ? null : k, view: null }); }}
                  className={`flex min-h-[74px] flex-col rounded-2xl border p-1.5 text-left transition hover:border-accent/50 sm:min-h-[96px] sm:p-2 ${inMonth ? "border-line/15 bg-raised/30" : "border-transparent opacity-40"} ${k === date ? "ring-2 ring-accent/60" : ""}`}>
                  <span className={`text-xs font-semibold num ${k === today ? "grid h-6 w-6 place-items-center rounded-full bg-accent text-white" : ""}`}>{Number(k.slice(8))}</span>
                  {list.length > 0 && (
                    <>
                      <span className="mt-auto hidden space-y-0.5 sm:block">
                        {list.slice(0, 2).map((t) => <span key={t.id} className={`block truncate rounded-md px-1 text-[10px] ${t.done ? "text-faint line-through" : TONE[categoryOf(t.category).color].soft}`}>{t.title}</span>)}
                        {list.length > 2 && <span className="block px-1 text-[10px] text-faint">+{list.length - 2} more</span>}
                      </span>
                      <span className="mt-auto flex items-center gap-1 text-[10px] text-muted sm:mt-1"><span className={`h-1.5 w-1.5 rounded-full ${late ? "bg-rose" : d === list.length ? "bg-green" : "bg-amber"}`} /><span className="num">{d}/{list.length}</span></span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </Card>
      ) : (
        <div className="grid gap-3 xl:grid-cols-12">
          <Card delay={80} className="xl:col-span-8">
            {searching ? (
              <>
                <CardHeader title={status === "overdue" && !q ? "Overdue & missed" : `Results for “${q || "overdue"}”`} extra={`${shown.length} tasks`} />
                {shown.length ? <div>{shown.slice(0, 80).map((t) => <TaskRow key={t.id} task={t} showDate onEdit={(task) => setEditing({ task })} />)}</div>
                  : <Empty icon={ListChecks} title={status === "overdue" ? "Nothing overdue" : "No matching tasks"} text={status === "overdue" ? "You're on top of everything." : "Try another word or clear the filters."} />}
              </>
            ) : (
              <>
                <CardHeader title={`${relativeDay(date, today)}'s tasks`} extra={`${done}/${dayTasks.length} done`} />
                <QuickAdd date={date} />
                <div className="mt-4 space-y-5">
                  {PERIODS.map((p) => {
                    const list = shown.filter((t) => t.period === p.id);
                    return (
                      <section key={p.id} aria-label={p.label}>
                        <div className="mb-1 flex items-center justify-between px-2">
                          <p className="text-sm font-semibold">{p.label} <span className="font-normal text-faint">{p.hint}</span></p>
                          <button type="button" className="text-xs font-semibold text-accent" onClick={() => setEditing({ preset: { date, period: p.id } })}>+ Add</button>
                        </div>
                        {list.length ? list.map((t) => <TaskRow key={t.id} task={t} onEdit={(task) => setEditing({ task })} />) : <p className="rounded-2xl border border-dashed border-line/20 px-3 py-3 text-xs text-faint">Nothing here{cats.length || priority !== "all" || status !== "all" ? " with these filters" : ""}.</p>}
                      </section>
                    );
                  })}
                </div>
              </>
            )}
          </Card>

          <div className="space-y-3 xl:col-span-4">
            <Card delay={120}>
              <CardHeader title="Day summary" />
              <div className="flex items-center gap-4">
                <Ring value={dayTasks.length ? done / dayTasks.length : 0} size={84} stroke={8} color="blue"><span className="text-lg font-semibold num">{dayTasks.length ? pct(done / dayTasks.length) : 0}%</span></Ring>
                <dl className="grid flex-1 grid-cols-2 gap-2 text-sm">
                  <div><dt className="text-xs text-muted">Done</dt><dd className="font-semibold num">{done}</dd></div>
                  <div><dt className="text-xs text-muted">Pending</dt><dd className="font-semibold num">{dayTasks.length - done}</dd></div>
                  <div><dt className="text-xs text-muted">Planned time</dt><dd className="font-semibold num">{minutesLabel(estimate)}</dd></div>
                  <div><dt className="text-xs text-muted">Spent</dt><dd className="font-semibold num">{minutesLabel(spent)}</dd></div>
                </dl>
              </div>
              <div className="mt-4 space-y-2">
                {PRIORITIES.map((p) => {
                  const list = dayTasks.filter((t) => t.priority === p.id);
                  return (
                    <div key={p.id} className="flex items-center gap-3 text-xs">
                      <span className="w-14 font-semibold">{p.label}</span>
                      <ProgressBar value={list.length ? list.filter((t) => t.done).length / list.length : 0} color={p.color} height="h-1.5" />
                      <span className="w-8 text-right text-muted num">{list.filter((t) => t.done).length}/{list.length}</span>
                    </div>
                  );
                })}
              </div>
            </Card>
            <Card delay={160}>
              <CardHeader title="Overdue" extra={overdue.length ? <button type="button" className="font-semibold text-accent" onClick={() => setStatus("overdue")}>See all</button> : null} />
              {overdue.length ? (
                <>
                  <p className="mb-2 flex items-center gap-2 text-sm text-rose"><AlertTriangle size={15} />{overdue.length} {overdue.length === 1 ? "task needs" : "tasks need"} a decision</p>
                  {overdue.slice(0, 4).map((t) => <TaskRow key={t.id} task={t} compact onEdit={(task) => setEditing({ task })} />)}
                  <div className="mt-2 flex gap-2">
                    <button type="button" className="btn-ghost flex-1 text-xs" onClick={() => overdue.forEach((t) => actions.updateTask(t.id, { date: today, deadline: t.deadline && t.deadline < today ? today : t.deadline }))}>Move all to today</button>
                    <button type="button" className="btn-ghost flex-1 text-xs" onClick={() => overdue.forEach((t) => actions.updateTask(t.id, { dropped: true }))}>Let them go</button>
                  </div>
                </>
              ) : <Empty icon={ListChecks} title="All clear" text="No overdue or missed tasks." />}
            </Card>
            <Card delay={200} className="!p-3">
              <p className="text-xs leading-6 text-muted"><List size={14} className="mr-1.5 inline -translate-y-px" />Quick add understands <code className="rounded bg-line/15 px-1">#study</code> <code className="rounded bg-line/15 px-1">!high</code> <code className="rounded bg-line/15 px-1">@evening</code> <code className="rounded bg-line/15 px-1">45m</code> <code className="rounded bg-line/15 px-1">tomorrow</code>. Press <kbd className="rounded bg-line/15 px-1">N</kbd> anywhere.</p>
            </Card>
          </div>
        </div>
      )}
      <TaskForm open={!!editing} onClose={() => setEditing(null)} task={editing?.task} preset={editing?.preset} />
    </div>
  );
}
