import type { DailyBudget, StudyDay } from '../types';

export interface ActivitySlice {
  key: 'gr' | 'ak' | 'vo' | 'kj' | 'wb' | 'ls' | 'rd' | 'du';
  label: string;
  tier: 1 | 2 | 3;
  content: string;
  targetMinutes: number;
  deferred: boolean;
}

export interface AdaptedDayPlan {
  day: StudyDay;
  budget: DailyBudget;
  activeSlices: ActivitySlice[];
  deferredSlices: ActivitySlice[];
  totalPlannedMinutes: number;
  overdueNotice: string | null;
}

export function adaptDayToBudget(
  day: StudyDay,
  budget: DailyBudget,
  overdueSrsCount = 0,
  genkiMode = true
): AdaptedDayPlan {
  const raw: ActivitySlice[] = [
    { key: 'gr', label: 'Grammar Learning & Drills', tier: 1, content: day.gr, targetMinutes: 30, deferred: false },
    { key: 'ak', label: 'FSRS / Anki Revision', tier: 1, content: day.ak, targetMinutes: 20, deferred: false },
    { key: 'vo', label: 'Vocabulary Acquisition', tier: 2, content: day.vo, targetMinutes: 15, deferred: false },
    { key: 'kj', label: 'Kanji Recognition & Strokes', tier: 2, content: day.kj, targetMinutes: 15, deferred: false },
    { key: 'ls', label: 'Listening & Audio (OTO Navi / Speech)', tier: 2, content: day.ls, targetMinutes: 15, deferred: false },
    ...(genkiMode
      ? [{ key: 'wb' as const, label: 'Workbook Exercises', tier: 2 as const, content: day.wb, targetMinutes: 20, deferred: false }]
      : []),
    { key: 'rd', label: 'Reading Practice', tier: 3, content: day.rd, targetMinutes: 15, deferred: false },
    { key: 'du', label: 'Duolingo Warm-up (Optional)', tier: 3, content: day.du, targetMinutes: 10, deferred: false },
  ];

  let total = raw.reduce((s, a) => s + a.targetMinutes, 0);
  const slices = raw.map((s) => ({ ...s }));

  // Step 1: Trim Tier 3 first if over budget (or always drop Duolingo at <= 90m)
  if (budget <= 90 || total > budget) {
    for (const s of slices) {
      if (s.tier === 3 && (budget <= 90 || total > budget)) {
        s.deferred = true;
        total -= s.targetMinutes;
      }
    }
  }

  // Step 2: Compress or defer Tier 2 slices if still over budget (never drop Tier 1)
  if (total > budget) {
    const tier2 = slices.filter((s) => s.tier === 2 && !s.deferred);
    for (let i = tier2.length - 1; i >= 0 && total > budget; i--) {
      const slice = tier2[i];
      if (total - slice.targetMinutes >= budget || budget <= 60) {
        if (slice.key !== 'ls' || total > budget + 10) {
          slice.deferred = true;
          total -= slice.targetMinutes;
        }
      }
    }
  }

  const activeSlices = slices.filter((s) => !s.deferred);
  const deferredSlices = slices.filter((s) => s.deferred);

  const overdueNotice =
    overdueSrsCount > 30
      ? `${overdueSrsCount} FSRS reviews overdue — prioritize Revision Queue before introducing new vocab/kanji.`
      : null;

  return {
    day,
    budget,
    activeSlices,
    deferredSlices,
    totalPlannedMinutes: activeSlices.reduce((s, a) => s + a.targetMinutes, 0),
    overdueNotice,
  };
}

export function getDisplayDate(startDate: string, dayNumber: number, fallbackDate?: string): string {
  if (startDate === '2027-01-01' && fallbackDate) return fallbackDate;
  const parts = (startDate || '2027-01-01').split('-').map(Number);
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + (dayNumber - 1));
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export interface CheckpointStatus {
  verdict: 'GREEN' | 'YELLOW' | 'RED';
  headline: string;
  guidance: string;
}

export function evaluateCheckpoint(
  lesson: number,
  kanjiCount: number,
  retentionPct: number,
  weeklyHours: number
): CheckpointStatus {
  if (lesson >= 16 && kanjiCount >= 200 && retentionPct >= 75 && weeklyHours >= 14) {
    return {
      verdict: 'GREEN',
      headline: 'GREEN: Stay on July 4 Track',
      guidance: 'On track for July 4, 2027! Continue Genki II L18–L23 and enter Exam Prep on June 1.',
    };
  }
  if (lesson >= 14 && retentionPct >= 65 && weeklyHours >= 11) {
    return {
      verdict: 'YELLOW',
      headline: 'YELLOW: Tighten & Catch Up',
      guidance: 'Borderline for July 4. Defer Tier 3 activities, clear overdue FSRS reviews, and re-check in 2 weeks.',
    };
  }
  return {
    verdict: 'RED',
    headline: 'RED: Switch to Dec 5 Track',
    guidance: 'Switch to the December 5, 2027 balanced plan in Customize Plan — sustainable pace with zero burnout.',
  };
}
