# NihongoOS — Public Platform Blueprint & Design System
### Production Architecture, Open-Licensing Strategy & Visual Overhaul (`Kana → N5 → N4 → N3 → N2`)

**Live Platform:** [nihongo-chi-two.vercel.app](https://nihongo-chi-two.vercel.app/)  
**Repository:** `srushtichordia-hash/nihongo-os` (local path: `jlpt-n4-2027-dashboard\`)  
**Status:** Architectural & Design Blueprint (Dec 25, 2026) — **Do not commit copyrighted assets; execute Phase A next.**

---

## 1. Vision & Product Positioning

**NihongoOS** is a **100% free, open, zero-guesswork JLPT Execution OS** designed to take self-learners from **Kana → N5 → N4 → N3 → N2** with calm focus, adaptive scheduling, built-in FSRS spaced repetition, and interactive exam drills — **without requiring expensive textbooks or paid subscriptions**.

What sets NihongoOS apart from generic flashcard apps and B2B-styled study trackers:
1. **Execution OS, not just a checklist:** Converts any learner's start date, exam target, and daily minutes into a concrete daily session — and automatically rebalances when life interrupts (`"I Missed N Days"`).
2. **Dual-Mode Legal Curriculum:** Ships a complete **Open Track (Textbook-Free)** backed by open-licensed datasets (`JMdict`, `KANJIDIC2`, `KanjiVG`, `Tatoeba`) **and** an optional **Textbook Companion Mode** (checkboxes, page ranges, worksheet codes, and errata alerts — zero copyrighted text/scans).
3. **Calm, Authentic Craft:** Replaces the fatiguing default SaaS indigo/slate look with a Japanese-inspired **Washi Paper & Sumi Ink** (light) / **Yoru Midnight & Warm Ivory** (dark) design system tailored for 90–120 minute reading and kanji sessions.
4. **$0 Forever Core Infrastructure:** Local-first static-first Next.js architecture on Vercel's free tier, offline-ready PWA, zero mandatory accounts, zero paid AI API dependencies.

---

## 2. Resource Inventory & Copyright / DMCA Boundary

### 2.1 Current Workspace Asset Inventory

| Location | Contents | Count & Size |
|---|---|---|
| `Ebooks\` — `Genki I and II Beginner Books (2nd Edition)\` | Genki I & II TB scans + 2 Genki I WB Answer Keys (missing 2nd Ed WBs & Genki II key; redundant w/ 3rd Ed) | 4 files · **268.07 MB** |
| `Ebooks\` — `Genki I and II Beginner Books (3rd Edition)\` | Genki I TB/WB (`1st ptg`), Genki II TB/WB (`6th ptg`), Answer Key (`3rd ptg`), Erratum (`2021.9.7`), `Readme.txt` | 7 files · **415.07 MB** |
| `Ebooks\` — `Quartet I and II Intermediate Books (1st Edition)\` | Quartet I & II TB/WB scans + Answer Keys *(Q1 key XMP `wb_tobira` = "workbook cover"; Q2 key has RC4-128 `/Encrypt` flag)* + duplicate `Readme.txt` | 7 files · **711.69 MB** |
| `Ebooks\` — `TOBIRA\` | *Gateway to Advanced Japanese Learning* (428 pp.), *Grammar Power* (248 pp.), *Power Up Your Kanji* (343 pp.) *(Note: Tobira: Beginning Japanese is NOT owned)* | 3 files · **478.81 MB** |
| **Subtotal — Original Ebooks** | **19 PDFs + 2 TXT** *(strictly local/private!)* | **21 files · 1,873.64 MB (1.83 GB)** |
| `Ebooks\` — Roadmap Docs | `JLPT_N4_2027_Study_Roadmap.md` (`66,904 B / 0.06 MB`, 2026-12-24) · `JLPT_N4_July_2027_Detailed_Study_Plan.md` (`299,363 B / 0.29 MB`, 2026-12-25) | 2 files · **~358 KB** |
| `jlpt-n4-2027-dashboard\` — Web Repo | `index.html` (65 KB), `manifest.json` (731 B), `sw.js` (937 B), `vercel.json` (312 B), `README.md` (1.97 KB), `.gitignore` (24 B), `data\plan.json` (212 KB), `data\plan.js` (212 KB) — **185 days, 23 lessons** (`days`, `lessons`) | 8 files · **~493 KB** |

### 2.2 Copyright Boundary (Strict Compliance Rules)

| Category | Assets Covered | Hard Rule for Public `nihongo-os` / Vercel |
|---|---|---|
| **PRIVATE / COPYRIGHTED**<br>*(NEVER host, commit, or reproduce)* | All 19 PDFs (Genki 2nd/3rd, Quartet 1st, Tobira); verbatim textbook dialogues, passages, exercises, or answer keys; mirrored **Genki Erratum PDF**; publisher audio MP3s (OTO Navi / CDs); scraped NHK Easy text/audio; mirrored JLPT official PDFs/MP3s; modified/rehosted Tadoku PDFs. | **Zero tolerance.** Keep all 19 PDFs completely **outside** any Git repository folder so `.gitignore` mistakes cannot leak ~1.83 GB of scans. Hosting triggers **DMCA takedowns**, GitHub suspension, and liability from The Japan Times, Kurosio Publishers, Japan Foundation/JEES, and NHK. |
| **SAFE TO LINK OUT ONLY**<br>*(No mirroring, scraping, or caching)* | `OTO Navi` app / `genki3.japantimes.co.jp` official audio & errata; `jlpt.jp` official samples & Can-do; `tadoku.org` free readers; `www3.nhk.or.jp/news/easy/`; YouTube channels (e.g., ToKini Andy). | **Direct external links with attribution only.** Never iframe, proxy, scrape, or cache third-party copyrighted audio/text on Vercel. |
| **PUBLICLY SHAREABLE / ORIGINAL IP**<br>*(100% free & legal)* | Study roadmap methodology; N5→N2 pacing/auto-rescheduler engine; UI/codebase; **original** authored drills (`★` sentence ordering, `用法` usage, particles, conjugations) & mock questions; error analytics; **Companion Mode checklists** (*"Own Genki/Quartet/Tobira → check off TB pp.X–Y, WB L#-1..9, audio tracks"*); **paraphrased original grammar summaries**. | **100% legal to publish.** Factual metadata (lesson numbers, page ranges, worksheet codes, printing-number errata *warnings* linking to the publisher's errata page) is safe under nominative/factual reference. |

> **Repo Audit Gate:** Before making `nihongo-os` public, verify `data/plan.json` / `data/plan.js` and all future N3/N2 JSON seeds contain **zero** verbatim textbook dialogues, reading passages, workbook prompts, or copyrighted past-exam questions.

### 2.3 Open-Source Licensing Split

- **Application Code & UI:** **`MIT License`** (anyone can fork, contribute, or self-host freely).
- **Original Curriculum JSON, Drills, Quizzes & Roadmap Copy:** **`CC BY-SA 4.0`** (aligns cleanly with EDRDG data; stays permanently free and remixable while preventing closed-source reselling).
- **Bundled Third-Party Datasets (`JMdict`, `KANJIDIC2`, `KanjiVG`, `Tatoeba`):** Listed explicitly in **`ATTRIBUTION.md`** and an in-app **Credits & Licenses** modal with exact license deeds and dataset versions.

---

## 3. Multi-Track Curriculum Architecture (`Kana → N5 → N4 → N3 → N2`)

Every learner selects **Track** (`Open / No Textbook` vs. `Companion Mode`) + **Starting Level** (`Kana` / `N5` / `N4` / `N3` / `N2`). All tracks share **one canonical Knowledge Graph** with stable internal IDs for every Grammar Point, Vocab lemma, Kanji codepoint, and Skill milestone — so **switching tracks or toggling book overlays never loses SRS or progress state**.

| Stage | Target (JLPT / CEFR) | Open Track *(Default — 100% Free)* | Textbook Companion Overlays *(Checklists/Refs ONLY)* | Est. Cumulative Hours `[Estimate]` |
|---|---|---|---|---|
| **Stage 0** | **Kana** | Interactive Hiragana + Katakana drills (KanjiVG stroke order, audio, quiz; skippable if known) | Genki I R&W L1–L2 (skip option) | **~10–20 hrs** |
| **Stage 1** | **N5** *(A1)* | Original grammar guides + `JMdict`/`Tatoeba` vocab + ~100–120 core kanji + Tadoku L0–L1 links | **Genki I (3rd Ed) L1–L12** (`145 kanji` official TB total; WB sheets + 1st-printing erratum badges + OTO Navi hints) | **~180–250 hrs** |
| **Stage 2** | **N4** *(A2)* | N4 grammar core (potential, passive, causative, conditionals, `敬語` intro) + ~1,500–2,000 vocab / ~250–350 kanji + Tadoku L2–L3 & NHK Easy links | **Genki II (3rd Ed) L13–L23** (`+172 = 317 kanji` official; WB sheets + erratum + OTO Navi) + optional **TRY! N4 / Shin Kanzen N4** page checklists | **~360–550+ hrs** *(up to ~800–1,000 non-kanji)* |
| **Stage 3** | **N3** *(B1)* | Bridge review (`は vs が`, written style, `そうだ/らしい/ようだ/みたいだ`, voice/conditionals) → intermediate grammar, ~3,000–3,700 vocab / ~600–650 kanji, longer essays | **Quartet I (1st Ed)** — opens w/ WB `初級文法チェック ①–⑦` & `漢字チャレンジ ①–⑫` → L1–L6 *(OR **Tobira Gateway Ch. 1–8**; assumes `290/297` prereq kanji)* | **~700–1,000+ hrs** |
| **Stage 4** | **N2** *(B2)* | Upper-intermediate reading/opinion writing, formal grammar, data literacy, ~6,000 vocab / ~1,000 kanji, authentic news/podcasts | **Quartet II (1st Ed) L7–L12** *(OR **Tobira Gateway Ch. 9–15** + *Grammar Power* + *Power Up Your Kanji* — `503` new kanji)* | **~1,200–1,600+ hrs** |

- **Companion Overlay Schema:** Each canonical lesson node stores optional metadata `{ bookId, lesson, printedPageRange, wbSheets[], errataIds[], otoNaviHint }`. Zero copyrighted prose is bundled.
- **Post-N4 Branching:** Learners finishing Stage 2 can pick **Quartet I** (gentler four-skills default) **or** **Tobira Gateway** (reading-heavy), and toggle Companion Mode off anytime.

---

## 4. Open-Licensed Data Stack (Zero Copyright Risk)

| Dataset | Role in NihongoOS | License | Official URL & Compliance Notes |
|---|---|---|---|
| **JMdict** (EDRDG) | Full JP–EN dictionary, readings, POS tags, vocab lookup | **CC BY-SA 4.0** | [edrdg.org/jmdict/j_jmdict.html](https://www.edrdg.org/jmdict/j_jmdict.html) · [Licence](https://www.edrdg.org/edrdg/licence.html) — Attribution + ShareAlike on modified dictionary files. Keep under `/data/` with license notice; app code stays MIT. |
| **KANJIDIC2** (EDRDG) | Kanji metadata (meanings, on/kun readings, stroke count, radicals, grade/JLPT refs) | **CC BY-SA 4.0** | [edrdg.org/edrdg/licence.html](https://www.edrdg.org/edrdg/licence.html) — Attribution + ShareAlike. **Disclaimer:** legacy JLPT tags in KANJIDIC2 are *pre-2010 unofficial mappings* — label as approximate. |
| **KanjiVG** (Ulrich Apel) | Animated SVG stroke-order diagrams & radical trees (N5–N2) | **CC BY-SA 3.0** | [github.com/KanjiVG/kanjivg](https://github.com/KanjiVG/kanjivg) · [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) — Attribution required; keep SVG bundle separated as ShareAlike data asset. |
| **Tatoeba** | Example sentences + EN translations for flashcards/context | **CC BY 2.0 FR** | [tatoeba.org/en/downloads](https://tatoeba.org/en/downloads) · [exports](https://downloads.tatoeba.org/exports/) — Requires Tatoeba/author attribution. **Quality note:** crowd-sourced — filter/curate unnatural Japanese sentences before shipping! |
| **JLPT Official Samples & Can-do** | Real exam-format benchmarks & Can-do self-evaluation | **All rights reserved** *(JF / JEES)* | [jlpt.jp/e/samples/forlearners.html](https://www.jlpt.jp/e/samples/forlearners.html) · [Can-do List](https://www.jlpt.jp/e/about/candolist.html) — **LINK OUT ONLY.** Never mirror PDFs/MP3s or copy passages. |
| **Tadoku Free Graded Readers** | N5–N3 extensive reading practice | **CC BY-NC-ND 4.0** | [tadoku.org/japanese/free-books/](https://tadoku.org/japanese/free-books/) — **LINK OUT ONLY** w/ credit to *NPO多言語多読*. Do **not** alter, rehost, record read-alouds, or attach comprehension tests/grammar notes. |
| **NHK News Web Easy** | Upper-N4 / N3–N2 simplified news w/ furigana & audio | **NHK Copyright** *(no redistribution)* | [www3.nhk.or.jp/news/easy/](https://www3.nhk.or.jp/news/easy/) — **LINK OUT ONLY.** Never scrape, mirror, or cache articles/audio on Vercel. |
| **OTO Navi** *(Japan Times)* | Audio companion for owners of Genki 3rd Ed / Quartet 1st Ed | **Publisher app** *(proprietary audio)* | [genki3.japantimes.co.jp](https://genki3.japantimes.co.jp/) — Instruct users to install OTO Navi (iOS/Android) and enter track/lesson IDs. Never host MP3s. |

---

## 5. Core Production Features

### 5.1 2-Minute Placement & Adaptive Auto-Rescheduler
- **Inputs:** Start date, target exam (`July` / `December` + region check warning **US / AATJ** & **Edinburgh** are **December-only**), starting stage (`Zero` / `Know Kana` / `N5` / `N4` / `N3`), optional **10-question diagnostic** (auto-skips Kana/N5 when `>80%`), weekday vs. weekend daily minute budget, and active Track.
- **Pure Client-Side TypeScript Engine:**
  - Sums remaining weighted unit costs (`minutes`) across grammar, drills, kanji, reading, listening, and mock buffer.
  - Displays a live **Feasibility Meter** (**Green:** sustainable · **Amber:** tight · **Red:** unrealistic — e.g., warns beginners targeting July with `<90 min/day`).
  - **`"I Missed N Days"` Auto-Rebalance:** Absorbs missed units into buffer days first; if buffer = `0`, triggers **Tier 1 / 2 / 3 Triage** (protects Core Grammar, SRS reviews, Mock tests; trims/defers optional extra reading, secondary apps, extra writing grids). Includes one-click **Undo**.

### 5.2 Built-In FSRS Spaced Repetition (`ts-fsrs`, MIT)
- **4 Card Types in One Unified Queue:** `Kana` (audio/stroke), `Kanji` (meaning, on/kun, compounds + **KanjiVG** SVG animation + optional draw canvas), `Vocab` (`JMdict` lemma, reading, POS, pitch + curated `Tatoeba` example), and `Grammar` (cloze, nuance, conjugation).
- **Guardrails:** Default daily new-card cap (`15 vocab + 5 kanji`), **Review-First Mode** (auto-pauses new cards whenever overdue backlog `> 2× cap`), automatic **leech tagging** (`≥8 lapses` → surfaces mnemonic/example hint), full `.json` + Anki CSV import/export, zero forced card-making.

### 5.3 Six Interactive Drill Modules (100% Original JSON-Driven Content)
1. **`★` Sentence Ordering Lab:** Drag/tap 4 shuffled chunks into sentence slots and identify the `★` token (mirrors JLPT Sentential Grammar 2), with instant particle/dependency breakdown.
2. **`用法` (Usage) Drills (N4–N2):** Target word + 4 original sentences; explains collocation and register mismatches.
3. **Particle Lab:** Contrastive cloze drills (`は vs が`, `に vs で`, `を vs が` for potential/intransitive verbs, `から vs ので`).
4. **Conjugation Trainer:** Typed or multiple-choice speed drills across `る`/`う`/Irregular verbs & `い`/`な`-adjectives (`ます`, `て`, plain past/neg, potential, volitional, passive, causative, causative-passive incl. colloquial `〜される`, `たら/ば/と/なら`, `敬語`) with a **per-form accuracy heatmap**.
5. **Reading Reader:** Short/mid passages + info-retrieval notices/schedules featuring **global Furigana toggle**, **tap-for-`JMdict`-glossary** popup, reading timer, and comprehension checks.
6. **Listening & Shadowing Studio:** Links out cleanly to free human audio (**OTO Navi**, **Tadoku**, **NHK Easy**, **Nihongo con Teppei**, **Comprehensible Japanese**) + built-in **Web Speech API fallback** clearly labeled *"Synthetic preview — prefer human audio"*, with shadowing loop & `0.7x–1.5x` speed controls.

### 5.4 JLPT Mock Simulator (N5–N2 Dual-Hurdle Engine)

Exact official post-December 2020 timing & dual-hurdle thresholds `[Official]` ([jlpt.jp/e/guideline/testsections.html](https://www.jlpt.jp/e/guideline/testsections.html)):

| Level | Timed Booklets *(Total Min)* | Section Score Bands & Dual-Hurdle Minimums | Overall Pass |
|---|---|---|---:|
| **N5** | Vocab `20m` + Gram/Read `40m` + Listen `30m` *(90m)* | Sec 1+2: `0–120` (**min `38`**) · Listen: `0–60` (**min `19`**) | **`80 / 180`** |
| **N4** | Vocab `25m` + Gram/Read `55m` + Listen `35m` *(115m)* | Sec 1+2: `0–120` (**min `38`**) · Listen: `0–60` (**min `19`**) | **`90 / 180`** |
| **N3** | Vocab `30m` + Gram/Read `70m` + Listen `40m` *(140m)* | Lang: `0–60` (**min `19`**) · Read: `0–60` (**min `19`**) · Listen: `0–60` (**min `19`**) | **`95 / 180`** |
| **N2** | Lang/Read `105m` + Listen `50m` *(155m)* | Lang: `0–60` (**min `19`**) · Read: `0–60` (**min `19`**) · Listen: `0–60` (**min `19`**) | **`90 / 180`** |

- **Modes:** *Full Timed Simulation* (strict booklet lockouts, zero pausing in Listening) + *Section Mini-Drill* + **External Score Logger** (log Official Practice Workbook Vol. 1/2 PDF scores alongside built-in original mocks).
- **Error-to-SRS Loop:** Computes Pass/Fail against **overall + every section hurdle**, tags misses by root cause (`Vocab gap` / `Kanji misread` / `Grammar nuance` / `Time pressure` / `Listening speed`), and offers one-click **`"Send missed items to FSRS queue"`**.

---

## 6. New Design System & Color Palette (Replacing Generic Indigo / Slate)

### 6.1 Diagnosis: Why the Current `index.html` Palette Fails
1. **Default SaaS Boilerplate (`#f1f5f9` + `#ffffff` + `#4f46e5`):** Looks like a generic B2B admin dashboard or Stripe clone rather than a calm Japanese learning environment; the `indigo → pink` `.hero-gradient` amplifies a template feel.
2. **Blue-Light Study Fatigue & Halation:** Pure `#ffffff` cards over cool `#f1f5f9` slate glare during 90–120 min reading/kanji sessions; `#070b14` + `#0f172a` in dark mode is too cold blue-black, causing text halation against `#f8fafc`.
3. **Zero Japanese Typographic Craft:** `Inter` alone falls back to mismatched OS CJK fonts (`MS Gothic`/`Meiryo`/`Yu Gothic`) with uneven baselines and no dedicated Kanji display face or `<ruby>` furigana styling.
4. **Overstuffed Monolithic Header:** Packing brand, badges, 5 action buttons, 4 KPI cards, and 6 scrolling tabs into `<header>` pushes the actual "Today" study session below the fold.

### 6.2 Light Mode — *"Washi Paper & Sumi Ink"*

| Token | Hex / Value | Role |
|---|---|---|
| `--bg` | `#F7F4EE` | Warm *Washi* paper canvas (eliminates cool-slate glare) |
| `--surface` | `#FFFDF9` | Elevated *Hosho* card surface |
| `--surface-2` | `#EFEAE0` | Subtle *Kinari* linen (inputs, subcards, inactive pills) |
| `--border` | `#DFD8CC` | Warm stone hairline border |
| `--text` | `#1C1917` | *Sumi* charcoal ink (primary body & headings) |
| `--muted` | `#5C554E` | Aged *Sumi* wash (secondary labels, metadata) |
| `--primary` | `#1E3A5F` | *Aizome* deep Japanese indigo (primary CTAs, active nav) |
| `--primary-hover` | `#162C49` | Hover state |
| `--primary-soft` | `rgba(30, 58, 95, 0.10)` | Active pill / focus tint |
| `--primary-fg` | `#FFFDF9` | Text on `--primary` buttons |
| `--accent-2` | `#C23B2B` | *Shu-iro* torii vermilion (streaks, *hanko* stamps, radical highlights) |
| `--accent-2-soft` | `rgba(194, 59, 43, 0.10)` | Streak / stamp tint |
| `--accent-2-fg` | `#FFFDF9` | Text on `--accent-2` |

### 6.3 Dark Mode — *"Yoru Midnight & Warm Ivory"*

| Token | Hex / Value | Role |
|---|---|---|
| `--bg` | `#121417` | *Yoru* neutral charcoal-slate (replaces cold `#070b14`) |
| `--surface` | `#1A1D22` | Raised lacquerware card surface |
| `--surface-2` | `#23272E` | Subtle surface (inputs, subcards) |
| `--border` | `#2F353F` | Subtle hairline divider |
| `--text` | `#F2EFE9` | Warm *Kinari* ivory (prevents halation) |
| `--muted` | `#A39E93` | Warm pewter |
| `--primary` | `#6B9AD0` | *Asagi* sky-indigo (luminous, calm, high-contrast) |
| `--primary-hover` | `#82ADE0` | Hover state |
| `--primary-soft` | `rgba(107, 154, 208, 0.15)` | Active tint |
| `--primary-fg` | `#0E1115` | Deep ink on luminous `--primary` buttons |
| `--accent-2` | `#E06C5A` | Soft *Shu-iro* coral-vermilion |
| `--accent-2-soft` | `rgba(224, 108, 90, 0.15)` | Streak / stamp tint |
| `--accent-2-fg` | `#0E1115` | Deep ink on `--accent-2` |

### 6.4 Semantic & 4-Phase Progression Tokens (Light / Dark)

| Role | Light Hex (Soft Tint) | Dark Hex (Soft Tint) |
|---|---|---|
| **Success (*Matcha*)** | `#2E6B47` (`rgba(46,107,71,0.11)`) | `#5BB982` (`rgba(91,185,130,0.15)`) |
| **Warning (*Yamabuki*)** | `#9A5B13` (`rgba(154,91,19,0.11)`) | `#E5A94C` (`rgba(229,169,76,0.15)`) |
| **Error (*Akane*)** | `#B42318` (`rgba(180,35,24,0.10)`) | `#F07167` (`rgba(240,113,103,0.15)`) |
| **Phase 1 — Kana & N5 (*Genki I*)** | *Aizome* `#1E3A5F` | `#6B9AD0` |
| **Phase 2 — N4 (*Genki II*)** | *Matcha* `#2E6B47` | `#5BB982` |
| **Phase 3 — N3 (*Quartet*)** | *Yamabuki* `#9A5B13` | `#E5A94C` |
| **Phase 4 — N2 (*Tobira & Mock*)** | *Shu-iro* `#C23B2B` | `#E06C5A` |

### 6.5 Verified WCAG 2.1 Contrast Ratios

- **Light Mode:** `--text` on `--bg` **`15.93:1` (AAA)** · `--text` on `--surface` **`17.21:1` (AAA)** · `--muted` on `--bg` **`6.68:1` (AA)** · `--muted` on `--surface` **`7.22:1` (AAA)** · `--primary-fg` on `--primary` **`11.32:1` (AAA)** · `--accent-2-fg` on `--accent-2` **`5.23:1` (AA)** · `--success` **`6.24:1` (AA)** · `--warning` **`5.33:1` (AA)** · `--error` **`6.47:1` (AA)**
- **Dark Mode:** `--text` on `--bg` **`16.08:1` (AAA)** · `--text` on `--surface` **`14.72:1` (AAA)** · `--muted` on `--bg` **`6.91:1` (AA)** · `--muted` on `--surface` **`6.33:1` (AA)** · `--primary-fg` on `--primary` **`6.45:1` (AA)** · `--primary` on `--surface` **`5.76:1` (AA)** · `--accent-2-fg` on `--accent-2` **`5.82:1` (AA)** · `--success` **`7.01:1` (AAA)** · `--warning` **`8.14:1` (AAA)** · `--error` **`5.84:1` (AA)**

### 6.6 Typography & Japanese Hierarchy

- **UI & Latin:** `Plus Jakarta Sans` (headings, 600–700, `-0.02em` tracking) + `Inter` (body, `15–16px`, `line-height: 1.6`, `tabular-nums` for timers/streaks/scores).
- **Japanese Body & UI:** `Noto Sans JP` (400/500/700, `line-height: 1.75` for crisp breathing room).
- **Kanji Display / Flashcard Hero:** `Shippori Mincho` (or `Noto Serif JP`) at `48–72px` so brush endings (*tome / hane / harai*) are unmistakable.
- **Monospace / Shortcuts:** `JetBrains Mono` for keyboard hints (`Space`, `1–4`) and Romaji/IME cues.
- **Ruby / Furigana:** `rt { font-size: 0.55em; color: var(--muted); font-weight: 500; user-select: none; }` controlled by a global `Furigana: On/Off` toggle.

### 6.7 Production UI Layout Spec

1. **App Shell (`240px` Collapsible Left Rail + Sticky `56px` Top Bar + Mobile Bottom Tab Bar):**
   - Left Rail: Vertical nav (`Today`, `SRS Studio`, `Drills`, `Grammar`, `Roadmap`, `Mock Lab`), active Track pill (`N5 → N4 → N3 → N2`), compact Streak *hanko* badge. Relocates Export/Import/Reset/Settings into a clean `Preferences` drawer.
   - Sticky Top Bar: Day/Track breadcrumb, global `Cmd+K` search trigger, Furigana toggle, Theme toggle.
2. **Today Hero Focus Card (Above the Fold):**
   - Single calm focal card on `--surface` with a `3px` left accent bar in the current Phase color: **`Day X · [Lesson/Topic]`**, minutes remaining, crisp progress bar, and **one primary CTA** (`Start Today's Session` / `Resume 18m left`).
   - Collapsible **Textbook Companion Strip** (*"Genki II Ch. 17 · pp.120–125"*) hidden cleanly for Open Track learners.
3. **Kanji & Flashcard Studio:**
   - Centered `560px` card on a distraction-free canvas (**`Zen Mode`** hides sidebar).
   - Subtle SVG **Kanji Practice Grid** (`十字` dashed crosshairs in `--border`) behind `Shippori Mincho` / KanjiVG stroke animation.
   - Bottom 4-button FSRS rating dock (`Again`, `Hard`, `Good`, `Easy`) with interval previews (`10m`, `1d`, `4d`, `9d`) and keyboard badges (`1` `2` `3` `4`).
4. **Empty States & Micro-Interactions:**
   - Empty SRS queue: Minimalist *ensō* / *Matcha* check emblem + `"All caught up for today — 0 reviews due"` + secondary `"Preview tomorrow's 12 cards"` link.
   - Micro-interactions: `150ms cubic-bezier(0.2, 0.8, 0.2, 1)` press/flip, subtle `1px` border highlight on hover (no harsh shadow blobs), crisp *hanko* stamp pop at 100% session completion.

---

## 7. `$0`-Cost Production Tech Stack & Sustainability

| Layer | Choice | Free-Tier Limits & Notes |
|---|---|---|
| **Framework & Hosting** | **Next.js (App Router) + TypeScript + Tailwind CSS** on **Vercel Hobby** | Static-first / SSG routes → zero cold starts, minimal serverless invocations, `$0` hosting. |
| **Local-First DB** | **IndexedDB via `Dexie.js`** | No login required! Stores FSRS logs, curriculum state, adaptive schedules, mock history & prefs offline with full JSON export/import. |
| **SRS Engine** | **`ts-fsrs`** (`MIT`) | Pure client-side TypeScript, zero API calls. |
| **Data & Media** | Chunked static JSON (`N5`, `N4`, `N3`, `N2`) + lazy-loaded **KanjiVG** SVGs | Loaded on demand per JLPT level for fast initial page paint. Zero paid AI APIs. |
| **Offline / PWA** | Service Worker (`Serwist` / Workbox) | Caches app shell, current-level JSON & KanjiVG chunks for offline mobile study. |
| **Optional Cloud Sync** | **Supabase Free Tier** *(opt-in only!)* | `500 MB` Postgres DB, `50,000 MAU` Auth, `5 GB` uncached + `5 GB` cached egress. **Caveat:** projects **auto-pause after 1 week of inactivity** — keeping sync strictly opt-in protects local-first users from downtime! |
| **Ethical Sustainability** | Free core forever | Zero paywalls on curriculum/SRS/drills. Optional future support via **GitHub Sponsors / Ko-fi** or clearly disclosed official-book affiliate links only. |

*(References: [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) · [EDRDG Licenses](https://www.edrdg.org/) · [Supabase Pricing](https://supabase.com/pricing))*

---

## 8. Phased Execution Roadmap (`Phase A → B → C`)

| Phase | Scope & Deliverables | Exit Criteria |
|---|---|---|
| **Phase A — Visual & UX Overhaul** *(Immediate, current repo)* | Replace generic indigo/slate CSS in `index.html` with **Washi & Sumi / Yoru & Kinari** design tokens + Google Fonts (`Plus Jakarta Sans`, `Inter`, `Noto Sans JP`, `Shippori Mincho`, `JetBrains Mono`) + `<ruby>` Furigana styling. Refactor header into **240px Left Rail + 56px Top Bar + Mobile Bottom Bar**, add **Today Hero Focus Card**, clean `Preferences` drawer, *hanko* streak badge, `ATTRIBUTION.md` stub, and Open-vs-Companion toggle polish. | Zero generic `#4f46e5` / `#f1f5f9` / `#070b14` left; WCAG AA/AAA verified; live deployed cleanly on `nihongo-chi-two.vercel.app`. |
| **Phase B — Full Next.js Platform (`N5 → N2`)** | Migrate to **Next.js App Router + TypeScript + Tailwind + `Dexie.js` + `ts-fsrs` + `Serwist` PWA**. Bundle curated open datasets (`JMdict`, `KANJIDIC2`, `KanjiVG`, filtered `Tatoeba` w/ license modal). Build **2-min Placement + Auto-Rescheduler**, **4-card FSRS Studio** (`Zen Mode`), **6 Interactive Drills** (`★`, `用法`, Particle, Conjugation, Reader, Listening), **N5–N2 Dual-Hurdle Mock Simulator**, and canonical **Stage 3–4 (N3/N2)** open & Quartet/Tobira companion tracks. | Works 100% offline with no login; all 4 JLPT tracks navigable; zero copyrighted text/PDFs/audio in repo. |
| **Phase C — Optional Cloud Sync & Community** | Add opt-in **Supabase Auth + Sync** (multi-device progress backup, graceful paused-project fallback), anonymized study-cohort leaderboards/accountability rooms, and PR-review pipeline for community-contributed original `CC BY-SA 4.0` drills/example sentences. | Cross-device sync verified; core app remains `$0` and fully usable offline without an account. |
