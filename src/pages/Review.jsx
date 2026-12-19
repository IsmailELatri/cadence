import React, { useMemo, useState } from "react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDownRight, ArrowUpRight, Award, CheckCircle2, ChevronLeft, ChevronRight, Copy, Lightbulb, Target, XCircle } from "lucide-react";
import { Card, CardHeader, ChartTooltip, Delta, Empty, ProgressBar, Stat, TONE, useThemeColors } from "../components/ui";
import { CATEGORIES } from "../data/constants";
import { useStore } from "../store/AppStore";
import { addDays, addMonths, endOfMonth, fmt, fmtMonth, fmtShort, keyOf, minutesLabel, startOfMonth, startOfWeek } from "../utils/date";
import { categoryBreakdown, challengeStats, goalStatus, habitRate, monthInsights, monthStats, pct, previousMonthStats, weekStats } from "../utils/stats";

export default function Review() {
  const { data, today, toast } = useStore();
  const colors = useThemeColors();
  const [month, setMonth] = useState(startOfMonth(today));
  const from = startOfMonth(month);
  const end = endOfMonth(month);
  const to = end > today ? today : end;
  const inProgress = end > today;

  const r = useMemo(() => {
    const cur = monthStats(data, month, today);
    const prev = previousMonthStats(data, month, today);
    const bestDays = [...cur.days].sort((a, b) => b.score - a.score || b.completedCount - a.completedCount).slice(0, 3);
    const habits = data.habits.filter((h) => !h.archived).map((h) => ({ h, rate: habitRate(h, from, to), prev: habitRate(h, addMonths(month, -1), addDays(from, -1)) })).filter((x) => x.rate !== null);
    const achieved = data.goals.filter((g) => g.completedAt && keyOf(g.completedAt) >= from && keyOf(g.completedAt) <= to);
    const missed = data.goals.filter((g) => !g.completedAt && g.targetDate && g.targetDate >= from && g.targetDate <= to && goalStatus(g, data, today) !== "completed");
    const challenges = data.challenges.map((c) => ({ c, s: challengeStats(c, today) })).filter(({ s }) => s.finished && s.end >= from && s.end <= to);
    const weeks = [];
    for (let w = startOfWeek(from); w <= to; w = addDays(w, 7)) weeks.push({ label: fmtShort(w > from ? w : from), score: weekStats(data, w, today).score });
    const cats = categoryBreakdown(data, from, to);
    const insights = monthInsights(cur, prev, data, month, today);
    return { cur, prev, bestDays, habits, achieved, missed, challenges, weeks, cats, insights };
  }, [data, month, today, from, to]);

  const { cur, prev } = r;
  const hasData = cur.days.some((d) => d.activity > 0);
  const catTotal = CATEGORIES.reduce((n, c) => n + (r.cats[c.id]?.minutes || 0), 0);

  function copyReport() {
    const lines = [
      `Monthly review: ${fmtMonth(month)}${inProgress ? " (in progress)" : ""}`,
      `Tasks completed: ${cur.completed} (last month ${prev.completed})`,
      `Completion rate: ${cur.taskRate === null ? "—" : pct(cur.taskRate) + "%"}`,
      `Average daily score: ${cur.avgDayScore} (last month ${prev.avgDayScore})`,
      `Active days: ${cur.activeDays}`,
      `Goals achieved: ${r.achieved.map((g) => g.title).join(", ") || "none"}`,
      `Goals not achieved: ${r.missed.map((g) => g.title).join(", ") || "none"}`,
      "", "Improved:", ...r.insights.better.map((x) => `+ ${x}`),
      "", "Needs attention:", ...r.insights.worse.map((x) => `- ${x}`),
      "", "Next month:", ...r.insights.tips.map((x) => `• ${x}`),
    ];
    navigator.clipboard?.writeText(lines.join("\n")).then(() => toast("Report copied"), () => toast("Couldn't copy the report"));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 animate-fade-up">
        <div><h1 className="text-2xl font-semibold tracking-tight">Monthly review</h1><p className="text-sm text-muted">{fmtMonth(month)}{inProgress ? ` · in progress, ${to.slice(8) * 1} of ${end.slice(8) * 1} days, compared with the same days last month` : " · complete, compared with last month"}</p></div>
        <div className="flex items-center gap-1">
          <button type="button" className="icon-btn" onClick={() => setMonth(addMonths(month, -1))} aria-label="Previous month"><ChevronLeft size={16} /></button>
          <span className="w-32 text-center text-sm font-semibold">{fmtMonth(month)}</span>
          <button type="button" className="icon-btn" onClick={() => setMonth(addMonths(month, 1))} disabled={month >= startOfMonth(today)} aria-label="Next month"><ChevronRight size={16} /></button>
          <button type="button" className="btn-ghost ml-2" onClick={copyReport}><Copy size={14} />Copy report</button>
        </div>
      </div>

      {!hasData ? <Card><Empty icon={Award} title="No activity this month" text="Complete tasks and habits and your review builds itself." /></Card> : <>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Stat label="Tasks completed" value={cur.completed} sub={<span className="flex items-center gap-1">vs {prev.completed} <Delta value={prev.completed ? Math.round(((cur.completed - prev.completed) / prev.completed) * 100) : null} /></span>} />
          <Stat label="Completion rate" value={cur.taskRate === null ? "—" : `${pct(cur.taskRate)}%`} sub={<Delta value={cur.taskRate !== null && prev.taskRate !== null ? Math.round((cur.taskRate - prev.taskRate) * 100) : null} suffix=" pts" />} />
          <Stat label="Avg daily score" value={cur.avgDayScore} sub={<span className="flex items-center gap-1">vs {prev.avgDayScore} <Delta value={prev.avgDayScore ? cur.avgDayScore - prev.avgDayScore : null} suffix="" /></span>} />
          <Stat label="Monthly score" value={cur.score} sub="tasks · habits · goals" tone="blue" />
          <Stat label="Active days" value={cur.activeDays} sub={`of ${cur.days.length}`} />
          <Stat label="Time on tasks" value={minutesLabel(cur.minutes)} sub={`${minutesLabel(cur.focus)} focused`} />
        </div>

        <div className="grid gap-3 xl:grid-cols-12">
          <Card delay={40} className="xl:col-span-4">
            <CardHeader title="Improved" />
            {r.insights.better.length ? <ul className="space-y-2">{r.insights.better.map((x) => <li key={x} className="flex gap-2 text-sm"><ArrowUpRight size={16} className="shrink-0 text-green" />{x}</li>)}</ul> : <p className="text-sm text-muted">No big gains versus last month. Steady is fine too.</p>}
          </Card>
          <Card delay={80} className="xl:col-span-4">
            <CardHeader title="Needs attention" />
            {r.insights.worse.length ? <ul className="space-y-2">{r.insights.worse.map((x) => <li key={x} className="flex gap-2 text-sm"><ArrowDownRight size={16} className="shrink-0 text-rose" />{x}</li>)}</ul> : <p className="text-sm text-muted">Nothing slipped noticeably. Nice.</p>}
          </Card>
          <Card delay={120} className="xl:col-span-4 border-amber/30">
            <CardHeader title="Next month" />
            <ul className="space-y-2">{r.insights.tips.map((x) => <li key={x} className="flex gap-2 text-sm"><Lightbulb size={16} className="shrink-0 text-amber" />{x}</li>)}</ul>
          </Card>
        </div>

        <div className="grid gap-3 xl:grid-cols-12">
          <Card delay={60} className="xl:col-span-5">
            <CardHeader title="Weekly scores" />
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={r.weeks} margin={{ top: 8, right: 0, left: -24, bottom: 0 }}>
                <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: colors.grid }} content={<ChartTooltip formatter={(v) => `${v}/100`} />} />
                <Bar dataKey="score" name="week score" radius={[6, 6, 2, 2]}>{r.weeks.map((w, i) => <Cell key={i} fill={w.score >= 70 ? colors.green : w.score >= 50 ? colors.blue : colors.rose} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
            <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wider text-faint">Best days</p>
            <ul className="space-y-1.5">{r.bestDays.map((d, i) => <li key={d.key} className="flex items-center gap-3 text-sm"><span className="grid h-6 w-6 place-items-center rounded-full bg-amber/15 text-xs font-bold text-amber">{i + 1}</span><span className="flex-1">{fmt(d.key, { weekday: "long", month: "short", day: "numeric" })}</span><span className="text-xs text-muted num">{d.completedCount} tasks · {d.score}</span></li>)}</ul>
          </Card>

          <Card delay={100} className="xl:col-span-4">
            <CardHeader title="Habits" extra="kept this month" />
            {r.habits.length ? (
              <ul className="space-y-3">{r.habits.sort((a, b) => b.rate - a.rate).map(({ h, rate, prev: p }) => (
                <li key={h.id}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-sm"><span className="truncate">{h.name}</span><span className="flex items-center gap-2"><span className="font-semibold num">{pct(rate)}%</span><Delta value={p === null ? null : Math.round((rate - p) * 100)} suffix="" /></span></div>
                  <ProgressBar value={rate} color={rate >= 0.7 ? "green" : rate >= 0.5 ? "amber" : "rose"} height="h-1.5" />
                </li>
              ))}</ul>
            ) : <p className="text-sm text-muted">No habits tracked this month.</p>}
            <p className="mt-3 text-xs text-muted">{r.habits.filter((x) => x.rate >= 0.7).length} of {r.habits.length} habits maintained (70%+).</p>
          </Card>

          <Card delay={140} className="xl:col-span-3">
            <CardHeader title="Goals & challenges" />
            <p className="mb-1.5 text-xs font-semibold text-muted">Achieved</p>
            {r.achieved.length ? r.achieved.map((g) => <p key={g.id} className="flex items-center gap-2 py-0.5 text-sm"><CheckCircle2 size={14} className="text-green" />{g.title}</p>) : <p className="text-sm text-faint">None this month</p>}
            <p className="mb-1.5 mt-4 text-xs font-semibold text-muted">Not achieved by target</p>
            {r.missed.length ? r.missed.map((g) => <p key={g.id} className="flex items-center gap-2 py-0.5 text-sm"><XCircle size={14} className="text-rose" />{g.title}</p>) : <p className="text-sm text-faint">None missed</p>}
            <p className="mb-1.5 mt-4 text-xs font-semibold text-muted">30-day challenges finished</p>
            {r.challenges.length ? r.challenges.map(({ c, s }) => <p key={c.id} className="flex items-center gap-2 py-0.5 text-sm"><Award size={14} className="text-violet" />{c.title} <span className="text-xs text-faint num">{pct(s.done / c.length)}%</span></p>) : <p className="text-sm text-faint">None finished</p>}
          </Card>
        </div>

        <Card delay={180}>
          <CardHeader title="Where the month went" extra={minutesLabel(catTotal)} />
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-line/10">
            {CATEGORIES.map((c) => <span key={c.id} className={`${TONE[c.color].bg} h-full transition-all`} style={{ width: `${catTotal ? ((r.cats[c.id]?.minutes || 0) / catTotal) * 100 : 0}%` }} title={c.label} />)}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {CATEGORIES.map((c) => <span key={c.id} className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${TONE[c.color].dot}`} />{c.label}<span className="text-muted num">{minutesLabel(r.cats[c.id]?.minutes || 0)} · {r.cats[c.id]?.tasks || 0} tasks</span></span>)}
          </div>
          {data.goals.some((g) => goalStatus(g, data, today) !== "completed") && <p className="mt-4 flex items-center gap-2 text-xs text-muted"><Target size={13} />Open goals carry into next month. Review their milestones on the Goals page.</p>}
        </Card>
      </>}
    </div>
  );
}
