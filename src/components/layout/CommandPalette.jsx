import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { ArrowRight, BookOpenText, CheckSquare, Flame, Plus, Search, Swords, Target, Timer } from "lucide-react";
import { useStore } from "../../store/AppStore";
import { useUi } from "../../store/UiStore";
import { fmtShort } from "../../utils/date";

const PAGES = [["Overview", "/"], ["Tasks", "/tasks"], ["Weekly plan", "/planner"], ["Habits", "/habits"], ["Goals", "/goals"], ["30-day challenge", "/challenges"], ["Consistency heatmap", "/consistency"], ["Analytics", "/analytics"], ["Journal", "/journal"], ["Monthly review", "/review"], ["Settings & backup", "/settings"]];

export default function CommandPalette() {
  const { data } = useStore();
  const { paletteOpen, setPaletteOpen, setQuickAddOpen, setFocusOpen } = useUi();
  const [q, setQ] = useState("");
  const [index, setIndex] = useState(0);
  const navigate = useNavigate();
  useEffect(() => { if (paletteOpen) { setQ(""); setIndex(0); } }, [paletteOpen]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    const has = (t) => t && t.toLowerCase().includes(s);
    const list = [];
    if (!s) {
      list.push({ icon: Plus, label: "New task", hint: "N", run: () => setQuickAddOpen(true) });
      list.push({ icon: Timer, label: "Start focus mode", hint: "F", run: () => setFocusOpen(true) });
    }
    PAGES.filter(([label]) => !s || has(label)).forEach(([label, to]) => list.push({ icon: ArrowRight, label, hint: "Page", run: () => navigate(to) }));
    if (s) {
      data.tasks.filter((t) => has(t.title) || has(t.notes)).slice(-8).reverse().forEach((t) => list.push({ icon: CheckSquare, label: t.title, hint: `${t.done ? "Done" : "Task"} · ${fmtShort(t.date)}`, run: () => navigate(`/tasks?date=${t.date}&q=${encodeURIComponent(t.title)}`) }));
      data.goals.filter((g) => has(g.title) || has(g.description)).forEach((g) => list.push({ icon: Target, label: g.title, hint: "Goal", run: () => navigate(`/goals?open=${g.id}`) }));
      data.habits.filter((h) => has(h.name)).forEach((h) => list.push({ icon: Flame, label: h.name, hint: "Habit", run: () => navigate("/habits") }));
      data.challenges.filter((c) => has(c.title)).forEach((c) => list.push({ icon: Swords, label: c.title, hint: "Challenge", run: () => navigate("/challenges") }));
      Object.entries(data.journal).filter(([, e]) => has(e.accomplished) || has(e.notWell) || has(e.improve) || has(e.notes)).slice(-6).reverse()
        .forEach(([k, e]) => list.push({ icon: BookOpenText, label: e.accomplished || e.notes || "Journal entry", hint: `Journal · ${fmtShort(k)}`, run: () => navigate(`/journal?date=${k}`) }));
    }
    return list.slice(0, 14);
  }, [q, data, navigate, setQuickAddOpen, setFocusOpen]);

  if (!paletteOpen) return null;
  const run = (r) => { setPaletteOpen(false); r.run(); };
  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setIndex((i) => Math.min(results.length - 1, i + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setIndex((i) => Math.max(0, i - 1)); }
    if (e.key === "Enter" && results[index]) run(results[index]);
    if (e.key === "Escape") setPaletteOpen(false);
  };
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 p-4 pt-[12vh] backdrop-blur-sm" onMouseDown={() => setPaletteOpen(false)}>
      <div role="dialog" aria-label="Search" className="glass w-full max-w-xl overflow-hidden rounded-3xl shadow-pop animate-scale-in" style={{ "--surface-a": 0.94 }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-line/15 px-4">
          <Search size={17} className="text-muted" />
          <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setIndex(0); }} onKeyDown={onKey} placeholder="Search or jump to…" aria-label="Search" className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-faint" />
          <kbd className="rounded-md bg-line/15 px-1.5 py-0.5 text-[10px] font-semibold text-muted">ESC</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2 scroll-thin" role="listbox">
          {results.length ? results.map((r, i) => (
            <li key={`${r.label}-${i}`} role="option" aria-selected={i === index}>
              <button type="button" onMouseEnter={() => setIndex(i)} onClick={() => run(r)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm ${i === index ? "bg-accent/15" : ""}`}>
                <r.icon size={16} className="shrink-0 text-muted" /><span className="flex-1 truncate">{r.label}</span><span className="shrink-0 text-xs text-faint">{r.hint}</span>
              </button>
            </li>
          )) : <li className="px-3 py-6 text-center text-sm text-muted">Nothing matches “{q}”.</li>}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
