import React, { useMemo, useState } from "react";
import { addDays, fmt, parseKey, startOfWeek } from "../../utils/date";

const LEVELS = ["bg-line/[.10]", "bg-accent/25", "bg-accent/45", "bg-accent/70", "bg-accent"];
export const levelOf = (n, max) => (n <= 0 ? 0 : n >= max * 0.75 ? 4 : n >= max * 0.5 ? 3 : n >= max * 0.25 ? 2 : 1);

/**
 * GitHub-style grid. `days` maps key → { activity, ... }.
 * Columns are weeks (Mon–Sun) from `from` to `to`.
 */
export default function Heatmap({ from, to, days, today, selected, onSelect, cell = 13, gap = 3, showMonths = true, showWeekdays = true, max: maxProp }) {
  const [hover, setHover] = useState(null);
  const { weeks, months, max } = useMemo(() => {
    const first = startOfWeek(from);
    const cols = [];
    const labels = [];
    let lastMonth = "";
    for (let w = first; w <= to; w = addDays(w, 7)) {
      const col = Array.from({ length: 7 }, (_, i) => addDays(w, i));
      const m = col.find((k) => k.endsWith("-01") || k === first)?.slice(0, 7) || col[0].slice(0, 7);
      if (m !== lastMonth) { if (labels.length && cols.length - labels.at(-1).index < 3) labels.pop(); labels.push({ index: cols.length, label: fmt(`${m}-01`, { month: "short" }) }); lastMonth = m; }
      cols.push(col);
    }
    const values = Object.values(days).map((d) => d.activity);
    return { weeks: cols, months: labels, max: maxProp || Math.max(4, ...values) };
  }, [from, to, days, maxProp]);

  return (
    <div className="relative">
      <div className="overflow-x-auto pb-1 scroll-thin">
        <div className="inline-flex flex-col" style={{ gap }}>
          {showMonths && (
            <div className="relative h-4 text-[10px] text-faint" style={{ marginLeft: showWeekdays ? 28 : 0 }}>
              {months.map((m) => <span key={m.index + m.label} className="absolute" style={{ left: m.index * (cell + gap) }}>{m.label}</span>)}
            </div>
          )}
          <div className="flex" style={{ gap }}>
            {showWeekdays && (
              <div className="flex w-[25px] flex-col text-[10px] text-faint" style={{ gap }}>
                {["Mon", "", "Wed", "", "Fri", "", ""].map((d, i) => <span key={i} style={{ height: cell, lineHeight: `${cell}px` }}>{d}</span>)}
              </div>
            )}
            {weeks.map((col) => (
              <div key={col[0]} className="flex flex-col" style={{ gap }}>
                {col.map((k) => {
                  const out = k < from || k > to;
                  const future = k > today;
                  const d = days[k];
                  const lv = levelOf(d?.activity || 0, max);
                  return (
                    <button key={k} type="button" disabled={out || future}
                      onMouseEnter={(e) => setHover({ k, d, x: e.currentTarget.offsetLeft, y: e.currentTarget.offsetTop })} onMouseLeave={() => setHover(null)}
                      onFocus={(e) => setHover({ k, d, x: e.currentTarget.offsetLeft, y: e.currentTarget.offsetTop })} onBlur={() => setHover(null)}
                      onClick={() => onSelect?.(k)}
                      aria-label={`${fmt(k, { weekday: "long", month: "long", day: "numeric" })}: ${d?.completedCount || 0} tasks, ${d?.activity || 0} activities`}
                      className={`rounded-[4px] transition hover:scale-125 hover:ring-2 hover:ring-accent/40 disabled:pointer-events-none ${out ? "opacity-0" : future ? "bg-line/[.05]" : LEVELS[lv]} ${selected === k ? "ring-2 ring-ink/70" : ""} ${k === today ? "outline outline-1 outline-offset-1 outline-accent" : ""}`}
                      style={{ width: cell, height: cell }} />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      {hover && (
        <div className="glass pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl px-3 py-2 text-xs shadow-pop" style={{ left: hover.x + cell / 2 + (showWeekdays ? 28 : 0), top: hover.y + (showMonths ? 10 : -6), "--surface-a": 0.95 }}>
          <p className="font-semibold">{fmt(hover.k, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</p>
          <p className="text-muted">{hover.d?.completedCount || 0} tasks done · {hover.d?.activity || 0} activities · score {hover.d?.score || 0}</p>
        </div>
      )}
    </div>
  );
}

export function HeatLegend() {
  return (
    <span className="flex items-center gap-1 text-[11px] text-faint">Less{LEVELS.map((c) => <span key={c} className={`h-2.5 w-2.5 rounded-[3px] ${c}`} />)}More</span>
  );
}

export const weekdayIndex = (key) => (parseKey(key).getDay() + 6) % 7;
