import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Headphones,
  Layers,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { adaptDayToBudget, getDisplayDate } from '../../domain/planner/budget';
import {
  getDaysUntilExamTrack,
  recommendedBudgetForGoal,
  shiftPlanForMissedDays,
} from '../../domain/planner/reschedule';
import type {
  DayProgressRecord,
  FsrsCardRecord,
  UserSettings,
} from '../../domain/types';
import {
  saveDayNote,
  seedFsrsCardsForDay,
  toggleDayActivityCheck,
  toggleDayCompleted,
  updateUserSettings,
} from '../../db/actions';
import type { LoadedCurriculum } from '../../lib/curriculum';
import { speakJapanese } from '../../lib/speech';
import { StudyTimer } from './StudyTimer';

export type NavTab =
  | 'daily'
  | 'grammar'
  | 'vocab'
  | 'kanji'
  | 'reading'
  | 'revision'
  | 'analytics'
  | 'calendar'
  | 'weekly'
  | 'mock';

interface DailySessionViewProps {
  curriculum: LoadedCurriculum;
  settings: UserSettings;
  dayProgressList: DayProgressRecord[];
  fsrsCards: FsrsCardRecord[];
  timerPreset: { mins: number; label: string; nonce: number } | null;
  onNavigate: (tab: NavTab, focusId?: string) => void;
  onToast: (msg: string) => void;
}

