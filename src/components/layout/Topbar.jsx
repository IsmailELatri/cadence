import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, Download, Menu, Moon, Palette, PanelLeft, Pause, Play, Search, Sun, Timer, WifiOff } from "lucide-react";
import { usePwa } from "../../hooks/usePwa";
import { THEMES } from "../../data/constants";
import { useStore } from "../../store/AppStore";
import { useUi } from "../../store/UiStore";
import { fmtShort } from "../../utils/date";
import { buildNotifications } from "../../utils/notifications";
import { TONE } from "../ui";

const TITLES = { "/": "Overview", "/tasks": "Tasks", "/planner": "Weekly plan", "/habits": "Habits", "/goals": "Goals", "/challenges": "30-day challenge", "/consistency": "Consistency", "/analytics": "Analytics", "/journal": "Journal", "/review": "Monthly review", "/settings": "Settings" };
const NOTIFIED_KEY = "cadence:notified";

function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  return { open, setOpen, ref };
}

export default function Topbar({ collapsed, setCollapsed }) {
  const { data, today, setTheme } = useStore();
  const { viewDate, goLive, setPaletteOpen, setNavOpen, timer, timerControls, setFocusOpen } = useUi();
  const { pathname } = useLocation();
  const pwa = usePwa();
  const navigate = useNavigate();
  const theme = data.settings.theme;
  const bell = usePopover();
  const pal = usePopover();
  const [tick, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick((n) => n + 1), 60000); return () => clearInterval(id); }, []);

  const notes = useMemo(() => buildNotifications(data, today), [data, today, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const [seen, setSeen] = useState(() => { try { return JSON.parse(localStorage.getItem(NOTIFIED_KEY) || "[]"); } catch { return []; } });
  const unseen = notes.filter((n) => !seen.includes(n.id));

  // Browser notifications for new reminders, once each.
  useEffect(() => {
    if (!data.settings.notifications || !("Notification" in window) || Notification.permission !== "granted") return;
    let sent;
    try { sent = JSON.parse(localStorage.getItem(`${NOTIFIED_KEY}:push`) || "[]"); } catch { sent = []; }
    const fresh = notes.filter((n) => !sent.includes(n.id));
    fresh.slice(0, 3).forEach((n) => { try { new Notification(n.title, { body: n.text, icon: `${import.meta.env.BASE_URL}favicon.svg`, tag: n.id }); } catch { /* ignore */ } });
    if (fresh.length) localStorage.setItem(`${NOTIFIED_KEY}:push`, JSON.stringify([...sent, ...fresh.map((n) => n.id)].slice(-200)));
  }, [notes, data.settings.notifications]);

  function openBell() {
    bell.setOpen((o) => !o);
    const ids = [...new Set([...seen, ...notes.map((n) => n.id)])].slice(-200);
    setSeen(ids);
    localStorage.setItem(NOTIFIED_KEY, JSON.stringify(ids));
  }

  const isDark = theme !== "glass";
  const toggleDark = (e) => setTheme(isDark ? "glass" : (localStorage.getItem("cadence:lastDark") || "aurora"), { x: e.clientX, y: e.clientY });
  const pickTheme = (id, e) => { if (id !== "glass") localStorage.setItem("cadence:lastDark", id); setTheme(id, { x: e.clientX, y: e.clientY }); pal.setOpen(false); };
  const mm = String(Math.floor(timer.left / 60)).padStart(2, "0");
  const ss = String(timer.left % 60).padStart(2, "0");
  const timerActive = timer.running || timer.left !== (timer.mode === "focus" ? data.settings.focusMinutes : data.settings.breakMinutes) * 60;

  return (
    <header className="safe-top sticky top-0 z-20 -mx-3 mb-4 flex items-center gap-2 bg-[rgb(var(--base)/.55)] px-3 pb-2 backdrop-blur-xl sm:-mx-4 sm:px-4 lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:pt-0 lg:backdrop-blur-none">
      <button type="button" className="icon-btn lg:hidden" onClick={() => setNavOpen(true)} aria-label="Open menu"><Menu size={16} /></button>
      <button type="button" className="icon-btn hidden lg:inline-grid" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}><PanelLeft size={16} /></button>
      <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 text-sm sm:flex">
        <Link to="/" className="text-muted hover:text-ink">Cadence</Link>
        <span className="text-faint">›</span>
        <span className="truncate font-semibold">{TITLES[pathname] || "Cadence"}</span>
      </nav>
      <span className="truncate text-sm font-semibold sm:hidden">{TITLES[pathname] || "Cadence"}</span>

      <div className="ml-auto flex items-center gap-2">
        <button type="button" onClick={() => setPaletteOpen(true)} className="glass hidden h-9 items-center gap-2 rounded-full px-3 text-sm text-faint transition hover:text-muted md:flex md:w-64 xl:w-80" style={{ "--surface-a": 0.4 }}>
          <Search size={15} /><span className="flex-1 truncate text-left">Search tasks, goals, journal…</span>
          <kbd className="rounded-md bg-line/15 px-1.5 py-0.5 text-[10px] font-semibold text-muted">⌘K</kbd>
        </button>
        <button type="button" className="icon-btn md:hidden" onClick={() => setPaletteOpen(true)} aria-label="Search"><Search size={16} /></button>

        {timerActive ? (
          <span className={`hidden h-9 items-center gap-1 rounded-full pl-3 pr-1 text-sm font-semibold num sm:flex ${timer.mode === "focus" ? "bg-rose/15 text-rose" : "bg-teal/15 text-teal"}`}>
            <button type="button" onClick={() => setFocusOpen(true)} className="flex items-center gap-1.5"><Timer size={14} />{mm}:{ss}</button>
            <button type="button" className="grid h-7 w-7 place-items-center rounded-full hover:bg-line/15" onClick={() => (timer.running ? timerControls.pause() : timerControls.start())} aria-label={timer.running ? "Pause timer" : "Resume timer"}>{timer.running ? <Pause size={13} /> : <Play size={13} />}</button>
          </span>
        ) : null}

        {!pwa.online && <span className="flex h-9 items-center gap-1.5 rounded-full bg-amber/15 px-3 text-xs font-semibold text-amber" title="Offline: your data is saved on this device"><WifiOff size={14} /><span className="hidden sm:inline">Offline</span></span>}
        {pwa.canInstall && (
          <button type="button" onClick={pwa.install} className="hidden h-9 items-center gap-1.5 rounded-full bg-accent/15 px-3 text-sm font-semibold text-accent transition hover:bg-accent/25 sm:flex">
            <Download size={14} />Install app
          </button>
        )}

        {viewDate ? (
          <button type="button" onClick={goLive} className="flex h-9 items-center gap-2 rounded-full bg-amber/15 px-3 text-sm font-semibold text-amber" title="Back to live">
            <span className="h-2 w-2 rounded-full bg-amber" /><span className="hidden sm:inline">Viewing</span> {fmtShort(viewDate)}
          </button>
        ) : (
          <span className="hidden h-9 items-center gap-2 rounded-full bg-green/15 px-3 text-sm font-semibold text-green sm:flex">
            <span className="h-2 w-2 rounded-full bg-green animate-pulse2" />Live <span className="font-medium">{fmtShort(today)}</span>
          </span>
        )}

        <button type="button" className="icon-btn" onClick={toggleDark} aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}>{isDark ? <Moon size={16} /> : <Sun size={16} />}</button>

        <div className="relative" ref={pal.ref}>
          <button type="button" className="icon-btn" onClick={() => pal.setOpen(!pal.open)} aria-label="Choose theme" aria-expanded={pal.open}><Palette size={16} /></button>
          {pal.open && (
            <div className="glass absolute right-0 top-11 z-30 w-44 rounded-2xl p-1.5 shadow-pop animate-scale-in" style={{ "--surface-a": 0.92 }}>
              {THEMES.map((t) => (
                <button key={t.id} type="button" onClick={(e) => pickTheme(t.id, e)} className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition hover:bg-line/10 ${theme === t.id ? "font-semibold" : "text-muted"}`}>
                  <span className={`h-4 w-4 rounded-full border border-line/30 ${t.id === "glass" ? "bg-gradient-to-br from-sky-200 via-violet-200 to-pink-200" : t.id === "aurora" ? "bg-gradient-to-br from-indigo-900 via-violet-800 to-slate-950" : "bg-neutral-900"}`} />
                  {t.label}{theme === t.id && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative" ref={bell.ref}>
          <button type="button" className="icon-btn relative" onClick={openBell} aria-label={`Notifications${unseen.length ? `, ${unseen.length} new` : ""}`} aria-expanded={bell.open}>
            <Bell size={16} />
            {unseen.length > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose px-1 text-[10px] font-bold text-white">{unseen.length}</span>}
          </button>
          {bell.open && (
            <div className="glass absolute right-0 top-11 z-30 w-80 max-w-[calc(100vw-24px)] rounded-2xl p-2 shadow-pop animate-scale-in" style={{ "--surface-a": 0.94 }}>
              <p className="px-2 pb-2 pt-1 text-sm font-semibold">Reminders</p>
              {notes.length ? notes.slice(0, 8).map((n) => (
                <button key={n.id} type="button" onClick={() => { bell.setOpen(false); navigate(n.to); }} className="flex w-full items-start gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-line/10">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${TONE[n.tone].dot}`} />
                  <span className="min-w-0"><span className="block text-sm font-semibold">{n.title}</span><span className="block truncate text-xs text-muted">{n.text}</span></span>
                </button>
              )) : <p className="px-2 pb-3 text-sm text-muted">You're all caught up.</p>}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
