import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarClock, CheckCircle2, Flag, Pencil, Plus, Target, Trash2, X } from "lucide-react";
import TaskRow from "../components/tasks/TaskRow";
import { Card, CardHeader, Checkbox, Drawer, Empty, Field, Modal, Pill, ProgressBar, Ring, Segmented, Stat } from "../components/ui";
import { useStore } from "../store/AppStore";
import { diffDays, fmt, fmtShort, keyOf } from "../utils/date";
import { goalProgress, goalStatus, pct } from "../utils/stats";

const STATUS_TONE = { active: "blue", delayed: "rose", completed: "green" };

function GoalForm({ open, onClose, goal }) {
  const { actions, toast } = useStore();
  const [f, setF] = useState({});
  useEffect(() => { if (open) setF(goal ? { ...goal, milestonesText: "" } : { title: "", description: "", horizon: "short", targetDate: "", milestonesText: "" }); }, [open, goal]);
  const submit = (e) => {
    e.preventDefault();
    if (!f.title?.trim()) return;
    const base = { title: f.title.trim(), description: f.description?.trim() || "", horizon: f.horizon, targetDate: f.targetDate || null };
    if (goal) { actions.updateGoal(goal.id, base); toast("Goal updated"); } else {
      const g = actions.addGoal(base);
      f.milestonesText.split("\n").map((s) => s.trim()).filter(Boolean).forEach((t) => actions.addMilestone(g.id, t));
      toast("Goal created");
    }
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={goal ? "Edit goal" : "New goal"} footer={<><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button type="submit" form="goal-form" className="btn-primary" disabled={!f.title?.trim()}>{goal ? "Save" : "Create goal"}</button></>}>
      <form id="goal-form" onSubmit={submit} className="grid gap-4">
        <Field label="Goal"><input autoFocus className="field" value={f.title || ""} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Run a half marathon" maxLength={90} /></Field>
        <Field label="Why it matters / what done looks like"><textarea rows={2} className="field resize-none" value={f.description || ""} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <div className="flex flex-wrap gap-3">
          <Field label="Horizon"><Segmented size="md" label="Horizon" value={f.horizon} onChange={(v) => setF({ ...f, horizon: v })} options={[{ id: "short", label: "Short-term" }, { id: "long", label: "Long-term" }]} /></Field>
          <Field label="Target date" className="flex-1"><input type="date" className="field" value={f.targetDate || ""} onChange={(e) => setF({ ...f, targetDate: e.target.value })} /></Field>
        </div>
        {!goal && <Field label="Milestones" hint="One per line. You can add more later."><textarea rows={4} className="field resize-none" value={f.milestonesText} onChange={(e) => setF({ ...f, milestonesText: e.target.value })} placeholder={"Run 5 km\nRun 10 km\nSign up for a race"} /></Field>}
      </form>
    </Modal>
  );
}

