import React, { useMemo } from "react";
import { NavLink } from "react-router-dom";
import { BarChart3, BookOpenText, CalendarDays, CalendarRange, CheckSquare, Flame, Grid3x3, LayoutGrid, Settings, Swords, Target, X } from "lucide-react";
import { useStore } from "../../store/AppStore";
import { useUi } from "../../store/UiStore";
import { addDays, startOfWeek } from "../../utils/date";
import { challengeStats, dailyHabitsDue, dayStats, goalStatus, periodStats, weekStats } from "../../utils/stats";
import { ProgressBar, Sparkline } from "../ui";
import Logo from "./Logo";

export default function Sidebar({ collapsed }) {
  const { data, today } = useStore();
  const { navOpen, setNavOpen, viewDate } = useUi();

  const info = useMemo(() => {
    const d = dayStats(data, today);
    const due = dailyHabitsDue(data, today);
    const week = weekStats(data, startOfWeek(today), today);
    const spark = Array.from({ length: 7 }, (_, i) => weekStats(data, addDays(startOfWeek(today), -7 * (6 - i)), today).score);
    const ch = data.challenges.map((c) => ({ c, s: challengeStats(c, today) })).find((x) => x.s.started && !x.s.finished);
    return {
      tasks: d.remaining,
      habits: `${due.filter((h) => h.log[today]).length}/${due.length}`,
      goals: data.goals.filter((g) => goalStatus(g, data, today) !== "completed").length,
      challenge: ch ? `Day ${ch.s.elapsed}` : "",
      journal: Object.keys(data.journal).length,
      active: periodStats(data, addDays(today, -364), today, today).activeDays,
      week, spark,
    };
  }, [data, today]);

  const groups = [
    { label: "Today", items: [
      { to: "/", icon: LayoutGrid, label: "Overview", end: true, live: true },
      { to: "/tasks", icon: CheckSquare, label: "Tasks", count: info.tasks || "" },
      { to: "/planner", icon: CalendarRange, label: "Weekly plan" },
    ] },
    { label: "Growth", items: [
      { to: "/habits", icon: Flame, label: "Habits", count: info.habits },
      { to: "/goals", icon: Target, label: "Goals", count: info.goals },
      { to: "/challenges", icon: Swords, label: "30-day challenge", count: info.challenge },
      { to: "/consistency", icon: Grid3x3, label: "Consistency", count: `${info.active}d` },
    ] },
    { label: "Insight", items: [
      { to: "/analytics", icon: BarChart3, label: "Analytics", count: info.week.score },
      { to: "/journal", icon: BookOpenText, label: "Journal", count: info.journal },
      { to: "/review", icon: CalendarDays, label: "Monthly review" },
    ] },
  ];

  const initials = (data.settings.name || "You").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-2 pb-4 pt-1">
        <Logo collapsed={collapsed} />
        <button type="button" className="icon-btn lg:hidden" onClick={() => setNavOpen(false)} aria-label="Close menu"><X size={16} /></button>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto scroll-thin" aria-label="Main">
        {groups.map((g) => (
          <div key={g.label}>
            {!collapsed && <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[.08em] text-faint">{g.label}</p>}
            <ul className="space-y-0.5">
              {g.items.map(({ to, icon: Icon, label, count, end, live }) => (
                <li key={to}>
                  <NavLink to={to} end={end} onClick={() => setNavOpen(false)} title={collapsed ? label : undefined}
                    className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${isActive ? "bg-surface/80 text-ink shadow-glass" : "text-muted hover:bg-line/[.07] hover:text-ink"} ${collapsed ? "justify-center px-0" : ""}`}>
                    {({ isActive }) => (<>
                      <Icon size={17} className={isActive ? "text-accent" : ""} />
                      {!collapsed && <span className="flex-1 truncate">{label}</span>}
                      {!collapsed && live && <span className={`h-2 w-2 rounded-full ${viewDate ? "bg-amber" : "bg-green"} ${isActive ? "" : "opacity-60"}`} />}
                      {!collapsed && count !== undefined && count !== "" && <span className="text-xs text-faint num">{count}</span>}
                    </>)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {!collapsed && (
        <div className="mt-4 rounded-2xl bg-line/[.07] p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold"><span className="h-2 w-2 rounded-full bg-green animate-pulse2" />This week</span>
            <span className="font-semibold num">{info.week.score}/100</span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <ProgressBar value={info.week.score / 100} color="green" height="h-1.5" />
            <Sparkline values={info.spark} color="green" width={56} height={20} area={false} />
          </div>
        </div>
      )}
      <NavLink to="/settings" onClick={() => setNavOpen(false)} className={`mt-3 flex items-center gap-3 rounded-xl p-2 transition hover:bg-line/[.07] ${collapsed ? "justify-center" : ""}`}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue to-violet text-xs font-bold text-white">{initials}</span>
        {!collapsed && <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{data.settings.name || "Your name"}</span><span className="block text-xs text-muted">Settings & backup</span></span>}
        {!collapsed && <Settings size={15} className="text-faint" />}
      </NavLink>
    </div>
  );

  return (
    <>
      <aside className={`glass fixed inset-y-3 left-3 z-30 hidden rounded-3xl p-3 transition-[width] duration-300 lg:block ${collapsed ? "w-[76px]" : "w-[248px]"}`}>{content}</aside>
      {navOpen && (
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm lg:hidden" onClick={() => setNavOpen(false)}>
          <aside className="glass h-full w-[280px] p-3 animate-slide-in" style={{ "--surface-a": 0.92 }} onClick={(e) => e.stopPropagation()}>{content}</aside>
        </div>
      )}
    </>
  );
}
