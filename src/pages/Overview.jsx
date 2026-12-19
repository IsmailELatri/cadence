import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarClock, CheckCircle2, Flame, Plus, Sparkles, Target, Timer } from "lucide-react";
import Donut from "../components/charts/Donut";
import ProductivityChart from "../components/charts/ProductivityChart";
import TimeScrubber from "../components/charts/TimeScrubber";
import QuickAdd from "../components/tasks/QuickAdd";
import TaskForm from "../components/tasks/TaskForm";
import TaskRow from "../components/tasks/TaskRow";
import { AnimatedNumber, Card, CardHeader, Checkbox, Delta, Empty, MiniBars, ProgressBar, Ring, Segmented, Sparkline, TONE } from "../components/ui";
import { CATEGORIES, PERIODS, QUOTES, categoryOf } from "../data/constants";
import { useStore } from "../store/AppStore";
import { useUi } from "../store/UiStore";
import { addDays, diffDays, fmt, fmtLong, fmtShort, keyOf, minutesLabel, parseKey, range, relativeDay, startOfWeek } from "../utils/date";
import { categoryBreakdown, dailyHabitsDue, dayStats, goalProgress, goalStatus, habitDayStreak, habitStreaks, pct, upcomingDeadlines, weekStats } from "../utils/stats";

