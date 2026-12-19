import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";
import { useStore } from "../../store/AppStore";

// Literal class names so Tailwind keeps them.
export const TONE = {
  blue: { text: "text-blue", bg: "bg-blue", soft: "bg-blue/15 text-blue", border: "border-blue/40", dot: "bg-blue" },
  violet: { text: "text-violet", bg: "bg-violet", soft: "bg-violet/15 text-violet", border: "border-violet/40", dot: "bg-violet" },
  teal: { text: "text-teal", bg: "bg-teal", soft: "bg-teal/15 text-teal", border: "border-teal/40", dot: "bg-teal" },
  amber: { text: "text-amber", bg: "bg-amber", soft: "bg-amber/15 text-amber", border: "border-amber/40", dot: "bg-amber" },
  rose: { text: "text-rose", bg: "bg-rose", soft: "bg-rose/15 text-rose", border: "border-rose/40", dot: "bg-rose" },
  green: { text: "text-green", bg: "bg-green", soft: "bg-green/15 text-green", border: "border-green/40", dot: "bg-green" },
};

/** Concrete colours for SVG/Recharts, read from the active theme's CSS variables. */
export function useThemeColors() {
  const { data } = useStore();
  return useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    const get = (name, a = 1) => `rgb(${css.getPropertyValue(`--${name}`).trim()} / ${a})`;
    return {
      blue: get("c-blue"), violet: get("c-violet"), teal: get("c-teal"), amber: get("c-amber"), rose: get("c-rose"), green: get("c-green"),
      accent: get("accent"), ink: get("ink"), muted: get("muted"), faint: get("faint"),
      grid: get("line", 0.14), track: get("line", 0.16), surface: get("surface", 0.95), get,
    };
  }, [data.settings.theme]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function Card({ as: Tag = "section", className = "", children, delay = 0, ...props }) {
  return <Tag className={`card animate-fade-up ${className}`} style={{ animationDelay: `${delay}ms` }} {...props}>{children}</Tag>;
}

export function CardHeader({ title, extra, children, className = "" }) {
  return (
    <div className={`mb-3 flex flex-wrap items-center justify-between gap-2 ${className}`}>
      <h2 className="card-title">{title}</h2>
      {extra && <div className="flex items-center gap-2 text-xs text-muted">{extra}</div>}
      {children}
    </div>
  );
}

/** Counts up to `value` when it changes. */
export function AnimatedNumber({ value, format = (n) => Math.round(n).toLocaleString("en-US"), duration = 700 }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    const b = value;
    if (a === b || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(b); from.current = b; return undefined; }
    let raf;
    const step = (t) => {
      const p = Math.min(1, (t - start) / duration);
      const e = 1 - Math.pow(1 - p, 3);
      setShown(a + (b - a) * e);
      if (p < 1) raf = requestAnimationFrame(step); else from.current = b;
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); from.current = b; };
  }, [value, duration]);
  return <span className="num">{format(shown)}</span>;
}

export function Ring({ value, size = 44, stroke = 5, color = "blue", label, children }) {
  const colors = useThemeColors();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value || 0));
  return (
    <div className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={label || `${Math.round(v * 100)}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors.track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors[color] || color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: "stroke-dashoffset .8s cubic-bezier(.2,.7,.2,1)" }} />
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center">{children}</div>}
    </div>
  );
}

export function Sparkline({ values, color = "blue", width = 96, height = 32, area = true }) {
  const colors = useThemeColors();
  const id = useId().replace(/:/g, "");
  if (!values.length) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const pts = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * width, height - 3 - ((v - min) / (max - min || 1)) * (height - 6)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const stroke = colors[color] || color;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="overflow-visible">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={stroke} stopOpacity=".3" /><stop offset="1" stopColor={stroke} stopOpacity="0" /></linearGradient></defs>
      {area && <path d={`${d} L${width},${height} L0,${height} Z`} fill={`url(#${id})`} />}
      <path d={d} fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={pts.at(-1)[0]} cy={pts.at(-1)[1]} r="2.6" fill={stroke} />
    </svg>
  );
}

export function MiniBars({ values, color = "teal", height = 32, highlightLast = true }) {
  const max = Math.max(...values, 1);
  return (
    <div className="flex items-end gap-[3px]" style={{ height }} aria-hidden="true">
      {values.map((v, i) => (
        <span key={i} className={`w-[6px] rounded-[3px] ${TONE[color].bg} transition-all duration-700`}
          style={{ height: `${Math.max(8, (v / max) * 100)}%`, opacity: highlightLast && i === values.length - 1 ? 1 : 0.35 + (v / max) * 0.35 }} />
      ))}
    </div>
  );
}

export function ProgressBar({ value, color = "blue", className = "", height = "h-2" }) {
  return (
    <div className={`${height} w-full overflow-hidden rounded-full bg-line/15 ${className}`}>
      <div className={`h-full rounded-full ${TONE[color]?.bg || "bg-accent"} transition-[width] duration-700 ease-out`} style={{ width: `${Math.max(0, Math.min(100, (value || 0) * 100))}%` }} />
    </div>
  );
}

export function Delta({ value, suffix = "%", invert = false }) {
  if (value === null || value === undefined || Number.isNaN(value)) return <span className="chip text-muted">no data</span>;
  const up = value > 0;
  const good = invert ? !up : up;
  const flat = value === 0;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-semibold num ${flat ? "bg-line/15 text-muted" : good ? "bg-green/15 text-green" : "bg-rose/15 text-rose"}`}>
      {flat ? "±" : up ? "▲" : "▼"}{Math.abs(value)}{suffix}
    </span>
  );
}

export function Pill({ tone = "blue", children, className = "" }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${TONE[tone]?.soft} ${className}`}>{children}</span>;
}

