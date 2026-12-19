import React, { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardHeader, ChartTooltip, Delta, ProgressBar, Ring, Segmented, Stat, TONE, useThemeColors } from "../components/ui";
import { CATEGORIES, PRIORITIES } from "../data/constants";
import { useStore } from "../store/AppStore";
import { addDays, fmt, fmtShort, keyOf, minutesLabel, range, startOfMonth, startOfWeek } from "../utils/date";
import { categoryBreakdown, explainScore, habitRate, lastNMonths, lastNWeeks, monthStats, pct, periodStats, previousMonthStats, weekStats, weekdayProfile } from "../utils/stats";

export default function Analytics() {
  const { data, today } = useStore();
  const c = useThemeColors();
  const [weekStart, setWeekStart] = useState(startOfWeek(today));
  const [tab, setTab] = useState("daily");
  const [by, setBy] = useState("category");

  const week = useMemo(() => {
    const cur = weekStats(data, weekStart, today);
    const prev = weekStats(data, addDays(weekStart, -7), today);
    return { cur, prev, factors: explainScore(cur, prev) };
  }, [data, weekStart, today]);

  const series = useMemo(() => {
    if (tab === "daily") return range(addDays(today, -13), today).map((k) => { const p = periodStats(data, k, k, today); return { label: fmt(k, { weekday: "short", day: "numeric" }), score: p.days[0]?.score || 0, done: p.completed, rate: p.taskRate === null ? null : pct(p.taskRate) }; });
    if (tab === "weekly") return lastNWeeks(today, 12).map((w) => { const p = weekStats(data, w, today); return { label: fmtShort(w), score: p.score, done: p.completed, rate: p.taskRate === null ? null : pct(p.taskRate) }; });
    return lastNMonths(today, 12).map((m) => { const p = monthStats(data, m, today); return { label: fmt(m, { month: "short" }), score: p.score, done: p.completed, rate: p.taskRate === null ? null : pct(p.taskRate) }; });
  }, [data, today, tab]);

  const last30 = useMemo(() => periodStats(data, addDays(today, -29), today, today), [data, today]);
  const prev30 = useMemo(() => periodStats(data, addDays(today, -59), addDays(today, -30), today), [data, today]);
  const weekdays = useMemo(() => weekdayProfile(data, addDays(today, -89), today, today), [data, today]);
  const bestDay = [...weekdays].sort((a, b) => b.score - a.score)[0];

  const breakdown = useMemo(() => {
    const from = addDays(today, -29);
    if (by === "category") {
      const map = categoryBreakdown(data, from, today);
      const planned = {};
      for (const t of data.tasks) if (t.date >= from && t.date <= today) { planned[t.category] = planned[t.category] || { n: 0, d: 0 }; planned[t.category].n++; if (t.done) planned[t.category].d++; }
      return CATEGORIES.map((x) => ({ label: x.label, color: x.color, minutes: map[x.id]?.minutes || 0, tasks: map[x.id]?.tasks || 0, rate: planned[x.id] ? planned[x.id].d / planned[x.id].n : 0 }));
    }
    return PRIORITIES.map((x) => {
      const list = data.tasks.filter((t) => t.priority === x.id && t.date >= from && t.date <= today);
      const done = list.filter((t) => t.done);
      return { label: x.label, color: x.color, minutes: done.reduce((n, t) => n + (t.spent || t.estimate || 0), 0), tasks: done.length, rate: list.length ? done.length / list.length : 0 };
    });
  }, [data, today, by]);
  const totalMin = breakdown.reduce((n, b) => n + b.minutes, 0);

  const habitBars = useMemo(() => data.habits.filter((h) => !h.archived).map((h) => ({ name: h.name, color: h.color, rate: habitRate(h, addDays(today, -29), today) })).filter((x) => x.rate !== null).sort((a, b) => b.rate - a.rate), [data.habits, today]);

  const estVsSpent = useMemo(() => {
    const done = data.tasks.filter((t) => t.done && keyOf(t.completedAt) >= addDays(today, -29) && t.estimate);
    const est = done.reduce((n, t) => n + t.estimate, 0);
    const sp = done.reduce((n, t) => n + (t.spent || t.estimate), 0);
    return { est, sp, ratio: est ? sp / est : 1 };
  }, [data.tasks, today]);

  const diff = week.cur.score - week.prev.score;
  const isThisWeek = weekStart === startOfWeek(today);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 animate-fade-up">
        <div><h1 className="text-2xl font-semibold tracking-tight">Analytics</h1><p className="text-sm text-muted">How you are doing, and why. All numbers come from your saved tasks, habits and goals.</p></div>
      </div>

      <div className="grid gap-3 xl:grid-cols-12">
        <Card delay={0} className="xl:col-span-5">
          <CardHeader title="Weekly score" extra={<>
            <button type="button" className="icon-btn h-8 w-8" onClick={() => setWeekStart(addDays(weekStart, -7))} aria-label="Previous week"><ChevronLeft size={15} /></button>
            <span className="w-28 text-center font-medium">{fmtShort(weekStart)} – {fmtShort(addDays(weekStart, 6))}</span>
            <button type="button" className="icon-btn h-8 w-8" onClick={() => setWeekStart(addDays(weekStart, 7))} disabled={isThisWeek} aria-label="Next week"><ChevronRight size={15} /></button>
          </>} />
          <div className="flex items-center gap-5">
            <Ring value={week.cur.score / 100} size={120} stroke={11} color={diff >= 0 ? "green" : "rose"}>
              <div className="text-center"><p className="text-3xl font-semibold num">{week.cur.score}</p><p className="text-[11px] text-muted">out of 100</p></div>
            </Ring>
            <div className="min-w-0 flex-1">
              <p className={`flex items-center gap-1.5 text-sm font-semibold ${diff >= 0 ? "text-green" : "text-rose"}`}>{diff >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}{diff === 0 ? "Same as last week" : diff > 0 ? `Up ${diff} points` : `Down ${-diff} points`}</p>
              <p className="mt-1 text-sm text-muted">Last week: <span className="font-semibold text-ink num">{week.prev.score}</span>{isThisWeek ? " · this week is still in progress" : ""}</p>
              <p className="mt-2 text-xs text-faint">Score = 45% task completion + 35% habit consistency + 20% goal momentum.</p>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">What influenced it</p>
            {week.factors.length ? week.factors.map((f) => (
              <div key={f.label}>
                <div className="mb-1 flex items-center justify-between gap-2 text-sm"><span className="font-medium">{f.label} <span className="text-xs text-faint">· {f.weight}%</span></span><span className="flex items-center gap-2"><span className="font-semibold num">{f.value}%</span><Delta value={f.delta} suffix="" /></span></div>
                <ProgressBar value={f.value / 100} color={f.label.startsWith("Task") ? "violet" : f.label.startsWith("Habit") ? "teal" : "blue"} height="h-1.5" />
                <p className="mt-1 text-[11px] text-faint">{f.note}</p>
              </div>
            )) : <p className="text-sm text-muted">No data for this week yet.</p>}
          </div>
        </Card>

        <Card delay={40} className="xl:col-span-7">
          <CardHeader title="Productivity trend" extra={<Segmented label="Period" value={tab} onChange={setTab} options={[{ id: "daily", label: "Daily" }, { id: "weekly", label: "Weekly" }, { id: "monthly", label: "Monthly" }]} />} />
          <ResponsiveContainer width="100%" height={290}>
            <ComposedChart data={series} margin={{ top: 8, right: 0, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={c.grid} strokeDasharray="3 4" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={8} />
              <YAxis yAxisId="s" domain={[0, 100]} tickLine={false} axisLine={false} width={44} />
              <YAxis yAxisId="d" orientation="right" tickLine={false} axisLine={false} width={30} allowDecimals={false} />
              <Tooltip cursor={{ fill: c.grid }} content={<ChartTooltip formatter={(v, n) => (n === "score" ? `${v}/100` : n === "completion" ? `${v}%` : v)} />} />
              <Bar yAxisId="d" dataKey="done" name="tasks done" radius={[6, 6, 2, 2]} fill={c.get("c-violet", 0.45)} animationDuration={600} />
              <Line yAxisId="s" dataKey="score" name="score" type="monotone" stroke={c.blue} strokeWidth={2.4} dot={{ r: 2.5, fill: c.blue }} animationDuration={600} />
              <Line yAxisId="s" dataKey="rate" name="completion" type="monotone" stroke={c.teal} strokeWidth={1.8} strokeDasharray="4 4" dot={false} connectNulls animationDuration={600} />
            </ComposedChart>
          </ResponsiveContainer>
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue" />Score</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-teal" />Completion rate</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-violet/50" />Tasks done</span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Tasks done · 30d" value={last30.completed} sub={<Delta value={prev30.completed ? Math.round(((last30.completed - prev30.completed) / prev30.completed) * 100) : null} />} />
        <Stat label="Completion rate · 30d" value={`${last30.taskRate === null ? 0 : pct(last30.taskRate)}%`} sub={<Delta value={last30.taskRate !== null && prev30.taskRate !== null ? Math.round((last30.taskRate - prev30.taskRate) * 100) : null} suffix=" pts" />} />
        <Stat label="Time on tasks · 30d" value={minutesLabel(last30.minutes)} sub={`${minutesLabel(last30.focus)} in focus sessions`} />
        <Stat label="Avg tasks per day" value={(last30.completed / 30).toFixed(1)} sub={`best day: ${bestDay?.day || "—"}`} />
      </div>

      <div className="grid gap-3 xl:grid-cols-12">
        <Card delay={60} className="xl:col-span-4">
          <CardHeader title="Most productive days" extra="last 90 days" />
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={weekdays} margin={{ top: 8, right: 0, left: -24, bottom: 0 }}>
              <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis domain={[0, 100]} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: c.grid }} content={<ChartTooltip formatter={(v, n, p) => `${v} avg · ${p.payload.tasks} tasks/day`} />} />
              <Bar dataKey="score" name="" radius={[6, 6, 2, 2]}>{weekdays.map((d) => <Cell key={d.day} fill={d.day === bestDay?.day ? c.green : c.get("c-green", 0.35)} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-1 text-xs text-muted">{bestDay?.score ? `${bestDay.day} is your strongest day on average (${bestDay.score}).` : "Not enough data yet."}</p>
        </Card>

        <Card delay={100} className="xl:col-span-4">
          <CardHeader title="Where your time goes" extra={<Segmented label="Group by" value={by} onChange={setBy} options={[{ id: "category", label: "Category" }, { id: "priority", label: "Priority" }]} />} />
          <ul className="space-y-3.5">
            {breakdown.map((b) => (
              <li key={b.label}>
                <div className="mb-1 flex items-baseline justify-between text-sm"><span className="font-medium">{b.label}</span><span className="flex items-baseline gap-2"><span className="font-semibold num">{minutesLabel(b.minutes)}</span><span className="text-xs text-faint num">{totalMin ? pct(b.minutes / totalMin) : 0}%</span></span></div>
                <ProgressBar value={totalMin ? b.minutes / totalMin : 0} color={b.color} height="h-1.5" />
                <p className="mt-1 text-[11px] text-faint">{b.tasks} done · {pct(b.rate)}% of planned finished</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-xl bg-line/[.07] p-3 text-xs text-muted">Estimates vs reality: you spent <span className="font-semibold text-ink">{minutesLabel(estVsSpent.sp)}</span> on work estimated at {minutesLabel(estVsSpent.est)} ({estVsSpent.ratio >= 1 ? `${Math.round((estVsSpent.ratio - 1) * 100)}% over` : `${Math.round((1 - estVsSpent.ratio) * 100)}% under`}).</p>
        </Card>

        <Card delay={140} className="xl:col-span-4">
          <CardHeader title="Habit consistency" extra="last 30 days" />
          {habitBars.length ? (
            <ul className="space-y-3">
              {habitBars.map((h) => (
                <li key={h.name}>
                  <div className="mb-1 flex justify-between text-sm"><span className="truncate pr-2">{h.name}</span><span className={`font-semibold num ${h.rate < 0.5 ? "text-rose" : ""}`}>{pct(h.rate)}%</span></div>
                  <ProgressBar value={h.rate} color={h.color} height="h-1.5" />
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">Create habits to see consistency.</p>}
          <div className="mt-4"><p className="mb-1 text-xs text-muted">Habit check-ins vs expected, last 12 weeks</p>
            <ResponsiveContainer width="100%" height={70}>
              <LineChart data={lastNWeeks(today, 12).map((w) => { const p = weekStats(data, w, today); return { label: fmtShort(w), rate: p.habitRate === null ? 0 : pct(p.habitRate) }; })} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                <Tooltip content={<ChartTooltip formatter={(v) => `${v}%`} />} />
                <Line dataKey="rate" name="habits" type="monotone" stroke={c.teal} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card delay={180}>
        <CardHeader title="Monthly performance" extra={<span>this month vs the same days last month</span>} />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {(() => {
            const m = monthStats(data, today, today);
            const p = previousMonthStats(data, today, today);
            const row = (label, a, b, fmtv = (v) => v, unit = "") => <Stat key={label} label={label} value={fmtv(a)} sub={<span className="flex items-center gap-1.5">last month {fmtv(b)} <Delta value={typeof a === "number" && typeof b === "number" ? Math.round(a - b) : null} suffix={unit} /></span>} />;
            return [
              row("Score", m.score, p.score),
              row("Tasks done", m.completed, p.completed),
              row("Completion", m.taskRate === null ? 0 : pct(m.taskRate), p.taskRate === null ? 0 : pct(p.taskRate), (v) => `${v}%`, " pts"),
              row("Active days", m.activeDays, p.activeDays),
            ];
          })()}
        </div>
      </Card>
      <p className="text-center text-xs text-faint">Tip: the colours match the categories everywhere: <span className={TONE.violet.text}>Study</span> · <span className={TONE.blue.text}>Work</span> · <span className={TONE.rose.text}>Personal</span> · <span className={TONE.green.text}>Fitness</span> · <span className={TONE.teal.text}>Projects</span></p>
    </div>
  );
}
