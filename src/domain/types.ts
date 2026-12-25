import type { Card, Grade, State } from 'ts-fsrs';

export type JlptLevel = 'KANA' | 'N5' | 'N4' | 'N3' | 'N2';
export type PhaseId = 1 | 2 | 3;
export type DailyBudget = 60 | 90 | 120 | 150 | 180;
export type CardKind = 'grammar' | 'vocab' | 'kanji';
export type ThemeMode = 'light' | 'dark';
export type ExamTrack = 'jul2027' | 'dec2027' | 'self';

export interface StudyDay {
  n: number;
  d: string;
  p: PhaseId;
  m: number;
  tb: string;
  gr: string;
  vo: string;
  kj: string;
  wb: string;
  ls: string;
  rd: string;
  du: string;
  ak: string;
  tm: string;
  oc: string;
}

export interface LessonSummary {
  n: number;
  t: string;
  b: string;
}

export interface PlanDataset {
  days: StudyDay[];
  lessons: LessonSummary[];
}

export interface GrammarExample {
  jp: string;
  furigana: string;
  en: string;
  breakdown: string[];
}

export interface GrammarExercise {
  id: string;
  type: 'mcq' | 'fill' | 'star' | 'error_fix' | 'translate' | 'construct';
  prompt: string;
  options?: string[];
  tiles?: string[];
  starIndex?: number;
  correctOrder?: number[];
  answer: string;
  explanation: string;
}

export interface GrammarConcept {
  id: string;
  lesson: number;
  level: JlptLevel;
  prerequisites: string[];
  structure: string;
  meaning: string;
  explanation: string;
  formation: Record<string, string>;
  usage: string;
  forms: {
    affirmative?: string;
    negative?: string;
    past?: string;
    nonPast?: string;
    formal?: string;
    casual?: string;
  };
  examples: GrammarExample[];
  comparisons: { target: string; note: string }[];
  commonMistakes: string[];
  exercises: GrammarExercise[];
}

export interface VocabItem {
  id: string;
  lesson: number;
  level: JlptLevel;
  word: string;
  kanji: string | null;
  reading: string;
  meaning: string;
  pos: string;
  collocations: string[];
  example: {
    jp: string;
    furigana: string;
    en: string;
  };
  related: string[];
  confusedWith: { word: string; note: string }[];
}

export interface KanjiCompound {
  word: string;
  reading: string;
  meaning: string;
}

export interface KanjiItem {
  id: string;
  char: string;
  codepoint: string; // 5-hex lowercase for KanjiVG, e.g. "065e5"
  lesson: number;
  level: JlptLevel;
  meanings: string[];
  onyomi: string[];
  kunyomi: string[];
  strokes: number;
  radical: string;
  compounds: KanjiCompound[];
  example: {
    jp: string;
    furigana: string;
    en: string;
  };
}

export interface DayCurriculumMap {
  day: number;
  lesson: number;
  grammarIds: string[];
  vocabIds: string[];
  kanjiIds: string[];
}

export interface ReadingGlossaryItem {
  word: string;
  reading: string;
  meaning: string;
}

export interface ReadingQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface ReadingPassage {
  id: string;
  level: 'N5' | 'N4';
  lesson: number;
  title: string;
  kind: 'passage' | 'notice' | 'dialogue';
  jp: string;
  furigana: string;
  en: string;
  glossary: ReadingGlossaryItem[];
  questions: ReadingQuestion[];
}

export interface FsrsCardRecord {
  id: string; // `${kind}:${itemId}`
  kind: CardKind;
  itemId: string;
  lessonId: number;
  due: string; // ISO string for IndexedDB indexing
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  reps: number;
  lapses: number;
  state: State;
  last_review?: string;
  card: Card;
}

export interface ReviewLogRecord {
  id?: number;
  cardId: string;
  kind: CardKind;
  itemId: string;
  rating: Grade;
  reviewedAt: string;
  elapsedDays: number;
  scheduledDays: number;
}

export interface DayProgressRecord {
  dayNumber: number;
  completed: boolean;
  checks: Record<string, boolean>;
  note: string;
  updatedAt: string;
}

export interface LessonProgressRecord {
  lessonNumber: number;
  mastered: boolean;
  updatedAt: string;
}

export interface WeeklyLogRecord {
  weekNumber: number;
  hrs: string;
  voc: string;
  kan: string;
  lis: string;
  rea: string;
  gate: '' | 'G' | 'Y' | 'R';
  updatedAt: string;
}

export interface MockAttemptRecord {
  id?: number;
  date: string;
  s12: number;
  s3: number;
  total: number;
  note: string;
}

export interface AssessmentRecord {
  id: string;
  kind: CardKind | 'reading' | 'listening' | 'quiz';
  itemId: string;
  lessonId: number;
  correct: boolean;
  answeredAt: string;
}

export interface UserSettings {
  startDate: string;
  examTrack: ExamTrack;
  dailyBudget: DailyBudget;
  genkiMode: boolean;
  theme: ThemeMode;
  currentDay: number;
  leechThreshold: number;
}
