import React, { useState } from "react";
import { CornerDownLeft, Plus } from "lucide-react";
import { useStore } from "../../store/AppStore";
import { parseQuickTask } from "../../utils/quickParse";

/** One-line task entry. Understands "!high", "#study", "@evening", "tomorrow", "30m". */
export default function QuickAdd({ date, placeholder = "Add a task… try “Read chapter 3 #study !high 45m tomorrow”", onAdded, autoFocus = false }) {
  const { actions, toast, today } = useStore();
  const [text, setText] = useState("");
  function submit(e) {
    e.preventDefault();
    const parsed = parseQuickTask(text, date || today);
    if (!parsed.title) return;
    const t = actions.addTask(parsed);
    setText("");
    toast(`Added “${t.title}”`);
    onAdded?.(t);
  }
  return (
    <form onSubmit={submit} className="flex items-center gap-2 rounded-2xl border border-line/15 bg-raised/50 py-1.5 pl-3 pr-1.5 transition focus-within:border-accent/60 focus-within:ring-4 focus-within:ring-accent/15">
      <Plus size={16} className="shrink-0 text-muted" />
      <label htmlFor="quick-add" className="sr-only">Quick add task</label>
      <input id="quick-add" autoFocus={autoFocus} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none placeholder:text-faint" />
      <button type="submit" className="btn-primary h-8 px-2.5" disabled={!text.trim()} aria-label="Add task"><CornerDownLeft size={14} /></button>
    </form>
  );
}
