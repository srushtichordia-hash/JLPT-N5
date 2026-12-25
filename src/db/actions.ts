import type { Grade } from 'ts-fsrs';
import { applyFsrsReview, createInitialFsrsRecord, makeCardId } from '../domain/fsrs/scheduler';
import type {
  CardKind,
  DayCurriculumMap,
  FsrsCardRecord,
  UserSettings,
  WeeklyLogRecord,
} from '../domain/types';
import { DEFAULT_USER_SETTINGS, db } from './database';
import { LEGACY_THEME_KEY } from './migrate';

export async function updateUserSettings(patch: Partial<UserSettings>): Promise<void> {
  const existing = await db.settings.get('user');
  const next: UserSettings = { ...(existing?.value ?? DEFAULT_USER_SETTINGS), ...patch };
  if (patch.theme && typeof localStorage !== 'undefined') {
    localStorage.setItem(LEGACY_THEME_KEY, patch.theme);
    document.documentElement.setAttribute('data-theme', patch.theme);
  }
  await db.settings.put({
    key: 'user',
    value: next,
    legacyQuizStats: existing?.legacyQuizStats ?? { right: 0, total: 0 },
  });
}

export async function seedFsrsCardsForDay(dayMap: DayCurriculumMap): Promise<number> {
  const candidates: Array<{ kind: CardKind; itemId: string; lessonId: number }> = [
    ...dayMap.grammarIds.map((id) => ({ kind: 'grammar' as const, itemId: id, lessonId: dayMap.lesson })),
    ...dayMap.vocabIds.map((id) => ({ kind: 'vocab' as const, itemId: id, lessonId: dayMap.lesson })),
    ...dayMap.kanjiIds.map((id) => ({ kind: 'kanji' as const, itemId: id, lessonId: dayMap.lesson })),
  ];

  const ids = candidates.map((c) => makeCardId(c.kind, c.itemId));
  const existing = await db.fsrsCards.bulkGet(ids);
  const now = new Date();
  const toCreate: FsrsCardRecord[] = [];
  candidates.forEach((c, idx) => {
    if (!existing[idx]) {
      toCreate.push(createInitialFsrsRecord(c.kind, c.itemId, c.lessonId, now));
    }
  });
  if (toCreate.length) {
    await db.fsrsCards.bulkPut(toCreate);
  }
  return toCreate.length;
}

export async function toggleDayCompleted(dayNumber: number, dayMap?: DayCurriculumMap): Promise<boolean> {
  const row = await db.dayProgress.get(dayNumber);
  const nextCompleted = !(row?.completed ?? false);
  await db.dayProgress.put({
    dayNumber,
    completed: nextCompleted,
    checks: row?.checks ?? {},
    note: row?.note ?? '',
    updatedAt: new Date().toISOString(),
  });
  if (nextCompleted && dayMap) {
    await seedFsrsCardsForDay(dayMap);
  }
  return nextCompleted;
}

export async function toggleDayActivityCheck(dayNumber: number, key: string): Promise<void> {
  const row = await db.dayProgress.get(dayNumber);
  const checks = { ...(row?.checks ?? {}) };
  checks[key] = !checks[key];
  await db.dayProgress.put({
    dayNumber,
    completed: row?.completed ?? false,
    checks,
    note: row?.note ?? '',
    updatedAt: new Date().toISOString(),
  });
}

export async function saveDayNote(dayNumber: number, note: string): Promise<void> {
  const row = await db.dayProgress.get(dayNumber);
  await db.dayProgress.put({
    dayNumber,
    completed: row?.completed ?? false,
    checks: row?.checks ?? {},
    note,
    updatedAt: new Date().toISOString(),
  });
}

export async function toggleLessonMastered(lessonNumber: number): Promise<void> {
  const row = await db.lessonProgress.get(lessonNumber);
  await db.lessonProgress.put({
    lessonNumber,
    mastered: !(row?.mastered ?? false),
    updatedAt: new Date().toISOString(),
  });
}

export async function submitFsrsCardReview(card: FsrsCardRecord, rating: Grade): Promise<void> {
  const { updated, log } = applyFsrsReview(card, rating, new Date());
  await db.transaction('rw', [db.fsrsCards, db.reviewLogs], async () => {
    await db.fsrsCards.put(updated);
    await db.reviewLogs.add(log);
  });
}

export async function recordAssessmentResult(
  kind: CardKind | 'reading' | 'listening' | 'quiz',
  itemId: string,
  lessonId: number,
  correct: boolean
): Promise<void> {
  await db.assessments.put({
    id: `${kind}:${itemId}:${Date.now()}`,
    kind,
    itemId,
    lessonId,
    correct,
    answeredAt: new Date().toISOString(),
  });
}

export async function saveWeeklyLogField(
  weekNumber: number,
  field: keyof Omit<WeeklyLogRecord, 'weekNumber' | 'updatedAt'>,
  value: string
): Promise<void> {
  const existing = await db.weeklyLogs.get(weekNumber);
  const row: WeeklyLogRecord = {
    weekNumber,
    hrs: existing?.hrs ?? '',
    voc: existing?.voc ?? '',
    kan: existing?.kan ?? '',
    lis: existing?.lis ?? '',
    rea: existing?.rea ?? '',
    gate: existing?.gate ?? '',
    [field]: value,
    updatedAt: new Date().toISOString(),
  };
  await db.weeklyLogs.put(row);
}

export async function addMockAttempt(s12: number, s3: number, note: string): Promise<void> {
  await db.mockAttempts.add({
    date: new Date().toISOString().slice(0, 10),
    s12,
    s3,
    total: s12 + s3,
    note,
  });
}

export async function deleteMockAttempt(id: number): Promise<void> {
  await db.mockAttempts.delete(id);
}

export async function resetAllProgress(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.dayProgress,
      db.lessonProgress,
      db.fsrsCards,
      db.reviewLogs,
      db.assessments,
      db.weeklyLogs,
      db.mockAttempts,
      db.settings,
    ],
    async () => {
      await Promise.all([
        db.dayProgress.clear(),
        db.lessonProgress.clear(),
        db.fsrsCards.clear(),
        db.reviewLogs.clear(),
        db.assessments.clear(),
        db.weeklyLogs.clear(),
        db.mockAttempts.clear(),
      ]);
      await db.settings.put({
        key: 'user',
        value: { ...DEFAULT_USER_SETTINGS },
        legacyQuizStats: { right: 0, total: 0 },
      });
    }
  );
}
