# Cadence

A personal productivity dashboard: tasks, habits, goals, 30-day challenges, a consistency heatmap, analytics, an evening journal and a monthly review. Everything is computed from your own saved data and stored in the browser (localStorage).

The look follows a glass admin-dashboard reference: three themes (Glass, Aurora, Mono) with a circular reveal when you switch, frosted cards, KPI cards with sparklines and rings, a two-line chart with milestone markers, and a live/"viewing the past" time scrubber at the bottom of the overview.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173. The app starts empty: add your name in Settings, then your first tasks, habits and goals. Settings → **Clear all data** starts over at any time.

```bash
npm run build     # production build in dist/
npm run preview   # serve the build
```

Stack: React 18 (JavaScript), Vite, Tailwind CSS, React Router, Lucide icons, Recharts, vite-plugin-pwa.

## Install as an app (PWA)

Cadence is a Progressive Web App. Once it is served over HTTPS (or on localhost):

- **Chrome / Edge / Android**: click **Install app** in the top bar or in Settings → App, or use the browser menu → Install.
- **iPhone / iPad**: open it in Safari → Share → **Add to Home Screen**.

After the first visit it works offline: the app shell is cached by a service worker and your data is in localStorage. When a new version is deployed you get an **Update** button in a toast.

**Live on GitHub Pages:** https://ismailelatri.github.io/cadence/ . Every push to `main` rebuilds it (`.github/workflows/deploy.yml` builds with `BASE_PATH=/cadence/` and publishes `dist/` to the `gh-pages` branch).

It also deploys as-is to any static host with HTTPS. `vercel.json` (Vercel) and `public/_redirects` (Netlify) send every route to `index.html`; build without `BASE_PATH` there.

## What's inside

| Page | What you can do |
| --- | --- |
| Overview | Greeting, daily quote, score /100, tasks done, completion ring, habit streak, weekly score, productivity chart (7/30/90 days), this week's breakdown, today's habits, time by category, upcoming deadlines, today's plan by morning/afternoon/evening, active goals, recent activity, and a **time scrubber**: drag it to see the dashboard as it was on any of the last 90 days. |
| Tasks | Add/edit/delete (with undo), priority, category, deadline + time, estimate, goal link, morning/afternoon/evening, search, status and priority filters, category chips, overdue list (move to today or let go), day summary, month calendar view. |
| Weekly plan | Theme and top 3 priorities for the week, load per day against a 6-hour day, drag tasks between days, carry over unfinished work. |
| Habits | Daily or N-times-per-week habits, checkboxes for the last 7 days, current and longest streaks, week and 30-day consistency, completion chart, 12-week history per habit. |
| Goals | Short- and long-term goals with milestones, target dates, linked tasks, progress rings and bars, active/delayed/completed filters, detail panel. |
| 30-day challenge | Templates, objective and daily action, 30-day grid (fix past days), streaks, done/missed, final report when it ends. |
| Consistency | GitHub-style 12-month heatmap with tooltips, month navigation, active days, consistency %, streaks, productive days, monthly bars, day details. |
| Analytics | Weekly score with the factors behind it and the change from last week, daily/weekly/monthly trends, most productive weekdays, time by category or priority, estimates vs reality, habit consistency, month vs month. |
| Journal | The three evening questions, notes and mood, calendar of entries, search, mood vs score over time, writing streak. |
| Monthly review | Totals, completion, average score, best days, habits kept, goals achieved and missed, challenges finished, what improved, what needs attention, and tips for next month. Copy as text. |
| Settings | Name, daily goal, theme, focus/break lengths, browser reminders, JSON backup and restore, CSV export of tasks, clear all. |

Also: Pomodoro focus mode (press **F**) that logs minutes to the task, command palette (**⌘K / Ctrl+K**), quick add (**N**) that understands `#study !high @evening 45m tomorrow`, in-app reminders under the bell, and a mobile tab bar.

## How the scores work

All in `src/utils/stats.js`.

- **Day score** = 50% of planned tasks done + 35% of daily habits done + 15% focus time (90 min = full). Parts with no data are left out and their weight is shared by the rest.
- **Weekly / monthly score** = 45% task completion + 35% habit consistency (weekly habits count against their weekly target) + 20% goal momentum (milestones and goal-linked tasks completed).
- **Activity** (heatmap) = tasks completed + habit check-ins + milestones + challenge days + a journal entry.
- **Habit streak** on the overview = days in a row with at least 75% of daily habits done.
- A running month is compared with the same number of days of the previous month.

## Project layout

```
src/
  App.jsx, main.jsx
  store/            AppStore (data, actions, persistence, undo, themes), UiStore (timer, palette, time travel)
  pages/            one file per page
  components/
    layout/         sidebar, top bar, command palette, focus overlay, toasts, mobile tabs, background
    charts/         productivity chart, donut, heatmap, time scrubber
    tasks/          task form, task row, quick add
    ui/             cards, rings, sparklines, bars, modals, drawer, checkbox, segmented control
  utils/            dates, statistics, quick-add parser, reminders
  data/             constants and the empty starting data
  styles/           themes, grainy background, Tailwind entry
```

## Background

The background behind the glass cards is the "Grainy gradients" style: blurred colour blobs with an SVG grain layer, tuned per theme and paused when the tab is hidden. It lives in `src/styles/bg-grainy.css` and `src/components/layout/GrainyBackground.jsx`; delete both and the `<GrainyBackground />` line in `AppLayout.jsx` to remove it.