function GoalDetail({ goal, onClose, onEdit }) {
  const { data, actions, today } = useStore();
  const [milestone, setMilestone] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  if (!goal) return null;
  const p = goalProgress(goal, data);
  const st = goalStatus(goal, data, today);
  const tasks = data.tasks.filter((t) => t.goalId === goal.id).sort((a, b) => a.done - b.done || b.date.localeCompare(a.date));
  const left = goal.targetDate ? diffDays(goal.targetDate, today) : null;
  return (
    <Drawer open onClose={onClose} title={goal.title}>
      <div className="flex items-start gap-4">
        <Ring value={p} size={64} stroke={7} color={STATUS_TONE[st]}><span className="text-sm font-semibold num">{pct(p)}%</span></Ring>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold leading-snug">{goal.title}</h2>
          <div className="mt-1.5 flex flex-wrap gap-1.5"><Pill tone={goal.horizon === "long" ? "violet" : "blue"}>{goal.horizon === "long" ? "Long-term" : "Short-term"}</Pill><Pill tone={STATUS_TONE[st]}>● {st[0].toUpperCase() + st.slice(1)}</Pill></div>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={16} /></button>
      </div>
      {goal.description && <p className="mt-4 text-sm text-muted">{goal.description}</p>}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <Stat label="Milestones" value={`${goal.milestones.filter((m) => m.done).length}/${goal.milestones.length}`} />
        <Stat label="Linked tasks" value={`${tasks.filter((t) => t.done).length}/${tasks.length}`} />
        <Stat label={left !== null && left < 0 ? "Overdue by" : "Days left"} value={left === null ? "—" : Math.abs(left)} tone={left !== null && left < 0 && st !== "completed" ? "rose" : undefined} />
      </div>

      <h3 className="mb-2 mt-6 text-sm font-semibold">Milestones</h3>
      <ul className="space-y-1">
        {goal.milestones.map((m) => (
          <li key={m.id} className="group flex items-center gap-3 rounded-xl px-1 py-1.5">
            <Checkbox checked={m.done} onChange={() => actions.toggleMilestone(goal.id, m.id)} color="violet" label={m.title} />
            <span className={`flex-1 text-sm ${m.done ? "text-muted line-through decoration-line/40" : ""}`}>{m.title}</span>
            {m.doneAt && <span className="text-[11px] text-faint">{fmtShort(keyOf(m.doneAt))}</span>}
            <button type="button" className="text-faint opacity-0 transition hover:text-rose group-hover:opacity-100 focus:opacity-100" aria-label={`Remove ${m.title}`} onClick={() => actions.removeMilestone(goal.id, m.id)}><X size={14} /></button>
          </li>
        ))}
      </ul>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (milestone.trim()) { actions.addMilestone(goal.id, milestone.trim()); setMilestone(""); } }}>
        <label className="sr-only" htmlFor="new-milestone">New milestone</label>
        <input id="new-milestone" className="field" value={milestone} onChange={(e) => setMilestone(e.target.value)} placeholder="Add a milestone" />
        <button type="submit" className="btn-ghost" disabled={!milestone.trim()}><Plus size={15} /></button>
      </form>

      <h3 className="mb-2 mt-6 text-sm font-semibold">Tasks for this goal</h3>
      <form className="mb-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (taskTitle.trim()) { actions.addTask({ title: taskTitle.trim(), goalId: goal.id, category: "projects", date: today }); setTaskTitle(""); } }}>
        <label className="sr-only" htmlFor="goal-task">New task for this goal</label>
        <input id="goal-task" className="field" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Add a task for today" />
        <button type="submit" className="btn-ghost" disabled={!taskTitle.trim()}><Plus size={15} /></button>
      </form>
      {tasks.length ? tasks.slice(0, 12).map((t) => <TaskRow key={t.id} task={t} compact />) : <p className="text-sm text-muted">Link tasks to this goal from the task form or above.</p>}

      <div className="mt-6 flex gap-2">
        <button type="button" className="btn-ghost flex-1" onClick={onEdit}><Pencil size={14} />Edit</button>
        {st !== "completed" && <button type="button" className="btn-ghost flex-1" onClick={() => actions.updateGoal(goal.id, { completedAt: new Date().toISOString() })}><CheckCircle2 size={14} />Mark achieved</button>}
        <button type="button" className="btn-ghost hover:!text-rose" aria-label="Delete goal" onClick={() => { actions.deleteGoal(goal.id); onClose(); }}><Trash2 size={14} /></button>
      </div>
    </Drawer>
  );
}

