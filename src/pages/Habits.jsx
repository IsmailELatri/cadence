import React, { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BookOpen, Brain, ClipboardCheck, Droplets, Dumbbell, Flame, Footprints, Heart, Moon, Music, Pencil, PenLine, Plus, Salad, Smartphone, SmartphoneNfc, Sparkles, Sun, Trash2 } from "lucide-react";
import { Card, CardHeader, ChartTooltip, Checkbox, Empty, Field, Modal, ProgressBar, Ring, Segmented, Stat, TONE, useThemeColors } from "../components/ui";
import { HABIT_COLORS } from "../data/constants";
import { useStore } from "../store/AppStore";
import { addDays, endOfMonth, fmt, fmtShort, range, startOfMonth, startOfWeek, weekdayShort } from "../utils/date";
import { dailyHabitsDue, habitRate, habitStreaks, pct } from "../utils/stats";

export const HABIT_ICONS = { BookOpen, Brain, Droplets, SmartphoneNfc, Dumbbell, ClipboardCheck, Footprints, Heart, Moon, Music, PenLine, Salad, Smartphone, Sparkles, Sun };
export const HabitIcon = ({ name, ...props }) => { const I = HABIT_ICONS[name] || Sparkles; return <I {...props} />; };

function HabitForm({ open, onClose, habit }) {
  const { actions, toast } = useStore();
  const blank = { name: "", frequency: "daily", target: 3, color: "blue", icon: "Sparkles" };
  const [f, setF] = useState(blank);
  useEffect(() => { if (open) setF(habit ? { ...blank, ...habit } : blank); }, [open, habit]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = (e) => {
    e.preventDefault();
    if (!f.name.trim()) return;
    const clean = { name: f.name.trim(), frequency: f.frequency, target: f.frequency === "weekly" ? Math.min(7, Math.max(1, Number(f.target) || 1)) : 1, color: f.color, icon: f.icon };
    if (habit) actions.updateHabit(habit.id, clean); else actions.addHabit(clean);
    toast(habit ? "Habit updated" : "Habit created");
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={habit ? "Edit habit" : "New habit"} footer={<><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button type="submit" form="habit-form" className="btn-primary" disabled={!f.name.trim()}>{habit ? "Save" : "Create habit"}</button></>}>
      <form id="habit-form" onSubmit={submit} className="grid gap-4">
        <Field label="Habit"><input autoFocus className="field" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Read 10 pages" maxLength={60} /></Field>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Frequency"><Segmented size="md" label="Frequency" value={f.frequency} onChange={(v) => setF({ ...f, frequency: v })} options={[{ id: "daily", label: "Daily" }, { id: "weekly", label: "Weekly" }]} /></Field>
          {f.frequency === "weekly" && <Field label="Times per week"><input type="number" min="1" max="7" className="field w-24" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} /></Field>}
        </div>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-muted">Colour</span>
          <div className="flex gap-2">{HABIT_COLORS.map((c) => <button key={c} type="button" aria-label={c} aria-pressed={f.color === c} onClick={() => setF({ ...f, color: c })} className={`h-8 w-8 rounded-full ${TONE[c].bg} transition ${f.color === c ? "ring-2 ring-ink/70 ring-offset-2 ring-offset-transparent" : "opacity-70"}`} />)}</div>
        </div>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-muted">Icon</span>
          <div className="flex flex-wrap gap-2">{Object.keys(HABIT_ICONS).map((n) => <button key={n} type="button" aria-label={n} aria-pressed={f.icon === n} onClick={() => setF({ ...f, icon: n })} className={`grid h-9 w-9 place-items-center rounded-xl border transition ${f.icon === n ? `${TONE[f.color].soft} ${TONE[f.color].border}` : "border-line/15 text-muted"}`}><HabitIcon name={n} size={16} /></button>)}</div>
        </div>
      </form>
    </Modal>
  );
}

