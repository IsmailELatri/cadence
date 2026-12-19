import React, { useEffect, useMemo, useState } from "react";
import { Award, Check, Flame, Plus, Swords, Trash2, Trophy, X } from "lucide-react";
import { Card, CardHeader, Empty, Field, Modal, ProgressBar, Ring, Stat } from "../components/ui";
import { useStore } from "../store/AppStore";
import { fmt, fmtShort } from "../utils/date";
import { challengeStats, pct } from "../utils/stats";

const TEMPLATES = [
  { title: "Study 2 hours every day", objective: "Build a deep study habit.", action: "2 hours of focused study" },
  { title: "Exercise 4 times per week", objective: "Get fitter and sleep better.", action: "Workout or run (rest days count when planned)" },
  { title: "Read 10 pages daily", objective: "Finish two books this month.", action: "Read at least 10 pages" },
  { title: "No social media before 6 pm", objective: "Win back focused hours.", action: "No feeds until 18:00" },
  { title: "Ship one important project", objective: "Finish what matters most.", action: "One concrete step on the project" },
];

function ChallengeForm({ open, onClose }) {
  const { actions, toast, today } = useStore();
  const [f, setF] = useState({});
  useEffect(() => { if (open) setF({ title: "", objective: "", action: "", startDate: today, length: 30 }); }, [open, today]);
  const submit = (e) => {
    e.preventDefault();
    if (!f.title.trim()) return;
    actions.addChallenge({ ...f, title: f.title.trim(), length: Math.min(90, Math.max(7, Number(f.length) || 30)) });
    toast("Challenge started. Day 1 begins now.");
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="New 30-day challenge" footer={<><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button type="submit" form="ch-form" className="btn-primary" disabled={!f.title?.trim()}>Start challenge</button></>}>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {TEMPLATES.map((t) => <button key={t.title} type="button" className="chip text-muted transition hover:text-ink" onClick={() => setF({ ...f, ...t })}>{t.title}</button>)}
      </div>
      <form id="ch-form" onSubmit={submit} className="grid gap-4">
        <Field label="Challenge"><input autoFocus className="field" value={f.title || ""} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Read 10 pages daily" /></Field>
        <Field label="Objective"><input className="field" value={f.objective || ""} onChange={(e) => setF({ ...f, objective: e.target.value })} placeholder="What do you want at the end?" /></Field>
        <Field label="Daily action" hint="What counts as a done day?"><input className="field" value={f.action || ""} onChange={(e) => setF({ ...f, action: e.target.value })} placeholder="e.g. 2 pomodoros of study" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start date"><input type="date" className="field" value={f.startDate || ""} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></Field>
          <Field label="Length (days)"><input type="number" min="7" max="90" className="field" value={f.length || 30} onChange={(e) => setF({ ...f, length: e.target.value })} /></Field>
        </div>
      </form>
    </Modal>
  );
}

function verdict(rate) {
  if (rate >= 0.9) return ["Outstanding", "You showed up almost every day. Make it permanent or level up the challenge."];
  if (rate >= 0.75) return ["Strong finish", "Most days done. Look at what caused the misses and plan around them next time."];
  if (rate >= 0.5) return ["Halfway there", "The habit is forming. Try a smaller daily action so it survives busy days."];
  return ["Learning round", "This was hard to keep. Shrink the action and attach it to an existing routine."];
}

