import React from "react";
import { X } from "lucide-react";
import { useStore } from "../../store/AppStore";

export default function Toasts() {
  const { toasts, dismissToast } = useStore();
  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-[60] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2 lg:bottom-6" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="glass pointer-events-auto flex items-center gap-3 rounded-2xl px-4 py-3 text-sm shadow-pop animate-fade-up" style={{ "--surface-a": 0.94 }}>
          <span className="flex-1">{t.message}</span>
          {t.action && <button type="button" className="font-semibold text-accent" onClick={() => { t.action.run(); dismissToast(t.id); }}>{t.action.label}</button>}
          <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="text-faint hover:text-ink"><X size={14} /></button>
        </div>
      ))}
    </div>
  );
}