function greeting(date) {
  const h = date.getHours();
  return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function Overview() {
  const { data, actions, today } = useStore();
  const { viewDate, setFocusOpen } = useUi();
  const day = viewDate || today;
  const live = !viewDate;
  const [rangeDays, setRangeDays] = useState("30");
  const [editing, setEditing] = useState(null);

  const s = useMemo(() => {
    const d = dayStats(data, day);
    const prev = dayStats(data, addDays(day, -1));
    const last10 = range(addDays(day, -9), day).map((k) => dayStats(data, k));
    const last7 = last10.slice(-7);
    const week = weekStats(data, startOfWeek(day), day);
    const lastWeek = weekStats(data, addDays(startOfWeek(day), -7), day);
    const streak = habitDayStreak(data, day);
    const best = Math.max(0, ...data.habits.map((h) => habitStreaks(h, day).longest));
    const cats = categoryBreakdown(data, startOfWeek(day), day);
    return { d, prev, last10, last7, week, lastWeek, streak, best, cats };
  }, [data, day]);

  const chart = useMemo(() => {
    const n = Number(rangeDays);
    const keys = range(addDays(day, -(n - 1)), day);
    const rows = keys.map((k) => { const x = dayStats(data, k); return { key: k, label: n > 30 ? fmtShort(k) : fmt(k, { month: "short", day: "numeric" }), score: x.score, tasks: x.completedCount }; });
    const markers = data.goals.flatMap((g) => g.milestones.filter((m) => m.done && keyOf(m.doneAt) >= keys[0] && keyOf(m.doneAt) <= day).map((m) => ({ x: rows.find((r) => r.key === keyOf(m.doneAt))?.label, label: m.title, color: "violet" })));
    return { rows, markers: markers.filter((m) => m.x).slice(-4), avg: Math.round(rows.reduce((a, r) => a + r.score, 0) / rows.length) };
  }, [data, day, rangeDays]);

  const todaysTasks = data.tasks.filter((t) => t.date === day);
  const habits = dailyHabitsDue(data, day);
  const weekly = data.habits.filter((h) => h.frequency === "weekly" && !h.archived);
  const deadlines = upcomingDeadlines(data, day, 10).slice(0, 5);
  const goals = data.goals.map((g) => ({ g, p: goalProgress(g, data), st: goalStatus(g, data, day) })).filter((x) => x.st !== "completed").sort((a, b) => (a.g.targetDate || "9").localeCompare(b.g.targetDate || "9")).slice(0, 4);
  const quote = QUOTES[Math.abs(diffDays(day, "2024-01-01")) % QUOTES.length];
  const scoreDelta = s.prev.score || s.d.score ? s.d.score - s.prev.score : null;
  const weekDelta = s.lastWeek.score ? s.week.score - s.lastWeek.score : null;
  const catData = CATEGORIES.map((c) => ({ name: c.label, value: s.cats[c.id]?.minutes || 0, color: c.color }));
  const catTotal = catData.reduce((a, c) => a + c.value, 0);
  const now = new Date();
  const name = data.settings.name ? `, ${data.settings.name.split(" ")[0]}` : "";

  const activity = useMemo(() => {
    const items = [];
    for (const t of data.tasks) if (t.done && keyOf(t.completedAt) <= day && keyOf(t.completedAt) >= addDays(day, -2)) items.push({ at: t.completedAt, icon: CheckCircle2, tone: categoryOf(t.category).color, title: t.title, text: `Completed · ${categoryOf(t.category).label}` });
    for (const g of data.goals) for (const m of g.milestones) if (m.done && keyOf(m.doneAt) <= day && keyOf(m.doneAt) >= addDays(day, -14)) items.push({ at: m.doneAt, icon: Target, tone: "violet", title: m.title, text: `Milestone · ${g.title}` });
    return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  }, [data, day]);

  return (
    <div className="space-y-4">
      {/* Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-3 animate-fade-up">
        <div>
          <p className="text-sm text-muted">{fmtLong(day)}{live ? "" : " · past view"}</p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight sm:text-[28px]">{live ? greeting(now) : "Looking back"}{name}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted"><Sparkles size={14} className="mr-1.5 inline -translate-y-px text-amber" />“{quote[0]}” <span className="whitespace-nowrap text-faint">· {quote[1]}</span></p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-ghost" onClick={() => setFocusOpen(true)}><Timer size={15} />Focus mode</button>
          <button type="button" className="btn-primary" onClick={() => setEditing({ preset: { date: day } })}><Plus size={15} />New task</button>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Card delay={0} className="col-span-2 md:col-span-1">
          <p className="label">Productivity score</p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="text-[30px] font-semibold leading-tight"><AnimatedNumber value={s.d.score} /><span className="text-base text-faint">/100</span></p>
            <Sparkline values={s.last10.map((x) => x.score)} color="blue" width={84} />
          </div>
          <p className="mt-1 flex items-center gap-2 text-xs text-muted"><Delta value={scoreDelta} suffix="" />vs {relativeDay(addDays(day, -1), today).toLowerCase()}</p>
        </Card>
        <Card delay={40}>
          <p className="label">Tasks done</p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="text-[30px] font-semibold leading-tight"><AnimatedNumber value={s.d.done} /><span className="text-base text-faint">/{s.d.scheduled}</span></p>
            <MiniBars values={s.last10.map((x) => x.completedCount)} color="violet" />
          </div>
          <p className="mt-1 text-xs text-muted">{s.d.remaining} remaining{data.settings.dailyGoal ? ` · goal ${data.settings.dailyGoal}/day` : ""}</p>
        </Card>
        <Card delay={80}>
          <p className="label">Completion</p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="text-[30px] font-semibold leading-tight"><AnimatedNumber value={s.d.taskRate === null ? 0 : pct(s.d.taskRate)} />%</p>
            <Ring value={s.d.taskRate} color="amber" size={46} />
          </div>
          <p className="mt-1 text-xs text-muted">of {live ? "today's" : "that day's"} plan</p>
        </Card>
        <Card delay={120}>
          <p className="label">Habit streak</p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="text-[30px] font-semibold leading-tight"><AnimatedNumber value={s.streak} /><span className="text-base text-faint"> days</span></p>
            <span className={`grid h-11 w-11 place-items-center rounded-full ${s.streak ? "bg-amber/15 text-amber" : "bg-line/10 text-faint"}`}><Flame size={20} /></span>
          </div>
          <p className="mt-1 text-xs text-muted">≥75% of daily habits · best run {s.best}d</p>
        </Card>
        <Card delay={160}>
          <p className="label">Weekly score</p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="text-[30px] font-semibold leading-tight"><AnimatedNumber value={s.week.score} /><span className="text-base text-faint">/100</span></p>
            <Ring value={s.week.score / 100} color="rose" size={46} />
          </div>
          <p className="mt-1 flex items-center gap-2 text-xs text-muted"><Delta value={weekDelta} suffix="" />vs last week</p>
        </Card>
      </div>

      {/* Chart + side cards */}
      <div className="grid gap-3 xl:grid-cols-12">
        <Card delay={80} className="flex flex-col xl:col-span-7">
          <CardHeader title="Productivity over time" extra={<>
            <span className="hidden items-center gap-1.5 sm:flex"><span className="h-2 w-2 rounded-full bg-blue" />Score</span>
            <span className="hidden items-center gap-1.5 sm:flex"><span className="h-2 w-2 rounded-full bg-violet" />Tasks done</span>
            <Segmented label="Range" value={rangeDays} onChange={setRangeDays} options={[{ id: "7", label: "7d" }, { id: "30", label: "30d" }, { id: "90", label: "90d" }]} />
          </>} />
          {chart.markers.length > 0 && (
            <div className="mb-1 flex flex-wrap gap-1.5">
              {chart.markers.map((m) => <span key={m.label + m.x} className="chip text-muted"><span className="h-1.5 w-1.5 rounded-full bg-violet" />{m.label}</span>)}
            </div>
          )}
          <div className="min-h-[260px] flex-1"><ProductivityChart data={chart.rows} markers={chart.markers} height="100%" /></div>
          <p className="mt-2 text-xs text-muted">Average score over {rangeDays} days: <span className="font-semibold text-ink num">{chart.avg}</span></p>
        </Card>

        <div className="grid gap-3 sm:grid-cols-2 xl:col-span-5">
          <Card delay={120}>
            <CardHeader title="This week" extra={<span className="num">{s.week.score}/100</span>} />
            <div className="space-y-4">
              {[["Tasks", "completion", s.week.taskRate, "violet", `${s.week.done}/${s.week.scheduled}`], ["Habits", "consistency", s.week.habitRate, "teal", `${s.week.habitDone}/${s.week.habitExpected}`], ["Goals", "momentum", s.week.momentum, "blue", `${s.week.milestones} milestones · ${s.week.goalTasks} goal tasks`]].map(([a, b, v, tone, right]) => (
                <div key={a}>
                  <div className="mb-1.5 flex items-baseline justify-between text-sm"><span className="font-semibold">{a} <span className="font-normal text-faint">{b}</span></span><span className="font-semibold num">{v === null ? "—" : `${pct(v)}%`}</span></div>
                  <ProgressBar value={v || 0} color={tone} />
                  <p className="mt-1 text-[11px] text-faint">{right}</p>
                </div>
              ))}
            </div>
          </Card>
          <Card delay={160}>
            <CardHeader title="Today's habits" extra={<span className="num">{habits.filter((h) => h.log[day]).length}/{habits.length}</span>} />
            {habits.length ? (
              <ul className="space-y-1">
                {habits.map((h) => (
                  <li key={h.id} className="flex items-center gap-3 rounded-xl px-1 py-1.5">
                    <Checkbox checked={!!h.log[day]} onChange={() => actions.toggleHabit(h.id, day)} color={h.color} label={h.name} />
                    <span className={`flex-1 truncate text-sm ${h.log[day] ? "text-muted line-through decoration-line/40" : ""}`}>{h.name}</span>
                    <span className="flex items-center gap-1 text-xs text-faint num"><Flame size={12} className={TONE[h.color].text} />{habitStreaks(h, day).current}</span>
                  </li>
                ))}
                {weekly.map((h) => {
                  const done = range(startOfWeek(day), addDays(startOfWeek(day), 6)).filter((k) => h.log[k]).length;
                  return (
                    <li key={h.id} className="flex items-center gap-3 rounded-xl px-1 py-1.5">
                      <Checkbox checked={!!h.log[day]} onChange={() => actions.toggleHabit(h.id, day)} color={h.color} label={h.name} />
                      <span className="flex-1 truncate text-sm">{h.name}</span>
                      <span className="text-xs text-faint num">{done}/{h.target} wk</span>
                    </li>
                  );
                })}
              </ul>
            ) : <Empty icon={Flame} title="No habits yet" text="Small daily habits build your streak." action={<Link to="/habits" className="btn-ghost mt-1">Create a habit</Link>} />}
          </Card>
          <Card delay={200}>
            <CardHeader title="Time by category" extra="this week" />
            <div className="flex flex-wrap items-center gap-4">
              <Donut data={catData} center={`${Math.round(catTotal / 60)}h`} sub="tracked" size={104} formatter={(v) => minutesLabel(v)} />
              <ul className="min-w-[120px] flex-1 space-y-1.5 text-sm">
                {catData.filter((c) => c.value).sort((a, b) => b.value - a.value).slice(0, 4).map((c) => (
                  <li key={c.name} className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${TONE[c.color].dot}`} /><span className="flex-1 truncate">{c.name}</span><span className="text-xs text-muted num">{minutesLabel(c.value)}</span></li>
                ))}
                {!catTotal && <li className="text-xs text-muted">Complete tasks to see where your time goes.</li>}
              </ul>
            </div>
          </Card>
          <Card delay={240}>
            <CardHeader title="Upcoming deadlines" extra={<Link to="/tasks" className="hover:text-ink">All</Link>} />
            {deadlines.length ? (
              <ul className="space-y-2">
                {deadlines.map((t) => {
                  const d = diffDays(t.deadline, day);
                  return (
                    <li key={t.id} className="flex items-center gap-3">
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-xs font-bold ${d <= 0 ? "bg-rose/15 text-rose" : d <= 1 ? "bg-amber/15 text-amber" : "bg-line/10 text-muted"}`}>{fmt(t.deadline, { day: "numeric" })}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{t.title}</span><span className="text-xs text-muted">{relativeDay(t.deadline, day)}{t.deadlineTime ? ` · ${t.deadlineTime}` : ""}</span></span>
                    </li>
                  );
                })}
              </ul>
            ) : <Empty icon={CalendarClock} title="Nothing due soon" text="Deadlines in the next 10 days show up here." />}
          </Card>
        </div>
      </div>

      {/* Plan + goals + activity */}
      <div className="grid items-start gap-3 xl:grid-cols-12">
        <Card delay={120} className="xl:col-span-8">
          <CardHeader title={live ? "Today's plan" : `Plan for ${fmtShort(day)}`} extra={<Link to={`/tasks?date=${day}`} className="flex items-center gap-1 hover:text-ink">Open tasks<ArrowRight size={13} /></Link>} />
          <QuickAdd date={day} />
          {todaysTasks.length ? (
            <div className="mt-3 grid gap-3 lg:grid-cols-3">
              {PERIODS.map((p) => {
                const list = todaysTasks.filter((t) => t.period === p.id).sort((a, b) => a.done - b.done);
                return (
                  <div key={p.id} className="min-w-0">
                    <p className="mb-1 flex items-center justify-between px-2 text-xs font-semibold text-muted"><span>{p.label}</span><span className="text-faint num">{list.filter((t) => t.done).length}/{list.length}</span></p>
                    {list.length ? list.map((t) => <TaskRow key={t.id} task={t} compact onEdit={(task) => setEditing({ task })} />) : <p className="px-2 py-3 text-xs text-faint">Free</p>}
                  </div>
                );
              })}
            </div>
          ) : <Empty icon={CheckCircle2} title="Nothing planned yet" text="Add the 3 things that would make this day a win." />}
        </Card>

        <div className="grid gap-3 sm:grid-cols-2 xl:col-span-4 xl:grid-cols-1">
        <Card delay={160}>
          <CardHeader title="Active goals" extra={<Link to="/goals" className="hover:text-ink">All</Link>} />
          {goals.length ? (
            <ul className="space-y-4">
              {goals.map(({ g, p, st }) => (
                <li key={g.id}>
                  <Link to={`/goals?open=${g.id}`} className="group block">
                    <div className="flex items-baseline justify-between gap-2 text-sm"><span className="truncate font-medium group-hover:text-accent">{g.title}</span><span className="font-semibold num">{pct(p)}%</span></div>
                    <ProgressBar value={p} color={st === "delayed" ? "rose" : g.horizon === "long" ? "violet" : "blue"} className="mt-1.5" />
                    <p className={`mt-1 text-[11px] ${st === "delayed" ? "font-semibold text-rose" : "text-faint"}`}>{st === "delayed" ? "Delayed · " : ""}{g.targetDate ? `Target ${fmtShort(g.targetDate)}` : "No target date"}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty icon={Target} title="No active goals" action={<Link to="/goals" className="btn-ghost mt-1">Set a goal</Link>} />}
        </Card>

        <Card delay={200}>
          <CardHeader title="Recent activity" />
          {activity.length ? (
            <ul className="divide-soft">
              {activity.map((a) => (
                <li key={a.at + a.title} className="flex gap-2.5 py-2.5">
                  <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${TONE[a.tone].soft}`}><a.icon size={14} /></span>
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{a.title}</span><span className="block truncate text-[11px] text-muted">{a.text} · {fmt(keyOf(a.at), { month: "short", day: "numeric" })}</span></span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">Completed tasks and milestones appear here.</p>}
        </Card>
        </div>
      </div>

      <TimeScrubber />
      <TaskForm open={!!editing} onClose={() => setEditing(null)} task={editing?.task} preset={editing?.preset} />
    </div>
  );
}
