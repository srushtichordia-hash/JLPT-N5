import type { DailyBudget, ExamTrack } from '../types';

export interface BudgetRecommendation {
  budget: DailyBudget;
  switchToDec5: boolean;
  paceRatio: number;
  reason: string;
}

/**
 * Shifts a YYYY-MM-DD plan start date forward by `missedDays` using UTC arithmetic
 * so local timezone / DST transitions never cause off-by-one date drift.
 */
export function shiftPlanForMissedDays(startDate: string, missedDays: number): string {
  const safeMissed = Number.isFinite(missedDays) ? Math.max(0, Math.floor(missedDays)) : 0;
  if (safeMissed === 0) return startDate;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((startDate || '').trim());
  const baseMs = match
    ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : Date.UTC(2027, 0, 1);

  const shifted = new Date(baseMs + safeMissed * 86_400_000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Recommends a daily study budget (60 | 90 | 120 | 150 | 180) or switching
 * to the December 5, 2027 track when July 4 pacing becomes unrealistic.
 */
export function recommendedBudgetForGoal(
  remainingDays: number,
  daysUntilExam: number
): BudgetRecommendation {
  const safeRemaining = Math.max(0, Math.ceil(remainingDays));
  const safeExamDays = Math.floor(daysUntilExam);

  if (safeRemaining === 0) {
    return {
      budget: 60,
      switchToDec5: false,
      paceRatio: 0,
      reason: 'All 185 days complete — 60m/day keeps FSRS reviews and mock practice sharp.',
    };
  }

  if (safeExamDays <= 0) {
    return {
      budget: 120,
      switchToDec5: true,
      paceRatio: Infinity,
      reason: 'Target exam date has passed — switch to December 5, 2027 or Self-Paced mode.',
    };
  }

  const paceRatio = Number((safeRemaining / safeExamDays).toFixed(2));

  if (paceRatio <= 0.6) {
    return {
      budget: 60,
      switchToDec5: false,
      paceRatio,
      reason: 'Plenty of buffer — 60m/day covers core grammar and FSRS reviews comfortably.',
    };
  }
  if (paceRatio <= 0.85) {
    return {
      budget: 90,
      switchToDec5: false,
      paceRatio,
      reason: 'Healthy margin — 90m/day keeps you ahead of schedule.',
    };
  }
  if (paceRatio <= 1.05) {
    return {
      budget: 120,
      switchToDec5: false,
      paceRatio,
      reason: 'Right on pace — 120m/day matches the standard 185-day July 4 schedule.',
    };
  }
  if (paceRatio <= 1.3) {
    return {
      budget: 150,
      switchToDec5: false,
      paceRatio,
      reason: 'Slightly behind — 150m/day catches up without dropping core N4 lessons.',
    };
  }
  if (paceRatio <= 1.55) {
    return {
      budget: 180,
      switchToDec5: true,
      paceRatio,
      reason: 'Heavy catch-up (180m/day) needed for July 4 — consider switching to Dec 5 for sustainable mastery.',
    };
  }

  return {
    budget: 120,
    switchToDec5: true,
    paceRatio,
    reason: 'July 4 pace is unrealistic without burnout — switch to the December 5, 2027 track at 120m/day.',
  };
}

export function getDaysUntilExamTrack(examTrack: ExamTrack, fromDateIso?: string): number {
  if (examTrack === 'self') return 365;
  const target = examTrack === 'jul2027' ? Date.UTC(2027, 6, 4) : Date.UTC(2027, 11, 5);
  const match = fromDateIso ? /^(\d{4})-(\d{2})-(\d{2})/.exec(fromDateIso) : null;
  const nowMs = match
    ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : Date.now();
  return Math.ceil((target - nowMs) / 86_400_000);
}
