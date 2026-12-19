import React, { useMemo, useRef } from "react";
import { History, Radio } from "lucide-react";
import { useStore } from "../../store/AppStore";
import { useUi } from "../../store/UiStore";
import { addDays, fmt, range } from "../../utils/date";
import { dayStats } from "../../utils/stats";

/** Bottom timeline: drag or click a day to see the dashboard as it was. Like the reference's live scrubber. */
export default function TimeScrubber({ days = 90 }) {
  const { data, today } = useStore();
  const { viewDate, setViewDate, goLive } = useUi();
  const track = useRef(null);
  const keys = useMemo(() => range(addDays(today, -(days - 1)), today), [today, days]);
  const values = useMemo(() => keys.map((k) => dayStats(data, k).activity), [keys, data]);
  const max = Math.max(1, ...values);
  const current = viewDate || today;

  const pick = (clientX) => {
    const rect = track.current.getBoundingClientRect();
    const i = Math.max(0, Math.min(keys.length - 1, Math.floor(((clientX - rect.left) / rect.width) * keys.length)));
    const k = keys[i];
    setViewDate(k === today ? null : k);
  };
  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pick(e.clientX);
  };
  const onKey = (e) => {
    const i = keys.indexOf(current);
    if (e.key === "ArrowLeft") { e.preventDefault(); const k = keys[Math.max(0, i - 1)]; setViewDate(k === today ? null : k); }
    if (e.key === "ArrowRight") { e.preventDefault(); const k = keys[Math.min(keys.length - 1, i + 1)]; setViewDate(k === today ? null : k); }
    if (e.key === "End") goLive();
  };

  return (
    <div className="card mt-4 flex flex-col gap-3 !py-3 sm:flex-row sm:items-center">
      <button type="button" onClick={goLive} className={`flex h-8 shrink-0 items-center gap-1.5 self-start rounded-full px-3 text-xs font-bold uppercase tracking-wider sm:self-auto ${viewDate ? "bg-line/15 text-muted hover:text-ink" : "bg-rose/15 text-rose"}`}>
        {viewDate ? <History size={13} /> : <Radio size={13} className="animate-pulse2" />}{viewDate ? "Back to live" : "Live"}
      </button>
      <div ref={track} role="slider" tabIndex={0} aria-label="Time travel" aria-valuemin={0} aria-valuemax={keys.length - 1} aria-valuenow={keys.indexOf(current)} aria-valuetext={fmt(current, { month: "long", day: "numeric" })}
        onPointerDown={onPointerDown} onPointerMove={(e) => e.buttons === 1 && pick(e.clientX)} onKeyDown={onKey}
        className="relative flex h-10 flex-1 cursor-ew-resize touch-none select-none items-end gap-[2px] rounded-lg">
        {keys.map((k, i) => (
          <span key={k} className={`flex-1 rounded-t-[2px] transition-colors ${k === current ? "bg-ink" : k > current ? "bg-line/20" : "bg-accent/60"}`} style={{ height: `${12 + (values[i] / max) * 88}%` }} />
        ))}
        <span className="pointer-events-none absolute -bottom-1 top-0 w-[2px] rounded bg-ink/80" style={{ left: `calc(${((keys.indexOf(current) + 0.5) / keys.length) * 100}% - 1px)` }} />
      </div>
      <div className="shrink-0 text-right text-xs">
        <p className="font-semibold">{fmt(current, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</p>
        <p className={viewDate ? "text-amber" : "text-green"}>{viewDate ? "Viewing the past" : "Live · updating"}</p>
      </div>
    </div>
  );
}
