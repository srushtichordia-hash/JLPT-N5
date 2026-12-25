import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type Grade,
  type RecordLogItem,
} from 'ts-fsrs';
import type { CardKind, FsrsCardRecord, ReviewLogRecord } from '../types';

const params = generatorParameters({
  enable_fuzz: false,
  enable_short_term: true,
  request_retention: 0.9,
});

const scheduler = fsrs(params);

export { Rating, State };

export function makeCardId(kind: CardKind, itemId: string): string {
  return `${kind}:${itemId}`;
}

export function createInitialFsrsRecord(
  kind: CardKind,
  itemId: string,
  lessonId: number,
  now: Date = new Date()
): FsrsCardRecord {
  const empty = createEmptyCard(now);
  return {
    id: makeCardId(kind, itemId),
    kind,
    itemId,
    lessonId,
    due: empty.due.toISOString(),
    stability: empty.stability,
    difficulty: empty.difficulty,
    elapsed_days: empty.elapsed_days,
    scheduled_days: empty.scheduled_days,
    reps: empty.reps,
    lapses: empty.lapses,
    state: empty.state,
    last_review: empty.last_review ? empty.last_review.toISOString() : undefined,
    card: empty,
  };
}

function hydrateCard(record: FsrsCardRecord): Card {
  return {
    ...record.card,
    due: new Date(record.due),
    last_review: record.last_review ? new Date(record.last_review) : undefined,
  };
}

export function previewFsrsRatings(
  record: FsrsCardRecord,
  now: Date = new Date()
): Record<Grade, RecordLogItem> {
  const hydrated = hydrateCard(record);
  const res = scheduler.repeat(hydrated, now);
  return {
    [Rating.Again]: res[Rating.Again],
    [Rating.Hard]: res[Rating.Hard],
    [Rating.Good]: res[Rating.Good],
    [Rating.Easy]: res[Rating.Easy],
  };
}

export function applyFsrsReview(
  record: FsrsCardRecord,
  rating: Grade,
  now: Date = new Date()
): { updated: FsrsCardRecord; log: ReviewLogRecord } {
  const preview = previewFsrsRatings(record, now)[rating];
  const nextCard = preview.card;

  const updated: FsrsCardRecord = {
    ...record,
    due: nextCard.due.toISOString(),
    stability: nextCard.stability,
    difficulty: nextCard.difficulty,
    elapsed_days: nextCard.elapsed_days,
    scheduled_days: nextCard.scheduled_days,
    reps: nextCard.reps,
    lapses: nextCard.lapses,
    state: nextCard.state,
    last_review: nextCard.last_review ? nextCard.last_review.toISOString() : now.toISOString(),
    card: nextCard,
  };

  const log: ReviewLogRecord = {
    cardId: record.id,
    kind: record.kind,
    itemId: record.itemId,
    rating,
    reviewedAt: now.toISOString(),
    elapsedDays: preview.log.elapsed_days,
    scheduledDays: preview.log.scheduled_days,
  };

  return { updated, log };
}

export function isLeech(record: FsrsCardRecord, threshold = 8): boolean {
  return record.lapses >= threshold;
}

export function computeWeaknessScore(
  record: FsrsCardRecord,
  recentLogs: ReviewLogRecord[]
): number {
  const cardLogs = recentLogs.filter((l) => l.cardId === record.id);
  const againCount = cardLogs.filter((l) => l.rating === Rating.Again).length;
  const hardCount = cardLogs.filter((l) => l.rating === Rating.Hard).length;
  const lapseWeight = record.lapses * 3.0;
  const difficultyWeight = record.reps > 0 ? record.difficulty * 0.4 : 0;
  return Number((lapseWeight + againCount * 2.5 + hardCount * 1.0 + difficultyWeight).toFixed(2));
}

export function formatIntervalLabel(dueIso: Date | string, now: Date = new Date()): string {
  const due = typeof dueIso === 'string' ? new Date(dueIso) : dueIso;
  const diffMs = Math.max(0, due.getTime() - now.getTime());
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days}d`;
  const months = Math.round(days / 30);
  return `${months}mo`;
}
