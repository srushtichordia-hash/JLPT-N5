import { useLiveQuery } from 'dexie-react-hooks';
import { DEFAULT_USER_SETTINGS, db } from './database';
import type { UserSettings } from '../domain/types';

export function useUserSettings(): UserSettings {
  const row = useLiveQuery(() => db.settings.get('user'), []);
  return row?.value ?? DEFAULT_USER_SETTINGS;
}

export function useLegacyQuizStats(): { right: number; total: number } {
  const row = useLiveQuery(() => db.settings.get('user'), []);
  return row?.legacyQuizStats ?? { right: 0, total: 0 };
}

export function useAllDayProgress() {
  return useLiveQuery(() => db.dayProgress.toArray(), []) ?? [];
}

export function useAllLessonProgress() {
  return useLiveQuery(() => db.lessonProgress.toArray(), []) ?? [];
}

export function useAllFsrsCards() {
  return useLiveQuery(() => db.fsrsCards.toArray(), []) ?? [];
}

export function useRecentReviewLogs(limit = 500) {
  return useLiveQuery(() => db.reviewLogs.orderBy('id').reverse().limit(limit).toArray(), [limit]) ?? [];
}

export function useAllAssessments() {
  return useLiveQuery(() => db.assessments.toArray(), []) ?? [];
}

export function useAllWeeklyLogs() {
  return useLiveQuery(() => db.weeklyLogs.toArray(), []) ?? [];
}

export function useAllMockAttempts() {
  return useLiveQuery(() => db.mockAttempts.orderBy('id').reverse().toArray(), []) ?? [];
}
