import React, { useEffect, useState } from "react";
import { CATEGORIES, PERIODS, PRIORITIES } from "../../data/constants";
import { useStore } from "../../store/AppStore";
import { todayKey } from "../../utils/date";
import { Field, Modal, TONE } from "../ui";

const blank = (preset = {}) => ({ title: "", notes: "", category: "work", priority: "medium", period: "morning", date: todayKey(), deadline: "", deadlineTime: "", estimate: 30, goalId: "", ...preset });

/** Create or edit a task. `task` = existing task to edit, `preset` = defaults for a new one. */
export default function TaskForm({ open, onClose, task, preset }) {
  const { data, actions, toast } = useStore();
  const [form, setForm] = useState(blank(preset));
  useEffect(() => {
    if (open) setForm(task ? { ...blank(), ...task, deadline: task.deadline || "", deadlineTime: task.deadlineTime || "", goalId: task.goalId || "" } : blank(preset));
  }, [open, task, preset]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));

  function submit(e) {
    e.preventDefault();
    if (!form.title.trim()) return;
    const clean = { ...form, title: form.title.trim(), estimate: Math.max(0, Number(form.estimate) || 0), deadline: form.deadline || null, deadlineTime: form.deadlineTime || null, goalId: form.goalId || null };
    if (task) { actions.updateTask(task.id, clean); toast("Task updated"); } else { actions.addTask(clean); toast("Task added"); }
    onClose();
  }

  const goals = data.goals.filter((g) => !g.completedAt || g.id === form.goalId);
  return (
    <Modal open={open} onClose={onClose} title={task ? "Edit task" : "New task"}
      footer={<><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button type="submit" form="task-form" className="btn-primary" disabled={!form.title.trim()}>{task ? "Save changes" : "Add task"}</button></>}>
      <form id="task-form" onSubmit={submit} className="grid gap-4">
        <Field label="Title">
          <input autoFocus className="field text-base" value={form.title} onChange={set("title")} placeholder="What needs to get done?" maxLength={120} />
        </Field>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-muted">Priority</span>
          <div className="flex gap-2">
            {PRIORITIES.map((p) => (
              <button key={p.id} type="button" onClick={() => set("priority")(p.id)}
                className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition ${form.priority === p.id ? `${TONE[p.color].soft} ${TONE[p.color].border}` : "border-line/15 text-muted hover:text-ink"}`}>{p.label}</button>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-muted">Category</span>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c.id} type="button" onClick={() => set("category")(c.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${form.category === c.id ? `${TONE[c.color].soft} ${TONE[c.color].border}` : "border-line/15 text-muted hover:text-ink"}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${TONE[c.color].dot}`} />{c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field label="Planned for"><input type="date" className="field" value={form.date} onChange={set("date")} required /></Field>
          <Field label="Time of day">
            <select className="field" value={form.period} onChange={set("period")}>{PERIODS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
          </Field>
          <Field label="Estimate (min)"><input type="number" min="0" step="5" className="field" value={form.estimate} onChange={set("estimate")} /></Field>
          <Field label="Deadline"><input type="date" className="field" value={form.deadline} onChange={set("deadline")} /></Field>
          <Field label="Due time"><input type="time" className="field" value={form.deadlineTime} onChange={set("deadlineTime")} disabled={!form.deadline} /></Field>
          <Field label="Goal">
            <select className="field" value={form.goalId} onChange={set("goalId")}>
              <option value="">No goal</option>
              {goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Notes"><textarea rows={2} className="field resize-none" value={form.notes} onChange={set("notes")} placeholder="Optional details" /></Field>
      </form>
    </Modal>
  );
}
