import Dexie, { type Table } from 'dexie';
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

export interface MetaRecord {
  key: string;
  value: unknown;
}

export interface SettingsRecord {
  key: 'user';
  value: UserSettings;
  legacyQuizStats?: { right: number; total: number };
}

export class NihongoOSDatabase extends Dexie {
  meta!: Table<MetaRecord, string>;
  dayProgress!: Table<DayProgressRecord, number>;
  lessonProgress!: Table<LessonProgressRecord, number>;
  fsrsCards!: Table<FsrsCardRecord, string>;
  reviewLogs!: Table<ReviewLogRecord, number>;
  assessments!: Table<AssessmentRecord, string>;
  weeklyLogs!: Table<WeeklyLogRecord, number>;
  mockAttempts!: Table<MockAttemptRecord, number>;
  settings!: Table<SettingsRecord, string>;

  constructor(name = 'NihongoOSDB') {
    super(name);
    this.version(1).stores({
      meta: 'key',
      dayProgress: 'dayNumber, completed, updatedAt',
      lessonProgress: 'lessonNumber, mastered, updatedAt',
      fsrsCards: 'id, kind, lessonId, due, state, lapses',
      reviewLogs: '++id, cardId, reviewedAt, rating',
      assessments: 'id, lessonId, kind, answeredAt',
      weeklyLogs: 'weekNumber, updatedAt',
      mockAttempts: '++id, date, total',
      settings: 'key',
    });
  }
}

export const db = new NihongoOSDatabase();

export const DEFAULT_USER_SETTINGS: UserSettings = {
  startDate: '2027-01-01',
  examTrack: 'jul2027',
  dailyBudget: 120,
  genkiMode: true,
  theme: 'light',
  currentDay: 1,
  leechThreshold: 8,
};
