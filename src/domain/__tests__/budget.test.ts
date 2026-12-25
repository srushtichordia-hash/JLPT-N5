import { describe, expect, it } from 'vitest';
import { adaptDayToBudget, evaluateCheckpoint, getDisplayDate } from '../planner/budget';
import type { StudyDay } from '../types';

const sampleDay: StudyDay = {
  n: 10,
  d: 'Sunday, January 10, 2027',
  p: 1,
  m: 120,
  tb: 'Genki I L2',
  gr: 'これ/それ/あれ',
  vo: '20 words',
  kj: '0 kanji',
  wb: 'WB L2-1, L2-2',
  ls: 'OTO Navi L2',
  rd: 'Tadoku L0',
  du: '10 min Duolingo',
  ak: 'Anki 20 cards',
  tm: '120 min',
  oc: 'Master demonstratives',
};

describe('adaptive daily budget trimmer & checkpoint', () => {
  it('always protects Tier 1 (Grammar & FSRS) at 60m budget and defers Tier 3', () => {
    const adapted = adaptDayToBudget(sampleDay, 60, 0, true);
    const activeKeys = adapted.activeSlices.map((s) => s.key);
    expect(activeKeys).toContain('gr');
    expect(activeKeys).toContain('ak');
    expect(adapted.deferredSlices.map((s) => s.key)).toContain('du');
    expect(adapted.totalPlannedMinutes).toBeLessThanOrEqual(65);
  });

  it('flags overdue FSRS backlog when > 30 cards due', () => {
    const adapted = adaptDayToBudget(sampleDay, 120, 45, true);
    expect(adapted.overdueNotice).toContain('45 FSRS reviews overdue');
  });

  it('shifts dates dynamically when startDate != 2027-01-01', () => {
    expect(getDisplayDate('2027-01-01', 1, 'Friday, January 1, 2027')).toBe('Friday, January 1, 2027');
    const shifted = getDisplayDate('2027-02-01', 1);
    expect(shifted).toContain('February 1, 2027');
  });

  it('evaluates Mid-April checkpoint accurately', () => {
    expect(evaluateCheckpoint(17, 224, 80, 15.5).verdict).toBe('GREEN');
    expect(evaluateCheckpoint(14, 150, 70, 12).verdict).toBe('YELLOW');
    expect(evaluateCheckpoint(10, 80, 50, 6).verdict).toBe('RED');
  });
});