export default function Habits() {
  const { data, actions, today } = useStore();
  const colors = useThemeColors();
  const [editing, setEditing] = useState(null);
  const [span, setSpan] = useState("30");
  const habits = data.habits.filter((h) => !h.archived);
  const week = range(addDays(today, -6), today);
  const weekStart = startOfWeek(today);

  const stats = useMemo(() => habits.map((h) => ({
    h,
    streak: habitStreaks(h, today),
    week: habitRate(h, h.frequency === "weekly" ? weekStart : addDays(today, -6), today),
    month: habitRate(h, addDays(today, -29), today),
    weekCount: range(weekStart, addDays(weekStart, 6)).filter((k) => h.log[k]).length,
  })), [habits, today, weekStart]);

  const history = useMemo(() => range(addDays(today, -(Number(span) - 1)), today).map((k) => {
    const due = dailyHabitsDue(data, k);
    return { label: fmtShort(k), rate: due.length ? pct(due.filter((h) => h.log[k]).length / due.length) : 0 };
  }), [data, today, span]);

  const due = dailyHabitsDue(data, today);
  const doneToday = due.filter((h) => h.log[today]).length;
  const avg = (key) => { const v = stats.map((s) => s[key]).filter((x) => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
  const best = stats.reduce((m, s) => (s.streak.current > (m?.streak.current || 0) ? s : m), null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 animate-fade-up">
        <div><h1 className="text-2xl font-semibold tracking-tight">Habits</h1><p className="text-sm text-muted">Small actions, repeated. Tap a day to check it off.</p></div>
        <button type="button" className="btn-primary" onClick={() => setEditing({})}><Plus size={15} />New habit</button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card delay={0}><p className="label">Today</p><div className="mt-1 flex items-center justify-between"><p className="text-[28px] font-semibold num">{doneToday}<span className="text-base text-faint">/{due.length}</span></p><Ring value={due.length ? doneToday / due.length : 0} color="teal" /></div><p className="text-xs text-muted">daily habits done</p></Card>
        <Card delay={40}><p className="label">This week</p><p className="mt-1 text-[28px] font-semibold num">{pct(avg("week"))}%</p><ProgressBar value={avg("week")} color="violet" className="mt-1" /><p className="mt-1.5 text-xs text-muted">average consistency</p></Card>
        <Card delay={80}><p className="label">Last 30 days</p><p className="mt-1 text-[28px] font-semibold num">{pct(avg("month"))}%</p><ProgressBar value={avg("month")} color="blue" className="mt-1" /><p className="mt-1.5 text-xs text-muted">average consistency</p></Card>
        <Card delay={120}><p className="label">Best current streak</p><p className="mt-1 text-[28px] font-semibold num">{best?.streak.current || 0}<span className="text-base text-faint"> {best?.streak.unit || "days"}</span></p><p className="mt-1 truncate text-xs text-muted">{best ? best.h.name : "Start a habit"}</p></Card>
      </div>

      <Card delay={80}>
        <CardHeader title="Your habits" extra={`${habits.length} active`} />
        {habits.length ? (
          <div className="-mx-2 overflow-x-auto scroll-thin">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-faint">
                  <th className="px-2 pb-2 font-semibold">Habit</th>
                  {week.map((k) => <th key={k} className={`px-1 pb-2 text-center font-semibold ${k === today ? "text-accent" : ""}`}>{weekdayShort(k)}<span className="block text-[10px] font-medium normal-case">{fmt(k, { day: "numeric" })}</span></th>)}
                  <th className="px-2 pb-2 text-right font-semibold">Streak</th>
                  <th className="px-2 pb-2 text-right font-semibold">Best</th>
                  <th className="px-2 pb-2 font-semibold">Week</th>
                  <th className="px-2 pb-2 text-right font-semibold">30d</th>
                  <th className="px-2 pb-2"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-soft">
                {stats.map(({ h, streak, week: wk, month, weekCount }) => (
                  <tr key={h.id} className="group">
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-3">
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${TONE[h.color].soft}`}><HabitIcon name={h.icon} size={16} /></span>
                        <span className="min-w-0"><span className="block truncate font-medium">{h.name}</span><span className="text-xs text-muted">{h.frequency === "daily" ? "Every day" : `${h.target}× per week · ${weekCount}/${h.target} so far`}</span></span>
                      </div>
                    </td>
                    {week.map((k) => <td key={k} className="px-1 py-2.5 text-center"><span className="inline-flex"><Checkbox checked={!!h.log[k]} onChange={() => actions.toggleHabit(h.id, k)} color={h.color} label={`${h.name} on ${fmt(k, { weekday: "long" })}`} size={24} /></span></td>)}
                    <td className="px-2 py-2.5 text-right font-semibold num"><span className="inline-flex items-center gap-1"><Flame size={13} className={streak.current ? "text-amber" : "text-faint"} />{streak.current}</span></td>
                    <td className="px-2 py-2.5 text-right text-muted num">{streak.longest}</td>
                    <td className="w-28 px-2 py-2.5"><div className="flex items-center gap-2"><ProgressBar value={wk || 0} color={h.color} height="h-1.5" /><span className="w-9 text-right text-xs num">{wk === null ? "—" : `${pct(wk)}%`}</span></div></td>
                    <td className="px-2 py-2.5 text-right font-semibold num">{month === null ? "—" : `${pct(month)}%`}</td>
                    <td className="px-2 py-2.5">
                      <div className="flex justify-end gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                        <button type="button" className="icon-btn h-8 w-8" aria-label={`Edit ${h.name}`} onClick={() => setEditing({ habit: h })}><Pencil size={14} /></button>
                        <button type="button" className="icon-btn h-8 w-8 hover:!text-rose" aria-label={`Delete ${h.name}`} onClick={() => actions.deleteHabit(h.id)}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty icon={Flame} title="No habits yet" text="Pick one tiny habit you can do even on a busy day." action={<button type="button" className="btn-primary mt-1" onClick={() => setEditing({})}><Plus size={15} />Create your first habit</button>} />}
      </Card>

      {habits.length > 0 && (
        <div className="grid gap-3 xl:grid-cols-12">
          <Card delay={120} className="xl:col-span-7">
            <CardHeader title="Daily habit completion" extra={<Segmented label="Range" value={span} onChange={setSpan} options={[{ id: "30", label: "30d" }, { id: "90", label: "90d" }]} />} />
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={history} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
                <defs><linearGradient id="habitFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={colors.teal} stopOpacity={0.35} /><stop offset="100%" stopColor={colors.teal} stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke={colors.grid} strokeDasharray="3 4" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={28} tickMargin={8} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                <Tooltip content={<ChartTooltip formatter={(v) => `${v}%`} />} />
                <Area type="monotone" dataKey="rate" name="of daily habits" stroke={colors.teal} strokeWidth={2} fill="url(#habitFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
          <Card delay={160} className="xl:col-span-5">
            <CardHeader title="History" extra="last 12 weeks" />
            <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {habits.map((h) => {
                const days = range(addDays(startOfWeek(today), -77), addDays(startOfWeek(today), 6));
                return (
                  <li key={h.id}>
                    <p className="mb-1 flex items-center justify-between text-xs"><span className="truncate font-semibold">{h.name}</span><span className="text-faint num">{Object.keys(h.log).filter((k) => k >= days[0]).length} check-ins</span></p>
                    <div className="grid gap-[3px]" style={{ gridTemplateRows: "repeat(7, 11px)", gridAutoFlow: "column", gridAutoColumns: "11px" }} role="img" aria-label={`${h.name} history`}>
                      {days.map((k) => <span key={k} title={`${fmtShort(k)}${h.log[k] ? ": done" : ""}`} className={`rounded-[3px] ${k > today ? "bg-transparent" : h.log[k] ? TONE[h.color].bg : "bg-line/10"}`} />)}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card delay={200} className="xl:col-span-12">
            <CardHeader title="This month at a glance" />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {(() => {
                const from = startOfMonth(today);
                const to = endOfMonth(today) > today ? today : endOfMonth(today);
                const ranked = habits.map((h) => ({ h, r: habitRate(h, from, to) })).filter((x) => x.r !== null).sort((a, b) => b.r - a.r);
                return <>
                  <Stat label="Most consistent" value={ranked[0] ? `${pct(ranked[0].r)}%` : "—"} sub={ranked[0]?.h.name} tone="green" />
                  <Stat label="Needs attention" value={ranked.at(-1) ? `${pct(ranked.at(-1).r)}%` : "—"} sub={ranked.at(-1)?.h.name} tone="rose" />
                  <Stat label="Check-ins this month" value={habits.reduce((n, h) => n + Object.keys(h.log).filter((k) => k >= from).length, 0)} />
                  <Stat label="Perfect days" value={range(from, to).filter((k) => { const d = dailyHabitsDue(data, k); return d.length && d.every((h) => h.log[k]); }).length} sub="all daily habits done" />
                </>;
              })()}
            </div>
          </Card>
        </div>
      )}
      <HabitForm open={!!editing} onClose={() => setEditing(null)} habit={editing?.habit} />
    </div>
  );
}
