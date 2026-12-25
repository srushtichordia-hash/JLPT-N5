import { useEffect, useMemo, useState } from 'react';
import { BookOpenText, CheckCircle2, Clock, Eye, EyeOff, Volume2, X, XCircle } from 'lucide-react';
import { recordAssessmentResult } from '../../db/actions';
import type { ReadingGlossaryItem, ReadingPassage } from '../../domain/types';
import type { LoadedCurriculum } from '../../lib/curriculum';
import { speakJapanese } from '../../lib/speech';

interface ReadingStudioProps {
  curriculum: LoadedCurriculum;
  furiganaEnabled: boolean;
  onToast: (msg: string) => void;
}

export function ReadingStudio({
  curriculum,
  furiganaEnabled,
  onToast,
}: ReadingStudioProps) {
  const [levelFilter, setLevelFilter] = useState<'ALL' | 'N5' | 'N4'>('ALL');
  const [kindFilter, setKindFilter] = useState<'all' | 'passage' | 'notice' | 'dialogue'>('all');
  const [selectedId, setSelectedId] = useState<string>(curriculum.reading[0]?.id ?? '');
  const [showFurigana, setShowFurigana] = useState(furiganaEnabled);
  const [showEnglish, setShowEnglish] = useState(false);
  const [activeGlossary, setActiveGlossary] = useState<ReadingGlossaryItem | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    setShowFurigana(furiganaEnabled);
  }, [furiganaEnabled]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const filtered = useMemo(
    () =>
      curriculum.reading.filter((r) => {
        if (levelFilter !== 'ALL' && r.level !== levelFilter) return false;
        if (kindFilter !== 'all' && r.kind !== kindFilter) return false;
        return true;
      }),
    [curriculum.reading, levelFilter, kindFilter]
  );

  const passage: ReadingPassage | undefined =
    filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? curriculum.reading[0];

  const handleSelectPassage = (id: string) => {
    setSelectedId(id);
    setActiveGlossary(null);
    setShowEnglish(false);
    setTimerRunning(false);
    setElapsedSec(0);
  };

  const handleAnswer = async (questionId: string, option: string, correctAnswer: string) => {
    if (!passage || answers[questionId]) return;
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
    const isCorrect = option === correctAnswer;
    await recordAssessmentResult('reading', questionId, passage.lesson, isCorrect);
    onToast(isCorrect ? 'Correct comprehension answer!' : 'Logged for review — check explanation.');
  };

  const formatSec = (s: number) => {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  if (!passage) {
    return (
      <div className="card-surface p-6 text-sm" style={{ color: 'var(--muted)' }}>
        No reading passages loaded.
      </div>
    );
  }

  const displayText = showFurigana ? passage.furigana : passage.jp;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Passage Selector Sidebar */}
      <div className="card-surface p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold flex items-center gap-1.5">
            <BookOpenText className="w-4 h-4" style={{ color: 'var(--primary)' }} /> Reading Studio
          </h2>
          <span className="text-[11px]" style={{ color: 'var(--muted)' }}>
            {filtered.length} texts
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'N5', 'N4'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
              style={{
                backgroundColor: levelFilter === lvl ? 'var(--primary)' : 'var(--surface-2)',
                color: levelFilter === lvl ? 'var(--primary-fg)' : 'var(--text)',
                border: '1px solid var(--border)',
              }}
            >
              {lvl}
            </button>
          ))}
          {(['all', 'passage', 'notice', 'dialogue'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className="px-2 py-1 rounded-lg text-[11px] capitalize cursor-pointer"
              style={{
                backgroundColor: kindFilter === k ? 'var(--primary-soft)' : 'transparent',
                color: kindFilter === k ? 'var(--primary)' : 'var(--muted)',
                border: '1px solid var(--border)',
              }}
            >
              {k}
            </button>
          ))}
        </div>

        <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
          {filtered.map((item) => {
            const active = item.id === passage.id;
            const answeredCount = item.questions.filter((q) => Boolean(answers[q.id])).length;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPassage(item.id)}
                className="w-full text-left subcard-surface p-2.5 cursor-pointer transition"
                style={{
                  borderColor: active ? 'var(--primary)' : 'var(--border)',
                  backgroundColor: active ? 'var(--primary-soft)' : 'var(--surface-2)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--surface)', color: 'var(--primary)' }}>
                    {item.level} · L{item.lesson} · {item.kind}
                  </span>
                  <span className="text-[10px]" style={{ color: 'var(--muted)' }}>
                    {answeredCount}/{item.questions.length} Qs
                  </span>
                </div>
                <div className="text-xs font-bold mt-1">{item.title}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Reading & Comprehension Area */}
      <div className="lg:col-span-2 space-y-4">
        <div className="card-surface p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wide" style={{ color: 'var(--primary)' }}>
                {passage.level} · Lesson {passage.lesson} · {passage.kind}
              </div>
              <h3 className="text-lg font-extrabold mt-0.5">{passage.title}</h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="subcard-surface px-2.5 py-1.5 text-xs font-mono flex items-center gap-1.5 cursor-pointer"
                title="Timed reading practice"
              >
                <Clock className="w-3.5 h-3.5" style={{ color: timerRunning ? 'var(--primary)' : 'var(--muted)' }} />
                {formatSec(elapsedSec)} · {timerRunning ? 'Pause' : 'Start Timer'}
              </button>

              <button
                type="button"
                onClick={() => setShowFurigana((f) => !f)}
                className="subcard-surface px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
              >
                Furigana: {showFurigana ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!speakJapanese(passage.jp)) {
                    onToast('Speech synthesis unavailable in this browser.');
                  }
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
              >
                <Volume2 className="w-3.5 h-3.5" /> Read Aloud
              </button>
            </div>
          </div>

          {/* Japanese Text */}
          <div className="subcard-surface p-4 text-base sm:text-lg leading-loose whitespace-pre-line font-medium">
            {displayText}
          </div>

          {/* Tap-for-Glossary Chips + Popup */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wide" style={{ color: 'var(--muted)' }}>
              Tap a word for glossary
            </div>
            <div className="flex flex-wrap gap-1.5">
              {passage.glossary.map((g) => {
                const selected = activeGlossary?.word === g.word;
                return (
                  <button
                    key={g.word}
                    type="button"
                    onClick={() => setActiveGlossary(selected ? null : g)}
                    className="subcard-surface px-2.5 py-1 text-xs font-semibold cursor-pointer transition"
                    style={{
                      borderColor: selected ? 'var(--primary)' : 'var(--border)',
                      backgroundColor: selected ? 'var(--primary-soft)' : 'var(--surface-2)',
                    }}
                  >
                    {g.word}
                  </button>
                );
              })}
            </div>

            {activeGlossary && (
              <div
                className="subcard-surface p-3 flex items-center justify-between gap-3 text-xs"
                style={{ borderColor: 'var(--primary)' }}
              >
                <div>
                  <span className="text-sm font-extrabold mr-2">{activeGlossary.word}</span>
                  <span className="mr-2" style={{ color: 'var(--primary)' }}>
                    [{activeGlossary.reading}]
                  </span>
                  <span>— {activeGlossary.meaning}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void speakJapanese(activeGlossary.word)}
                    className="p-1.5 rounded-lg cursor-pointer"
                    style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
                    aria-label="Speak glossary word"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveGlossary(null)}
                    className="p-1 cursor-pointer"
                    style={{ color: 'var(--muted)' }}
                    aria-label="Close glossary popup"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* English Translation Toggle */}
          <div>
            <button
              type="button"
              onClick={() => setShowEnglish((e) => !e)}
              className="text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              style={{ color: 'var(--primary)' }}
            >
              {showEnglish ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showEnglish ? 'Hide English Translation' : 'Show English Translation'}
            </button>
            {showEnglish && (
              <p className="subcard-surface p-3 mt-2 text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
                {passage.en}
              </p>
            )}
          </div>
        </div>

        {/* Comprehension Questions */}
        <div className="card-surface p-4 sm:p-6 space-y-4">
          <h4 className="text-sm font-extrabold">Comprehension Questions</h4>
          <div className="space-y-4">
            {passage.questions.map((q, idx) => {
              const chosen = answers[q.id];
              const isAnswered = Boolean(chosen);
              const isCorrect = chosen === q.answer;
              return (
                <div key={q.id} className="subcard-surface p-3.5 space-y-2.5">
                  <div className="text-xs sm:text-sm font-bold">
                    Q{idx + 1}. {q.prompt}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => {
                      const picked = chosen === opt;
                      const rightOpt = opt === q.answer;
                      let border = 'var(--border)';
                      let bg = 'var(--surface)';
                      if (isAnswered) {
                        if (rightOpt) {
                          border = 'var(--success)';
                          bg = 'var(--success-soft)';
                        } else if (picked) {
                          border = 'var(--error)';
                          bg = 'var(--error-soft)';
                        }
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => void handleAnswer(q.id, opt, q.answer)}
                          className="p-2.5 rounded-xl border text-left text-xs font-medium cursor-pointer disabled:cursor-default transition"
                          style={{ borderColor: border, backgroundColor: bg }}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && (
                    <div
                      className="text-xs flex items-start gap-2 pt-1"
                      style={{ color: isCorrect ? 'var(--success)' : 'var(--error)' }}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <span style={{ color: 'var(--text)' }}>{q.explanation}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
