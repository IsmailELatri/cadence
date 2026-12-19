import React, { useMemo, useState } from "react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { BookOpenText, CheckCircle2, ChevronLeft, ChevronRight, Flame } from "lucide-react";
import Heatmap, { HeatLegend } from "../components/charts/Heatmap";
import { Card, CardHeader, ChartTooltip, Stat, TONE, useThemeColors } from "../components/ui";
import { categoryOf } from "../data/constants";
import { useStore } from "../store/AppStore";
import { addDays, addMonths, endOfMonth, fmt, fmtLong, keyOf, range, startOfMonth } from "../utils/date";
import { dayStats, pct } from "../utils/stats";

export default function Consistency() {
  const { data, today } = useStore();
  const colors = useThemeColors();
  const [endMonth, setEndMonth] = useState(startOfMonth(today));
  const [selected, setSelected] = useState(today);
  const to = endOfMonth(endMonth) > today ? today : endOfMonth(endMonth);
  const from = addMonths(endMonth, -11);

  const { days, stats, months } = useMemo(() => {
    const keys = range(from, to);
    const map = {};
    for (const k of keys) map[k] = dayStats(data, k);
    const firstUse = keys.find((k) => map[k].activity > 0) || from;
    const counted = keys.filter((k) => k >= firstUse);
    const active = counted.filter((k) => map[k].activity > 0);
    let longest = 0;
    let run = 0;
    for (const k of counted) { if (map[k].activity > 0) { run++; longest = Math.max(longest, run); } else run = 0; }
    let current = 0;
    let k = map[to]?.activity ? to : addDays(to, -1);
    while (map[k]?.activity > 0) { current++; k = addDays(k, -1); }
    const productive = counted.filter((x) => map[x].score >= 60).length;
    const total = counted.reduce((n, x) => n + map[x].activity, 0);
    const monthRows = Array.from({ length: 12 }, (_, i) => {
      const m = addMonths(endMonth, -11 + i);
      const ks = keys.filter((x) => x.startsWith(m.slice(0, 7)) && x >= firstUse);
      return { label: fmt(m, { month: "short" }), active: ks.filter((x) => map[x].activity > 0).length, rate: ks.length ? pct(ks.filter((x) => map[x].activity > 0).length / ks.length) : 0 };
    });
    const best = [...monthRows].sort((a, b) => b.rate - a.rate)[0];
    return { days: map, months: monthRows, stats: { active: active.length, elapsed: counted.length, longest, current, productive, total, best } };
  }, [data, from, to, endMonth]);

  const sel = days[selected] || dayStats(data, selected);
  const completed = data.tasks.filter((t) => t.done && keyOf(t.completedAt) === selected);
  const habits = data.habits.filter((h) => h.log[selected]);
  const entry = data.journal[selected];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 animate-fade-up">
        <div><h1 className="text-2xl font-semibold tracking-tight">Consistency</h1><p className="text-sm text-muted">Every square is a day. Darker means more done: tasks, habits, milestones, challenge days and reflections.</p></div>
        <div className="flex items-center gap-1">
          <button type="button" className="icon-btn" onClick={() => setEndMonth(addMonths(endMonth, -1))} aria-label="Previous month"><ChevronLeft size={16} /></button>
          <span className="w-40 text-center text-sm font-semibold">{fmt(from, { month: "short", year: "numeric" })} – {fmt(endMonth, { month: "short", year: "numeric" })}</span>
          <button type="button" className="icon-btn" onClick={() => setEndMonth(addMonths(endMonth, 1))} disabled={endMonth >= startOfMonth(today)} aria-label="Next month"><ChevronRight size={16} /></button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Active days" value={stats.active} sub={`of ${stats.elapsed} tracked`} />
        <Stat label="Consistency" value={`${stats.elapsed ? pct(stats.active / stats.elapsed) : 0}%`} sub="days with activity" tone="green" />
        <Stat label="Current streak" value={`${stats.current}d`} tone="amber" />
        <Stat label="Longest streak" value={`${stats.longest}d`} />
        <Stat label="Productive days" value={stats.productive} sub="score ≥ 60" tone="blue" />
        <Stat label="Best month" value={stats.best?.rate ? `${stats.best.rate}%` : "—"} sub={stats.best?.label} />
      </div>

      <Card delay={60}>
        <CardHeader title={`${stats.total.toLocaleString("en-US")} activities in 12 months`} extra={<HeatLegend />} />
        <Heatmap from={from} to={to} days={days} today={today} selected={selected} onSelect={setSelected} cell={14} gap={3} />
      </Card>

      <div className="grid gap-3 xl:grid-cols-12">
        <Card delay={100} className="xl:col-span-7">
          <CardHeader title="Active days per month" />
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={months} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
              <Tooltip cursor={{ fill: colors.grid }} content={<ChartTooltip formatter={(v, n, p) => `${v} days · ${p.payload.rate}%`} />} />
              <Bar dataKey="active" name="active" radius={[6, 6, 2, 2]}>
                {months.map((m, i) => <Cell key={m.label + i} fill={i === months.length - 1 ? colors.accent : colors.get("accent", 0.4)} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card delay={140} className="xl:col-span-5">
          <CardHeader title={fmtLong(selected)} extra={<span className="num">score {sel.score}</span>} />
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Tasks done" value={sel.completedCount} />
            <Stat label="Habits" value={habits.length} />
            <Stat label="Activities" value={sel.activity} />
          </div>
          <ul className="mt-3 max-h-48 space-y-1 overflow-y-auto scroll-thin">
            {completed.map((t) => <li key={t.id} className="flex items-center gap-2 text-sm"><CheckCircle2 size={14} className={TONE[categoryOf(t.category).color].text} /><span className="truncate">{t.title}</span></li>)}
            {habits.map((h) => <li key={h.id} className="flex items-center gap-2 text-sm"><Flame size={14} className={TONE[h.color].text} /><span className="truncate">{h.name}</span></li>)}
            {!completed.length && !habits.length && <li className="text-sm text-muted">Nothing recorded on this day.</li>}
          </ul>
          {entry && <p className="mt-3 flex gap-2 rounded-xl bg-line/[.07] p-3 text-sm"><BookOpenText size={14} className="mt-0.5 shrink-0 text-muted" />{entry.accomplished}</p>}
        </Card>
      </div>
    </div>
  );
}
