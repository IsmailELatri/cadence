import React from "react";
import { NavLink } from "react-router-dom";
import { BarChart3, CheckSquare, Flame, LayoutGrid, Plus } from "lucide-react";
import { useUi } from "../../store/UiStore";

export default function MobileTabs() {
  const { setQuickAddOpen } = useUi();
  const item = (to, Icon, label, end) => (
    <NavLink to={to} end={end} className={({ isActive }) => `flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-medium transition ${isActive ? "text-accent" : "text-muted"}`}>
      <Icon size={19} />{label}
    </NavLink>
  );
  return (
    <nav aria-label="Quick navigation" className="glass fixed inset-x-3 bottom-3 z-30 flex items-center gap-1 rounded-3xl px-2 py-1.5 shadow-pop lg:hidden" style={{ "--surface-a": 0.85, paddingBottom: "max(6px, env(safe-area-inset-bottom))" }}>
      {item("/", LayoutGrid, "Today", true)}
      {item("/tasks", CheckSquare, "Tasks")}
      <button type="button" onClick={() => setQuickAddOpen(true)} aria-label="New task" className="btn-primary -mt-6 h-12 w-12 shrink-0 rounded-2xl p-0"><Plus size={20} /></button>
      {item("/habits", Flame, "Habits")}
      {item("/analytics", BarChart3, "Stats")}
    </nav>
  );
}
