import { describe, expect, it } from 'vitest';
import {
  applyFsrsReview,
  computeWeaknessScore,
  createInitialFsrsRecord,
  isLeech,
  previewFsrsRatings,
  Rating,
  State,
} from '../fsrs/scheduler';

describe('ts-fsrs real scheduling behavior', () => {
  it('transitions New -> Learning -> Review and grows intervals monotonically on Good/Easy', () => {
    const t0 = new Date('2027-01-01T09:00:00Z');
    const card0 = createInitialFsrsRecord('vocab', 'v-0001', 1, t0);
    expect(card0.state).toBe(State.New);
    expect(card0.reps).toBe(0);

    const previews = previewFsrsRatings(card0, t0);
    expect(previews[Rating.Again].card.due.getTime()).toBeLessThanOrEqual(
      previews[Rating.Good].card.due.getTime()
    );
    expect(previews[Rating.Good].card.due.getTime()).toBeLessThanOrEqual(
      previews[Rating.Easy].card.due.getTime()
    );

    // First review: Good -> Learning
    const r1 = applyFsrsReview(card0, Rating.Good, t0);
    expect(r1.updated.reps).toBe(1);
    expect(r1.updated.state).toBe(State.Learning);
    expect(r1.log.rating).toBe(Rating.Good);

    // Graduate with Easy at t1 -> Review with > 0 scheduled_days
    const t1 = new Date(r1.updated.due);
    const r2 = applyFsrsReview(r1.updated, Rating.Easy, t1);
    expect(r2.updated.state).toBe(State.Review);
    expect(r2.updated.scheduled_days).toBeGreaterThanOrEqual(1);

    // Subsequent Good review grows interval
    const t2 = new Date(r2.updated.due);
    const r3 = applyFsrsReview(r2.updated, Rating.Good, t2);
    expect(r3.updated.scheduled_days).toBeGreaterThan(r2.updated.scheduled_days);
  });

  it('increments lapses and enters Relearning when failing a Review card with Again', () => {
    const t0 = new Date('2027-01-01T09:00:00Z');
    let card = createInitialFsrsRecord('grammar', 'g-l13-01', 13, t0);
    card = applyFsrsReview(card, Rating.Easy, t0).updated;
    expect(card.state).toBe(State.Review);
    expect(card.lapses).toBe(0);

    const t1 = new Date(card.due);
    const failed = applyFsrsReview(card, Rating.Again, t1);
    expect(failed.updated.lapses).toBe(1);
    expect(failed.updated.state).toBe(State.Relearning);
  });

  it('detects leeches at threshold 8 and ranks weaker cards higher', () => {
    const t0 = new Date('2027-01-01T09:00:00Z');
    const weak = createInitialFsrsRecord('kanji', 'k-65e5', 3, t0);
    weak.lapses = 8;
    weak.difficulty = 7;
    weak.reps = 10;

    const strong = createInitialFsrsRecord('kanji', 'k-4e00', 3, t0);
    strong.lapses = 0;
    strong.difficulty = 3;
    strong.reps = 5;

    expect(isLeech(weak, 8)).toBe(true);
    expect(isLeech(strong, 8)).toBe(false);

    const logs: import('../types').ReviewLogRecord[] = [
      {
        cardId: weak.id,
        kind: weak.kind,
        itemId: weak.itemId,
        rating: Rating.Again,
        reviewedAt: t0.toISOString(),
        elapsedDays: 1,
        scheduledDays: 0,
      },
    ];
    expect(computeWeaknessScore(weak, logs)).toBeGreaterThan(computeWeaknessScore(strong, logs));
  });
});
