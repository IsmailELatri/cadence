import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Angry, BookOpenText, ChevronLeft, ChevronRight, Frown, Laugh, Meh, Moon, Save, Search, Smile, Trash2 } from "lucide-react";
import { Card, CardHeader, ChartTooltip, Empty, Field, Stat, useThemeColors } from "../components/ui";
import { useStore } from "../store/AppStore";
import { addDays, addMonths, endOfMonth, fmt, fmtLong, fmtMonth, fmtShort, range, relativeDay, startOfMonth, startOfWeek } from "../utils/date";
import { dayStats } from "../utils/stats";

const MOODS = [
  { v: 1, label: "Rough", icon: Angry, cls: "text-rose" },
  { v: 2, label: "Low", icon: Frown, cls: "text-amber" },
  { v: 3, label: "Okay", icon: Meh, cls: "text-muted" },
  { v: 4, label: "Good", icon: Smile, cls: "text-teal" },
  { v: 5, label: "Great", icon: Laugh, cls: "text-green" },
];
const MOOD_BG = { 1: "bg-rose", 2: "bg-amber", 3: "bg-faint", 4: "bg-teal", 5: "bg-green" };
const QUESTIONS = [
  ["accomplished", "What did I accomplish today?", "Wins, big or small"],
  ["notWell", "What didn't go as planned?", "Be honest, not harsh"],
  ["improve", "What should I improve tomorrow?", "One concrete change"],
];
const empty = { accomplished: "", notWell: "", improve: "", notes: "", mood: 0 };

