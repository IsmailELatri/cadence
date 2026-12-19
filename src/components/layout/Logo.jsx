import React from "react";

export default function Logo({ collapsed }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">
        <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{ stopColor: "rgb(var(--c-blue))" }} /><stop offset="1" style={{ stopColor: "rgb(var(--c-violet))" }} /></linearGradient></defs>
        <rect width="64" height="64" rx="18" style={{ fill: "rgb(var(--ink))" }} />
        <path d="M44 22a14 14 0 1 0 0 20" fill="none" stroke="url(#lg)" strokeWidth="7" strokeLinecap="round" />
        <circle cx="46" cy="32" r="4" style={{ fill: "rgb(var(--c-teal))" }} />
      </svg>
      {!collapsed && <span className="text-[17px] font-bold tracking-tight">Cadence</span>}
      {!collapsed && <span className="rounded-md bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">Life OS</span>}
    </div>
  );
}