export default function Goals() {
  const { data, today } = useStore();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState("all");
  const [horizon, setHorizon] = useState("all");
  const [form, setForm] = useState(null);
  const openId = params.get("open");
  const open = data.goals.find((g) => g.id === openId);

  const list = useMemo(() => data.goals.map((g) => ({ g, p: goalProgress(g, data), st: goalStatus(g, data, today) })), [data, today]);
  const counts = { active: 0, delayed: 0, completed: 0 };
  list.forEach((x) => { counts[x.st]++; });
  const shown = list.filter((x) => (filter === "all" || x.st === filter) && (horizon === "all" || x.g.horizon === horizon))
    .sort((a, b) => ({ delayed: 0, active: 1, completed: 2 }[a.st] - { delayed: 0, active: 1, completed: 2 }[b.st]) || (a.g.targetDate || "9").localeCompare(b.g.targetDate || "9"));
  const avg = list.filter((x) => x.st !== "completed");
  const setOpen = (id) => { const next = new URLSearchParams(params); if (id) next.set("open", id); else next.delete("open"); setParams(next, { replace: true }); };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 animate-fade-up">
        <div><h1 className="text-2xl font-semibold tracking-tight">Goals & projects</h1><p className="text-sm text-muted">Break big goals into milestones and link daily tasks to them.</p></div>
        <button type="button" className="btn-primary" onClick={() => setForm({})}><Plus size={15} />New goal</button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card delay={0}><p className="label">Active</p><p className="mt-1 text-[28px] font-semibold num">{counts.active}</p><p className="text-xs text-muted">on track</p></Card>
        <Card delay={40}><p className="label">Delayed</p><p className={`mt-1 text-[28px] font-semibold num ${counts.delayed ? "text-rose" : ""}`}>{counts.delayed}</p><p className="text-xs text-muted">past target date</p></Card>
        <Card delay={80}><p className="label">Achieved</p><p className="mt-1 text-[28px] font-semibold num text-green">{counts.completed}</p><p className="text-xs text-muted">goals completed</p></Card>
        <Card delay={120}><p className="label">Average progress</p><p className="mt-1 text-[28px] font-semibold num">{avg.length ? pct(avg.reduce((a, x) => a + x.p, 0) / avg.length) : 0}%</p><p className="text-xs text-muted">across open goals</p></Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <Segmented label="Status" value={filter} onChange={setFilter} options={[{ id: "all", label: "All" }, { id: "active", label: "Active" }, { id: "delayed", label: "Delayed" }, { id: "completed", label: "Completed" }]} />
        <Segmented label="Horizon" value={horizon} onChange={setHorizon} options={[{ id: "all", label: "Any horizon" }, { id: "short", label: "Short-term" }, { id: "long", label: "Long-term" }]} />
      </div>

      {shown.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map(({ g, p, st }, i) => {
            const left = g.targetDate ? diffDays(g.targetDate, today) : null;
            const done = g.milestones.filter((m) => m.done).length;
            const next = g.milestones.find((m) => !m.done);
            return (
              <Card key={g.id} as="button" delay={i * 40} onClick={() => setOpen(g.id)} className="text-left transition hover:-translate-y-0.5 hover:shadow-pop">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><p className="font-semibold leading-snug">{g.title}</p><p className="mt-1 line-clamp-2 text-xs text-muted">{g.description || "No description"}</p></div>
                  <Ring value={p} size={46} color={STATUS_TONE[st]}><span className="text-[11px] font-semibold num">{pct(p)}%</span></Ring>
                </div>
                <ProgressBar value={p} color={STATUS_TONE[st]} className="mt-4" />
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                  <span className="inline-flex items-center gap-1"><Flag size={12} />{done}/{g.milestones.length} milestones</span>
                  <span className={`inline-flex items-center gap-1 ${st === "delayed" ? "font-semibold text-rose" : ""}`}><CalendarClock size={12} />{left === null ? "No date" : st === "completed" ? `Done ${g.completedAt ? fmtShort(keyOf(g.completedAt)) : ""}` : left < 0 ? `${-left}d late` : `${left}d left · ${fmt(g.targetDate, { month: "short", day: "numeric" })}`}</span>
                  <Pill tone={g.horizon === "long" ? "violet" : "blue"}>{g.horizon === "long" ? "Long" : "Short"}</Pill>
                </div>
                {next && st !== "completed" && <p className="mt-3 truncate rounded-xl bg-line/[.07] px-3 py-2 text-xs"><span className="text-faint">Next: </span>{next.title}</p>}
              </Card>
            );
          })}
        </div>
      ) : <Card><Empty icon={Target} title={data.goals.length ? "No goals match" : "No goals yet"} text="A goal with 3–5 milestones is easier to move every week." action={<button type="button" className="btn-primary mt-1" onClick={() => setForm({})}><Plus size={15} />New goal</button>} /></Card>}

      {open && <GoalDetail goal={open} onClose={() => setOpen(null)} onEdit={() => setForm({ goal: open })} />}
      <GoalForm open={!!form} onClose={() => setForm(null)} goal={form?.goal} />
    </div>
  );
}
