import type {
  AssessmentRecord,
  DayProgressRecord,
  FsrsCardRecord,
  LessonProgressRecord,
  MockAttemptRecord,
  ReviewLogRecord,
  UserSettings,
  WeeklyLogRecord,
} from '../domain/types';
import { DEFAULT_USER_SETTINGS, db, type NihongoOSDatabase } from './database';
import { LEGACY_STORAGE_KEY, migrateFromLocalStorage, type LegacyV1State } from './migrate';

export interface NihongoOSBackupV2 {
  schemaVersion: 2;
  exportedAt: string;
  settings: UserSettings;
  legacyQuizStats?: { right: number; total: number };
  dayProgress: DayProgressRecord[];
  lessonProgress: LessonProgressRecord[];
  weeklyLogs: WeeklyLogRecord[];
  mockAttempts: MockAttemptRecord[];
  fsrsCards: FsrsCardRecord[];
  reviewLogs: ReviewLogRecord[];
  assessments: AssessmentRecord[];
}

export async function exportBackupV2(targetDb: NihongoOSDatabase = db): Promise<NihongoOSBackupV2> {
  const [settingsRow, dayProgress, lessonProgress, weeklyLogs, mockAttempts, fsrsCards, reviewLogs, assessments] =
    await Promise.all([
      targetDb.settings.get('user'),
      targetDb.dayProgress.toArray(),
      targetDb.lessonProgress.toArray(),
      targetDb.weeklyLogs.toArray(),
      targetDb.mockAttempts.toArray(),
      targetDb.fsrsCards.toArray(),
      targetDb.reviewLogs.toArray(),
      targetDb.assessments.toArray(),
    ]);

  return {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    settings: settingsRow?.value ?? { ...DEFAULT_USER_SETTINGS },
    legacyQuizStats: settingsRow?.legacyQuizStats ?? { right: 0, total: 0 },
    dayProgress,
    lessonProgress,
    weeklyLogs,
    mockAttempts,
    fsrsCards,
    reviewLogs,
    assessments,
  };
}

export async function importBackupAnyVersion(
  jsonText: string,
  targetDb: NihongoOSDatabase = db
): Promise<{ importedVersion: 1 | 2 }> {
  const parsed = JSON.parse(jsonText) as Partial<NihongoOSBackupV2> & LegacyV1State;

  if (parsed.schemaVersion === 2) {
    await targetDb.transaction(
      'rw',
      [
        targetDb.settings,
        targetDb.dayProgress,
        targetDb.lessonProgress,
        targetDb.weeklyLogs,
        targetDb.mockAttempts,
        targetDb.fsrsCards,
        targetDb.reviewLogs,
        targetDb.assessments,
      ],
      async () => {
        await Promise.all([
          targetDb.dayProgress.clear(),
          targetDb.lessonProgress.clear(),
          targetDb.weeklyLogs.clear(),
          targetDb.mockAttempts.clear(),
          targetDb.fsrsCards.clear(),
          targetDb.reviewLogs.clear(),
          targetDb.assessments.clear(),
        ]);
        if (parsed.settings) {
          await targetDb.settings.put({
            key: 'user',
            value: { ...DEFAULT_USER_SETTINGS, ...parsed.settings },
            legacyQuizStats: parsed.legacyQuizStats ?? { right: 0, total: 0 },
          });
        }
        if (parsed.dayProgress?.length) await targetDb.dayProgress.bulkPut(parsed.dayProgress);
        if (parsed.lessonProgress?.length) await targetDb.lessonProgress.bulkPut(parsed.lessonProgress);
        if (parsed.weeklyLogs?.length) await targetDb.weeklyLogs.bulkPut(parsed.weeklyLogs);
        if (parsed.mockAttempts?.length) {
          await targetDb.mockAttempts.bulkAdd(
            parsed.mockAttempts.map(({ id: _omit, ...rest }) => rest)
          );
        }
        if (parsed.fsrsCards?.length) await targetDb.fsrsCards.bulkPut(parsed.fsrsCards);
        if (parsed.reviewLogs?.length) {
          await targetDb.reviewLogs.bulkAdd(
            parsed.reviewLogs.map(({ id: _omit, ...rest }) => rest)
          );
        }
        if (parsed.assessments?.length) await targetDb.assessments.bulkPut(parsed.assessments);
      }
    );
    return { importedVersion: 2 };
  }

  // Legacy v1 JSON backup compatibility
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(LEGACY_STORAGE_KEY, jsonText);
  }
  await targetDb.meta.delete('localStorageMigration');
  await targetDb.dayProgress.clear();
  await targetDb.lessonProgress.clear();
  await targetDb.weeklyLogs.clear();
  await targetDb.mockAttempts.clear();
  await migrateFromLocalStorage(targetDb);
  return { importedVersion: 1 };
}
