import { useMemo, useState } from 'react';
import { Layers, RotateCw, Volume2 } from 'lucide-react';
import { createInitialFsrsRecord, makeCardId } from '../../domain/fsrs/scheduler';
import type { FsrsCardRecord, VocabItem } from '../../domain/types';
import { db } from '../../db/database';
import { recordAssessmentResult } from '../../db/actions';
import type { LoadedCurriculum } from '../../lib/curriculum';
import { speakJapanese } from '../../lib/speech';

interface VocabStudioProps {
  curriculum: LoadedCurriculum;
  fsrsCards: FsrsCardRecord[];
  furiganaEnabled: boolean;
  onToast: (msg: string) => void;
}

export function VocabStudio({
  curriculum,
  fsrsCards,
  furiganaEnabled,
  onToast,
}: VocabStudioProps) {
  const [mode, setMode] = useState<'browse' | 'flashcard' | 'drill'>('browse');
  const [level, setLevel] = useState<'ALL' | 'N5' | 'N4'>('ALL');
  const [query, setQuery] = useState('');
  const [fcIndex, setFcIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Drill state (J->E, E->J, Reading)
  const [drillMode, setDrillMode] = useState<'jp2en' | 'en2jp' | 'reading'>('jp2en');
  const [drillIdx, setDrillIdx] = useState(0);
  const [typedInput, setTypedInput] = useState('');
  const [drillFb, setDrillFb] = useState<{ ok: boolean; msg: string } | null>(null);

  const queuedIds = useMemo(
    () => new Set(fsrsCards.filter((c) => c.kind === 'vocab').map((c) => c.itemId)),
    [fsrsCards]
  );

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return curriculum.vocab.filter((v) => {
      if (level !== 'ALL' && v.level !== level) return false;
      if (!q) return true;
      return `${v.word} ${v.reading} ${v.meaning}`.toLowerCase().includes(q);
    });
  }, [curriculum.vocab, level, query]);

  const currentFc: VocabItem | undefined = items[fcIndex % Math.max(1, items.length)];
  const currentDrill: VocabItem | undefined = items[drillIdx % Math.max(1, items.length)];

  const queueWord = async (v: VocabItem) => {
    const id = makeCardId('vocab', v.id);
    if (queuedIds.has(v.id)) {
      onToast(`${v.word} is already in FSRS.`);
      return;
    }
    await db.fsrsCards.put(createInitialFsrsRecord('vocab', v.id, v.lesson, new Date()));
    onToast(`Queued ${v.word} (${id}) into FSRS!`);
  };

  const checkDrill = async (selectedOption?: string) => {
    if (!currentDrill) return;
    let ok = false;
    if (drillMode === 'reading') {
      ok = typedInput.trim() === currentDrill.reading;
    } else if (drillMode === 'jp2en') {
      ok = selectedOption === currentDrill.meaning;
    } else {
      ok = selectedOption === currentDrill.word;
    }
    setDrillFb({
      ok,
      msg: ok
        ? `Correct! ${currentDrill.word} (${currentDrill.reading}) = ${currentDrill.meaning}`
        : `Answer: ${currentDrill.word} (${currentDrill.reading}) — ${currentDrill.meaning}`,
    });
    await recordAssessmentResult('vocab', currentDrill.id, currentDrill.lesson, ok);
  };

  const drillOptions = useMemo(() => {
    if (!currentDrill || items.length < 4) return [];
    const pool = items.filter((i) => i.id !== currentDrill.id).slice(0, 3);
    const all = [currentDrill, ...pool];
    // Deterministic shuffle based on drillIdx
    return all.sort((a, b) => ((a.id.charCodeAt(3) + drillIdx) % 7) - ((b.id.charCodeAt(3) + drillIdx) % 7));
  }, [currentDrill, items, drillIdx]);

  return (
    <div className="space-y-4">
      <div className="card-surface p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['browse', 'flashcard', 'drill'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className="text-xs px-3.5 py-1.5 rounded-xl font-semibold capitalize cursor-pointer"
              style={{
                backgroundColor: mode === m ? 'var(--primary)' : 'var(--surface-2)',
                color: mode === m ? 'var(--primary-fg)' : 'var(--text)',
              }}
            >
              {m === 'drill' ? 'Active Recall & Tests' : m}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter vocab..."
            className="subcard-surface text-xs px-3 py-1.5 w-40"
          />
          {(['ALL', 'N5', 'N4'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLevel(l)}
              className="text-xs px-2.5 py-1 rounded-lg cursor-pointer"
              style={{
                backgroundColor: level === l ? 'var(--primary)' : 'var(--surface-2)',
                color: level === l ? 'var(--primary-fg)' : 'var(--text)',
              }}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {mode === 'browse' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((v) => (
            <div key={v.id} className="card-surface p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--muted)' }}>
                    L{v.lesson} · {v.level} · {v.pos}
                  </span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-lg font-extrabold">{v.word}</span>
                    {furiganaEnabled && (
                      <span className="text-xs font-medium" style={{ color: 'var(--primary)' }}>
                        {v.reading}
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-medium">{v.meaning}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => speakJapanese(v.example.jp)}
                    className="p-2 rounded-lg cursor-pointer"
                    style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
                    aria-label={`Pronounce ${v.word}`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void queueWord(v)}
                    className="subcard-surface px-2.5 py-1.5 text-xs font-semibold cursor-pointer flex items-center gap-1"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    {queuedIds.has(v.id) ? 'In FSRS' : 'Queue'}
                  </button>
                </div>
              </div>

              <div className="subcard-surface p-2.5 text-xs space-y-0.5">
                <div>{v.example.jp}</div>
                <div style={{ color: 'var(--muted)' }}>{v.example.en}</div>
              </div>

              {(v.collocations.length > 0 || v.confusedWith.length > 0) && (
                <div className="text-[11px] space-y-0.5" style={{ color: 'var(--muted)' }}>
                  {v.collocations.length > 0 && (
                    <div>
                      <strong>Collocations:</strong> {v.collocations.join(' · ')}
                    </div>
                  )}
                  {v.confusedWith.map((c, i) => (
                    <div key={i} style={{ color: 'var(--warning)' }}>
                      <strong>Watch out:</strong> {c.word} — {c.note}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {mode === 'flashcard' && currentFc && (
        <div className="card-surface max-w-xl mx-auto p-6 space-y-4 text-center">
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--muted)' }}>
            <span>
              Lesson {currentFc.lesson} · {currentFc.level}
            </span>
            <span>
              {(fcIndex % items.length) + 1} / {items.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="subcard-surface w-full p-8 min-h-[180px] flex flex-col items-center justify-center gap-2 cursor-pointer"
          >
            {!flipped ? (
              <>
                <div className="text-4xl font-extrabold">{currentFc.word}</div>
                <div className="text-xs flex items-center gap-1" style={{ color: 'var(--muted)' }}>
                  <RotateCw className="w-3.5 h-3.5" /> Tap to reveal reading &amp; meaning
                </div>
              </>
            ) : (
              <>
                <div className="text-lg font-bold" style={{ color: 'var(--primary)' }}>
                  {currentFc.reading}
                </div>
                <div className="text-xl font-extrabold">{currentFc.meaning}</div>
                <div className="text-xs pt-2">{currentFc.example.jp}</div>
                <div className="text-xs" style={{ color: 'var(--muted)' }}>
                  {currentFc.example.en}
                </div>
              </>
            )}
          </button>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => speakJapanese(currentFc.example.jp)}
              className="subcard-surface px-3 py-2 text-xs cursor-pointer flex items-center gap-1"
            >
              <Volume2 className="w-4 h-4" /> Pronounce
            </button>
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setFcIndex((i) => i + 1);
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
            >
              Next Word &rarr;
            </button>
          </div>
        </div>
      )}

      {mode === 'drill' && currentDrill && (
        <div className="card-surface max-w-xl mx-auto p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {(
                [
                  ['jp2en', 'J → E'],
                  ['en2jp', 'E → J'],
                  ['reading', 'Type Reading'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setDrillMode(k);
                    setDrillFb(null);
                    setTypedInput('');
                  }}
                  className="text-xs px-2.5 py-1 rounded-lg cursor-pointer"
                  style={{
                    backgroundColor: drillMode === k ? 'var(--primary)' : 'var(--surface-2)',
                    color: drillMode === k ? 'var(--primary-fg)' : 'var(--text)',
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setDrillIdx((i) => i + 1);
                setDrillFb(null);
                setTypedInput('');
              }}
              className="text-xs underline cursor-pointer"
            >
              Skip / Next
            </button>
          </div>

          <div className="text-center py-4">
            <div className="text-xs uppercase font-bold" style={{ color: 'var(--muted)' }}>
              {drillMode === 'jp2en'
                ? 'Select the English meaning'
                : drillMode === 'en2jp'
                  ? 'Select the Japanese word'
                  : 'Type the Hiragana reading'}
            </div>
            <div className="text-3xl font-extrabold mt-2">
              {drillMode === 'en2jp' ? currentDrill.meaning : currentDrill.word}
            </div>
          </div>

          {drillMode === 'reading' ? (
            <div className="flex gap-2">
              <input
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder="e.g. がくせい"
                className="subcard-surface flex-1 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => void checkDrill()}
                className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
              >
                Check
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {drillOptions.map((opt) => {
                const label = drillMode === 'jp2en' ? opt.meaning : opt.word;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void checkDrill(label)}
                    className="subcard-surface p-3 text-xs sm:text-sm font-medium text-left cursor-pointer hover:border-[var(--primary)]"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          {drillFb && (
            <div
              className="p-3 rounded-xl border text-xs"
              style={{
                backgroundColor: drillFb.ok ? 'var(--success-soft)' : 'var(--error-soft)',
                borderColor: drillFb.ok ? 'var(--success)' : 'var(--error)',
              }}
            >
              {drillFb.msg}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
