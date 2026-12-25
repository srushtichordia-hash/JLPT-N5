import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, RotateCw, Volume2 } from 'lucide-react';
import {
  formatIntervalLabel,
  isLeech,
  previewFsrsRatings,
  Rating,
} from '../../domain/fsrs/scheduler';
import type { FsrsCardRecord } from '../../domain/types';
import { seedFsrsCardsForDay, submitFsrsCardReview } from '../../db/actions';
import type { LoadedCurriculum } from '../../lib/curriculum';
import { speakJapanese } from '../../lib/speech';
import type { Grade } from 'ts-fsrs';

interface RevisionQueueViewProps {
  curriculum: LoadedCurriculum;
  fsrsCards: FsrsCardRecord[];
  currentDay: number;
  leechThreshold: number;
  onToast: (msg: string) => void;
}

export function RevisionQueueView({
  curriculum,
  fsrsCards,
  currentDay,
  leechThreshold,
  onToast,
}: RevisionQueueViewProps) {
  const [kindFilter, setKindFilter] = useState<'all' | 'grammar' | 'vocab' | 'kanji'>('all');
  const [flipped, setFlipped] = useState(false);

  const now = new Date();
  const nowIso = now.toISOString();

  const dueCards = useMemo(
    () =>
      fsrsCards
        .filter((c) => c.due <= nowIso && (kindFilter === 'all' || c.kind === kindFilter))
        .sort((a, b) => a.due.localeCompare(b.due)),
    [fsrsCards, nowIso, kindFilter]
  );

  const activeCard = dueCards[0];

  const cardDetails = useMemo(() => {
    if (!activeCard) return null;
    if (activeCard.kind === 'grammar') {
      const g = curriculum.grammarById.get(activeCard.itemId);
      return g
        ? {
            badge: `Grammar · L${g.lesson}`,
            front: g.structure,
            hint: 'Recall meaning, formation & example',
            backTitle: g.meaning,
            backSub: g.explanation,
            exampleJp: g.examples[0]?.jp,
            exampleEn: g.examples[0]?.en,
          }
        : null;
    }
    if (activeCard.kind === 'vocab') {
      const v = curriculum.vocabById.get(activeCard.itemId);
      return v
        ? {
            badge: `Vocab · L${v.lesson}`,
            front: v.word,
            hint: 'Recall reading & English meaning',
            backTitle: `${v.reading} — ${v.meaning}`,
            backSub: `${v.pos}${v.collocations.length ? ' · ' + v.collocations[0] : ''}`,
            exampleJp: v.example.jp,
            exampleEn: v.example.en,
          }
        : null;
    }
    const k = curriculum.kanjiById.get(activeCard.itemId);
    return k
      ? {
          badge: `Kanji · L${k.lesson}`,
          front: k.char,
          hint: 'Recall meanings, readings & compound',
          backTitle: k.meanings.join(', '),
          backSub: `On: ${k.onyomi.join('・') || '—'} | Kun: ${k.kunyomi.join('・') || '—'}`,
          exampleJp: k.example.jp,
          exampleEn: k.example.en,
        }
      : null;
  }, [activeCard, curriculum]);

  const previews = useMemo(
    () => (activeCard ? previewFsrsRatings(activeCard, now) : null),
    [activeCard]
  );

  const handleRate = async (rating: Grade) => {
    if (!activeCard) return;
    await submitFsrsCardReview(activeCard, rating);
    setFlipped(false);
  };

  // Keyboard shortcuts: Space to flip, 1/2/3/4 to rate
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!activeCard) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        const map: Record<string, Grade> = {
          '1': Rating.Again,
          '2': Rating.Hard,
          '3': Rating.Good,
          '4': Rating.Easy,
        };
        void handleRate(map[e.key]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeCard, flipped]);

  const seedToday = async () => {
    const dm = curriculum.dayMapByDay.get(currentDay);
    if (!dm) return;
    const count = await seedFsrsCardsForDay(dm);
    onToast(
      count > 0
        ? `Queued ${count} items from Day ${currentDay}!`
        : `Day ${currentDay} items already queued.`
    );
  };

  return (
    <div className="space-y-4">
      <div className="card-surface p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">Unified FSRS Revision Queue</h2>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            {dueCards.length} due now · {fsrsCards.length} total cards tracked (`Space` to flip, `1–4` to rate)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'grammar', 'vocab', 'kanji'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setKindFilter(k);
                setFlipped(false);
              }}
              className="text-xs px-3 py-1.5 rounded-lg capitalize cursor-pointer"
              style={{
                backgroundColor: kindFilter === k ? 'var(--primary)' : 'var(--surface-2)',
                color: kindFilter === k ? 'var(--primary-fg)' : 'var(--text)',
              }}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      {!activeCard || !cardDetails ? (
        <div className="card-surface max-w-xl mx-auto p-8 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 mx-auto" style={{ color: 'var(--success)' }} />
          <h3 className="text-lg font-bold">All caught up for now</h3>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            0 overdue reviews in this filter. Queue today&apos;s Day {currentDay} Grammar, Vocabulary, and Kanji to start building retention.
          </p>
          <button
            type="button"
            onClick={() => void seedToday()}
            className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
          >
            Queue Day {currentDay} Items into FSRS
          </button>
        </div>
      ) : (
        <div className="card-surface max-w-xl mx-auto p-6 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="px-2.5 py-0.5 rounded-full subcard-surface font-semibold">
              {cardDetails.badge}
            </span>
            <div className="flex items-center gap-2">
              {isLeech(activeCard, leechThreshold) && (
                <span
                  className="px-2 py-0.5 rounded-full font-semibold flex items-center gap-1"
                  style={{ backgroundColor: 'var(--accent-2-soft)', color: 'var(--accent-2)' }}
                >
                  <AlertCircle className="w-3 h-3" /> Leech ({activeCard.lapses} lapses)
                </span>
              )}
              <span style={{ color: 'var(--muted)' }}>Reps: {activeCard.reps}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="subcard-surface w-full p-8 min-h-[210px] flex flex-col items-center justify-center text-center gap-2 cursor-pointer"
          >
            {!flipped ? (
              <>
                <div className={activeCard.kind === 'kanji' ? 'font-kanji text-6xl font-bold' : 'text-3xl font-extrabold'}>
                  {cardDetails.front}
                </div>
                <div className="text-xs flex items-center gap-1 mt-2" style={{ color: 'var(--muted)' }}>
                  <RotateCw className="w-3.5 h-3.5" /> {cardDetails.hint}
                </div>
              </>
            ) : (
              <>
                <div className="text-xl font-extrabold" style={{ color: 'var(--primary)' }}>
                  {cardDetails.backTitle}
                </div>
                <div className="text-xs leading-relaxed max-w-md">{cardDetails.backSub}</div>
                {cardDetails.exampleJp && (
                  <div className="pt-2 text-xs space-y-0.5">
                    <div className="font-semibold">{cardDetails.exampleJp}</div>
                    <div style={{ color: 'var(--muted)' }}>{cardDetails.exampleEn}</div>
                  </div>
                )}
              </>
            )}
          </button>

          <div className="flex items-center justify-between">
            {cardDetails.exampleJp ? (
              <button
                type="button"
                onClick={() => speakJapanese(cardDetails.exampleJp!)}
                className="subcard-surface px-3 py-1.5 text-xs cursor-pointer flex items-center gap-1"
              >
                <Volume2 className="w-3.5 h-3.5" /> Hear Example
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="text-xs underline cursor-pointer"
            >
              {flipped ? 'Hide Answer' : 'Show Answer (Space)'}
            </button>
          </div>

          {flipped && previews && (
            <div className="grid grid-cols-4 gap-2 pt-2">
              {(
                [
                  [Rating.Again, 'Again', '1', 'var(--error-soft)', 'var(--error)'],
                  [Rating.Hard, 'Hard', '2', 'var(--warning-soft)', 'var(--warning)'],
                  [Rating.Good, 'Good', '3', 'var(--primary-soft)', 'var(--primary)'],
                  [Rating.Easy, 'Easy', '4', 'var(--success-soft)', 'var(--success)'],
                ] as const
              ).map(([rating, label, keyHint, bg, fg]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => void handleRate(rating)}
                  className="p-2.5 rounded-xl border text-center cursor-pointer transition hover:opacity-90"
                  style={{ backgroundColor: bg, borderColor: fg, color: fg }}
                >
                  <div className="text-xs font-bold">
                    {label} <span className="opacity-70">[{keyHint}]</span>
                  </div>
                  <div className="text-[11px] font-mono mt-0.5">
                    {formatIntervalLabel(previews[rating].card.due, now)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