export default function Journal() {
  const { data, actions, toast, today } = useStore();
  const colors = useThemeColors();
  const [params, setParams] = useSearchParams();
  const date = params.get("date") || today;
  const [month, setMonth] = useState(startOfMonth(date));
  const [form, setForm] = useState(empty);
  const [q, setQ] = useState("");
  const saved = data.journal[date];

  useEffect(() => { setForm(saved ? { ...empty, ...saved } : empty); setMonth(startOfMonth(date)); }, [date]); // eslint-disable-line react-hooks/exhaustive-deps
  const setDate = (k) => { const next = new URLSearchParams(params); if (k === today) next.delete("date"); else next.set("date", k); setParams(next, { replace: true }); };
  const dirty = JSON.stringify({ ...empty, ...saved, savedAt: undefined }) !== JSON.stringify({ ...form, savedAt: undefined });
  const hasText = QUESTIONS.some(([k]) => form[k].trim()) || form.notes.trim();

  function save(e) {
    e.preventDefault();
    if (!hasText && !form.mood) return;
    const { savedAt, ...entry } = form;
    actions.saveJournal(date, entry);
    toast(`Reflection saved for ${relativeDay(date, today).toLowerCase()}`);
  }

  const entries = useMemo(() => Object.entries(data.journal).sort((a, b) => b[0].localeCompare(a[0])), [data.journal]);
  const filtered = entries.filter(([, e]) => !q.trim() || [e.accomplished, e.notWell, e.improve, e.notes].join(" ").toLowerCase().includes(q.trim().toLowerCase()));
  const streak = useMemo(() => { let n = 0; let k = data.journal[today] ? today : addDays(today, -1); while (data.journal[k]) { n++; k = addDays(k, -1); } return n; }, [data.journal, today]);
  const moodSeries = useMemo(() => range(addDays(today, -59), today).map((k) => ({ label: fmtShort(k), mood: data.journal[k]?.mood || null, score: dayStats(data, k).score })), [data, today]);
  const avgMood = (from) => { const m = entries.filter(([k, e]) => k >= from && e.mood).map(([, e]) => e.mood); return m.length ? (m.reduce((a, b) => a + b, 0) / m.length).toFixed(1) : "—"; };
  const calDays = range(startOfWeek(month), addDays(startOfWeek(endOfMonth(month)), 6));
  const evening = new Date().getHours() >= 18 && date === today && !saved;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 animate-fade-up">
        <div><h1 className="text-2xl font-semibold tracking-tight">Journal</h1><p className="text-sm text-muted">Two minutes every evening. Patterns show up over weeks.</p></div>
        <div className="flex items-center gap-1">
          <button type="button" className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day"><ChevronLeft size={16} /></button>
          <button type="button" className="btn-ghost h-9" onClick={() => setDate(today)}>Today</button>
          <button type="button" className="icon-btn" onClick={() => setDate(addDays(date, 1))} disabled={date >= today} aria-label="Next day"><ChevronRight size={16} /></button>
        </div>
      </div>

      {evening && <div className="flex items-center gap-3 rounded-2xl border border-violet/30 bg-violet/10 px-4 py-3 text-sm animate-fade-up"><Moon size={16} className="text-violet" />It's evening. Take two minutes to close the day.</div>}

      <div className="grid gap-3 xl:grid-cols-12">
        <Card delay={0} className="xl:col-span-7">
          <CardHeader title={fmtLong(date)} extra={saved ? <span>Saved {new Date(saved.savedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}{dirty ? " · unsaved changes" : ""}</span> : "New entry"} />
          <form onSubmit={save} className="grid gap-4">
            {QUESTIONS.map(([k, label, hint], i) => (
              <Field key={k} label={`${i + 1}. ${label}`}>
                <textarea rows={2} className="field resize-y" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} placeholder={hint} />
              </Field>
            ))}
            <Field label="Personal notes"><textarea rows={2} className="field resize-y" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Anything else on your mind" /></Field>
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-muted">How was the day?</span>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Mood">
                {MOODS.map((m) => (
                  <button key={m.v} type="button" role="radio" aria-checked={form.mood === m.v} onClick={() => setForm({ ...form, mood: form.mood === m.v ? 0 : m.v })}
                    className={`flex flex-col items-center gap-1 rounded-2xl border px-3 py-2 text-xs font-semibold transition ${form.mood === m.v ? "border-accent/50 bg-accent/10" : "border-line/15 text-muted hover:text-ink"}`}>
                    <m.icon size={20} className={form.mood === m.v ? m.cls : ""} />{m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="btn-primary" disabled={(!hasText && !form.mood) || !dirty}><Save size={15} />{saved ? "Update entry" : "Save reflection"}</button>
              {saved && <button type="button" className="btn-ghost hover:!text-rose" onClick={() => { actions.deleteJournal(date); toast("Entry deleted"); }}><Trash2 size={14} />Delete</button>}
            </div>
          </form>
        </Card>

        <div className="space-y-3 xl:col-span-5">
          <Card delay={60}>
            <CardHeader title={fmtMonth(month)} extra={<>
              <button type="button" className="icon-btn h-8 w-8" onClick={() => setMonth(addMonths(month, -1))} aria-label="Previous month"><ChevronLeft size={15} /></button>
              <button type="button" className="icon-btn h-8 w-8" onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month"><ChevronRight size={15} /></button>
            </>} />
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-faint">{["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i}>{d}</span>)}</div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {calDays.map((k) => {
                const e = data.journal[k];
                const inMonth = k.slice(0, 7) === month.slice(0, 7);
                return (
                  <button key={k} type="button" onClick={() => setDate(k)} disabled={k > today} aria-label={`${fmtLong(k)}${e ? ", has entry" : ""}`}
                    className={`relative flex aspect-square flex-col items-center justify-center rounded-xl text-xs transition hover:bg-line/10 disabled:opacity-30 ${inMonth ? "" : "opacity-35"} ${k === date ? "bg-accent/15 font-bold text-accent" : ""} ${e ? "font-semibold" : "text-muted"}`}>
                    <span className="num">{Number(k.slice(8))}</span>
                    {e && <span className={`absolute bottom-1 h-1.5 w-1.5 rounded-full ${MOOD_BG[e.mood] || "bg-accent"}`} />}
                  </button>
                );
              })}
            </div>
          </Card>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Entries" value={entries.length} />
            <Stat label="Writing streak" value={`${streak}d`} tone="amber" />
            <Stat label="Avg mood" value={avgMood(addDays(today, -29))} sub="last 30 days, out of 5" />
          </div>
        </div>
      </div>

      <div className="grid gap-3 xl:grid-cols-12">
        <Card delay={100} className="xl:col-span-5">
          <CardHeader title="Growth over time" extra="mood vs day score" />
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={moodSeries} margin={{ top: 8, right: 0, left: -26, bottom: 0 }}>
              <defs><linearGradient id="moodFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={colors.green} stopOpacity={0.3} /><stop offset="100%" stopColor={colors.green} stopOpacity={0} /></linearGradient></defs>
              <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={30} tickMargin={8} />
              <YAxis yAxisId="m" domain={[0, 5]} hide />
              <YAxis yAxisId="s" domain={[0, 100]} hide />
              <Tooltip content={<ChartTooltip formatter={(v, n) => (n === "mood" ? `${v}/5 ${MOODS[v - 1]?.label || ""}` : `${v}/100`)} />} />
              <Area yAxisId="s" type="monotone" dataKey="score" name="score" stroke={colors.get("c-blue", 0.6)} fill="transparent" strokeWidth={1.5} dot={false} />
              <Area yAxisId="m" type="monotone" dataKey="mood" name="mood" stroke={colors.green} fill="url(#moodFill)" strokeWidth={2.2} connectNulls dot={{ r: 2.5, fill: colors.green }} />
            </AreaChart>
          </ResponsiveContainer>
          <p className="mt-1 text-xs text-muted">Green dots are your mood ratings; the blue line is that day's productivity score.</p>
        </Card>
        <Card delay={140} className="xl:col-span-7">
          <CardHeader title="Previous entries" extra={`${filtered.length}`} />
          <div className="relative mb-3">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <label className="sr-only" htmlFor="journal-search">Search entries</label>
            <input id="journal-search" className="field pl-9" placeholder="Search your reflections…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {filtered.length ? (
            <ul className="max-h-[420px] space-y-2 overflow-y-auto pr-1 scroll-thin">
              {filtered.slice(0, 40).map(([k, e]) => {
                const M = MOODS[(e.mood || 3) - 1];
                return (
                  <li key={k}>
                    <button type="button" onClick={() => { setDate(k); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={`w-full rounded-2xl border p-3 text-left transition hover:border-accent/40 ${k === date ? "border-accent/50 bg-accent/5" : "border-line/10 bg-raised/25"}`}>
                      <p className="flex items-center justify-between text-xs"><span className="font-semibold">{fmt(k, { weekday: "short", month: "short", day: "numeric" })}</span>{e.mood ? <span className={`flex items-center gap-1 ${M.cls}`}><M.icon size={13} />{M.label}</span> : null}</p>
                      <p className="mt-1 line-clamp-2 text-sm">{e.accomplished || e.notes || "—"}</p>
                      {e.improve && <p className="mt-1 truncate text-xs text-muted">Next: {e.improve}</p>}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <Empty icon={BookOpenText} title={entries.length ? "No matches" : "No entries yet"} text="Your saved reflections appear here." />}
        </Card>
      </div>
    </div>
  );
}
