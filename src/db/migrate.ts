import type {
  DayProgressRecord,
  DailyBudget,
  LessonProgressRecord,
  MockAttemptRecord,
  ThemeMode,
  UserSettings,
  WeeklyLogRecord,
} from '../domain/types';
import { DEFAULT_USER_SETTINGS, db, type NihongoOSDatabase } from './database';

export const LEGACY_STORAGE_KEY = 'jlpt_n4_july_2027_v1';
export const LEGACY_THEME_KEY = 'jlpt_theme';

export interface LegacyV1State {
  currentDay?: number;
  completedDays?: Record<string, boolean>;
  dayChecks?: Record<string, Record<string, boolean>>;
  dayNotes?: Record<string, string>;
  masteredLessons?: Record<string, boolean>;
  weeklyLog?: Record<
    string,
    { hrs?: string; voc?: string; kan?: string; lis?: string; rea?: string; gate?: '' | 'G' | 'Y' | 'R' }
  >;
  mocks?: Array<{ date: string; s12: number; s3: number; total: number; note: string }>;
  quizStats?: { right: number; total: number };
  settings?: {
    startDate?: string;
    examTrack?: 'jul2027' | 'dec2027' | 'self';
    dailyBudget?: string | number;
    genkiMode?: boolean;
  };
}

function normalizeBudget(val: string | number | undefined): DailyBudget {
  const n = Number(val);
  if (n === 60 || n === 90 || n === 120 || n === 150 || n === 180) return n;
  return 120;
}

export async function migrateFromLocalStorage(targetDb: NihongoOSDatabase = db): Promise<{
  status: 'already-migrated' | 'migrated' | 'skipped-empty' | 'recovered-error';
  migratedDays: number;
}> {
  const sentinel = await targetDb.meta.get('localStorageMigration');
  if (sentinel && typeof sentinel.value === 'object' && sentinel.value !== null) {
    const v = sentinel.value as { version?: number; status?: string };
    if ((v.version ?? 0) >= 1 && v.status !== 'failed') {
      return { status: 'already-migrated', migratedDays: 0 };
    }
  }

  let rawLegacy: string | null = null;
  let rawTheme: string | null = null;
  try {
    rawLegacy = typeof localStorage !== 'undefined' ? localStorage.getItem(LEGACY_STORAGE_KEY) : null;
    rawTheme = typeof localStorage !== 'undefined' ? localStorage.getItem(LEGACY_THEME_KEY) : null;
  } catch {
    rawLegacy = null;
  }

  if (!rawLegacy && !rawTheme) {
    await targetDb.meta.put({
      key: 'localStorageMigration',
      value: { version: 1, status: 'skipped-empty', migratedAt: new Date().toISOString() },
    });
    const existingSettings = await targetDb.settings.get('user');
    if (!existingSettings) {
      await targetDb.settings.put({
        key: 'user',
        value: { ...DEFAULT_USER_SETTINGS },
        legacyQuizStats: { right: 0, total: 0 },
      });
    }
    return { status: 'skipped-empty', migratedDays: 0 };
  }

  let parsed: LegacyV1State = {};
  try {
    parsed = rawLegacy ? (JSON.parse(rawLegacy) as LegacyV1State) : {};
  } catch {
    await targetDb.meta.put({
      key: 'localStorageMigration',
      value: { version: 1, status: 'recovered-error', migratedAt: new Date().toISOString() },
    });
    return { status: 'recovered-error', migratedDays: 0 };
  }

  const nowIso = new Date().toISOString();
  const theme: ThemeMode = rawTheme === 'dark' ? 'dark' : 'light';

  const daySet = new Set<number>();
  for (const k of Object.keys(parsed.completedDays ?? {})) daySet.add(Number(k));
  for (const k of Object.keys(parsed.dayChecks ?? {})) daySet.add(Number(k));
  for (const k of Object.keys(parsed.dayNotes ?? {})) daySet.add(Number(k));

  const dayRows: DayProgressRecord[] = [];
  for (const dayNum of daySet) {
    if (!Number.isFinite(dayNum) || dayNum < 1 || dayNum > 185) continue;
    const key = String(dayNum);
    dayRows.push({
      dayNumber: dayNum,
      completed: Boolean(parsed.completedDays?.[key]),
      checks: parsed.dayChecks?.[key] ?? {},
      note: parsed.dayNotes?.[key] ?? '',
      updatedAt: nowIso,
    });
  }

  const lessonRows: LessonProgressRecord[] = [];
  for (const [k, v] of Object.entries(parsed.masteredLessons ?? {})) {
    const lessonNum = Number(k);
    if (!Number.isFinite(lessonNum) || lessonNum < 1) continue;
    lessonRows.push({ lessonNumber: lessonNum, mastered: Boolean(v), updatedAt: nowIso });
  }

  const weeklyRows: WeeklyLogRecord[] = [];
  for (const [k, w] of Object.entries(parsed.weeklyLog ?? {})) {
    const weekNumber = Number(k);
    if (!Number.isFinite(weekNumber) || weekNumber < 1) continue;
    weeklyRows.push({
      weekNumber,
      hrs: w.hrs ?? '',
      voc: w.voc ?? '',
      kan: w.kan ?? '',
      lis: w.lis ?? '',
      rea: w.rea ?? '',
      gate: w.gate ?? '',
      updatedAt: nowIso,
    });
  }

  const mockRows: MockAttemptRecord[] = (parsed.mocks ?? []).map((m) => ({
    date: m.date,
    s12: Number(m.s12) || 0,
    s3: Number(m.s3) || 0,
    total: Number(m.total) || 0,
    note: m.note ?? '',
  }));

  const userSettings: UserSettings = {
    startDate: parsed.settings?.startDate || DEFAULT_USER_SETTINGS.startDate,
    examTrack: parsed.settings?.examTrack || DEFAULT_USER_SETTINGS.examTrack,
    dailyBudget: normalizeBudget(parsed.settings?.dailyBudget),
    genkiMode: parsed.settings?.genkiMode ?? true,
    theme,
    currentDay: Math.max(1, Math.min(185, Number(parsed.currentDay) || 1)),
    leechThreshold: 8,
  };

  await targetDb.transaction(
    'rw',
    [
      targetDb.meta,
      targetDb.dayProgress,
      targetDb.lessonProgress,
      targetDb.weeklyLogs,
      targetDb.mockAttempts,
      targetDb.settings,
    ],
    async () => {
      if (dayRows.length) await targetDb.dayProgress.bulkPut(dayRows);
      if (lessonRows.length) await targetDb.lessonProgress.bulkPut(lessonRows);
      if (weeklyRows.length) await targetDb.weeklyLogs.bulkPut(weeklyRows);
      if (mockRows.length) await targetDb.mockAttempts.bulkAdd(mockRows);
      await targetDb.settings.put({
        key: 'user',
        value: userSettings,
        legacyQuizStats: parsed.quizStats ?? { right: 0, total: 0 },
      });
      await targetDb.meta.put({
        key: 'localStorageMigration',
        value: { version: 1, status: 'migrated', migratedAt: nowIso, migratedDays: dayRows.length },
      });
    }
  );

  // Note: legacy localStorage keys are intentionally NEVER deleted automatically.
  return { status: 'migrated', migratedDays: dayRows.length };
}