export default function Challenges() {
  const { data, actions, today } = useStore();
  const [open, setOpen] = useState(false);
  const all = useMemo(() => data.challenges.map((c) => ({ c, s: challengeStats(c, today) })), [data.challenges, today]);
  const running = all.filter((x) => !x.s.finished);
  const [selectedId, setSelectedId] = useState(null);
  const current = all.find((x) => x.c.id === selectedId) || running[0] || all[0];

  if (!current) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight animate-fade-up">30-day challenge</h1>
        <Card><Empty icon={Swords} title="No challenge yet" text="Pick one thing to do every day for 30 days. Small and specific works best." action={<button type="button" className="btn-primary mt-1" onClick={() => setOpen(true)}><Plus size={15} />Start a challenge</button>} /></Card>
        <ChallengeForm open={open} onClose={() => setOpen(false)} />
      </div>
    );
  }
  const { c, s } = current;
  const [title, text] = verdict(s.rate);
  const canToggle = (k) => k <= today && k >= c.startDate;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 animate-fade-up">
        <div><h1 className="text-2xl font-semibold tracking-tight">30-day challenge</h1><p className="text-sm text-muted">One commitment, every day, for a month.</p></div>
        <button type="button" className="btn-primary" onClick={() => setOpen(true)}><Plus size={15} />New challenge</button>
      </div>

      <div className="grid gap-3 xl:grid-cols-12">
        <Card delay={0} className="xl:col-span-8">
          <div className="flex flex-wrap items-start gap-5">
            <Ring value={s.progress} size={110} stroke={10} color={s.finished ? "green" : "violet"}>
              <div className="text-center"><p className="text-2xl font-semibold num">{s.done}</p><p className="text-[11px] text-muted">of {c.length} days</p></div>
            </Ring>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-faint">{s.finished ? "Finished" : s.started ? `Day ${s.elapsed} of ${c.length}` : `Starts ${fmtShort(c.startDate)}`}</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight">{c.title}</h2>
              {c.objective && <p className="mt-1 text-sm text-muted">{c.objective}</p>}
              {c.action && <p className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-line/[.07] px-3 py-1.5 text-sm"><Check size={14} className="text-violet" />Daily: {c.action}</p>}
              {!s.finished && s.started && (
                <div className="mt-4">
                  <button type="button" onClick={() => actions.toggleChallengeDay(c.id, today)} className={c.log[today] ? "btn-ghost" : "btn-primary"}>
                    {c.log[today] ? <><Check size={15} />Done today · undo</> : <><Flame size={15} />Mark today done</>}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-6 gap-2 sm:grid-cols-10">
            {s.days.map((d) => (
              <button key={d.key} type="button" disabled={!canToggle(d.key)} onClick={() => actions.toggleChallengeDay(c.id, d.key)}
                title={`Day ${d.day} · ${fmt(d.key, { weekday: "short", month: "short", day: "numeric" })}`}
                aria-label={`Day ${d.day}, ${d.state}`}
                className={`flex aspect-square flex-col items-center justify-center rounded-xl text-xs font-semibold transition hover:scale-105 disabled:hover:scale-100 ${d.state === "done" ? "bg-violet text-white shadow-[0_6px_16px_-8px_rgb(var(--c-violet))]" : d.state === "missed" ? "bg-rose/15 text-rose" : d.state === "today" ? "border-2 border-dashed border-violet text-violet" : "bg-line/[.07] text-faint"}`}>
                {d.state === "done" ? <Check size={15} strokeWidth={3} /> : d.state === "missed" ? <X size={14} /> : <span className="num">{d.day}</span>}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-violet" />Done</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-rose/40" />Missed</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded border border-dashed border-violet" />Today</span>
            <span>Tap a past day to fix it.</span>
          </div>
        </Card>

        <div className="space-y-3 xl:col-span-4">
          <Card delay={60}>
            <CardHeader title="Progress" />
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Current streak" value={`${s.streak}d`} tone="amber" />
              <Stat label="Best streak" value={`${s.best}d`} />
              <Stat label="Days done" value={s.done} tone="green" />
              <Stat label="Days missed" value={s.missed} tone={s.missed ? "rose" : undefined} />
            </div>
            <div className="mt-4">
              <div className="mb-1.5 flex justify-between text-xs"><span className="text-muted">Hit rate so far</span><span className="font-semibold num">{pct(s.rate)}%</span></div>
              <ProgressBar value={s.rate} color="violet" />
              <p className="mt-2 text-xs text-faint">{fmtShort(c.startDate)} → {fmtShort(s.end)}</p>
            </div>
          </Card>
          {s.finished && (
            <Card delay={100} className="border-green/30">
              <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-green/15 text-green"><Trophy size={20} /></span><div><p className="text-xs font-semibold uppercase tracking-wider text-faint">Final report</p><p className="text-lg font-semibold">{title}</p></div></div>
              <p className="mt-3 text-sm text-muted">{text}</p>
              <ul className="mt-3 space-y-1.5 text-sm">
                <li className="flex justify-between"><span className="text-muted">Completion</span><span className="font-semibold num">{pct(s.done / c.length)}%</span></li>
                <li className="flex justify-between"><span className="text-muted">Done / missed</span><span className="font-semibold num">{s.done} / {s.missed}</span></li>
                <li className="flex justify-between"><span className="text-muted">Longest streak</span><span className="font-semibold num">{s.best} days</span></li>
              </ul>
            </Card>
          )}
          <Card delay={140}>
            <CardHeader title="All challenges" extra={`${all.length}`} />
            <ul className="space-y-1">
              {all.map(({ c: x, s: xs }) => (
                <li key={x.id} className="group flex items-center gap-2">
                  <button type="button" onClick={() => setSelectedId(x.id)} className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-line/[.07] ${x.id === c.id ? "bg-line/[.09]" : ""}`}>
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${xs.finished ? "bg-green/15 text-green" : "bg-violet/15 text-violet"}`}>{xs.finished ? <Award size={15} /> : <Swords size={15} />}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{x.title}</span><span className="text-xs text-muted">{xs.finished ? `Finished · ${pct(xs.done / x.length)}%` : `Day ${xs.elapsed} · ${xs.done} done`}</span></span>
                  </button>
                  <button type="button" className="icon-btn h-8 w-8 opacity-0 transition hover:!text-rose group-hover:opacity-100 focus:opacity-100" aria-label={`Delete ${x.title}`} onClick={() => { actions.deleteChallenge(x.id); if (x.id === selectedId) setSelectedId(null); }}><Trash2 size={13} /></button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <ChallengeForm open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
