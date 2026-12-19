import React, { useRef, useState } from "react";
import { Bell, CheckCircle2, Database, Download, FileJson, FileSpreadsheet, Palette, Share, Smartphone, Timer, Trash2, Upload, User } from "lucide-react";
import { usePwa } from "../hooks/usePwa";
import { Card, CardHeader, Field, Modal } from "../components/ui";
import { THEMES } from "../data/constants";
import { isValidBackup, useStore } from "../store/AppStore";
import { todayKey } from "../utils/date";

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const csvCell = (v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export default function Settings() {
  const { data, actions, toast, setTheme } = useStore();
  const file = useRef(null);
  const pwa = usePwa();
  const [confirm, setConfirm] = useState(null);
  const s = data.settings;
  const size = new Blob([JSON.stringify(data)]).size;

  const exportJson = () => { download(`cadence-backup-${todayKey()}.json`, JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2), "application/json"); toast("Backup downloaded"); };
  const exportCsv = () => {
    const head = ["title", "category", "priority", "period", "date", "deadline", "estimate_min", "spent_min", "done", "completed_at", "goal"];
    const rows = data.tasks.map((t) => [t.title, t.category, t.priority, t.period, t.date, t.deadline || "", t.estimate, t.spent || 0, t.done ? "yes" : "no", t.completedAt || "", data.goals.find((g) => g.id === t.goalId)?.title || ""]);
    download(`cadence-tasks-${todayKey()}.csv`, [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\n"), "text/csv");
    toast("Tasks exported as CSV");
  };
  const importJson = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      if (!isValidBackup(parsed)) throw new Error("bad");
      setConfirm({ title: "Restore this backup?", text: `It has ${parsed.tasks.length} tasks, ${parsed.habits.length} habits and ${parsed.goals.length} goals. Your current data will be replaced.`, label: "Restore", run: () => { actions.replaceAll(parsed); toast("Backup restored"); } });
    } catch {
      toast("That file isn't a Cadence backup");
    }
  };
  const toggleNotifications = async () => {
    if (s.notifications) return actions.setSettings({ notifications: false });
    if (!("Notification" in window)) return toast("This browser doesn't support notifications");
    const p = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    if (p === "granted") { actions.setSettings({ notifications: true }); toast("Deadline reminders are on"); } else toast("Notifications are blocked in your browser settings");
  };

  return (
    <div className="max-w-4xl space-y-4">
      <div className="animate-fade-up"><h1 className="text-2xl font-semibold tracking-tight">Settings</h1><p className="text-sm text-muted">Everything is stored in this browser. Export a backup now and then.</p></div>

      <div className="grid gap-3 md:grid-cols-2">
        <Card delay={0}>
          <CardHeader title={<span className="flex items-center gap-2"><User size={16} />Profile</span>} />
          <div className="grid gap-3">
            <Field label="Your name"><input className="field" value={s.name} onChange={(e) => actions.setSettings({ name: e.target.value })} placeholder="Used in the greeting" maxLength={40} /></Field>
            <Field label="Daily task goal" hint="Shown on the overview."><input type="number" min="1" max="30" className="field" value={s.dailyGoal} onChange={(e) => actions.setSettings({ dailyGoal: Math.max(1, Number(e.target.value) || 1) })} /></Field>
          </div>
        </Card>
        <Card delay={40}>
          <CardHeader title={<span className="flex items-center gap-2"><Palette size={16} />Appearance</span>} />
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map((t) => (
              <button key={t.id} type="button" onClick={(e) => setTheme(t.id, { x: e.clientX, y: e.clientY })} aria-pressed={s.theme === t.id}
                className={`rounded-2xl border p-2 text-left text-sm font-semibold transition ${s.theme === t.id ? "border-accent/60 ring-2 ring-accent/30" : "border-line/15"}`}>
                <span className={`mb-2 block h-16 rounded-xl ${t.id === "glass" ? "bg-gradient-to-br from-sky-200 via-violet-100 to-pink-200" : t.id === "aurora" ? "bg-gradient-to-br from-indigo-950 via-violet-900 to-slate-950" : "bg-neutral-900"}`} />
                {t.label}
              </button>
            ))}
          </div>
        </Card>
        <Card delay={80}>
          <CardHeader title={<span className="flex items-center gap-2"><Timer size={16} />Focus timer</span>} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Focus (minutes)"><input type="number" min="5" max="120" className="field" value={s.focusMinutes} onChange={(e) => actions.setSettings({ focusMinutes: Math.min(120, Math.max(5, Number(e.target.value) || 25)) })} /></Field>
            <Field label="Break (minutes)"><input type="number" min="1" max="60" className="field" value={s.breakMinutes} onChange={(e) => actions.setSettings({ breakMinutes: Math.min(60, Math.max(1, Number(e.target.value) || 5)) })} /></Field>
          </div>
          <p className="mt-2 text-xs text-muted">Finished focus rounds add their minutes to the task's time spent.</p>
        </Card>
        <Card delay={120}>
          <CardHeader title={<span className="flex items-center gap-2"><Bell size={16} />Notifications</span>} />
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted">Browser reminders for overdue tasks, deadlines today or tomorrow, open habits and the evening reflection.</p>
            <button type="button" role="switch" aria-checked={s.notifications} aria-label="Browser reminders" onClick={toggleNotifications} className={`relative h-7 w-12 shrink-0 rounded-full transition ${s.notifications ? "bg-accent" : "bg-line/30"}`}>
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${s.notifications ? "left-6" : "left-1"}`} />
            </button>
          </div>
          <p className="mt-2 text-xs text-faint">In-app reminders under the bell icon are always on.</p>
        </Card>
      </div>

      <Card delay={140}>
        <CardHeader title={<span className="flex items-center gap-2"><Smartphone size={16} />App</span>} extra={pwa.online ? "Online" : "Offline"} />
        {pwa.installed ? (
          <p className="flex items-center gap-2 text-sm"><CheckCircle2 size={16} className="text-green" />Cadence is installed on this device and works offline.</p>
        ) : pwa.canInstall ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">Install Cadence to open it like a normal app, from your home screen or dock, even without internet.</p>
            <button type="button" className="btn-primary" onClick={pwa.install}><Download size={15} />Install app</button>
          </div>
        ) : pwa.ios ? (
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
            <li>Open this page in Safari.</li>
            <li>Tap <Share size={14} className="inline -translate-y-px" /> Share.</li>
            <li>Choose <span className="font-semibold text-ink">Add to Home Screen</span>.</li>
          </ol>
        ) : (
          <p className="text-sm text-muted">To install, use your browser's menu: <span className="font-semibold text-ink">Install app</span> or <span className="font-semibold text-ink">Add to Home screen</span> (Chrome, Edge, Samsung Internet). The button appears here when the browser allows it.</p>
        )}
        <p className="mt-3 text-xs text-faint">Your data stays in this browser on this device. An installed app and the browser tab share the same data.</p>
      </Card>

      <Card delay={160}>
        <CardHeader title={<span className="flex items-center gap-2"><Database size={16} />Data & backup</span>} extra={`${(size / 1024).toFixed(0)} KB · ${data.tasks.length} tasks · ${Object.keys(data.journal).length} journal entries`} />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <button type="button" className="btn-ghost justify-start" onClick={exportJson}><FileJson size={15} />Export full backup (JSON)</button>
          <button type="button" className="btn-ghost justify-start" onClick={exportCsv}><FileSpreadsheet size={15} />Export tasks (CSV)</button>
          <button type="button" className="btn-ghost justify-start" onClick={() => file.current?.click()}><Upload size={15} />Restore from backup</button>
          <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={importJson} />
          <button type="button" className="btn-ghost justify-start hover:!text-rose" onClick={() => setConfirm({ title: "Start fresh?", text: "All tasks, habits, goals, challenges and journal entries will be deleted. Settings stay.", label: "Delete everything", danger: true, run: () => { actions.clearAll(); toast("All data cleared"); } })}><Trash2 size={15} />Clear all data</button>
        </div>
      </Card>
      <p className="text-xs text-faint">Shortcuts: <kbd className="rounded bg-line/15 px-1">⌘K</kbd> search · <kbd className="rounded bg-line/15 px-1">N</kbd> new task · <kbd className="rounded bg-line/15 px-1">F</kbd> focus mode · <kbd className="rounded bg-line/15 px-1">Space</kbd> start/pause in focus mode.</p>

      <Modal open={!!confirm} onClose={() => setConfirm(null)} title={confirm?.title || ""} width="max-w-md"
        footer={<><button type="button" className="btn-ghost" onClick={() => setConfirm(null)}>Cancel</button><button type="button" className={confirm?.danger ? "btn bg-rose text-white" : "btn-primary"} onClick={() => { confirm.run(); setConfirm(null); }}>{confirm?.label}</button></>}>
        <p className="text-sm text-muted">{confirm?.text}</p>
      </Modal>
    </div>
  );
}