export function Segmented({ options, value, onChange, size = "sm", label }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-xl bg-line/10 p-1 border border-line/10">
      {options.map((o) => {
        const id = typeof o === "string" ? o : o.id;
        const text = typeof o === "string" ? o : o.label;
        const on = value === id;
        return (
          <button key={id} type="button" role="radio" aria-checked={on} onClick={() => onChange(id)}
            className={`rounded-lg font-medium transition ${size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm"} ${on ? "bg-surface text-ink shadow-glass" : "text-muted hover:text-ink"}`}>
            {text}
          </button>
        );
      })}
    </div>
  );
}

export function Checkbox({ checked, onChange, color = "blue", label, size = 22 }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={(e) => { e.stopPropagation(); onChange(!checked); }}
      className={`group relative inline-grid shrink-0 place-items-center rounded-[8px] border-[1.5px] transition-all duration-200 active:scale-90 ${checked ? `${TONE[color].bg} border-transparent` : "border-line/40 hover:border-line/70 bg-raised/40"}`}
      style={{ width: size, height: size }}>
      <Check size={size * 0.62} strokeWidth={3.2} className={`text-white transition-all duration-200 ${checked ? "scale-100 opacity-100" : "scale-50 opacity-0"}`} />
    </button>
  );
}

function useLockScroll(open) {
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);
}
function useEscape(open, onClose) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
}

export function Modal({ open, onClose, title, children, footer, width = "max-w-lg" }) {
  useLockScroll(open);
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className={`glass max-h-[92vh] w-full ${width} overflow-y-auto rounded-t-3xl p-5 shadow-pop animate-scale-in sm:rounded-3xl`} style={{ "--surface-a": 0.92 }}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        {children}
        {footer && <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/** Side panel, like the user detail panel in the reference. */
export function Drawer({ open, onClose, title, children, width = "sm:max-w-md" }) {
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-40 flex justify-end bg-black/20 backdrop-blur-[2px]" onMouseDown={onClose}>
      <aside role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className={`glass m-0 h-full w-full ${width} overflow-y-auto p-5 shadow-pop animate-slide-in sm:m-3 sm:h-[calc(100%-24px)] sm:rounded-3xl scroll-thin`} style={{ "--surface-a": 0.9 }}>
        {children}
      </aside>
    </div>,
    document.body,
  );
}

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
      {Icon && <span className="grid h-11 w-11 place-items-center rounded-2xl bg-accent/10 text-accent"><Icon size={20} /></span>}
      <p className="font-semibold">{title}</p>
      {text && <p className="max-w-xs text-sm text-muted">{text}</p>}
      {action}
    </div>
  );
}

export function Field({ label, children, hint, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs font-semibold text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-faint">{hint}</span>}
    </label>
  );
}

export function Stat({ label, value, sub, tone }) {
  return (
    <div className="rounded-2xl bg-line/[.07] p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 text-xl font-semibold num ${tone ? TONE[tone].text : ""}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-faint">{sub}</p>}
    </div>
  );
}

export function ChartTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-xl px-3 py-2 text-xs shadow-pop" style={{ "--surface-a": 0.92 }}>
      <p className="mb-1 font-medium text-muted">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 font-semibold num">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.stroke || p.fill }} />
          {formatter ? formatter(p.value, p.name, p) : p.value}
          <span className="font-normal text-muted">{p.name}</span>
        </p>
      ))}
    </div>
  );
}
