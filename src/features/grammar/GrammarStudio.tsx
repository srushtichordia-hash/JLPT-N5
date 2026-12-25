import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Volume2 } from 'lucide-react';
import type { GrammarConcept, GrammarExercise, LessonProgressRecord } from '../../domain/types';
import { recordAssessmentResult, toggleLessonMastered } from '../../db/actions';
import type { LoadedCurriculum } from '../../lib/curriculum';
import { speakJapanese } from '../../lib/speech';

interface GrammarStudioProps {
  curriculum: LoadedCurriculum;
  lessonProgress: LessonProgressRecord[];
  furiganaEnabled: boolean;
  initialFocusId?: string;
  onToast: (msg: string) => void;
}

export function GrammarStudio({
  curriculum,
  lessonProgress,
  furiganaEnabled,
  initialFocusId,
  onToast,
}: GrammarStudioProps) {
  const [selectedId, setSelectedId] = useState<string>(
    initialFocusId && curriculum.grammarById.has(initialFocusId)
      ? initialFocusId
      : curriculum.grammar[0]?.id ?? 'g-l01'
  );
  const [levelFilter, setLevelFilter] = useState<'ALL' | 'N5' | 'N4'>('ALL');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [starOrder, setStarOrder] = useState<Record<string, number[]>>({});

  const masteredMap = useMemo(
    () => new Map(lessonProgress.map((l) => [l.lessonNumber, l.mastered])),
    [lessonProgress]
  );

  const filtered = useMemo(
    () =>
      curriculum.grammar.filter((g) => levelFilter === 'ALL' || g.level === levelFilter),
    [curriculum.grammar, levelFilter]
  );

  const active: GrammarConcept | undefined =
    curriculum.grammarById.get(selectedId) ?? filtered[0];

  if (!active) return null;

  const isMastered = masteredMap.get(active.lesson) ?? false;

  const checkExercise = async (ex: GrammarExercise) => {
    let userVal = (answers[ex.id] ?? '').trim();
    if (ex.type === 'star' && ex.tiles) {
      const picked = starOrder[ex.id] ?? [];
      if (picked.length !== ex.tiles.length) {
        onToast('Select all 4 tiles first!');
        return;
      }
      userVal = picked.map((i) => ex.tiles![i]).join('|');
    }
    if (!userVal) {
      onToast('Enter or select an answer first.');
      return;
    }

    const normalizedUser = userVal.replace(/\s+/g, '');
    const normalizedAns = ex.answer.replace(/\s+/g, '');
    const ok = normalizedUser === normalizedAns;

    setFeedback((prev) => ({
      ...prev,
      [ex.id]: {
        ok,
        text: ok
          ? `Correct! ${ex.explanation}`
          : `Expected: ${ex.answer.replace(/\|/g, ' ')}. ${ex.explanation}`,
      },
    }));
    await recordAssessmentResult('grammar', active.id, active.lesson, ok);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Sidebar Lesson & Concept List */}
      <aside className="lg:col-span-4 card-surface p-4 space-y-3 max-h-[75vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold">Grammar Concepts ({filtered.length})</h2>
          <div className="flex gap-1">
            {(['ALL', 'N5', 'N4'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className="text-xs px-2 py-1 rounded-lg cursor-pointer"
                style={{
                  backgroundColor: levelFilter === lvl ? 'var(--primary)' : 'var(--surface-2)',
                  color: levelFilter === lvl ? 'var(--primary-fg)' : 'var(--text)',
                }}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          {filtered.map((g) => {
            const selected = g.id === active.id;
            const done = masteredMap.get(g.lesson) ?? false;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedId(g.id)}
                className="w-full text-left p-2.5 rounded-xl border transition cursor-pointer flex items-start justify-between gap-2"
                style={{
                  backgroundColor: selected ? 'var(--primary-soft)' : 'var(--surface-2)',
                  borderColor: selected ? 'var(--primary)' : 'var(--border)',
                }}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--muted)' }}>
                    {g.lesson <= 23 ? `Lesson ${g.lesson}` : 'N4 Bridge'} · {g.level}
                  </div>
                  <div className="text-xs font-bold truncate">{g.structure}</div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--muted)' }}>
                    {g.meaning}
                  </div>
                </div>
                {done && <CheckCircle2 className="w-4 h-4 shrink-0 mt-1" style={{ color: 'var(--success)' }} />}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Grammar Teaching Studio */}
      <div className="lg:col-span-8 card-surface p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="px-2.5 py-0.5 rounded-full border bg-[var(--p1-bg)] border-[var(--p1-bd)]">
                {active.level}
              </span>
              <span style={{ color: 'var(--muted)' }}>
                {active.lesson <= 23 ? `Lesson ${active.lesson}` : 'N4 Bridge'}
              </span>
            </div>
            <h2 className="text-xl font-extrabold mt-1">{active.structure}</h2>
            <p className="text-sm font-medium" style={{ color: 'var(--primary)' }}>
              {active.meaning}
            </p>
          </div>
          {active.lesson <= 23 && (
            <button
              type="button"
              onClick={() => void toggleLessonMastered(active.lesson)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer flex items-center gap-1.5"
              style={{
                backgroundColor: isMastered ? 'var(--success)' : 'var(--surface-2)',
                color: isMastered ? '#fff' : 'var(--text)',
                border: '1px solid var(--border)',
              }}
            >
              <CheckCircle2 className="w-4 h-4" />
              {isMastered ? `Lesson ${active.lesson} Mastered` : `Mark L${active.lesson} Mastered`}
            </button>
          )}
        </div>

        {/* Explanation & Usage */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="subcard-surface p-3.5 space-y-1">
            <div className="text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
              Concept &amp; Meaning
            </div>
            <p className="text-xs sm:text-sm leading-relaxed">{active.explanation}</p>
          </div>
          <div className="subcard-surface p-3.5 space-y-1">
            <div className="text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
              When &amp; Why Used
            </div>
            <p className="text-xs sm:text-sm leading-relaxed">{active.usage}</p>
          </div>
        </div>

        {/* Formation & Forms Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="subcard-surface p-3.5 space-y-1.5">
            <div className="text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
              Formation Rules
            </div>
            {Object.entries(active.formation).map(([k, v]) => (
              <div key={k} className="text-xs">
                <strong className="capitalize">{k}:</strong> {v}
              </div>
            ))}
          </div>
          <div className="subcard-surface p-3.5 space-y-1.5">
            <div className="text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
              Polarity, Tense &amp; Register Forms
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {Object.entries(active.forms).map(([k, v]) => (
                <div key={k}>
                  <span style={{ color: 'var(--muted)' }}>{k}:</span> <strong>{v}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Examples + Word-by-Word Breakdown */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
            Original Example Sentences &amp; Breakdown
          </h3>
          {active.examples.map((ex, idx) => (
            <div key={idx} className="subcard-surface p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-base font-bold">{ex.jp}</div>
                  {furiganaEnabled && (
                    <div className="text-xs" style={{ color: 'var(--primary)' }}>
                      {ex.furigana}
                    </div>
                  )}
                  <div className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                    {ex.en}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => speakJapanese(ex.jp)}
                  className="p-2 rounded-lg cursor-pointer shrink-0"
                  style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
                  aria-label="Hear example sentence"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {ex.breakdown.map((token, ti) => (
                  <span
                    key={ti}
                    className="text-[11px] px-2 py-0.5 rounded-md border"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                  >
                    {token}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Comparisons & Common Mistakes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="subcard-surface p-3.5 space-y-1.5">
            <div className="text-xs font-bold uppercase" style={{ color: 'var(--primary)' }}>
              Similar Grammar Comparisons
            </div>
            {active.comparisons.map((c, i) => (
              <div key={i} className="text-xs">
                <strong>{c.target}:</strong> {c.note}
              </div>
            ))}
          </div>
          <div className="subcard-surface p-3.5 space-y-1.5">
            <div className="text-xs font-bold uppercase flex items-center gap-1" style={{ color: 'var(--accent-2)' }}>
              <AlertTriangle className="w-3.5 h-3.5" /> Common Learner Mistakes
            </div>
            <ul className="list-disc pl-4 text-xs space-y-1">
              {active.commonMistakes.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Interactive Mastery Exercises */}
        <div className="space-y-3 pt-2" style={{ borderTop: '1px solid var(--border)' }}>
          <h3 className="text-sm font-bold">Practice &amp; Mastery Assessment</h3>
          {active.exercises.map((ex) => {
            const fb = feedback[ex.id];
            const picked = starOrder[ex.id] ?? [];
            return (
              <div key={ex.id} className="subcard-surface p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] uppercase font-bold px-2 py-0.5 rounded" style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}>
                    {ex.type.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-medium">{ex.prompt}</p>

                {ex.type === 'mcq' && ex.options && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ex.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((p) => ({ ...p, [ex.id]: opt }))}
                        className="text-left p-2.5 rounded-lg border text-xs cursor-pointer"
                        style={{
                          backgroundColor: answers[ex.id] === opt ? 'var(--primary-soft)' : 'var(--surface)',
                          borderColor: answers[ex.id] === opt ? 'var(--primary)' : 'var(--border)',
                        }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                {ex.type === 'star' && ex.tiles && (
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-lg border border-dashed min-h-[40px] flex flex-wrap gap-1.5" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>
                      {picked.length === 0 ? (
                        <span className="text-xs" style={{ color: 'var(--muted)' }}>
                          Tap tiles in order...
                        </span>
                      ) : (
                        picked.map((ti, pos) => (
                          <span
                            key={pos}
                            className="px-2.5 py-1 rounded text-xs font-semibold"
                            style={{ backgroundColor: 'var(--primary-soft)', border: '1px solid var(--primary)' }}
                          >
                            {pos === ex.starIndex ? '★ ' : ''}
                            {ex.tiles![ti]}
                          </span>
                        ))
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ex.tiles.map((t, i) => (
                        <button
                          key={i}
                          type="button"
                          disabled={picked.includes(i)}
                          onClick={() =>
                            setStarOrder((p) => ({ ...p, [ex.id]: [...(p[ex.id] ?? []), i] }))
                          }
                          className="px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer disabled:opacity-40"
                          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                        >
                          {t}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setStarOrder((p) => ({ ...p, [ex.id]: [] }))}
                        className="px-2.5 py-1.5 text-xs underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                )}

                {ex.type !== 'mcq' && ex.type !== 'star' && (
                  <input
                    type="text"
                    value={answers[ex.id] ?? ''}
                    onChange={(e) => setAnswers((p) => ({ ...p, [ex.id]: e.target.value }))}
                    placeholder="Type your Japanese answer..."
                    className="w-full p-2.5 rounded-lg border text-xs sm:text-sm"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                  />
                )}

                <button
                  type="button"
                  onClick={() => void checkExercise(ex)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
                >
                  Check Answer
                </button>

                {fb && (
                  <div
                    className="p-2.5 rounded-lg border text-xs"
                    style={{
                      backgroundColor: fb.ok ? 'var(--success-soft)' : 'var(--error-soft)',
                      borderColor: fb.ok ? 'var(--success)' : 'var(--error)',
                    }}
                  >
                    {fb.text}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
