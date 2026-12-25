import { describe, expect, it } from 'vitest';
import {
  getDaysUntilExamTrack,
  recommendedBudgetForGoal,
  shiftPlanForMissedDays,
} from '../planner/reschedule';

describe('shiftPlanForMissedDays', () => {
  it('shifts startDate forward by missedDays across month and year boundaries', () => {
    expect(shiftPlanForMissedDays('2027-01-01', 5)).toBe('2027-01-06');
    expect(shiftPlanForMissedDays('2027-01-30', 3)).toBe('2027-02-02');
    expect(shiftPlanForMissedDays('2027-12-30', 4)).toBe('2028-01-03');
  });

  it('returns original startDate when missedDays is 0 or negative', () => {
    expect(shiftPlanForMissedDays('2027-01-01', 0)).toBe('2027-01-01');
    expect(shiftPlanForMissedDays('2027-01-01', -3)).toBe('2027-01-01');
  });
});

describe('recommendedBudgetForGoal', () => {
  it('recommends 60m when there is ample buffer', () => {
    const rec = recommendedBudgetForGoal(60, 120);
    expect(rec.budget).toBe(60);
    expect(rec.switchToDec5).toBe(false);
  });

  it('recommends 90m when ahead of schedule', () => {
    const rec = recommendedBudgetForGoal(80, 100);
    expect(rec.budget).toBe(90);
    expect(rec.switchToDec5).toBe(false);
  });

  it('recommends 120m when on standard pace', () => {
    const rec = recommendedBudgetForGoal(100, 100);
    expect(rec.budget).toBe(120);
    expect(rec.switchToDec5).toBe(false);
  });

  it('recommends 150m for moderate catch-up', () => {
    const rec = recommendedBudgetForGoal(120, 100);
    expect(rec.budget).toBe(150);
    expect(rec.switchToDec5).toBe(false);
  });

  it('flags switchToDec5 when pace is too steep for July 4', () => {
    const rec = recommendedBudgetForGoal(170, 90);
    expect(rec.switchToDec5).toBe(true);
    expect(rec.budget).toBe(120);
  });

  it('handles completed plan and past exam dates cleanly', () => {
    expect(recommendedBudgetForGoal(0, 50).budget).toBe(60);
    const past = recommendedBudgetForGoal(40, 0);
    expect(past.switchToDec5).toBe(true);
  });
});

describe('getDaysUntilExamTrack', () => {
  it('computes exact days between startDate and July 4, 2027', () => {
    expect(getDaysUntilExamTrack('jul2027', '2027-01-01')).toBe(184);
  });
});
