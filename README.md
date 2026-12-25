# NihongoOS — Free JLPT N4 Study Command Center

A production-ready, offline-capable (PWA), **100% free** Japanese learning web app and 185-day JLPT N4 study planner deployed on Vercel.

## Features
- **Adaptive Study Plan (`Customize Plan`):** Pick any start date, exam track (`July 4, 2027`, `December 5, 2027`, or `Self-Paced`), daily time budget (`60m / 90m / 120m`), and toggle Genki I & II (3rd Ed) companion page numbers.
- **185-Day Daily Checklist:** Per-activity checkboxes, personal notes, search/phase filtering, and a built-in Pomodoro/Focus timer with audio chime.
- **N4 Practice Lab:** Interactive `★` Sentence Ordering (Mondai 2) and Grammar Usage (`用法`) drills with browser Japanese speech audio (`ja-JP`).
- **7-Month Dynamic Calendar Heatmap:** Color-coded by N5, N4, and Exam Prep phases.
- **23-Lesson Grammar Mastery Guide:** *Understand / Memorize / Practise / Self-Test* breakdowns for every Genki I & II lesson.
- **27-Week Tracker & Mid-April Go/No-Go Calculator:** Track weekly hours, retention, and test readiness.
- **JLPT N4 Mock Lab:** `25 / 55 / 35` min section timers, dual-hurdle score simulator (`≥ 38/120`, `≥ 19/60`, `≥ 90/180`), and error log.
- **Zero-Login Local Persistence + PWA:** Auto-saves in `localStorage` with JSON Export/Import and offline caching via `sw.js`.

## Architecture
- `index.html` — Responsive Tailwind CSS + Light/Dark theme UI
- `data/plan.json` — Structured 185-day & 23-lesson curriculum dataset
- `manifest.json` & `sw.js` — Installable offline PWA support
- `vercel.json` — Edge caching headers for static assets & JSON data