export function DailySessionView({
  curriculum,
  settings,
  dayProgressList,
  fsrsCards,
  timerPreset,
  onNavigate,
  onToast,
}: DailySessionViewProps) {
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [missedDaysInput, setMissedDaysInput] = useState(3);

  const progressMap = useMemo(
    () => new Map(dayProgressList.map((d) => [d.dayNumber, d])),
    [dayProgressList]
  );

  const day = curriculum.plan.days[settings.currentDay - 1] ?? curriculum.plan.days[0];
  const dayMap = curriculum.dayMapByDay.get(day.n);
  const progress = progressMap.get(day.n);
  const isCompleted = progress?.completed ?? false;

  const nowIso = new Date().toISOString();
  const dueCardsCount = useMemo(
    () => fsrsCards.filter((c) => c.due <= nowIso).length,
    [fsrsCards, nowIso]
  );

  const adapted = useMemo(
    () => adaptDayToBudget(day, settings.dailyBudget, dueCardsCount, settings.genkiMode),
    [day, settings.dailyBudget, dueCardsCount, settings.genkiMode]
  );

  const todayGrammar = (dayMap?.grammarIds ?? [])
    .map((id) => curriculum.grammarById.get(id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  const todayVocab = (dayMap?.vocabIds ?? [])
    .map((id) => curriculum.vocabById.get(id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  const todayKanji = (dayMap?.kanjiIds ?? [])
    .map((id) => curriculum.kanjiById.get(id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const phaseBadgeClass =
    day.p === 1
      ? 'bg-[var(--p1-bg)] border-[var(--p1-bd)]'
      : day.p === 2
        ? 'bg-[var(--p2-bg)] border-[var(--p2-bd)]'
        : 'bg-[var(--p3-bg)] border-[var(--p3-bd)]';

  const phaseNames: Record<number, string> = {
    1: 'Phase 1 · N5 Foundation',
    2: 'Phase 2 · N4 Core',
    3: 'Phase 3 · JLPT N4 Exam Prep',
  };

  const selectDay = (n: number) => {
    const clamped = Math.max(1, Math.min(185, n));
    void updateUserSettings({ currentDay: clamped });
  };

  const jumpNextUnfinished = () => {
    const next = curriculum.plan.days.find((d) => !progressMap.get(d.n)?.completed);
    selectDay(next ? next.n : 185);
  };

  const handleToggleDay = async () => {
    const nowDone = await toggleDayCompleted(day.n, dayMap);
    onToast(
      nowDone
        ? `Day ${day.n} completed! Revision cards queued in FSRS.`
        : `Day ${day.n} marked incomplete.`
    );
  };

  const handleQueueFsrs = async () => {
    if (!dayMap) return;
    const added = await seedFsrsCardsForDay(dayMap);
    onToast(
      added > 0
        ? `Added ${added} new items from Day ${day.n} to FSRS queue!`
        : `All Day ${day.n} items are already in your FSRS queue.`
    );
  };

  const completedCount = dayProgressList.filter((d) => d.completed).length;
  const remainingDays = Math.max(0, 185 - completedCount);
  const previewStartDate = shiftPlanForMissedDays(settings.startDate, missedDaysInput);
  const daysUntilExam = getDaysUntilExamTrack(settings.examTrack);
  const goalRec = recommendedBudgetForGoal(remainingDays, daysUntilExam);

  const handleApplyReschedule = async () => {
    if (missedDaysInput <= 0) return;
    await updateUserSettings({ startDate: previewStartDate });
    setRescheduleOpen(false);
    onToast(`Plan shifted by +${missedDaysInput} day(s) → new start date ${previewStartDate}`);
  };

  return (
    <div className="space-y-4">
      {/* Top Controls + Focus Timer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 card-surface p-4 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => selectDay(day.n - 1)}
                disabled={day.n <= 1}
                className="subcard-surface text-xs px-3 py-1.5 cursor-pointer disabled:opacity-40 flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <select
                aria-label="Select study day"
                value={day.n}
                onChange={(e) => selectDay(Number(e.target.value))}
                className="subcard-surface text-xs sm:text-sm px-2.5 py-1.5 max-w-[230px] sm:max-w-xs"
              >
                {curriculum.plan.days.map((d) => (
                  <option key={d.n} value={d.n}>
                    {progressMap.get(d.n)?.completed ? '✓ ' : ''}Day {d.n} —{' '}
                    {getDisplayDate(settings.startDate, d.n, d.d)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => selectDay(day.n + 1)}
                disabled={day.n >= 185}
                className="subcard-surface text-xs px-3 py-1.5 cursor-pointer disabled:opacity-40 flex items-center gap-1"
              >
                Next <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRescheduleOpen((o) => !o)}
                className="subcard-surface text-xs px-3 py-1.5 cursor-pointer flex items-center gap-1.5"
              >
                <CalendarClock className="w-3.5 h-3.5" /> Missed Days? Auto-Reschedule
              </button>
              <button
                type="button"
                onClick={jumpNextUnfinished}
                className="text-xs px-3.5 py-1.5 rounded-xl font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
              >
                Next Unfinished Day
              </button>
            </div>
          </div>

          {rescheduleOpen && (
            <div
              className="subcard-surface p-3 space-y-2 text-xs"
              style={{ borderColor: 'var(--primary)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">Catch-Up Rescheduler (Zero Guilt)</span>
                <button
                  type="button"
                  onClick={() => setRescheduleOpen(false)}
                  className="underline cursor-pointer"
                  style={{ color: 'var(--muted)' }}
                >
                  Close
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5">
                  <span style={{ color: 'var(--muted)' }}>Missed days:</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={missedDaysInput}
                    onChange={(e) => setMissedDaysInput(Math.max(1, Math.min(60, Number(e.target.value) || 1)))}
                    className="subcard-surface w-16 px-2 py-1 text-xs"
                  />
                </label>
                <span style={{ color: 'var(--muted)' }}>
                  Start date: <strong>{settings.startDate}</strong> → <strong>{previewStartDate}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => void handleApplyReschedule()}
                  className="px-3 py-1 rounded-lg font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
                >
                  Shift Plan
                </button>
              </div>
              <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
                Pace check ({remainingDays} days left): Recommended <strong>{goalRec.budget}m/day</strong> — {goalRec.reason}
              </div>
            </div>
          )}

          {/* Actionable Studio Launchpad for Today */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('grammar', todayGrammar[0]?.id)}
              className="subcard-surface p-2.5 text-left hover:border-[var(--primary)] transition cursor-pointer"
            >
              <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--muted)' }}>
                Today&apos;s Grammar
              </div>
              <div className="text-xs font-bold mt-0.5 truncate">
                {todayGrammar.map((g) => g.structure).join(', ') || 'Review'}
              </div>
              <div className="text-[11px] mt-0.5 flex items-center gap-1" style={{ color: 'var(--primary)' }}>
                Open Studio <ChevronRight className="w-3 h-3" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('vocab', todayVocab[0]?.id)}
              className="subcard-surface p-2.5 text-left hover:border-[var(--primary)] transition cursor-pointer"
            >
              <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--muted)' }}>
                New Vocabulary
              </div>
              <div className="text-xs font-bold mt-0.5">
                {todayVocab.length} core words
              </div>
              <div className="text-[11px] mt-0.5 flex items-center gap-1" style={{ color: 'var(--primary)' }}>
                Study &amp; Recall <ChevronRight className="w-3 h-3" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('kanji', todayKanji[0]?.id)}
              className="subcard-surface p-2.5 text-left hover:border-[var(--primary)] transition cursor-pointer"
            >
              <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--muted)' }}>
                New Kanji
              </div>
              <div className="text-xs font-bold mt-0.5">
                {todayKanji.length ? todayKanji.map((k) => k.char).join(' · ') : 'Kana Phase'}
              </div>
              <div className="text-[11px] mt-0.5 flex items-center gap-1" style={{ color: 'var(--primary)' }}>
                Strokes &amp; Drills <ChevronRight className="w-3 h-3" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('revision')}
              className="subcard-surface p-2.5 text-left hover:border-[var(--primary)] transition cursor-pointer"
            >
              <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--muted)' }}>
                FSRS Revision Due
              </div>
              <div className="text-xs font-bold mt-0.5">
                {dueCardsCount} cards ready
              </div>
              <div className="text-[11px] mt-0.5 flex items-center gap-1" style={{ color: 'var(--accent-2)' }}>
                Start Review <ChevronRight className="w-3 h-3" />
              </div>
            </button>
          </div>
        </div>

        <StudyTimer
          externalPreset={timerPreset}
          onComplete={(lbl) => onToast(`Timer complete: ${lbl}`)}
        />
      </div>

      {/* Overdue Warning if Backlog High */}
      {adapted.overdueNotice && (
        <div
          className="p-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-2"
          style={{
            backgroundColor: 'var(--warning-soft)',
            borderColor: 'var(--warning)',
            color: 'var(--text)',
          }}
        >
          <span>{adapted.overdueNotice}</span>
          <button
            type="button"
            onClick={() => onNavigate('revision')}
            className="px-3 py-1 rounded-lg font-semibold cursor-pointer shrink-0"
            style={{ backgroundColor: 'var(--warning)', color: '#fff' }}
          >
            Clear Queue
          </button>
        </div>
      )}

      {/* Today Hero Focus Card */}
      <div className="card-surface p-4 sm:p-6 space-y-4">
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-xs px-2.5 py-0.5 rounded-full border font-semibold ${phaseBadgeClass}`}>
                {phaseNames[day.p]}
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full subcard-surface" style={{ color: 'var(--muted)' }}>
                Budget: {adapted.totalPlannedMinutes}m / {settings.dailyBudget}m
              </span>
              {settings.genkiMode && (
                <span className="text-xs px-2.5 py-0.5 rounded-full subcard-surface" style={{ color: 'var(--primary)' }}>
                  Companion Mode ON
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold mt-1.5">
              Day {day.n} — {getDisplayDate(settings.startDate, day.n, day.d)}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
              {settings.genkiMode ? day.tb : `Lesson ${dayMap?.lesson ?? 1} Focus`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleQueueFsrs}
              className="subcard-surface px-3 py-2 text-xs font-semibold cursor-pointer flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5" /> Queue FSRS Cards
            </button>
            <button
              type="button"
              onClick={handleToggleDay}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer flex items-center gap-1.5 transition"
              style={{
                backgroundColor: isCompleted ? 'var(--success)' : 'var(--primary)',
                color: '#fff',
              }}
            >
              <CheckCircle2 className="w-4 h-4" />
              {isCompleted ? 'Day Completed' : 'Mark Day Complete'}
            </button>
          </div>
        </div>

        {/* Actionable Daily Checklist */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {adapted.activeSlices.map((slice) => {
            const checked = Boolean(progress?.checks?.[slice.key]);
            return (
              <label
                key={slice.key}
                className="subcard-surface flex items-start gap-3 p-3.5 cursor-pointer hover:border-[var(--primary)] transition"
              >
                <input
                  type="checkbox"
                  className="mt-1 w-4 h-4 shrink-0 accent-[var(--primary)]"
                  checked={checked}
                  onChange={() => void toggleDayActivityCheck(day.n, slice.key)}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--muted)' }}>
                      {slice.label}
                    </span>
                    <span className="text-[11px] font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}>
                      ~{slice.targetMinutes}m
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm leading-relaxed">{slice.content}</div>
                </div>
              </label>
            );
          })}
        </div>

        {/* Deferred Slices Notice (when 60m or 90m budget) */}
        {adapted.deferredSlices.length > 0 && (
          <div className="subcard-surface p-3 text-xs flex flex-wrap items-center justify-between gap-2" style={{ color: 'var(--muted)' }}>
            <span>
              <strong>Deferred for {settings.dailyBudget}m budget (safe to skip/carry over):</strong>{' '}
              {adapted.deferredSlices.map((s) => s.label).join(' · ')}
            </span>
          </div>
        )}

        {/* Existing Listening Audio Quick Bar + Outcome */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="subcard-surface p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
                <Headphones className="w-3.5 h-3.5" /> Listening &amp; Audio Preview
              </span>
              {todayGrammar[0]?.examples[0] && (
                <button
                  type="button"
                  onClick={() => {
                    if (!speakJapanese(todayGrammar[0].examples[0].jp)) {
                      onToast('Speech synthesis unavailable in this browser.');
                    }
                  }}
                  className="text-xs px-2.5 py-1 rounded-lg cursor-pointer flex items-center gap-1"
                  style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
                >
                  <Volume2 className="w-3.5 h-3.5" /> Hear Today&apos;s Example
                </button>
              )}
            </div>
            <p className="text-xs leading-relaxed">{day.ls}</p>
          </div>

          <div className="subcard-surface p-3.5 space-y-1">
            <div className="text-xs font-bold uppercase tracking-wide flex items-center gap-1.5" style={{ color: 'var(--primary)' }}>
              <Sparkles className="w-3.5 h-3.5" /> Expected Learning Outcome
            </div>
            <p className="text-xs sm:text-sm leading-relaxed">{day.oc}</p>
          </div>
        </div>

        {/* Personal Notes */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wide flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
            <BookOpen className="w-3.5 h-3.5" /> Personal Study Notes &amp; Mistakes (Day {day.n})
          </label>
          <textarea
            rows={2}
            value={progress?.note ?? ''}
            onChange={(e) => void saveDayNote(day.n, e.target.value)}
            placeholder="Log tricky particles, kanji readings, or workbook corrections..."
            className="subcard-surface w-full text-xs sm:text-sm p-2.5"
          />
        </div>
      </div>
    </div>
  );
}
