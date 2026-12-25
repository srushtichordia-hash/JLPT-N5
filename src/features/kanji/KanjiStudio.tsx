import { useEffect, useMemo, useState } from 'react';
import { Layers, Pause, Play, RotateCcw, SkipForward, Volume2 } from 'lucide-react';
import { createInitialFsrsRecord, makeCardId } from '../../domain/fsrs/scheduler';
import type { FsrsCardRecord, KanjiItem } from '../../domain/types';
import { db } from '../../db/database';
import { recordAssessmentResult } from '../../db/actions';
import type { LoadedCurriculum } from '../../lib/curriculum';
import { speakJapanese } from '../../lib/speech';
import { GuidedKanjiPad } from './GuidedKanjiPad';

interface KanjiStudioProps {
  curriculum: LoadedCurriculum;
  fsrsCards: FsrsCardRecord[];
  initialFocusId?: string;
  onToast: (msg: string) => void;
}

interface ParsedKanjiSvg {
  strokes: { id: string; d: string }[];
  numbers: { transform: string; text: string }[];
}

function parseKanjiVgSvg(markup: string | null): ParsedKanjiSvg | null {
  if (!markup) return null;
  try {
    const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
    const pathNodes = Array.from(doc.querySelectorAll('g[id^="kvg:StrokePaths_"] path, path[id^="kvg:"]'));
    const uniquePaths = new Map<string, { id: string; d: string }>();
    pathNodes.forEach((node, idx) => {
      const d = node.getAttribute('d');
      if (!d) return;
      const id = node.getAttribute('id') || `stroke-${idx + 1}`;
      if (!uniquePaths.has(id)) {
        uniquePaths.set(id, { id, d });
      }
    });
    const strokes = Array.from(uniquePaths.values());
    if (strokes.length === 0) return null;

    const numbers = Array.from(doc.querySelectorAll('g[id^="kvg:StrokeNumbers_"] text')).map((node) => ({
      transform: node.getAttribute('transform') || '',
      text: node.textContent?.trim() || '',
    }));

    return { strokes, numbers };
  } catch {
    return null;
  }
}

export function KanjiStudio({
  curriculum,
  fsrsCards,
  initialFocusId,
  onToast,
}: KanjiStudioProps) {
  const [selectedId, setSelectedId] = useState(
    initialFocusId && curriculum.kanjiById.has(initialFocusId)
      ? initialFocusId
      : curriculum.kanji[0]?.id ?? 'k-065e5'
  );
  const [level, setLevel] = useState<'ALL' | 'N5' | 'N4'>('ALL');
  const [svgMarkup, setSvgMarkup] = useState<string | null>(null);
  const [visibleStrokes, setVisibleStrokes] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState('');
  const [quizFb, setQuizFb] = useState<{ ok: boolean; msg: string } | null>(null);

  const queuedIds = useMemo(
    () => new Set(fsrsCards.filter((c) => c.kind === 'kanji').map((c) => c.itemId)),
    [fsrsCards]
  );

  const filtered = useMemo(
    () => curriculum.kanji.filter((k) => level === 'ALL' || k.level === level),
    [curriculum.kanji, level]
  );

  const active: KanjiItem | undefined =
    curriculum.kanjiById.get(selectedId) ?? filtered[0];

  const parsedSvg = useMemo(() => parseKanjiVgSvg(svgMarkup), [svgMarkup]);
  const totalStrokes = parsedSvg?.strokes.length ?? active?.strokes ?? 0;

  // Lazy-load KanjiVG SVG if cached/present under /kanjivg/{codepoint}.svg
  useEffect(() => {
    if (!active) return;
    setSvgMarkup(null);
    setIsPlaying(false);
    setVisibleStrokes(0);
    setQuizFb(null);
    setQuizAnswer('');
    let cancelled = false;
    fetch(`/kanjivg/${active.codepoint}.svg`)
      .then((r) => (r.ok && r.headers.get('content-type')?.includes('svg') ? r.text() : null))
      .then((txt) => {
        if (txt && txt.includes('<svg')) return txt;
        return fetch(`https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${active.codepoint}.svg`)
          .then((r2) => (r2.ok ? r2.text() : null));
      })
      .then((txt) => {
        if (!cancelled && txt && txt.includes('<svg')) {
          setSvgMarkup(txt);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [active]);

  // Initialize visible stroke count when parsed SVG loads
  useEffect(() => {
    if (parsedSvg) {
      setVisibleStrokes(parsedSvg.strokes.length);
      setIsPlaying(false);
    }
  }, [parsedSvg]);

  // Sequential stroke playback timer
  useEffect(() => {
    if (!isPlaying || !parsedSvg) return;
    if (visibleStrokes >= parsedSvg.strokes.length) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setVisibleStrokes((prev) => Math.min(prev + 1, parsedSvg.strokes.length));
    }, 650);
    return () => window.clearTimeout(timer);
  }, [isPlaying, visibleStrokes, parsedSvg]);

  const handlePlayPause = () => {
    if (!parsedSvg) return;
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (visibleStrokes >= parsedSvg.strokes.length) {
      setVisibleStrokes(1);
      setReplayNonce((n) => n + 1);
    }
    setIsPlaying(true);
  };

  const handleStep = () => {
    if (!parsedSvg) return;
    setIsPlaying(false);
    setVisibleStrokes((prev) => (prev >= parsedSvg.strokes.length ? 1 : prev + 1));
    setReplayNonce((n) => n + 1);
  };

  const handleReplay = () => {
    if (!parsedSvg) return;
    setVisibleStrokes(1);
    setReplayNonce((n) => n + 1);
    setIsPlaying(true);
  };

  if (!active) return null;

  const speakReading = (raw: string) => {
    const clean = raw.replace(/[()-]/g, '').trim();
    if (!clean) return;
    if (!speakJapanese(clean)) {
      onToast('Speech synthesis unavailable in this browser.');
    }
  };

  const primaryReading = active.kunyomi[0] || active.onyomi[0] || active.char;

  const queueKanji = async (k: KanjiItem) => {
    if (queuedIds.has(k.id)) {
      onToast(`${k.char} is already in FSRS.`);
      return;
    }
    await db.fsrsCards.put(createInitialFsrsRecord('kanji', k.id, k.lesson, new Date()));
    onToast(`Queued Kanji ${k.char} (${makeCardId('kanji', k.id)}) into FSRS!`);
  };

  const checkCompoundReading = async () => {
    const target = active.compounds[0];
    if (!target) return;
    const ok = quizAnswer.trim() === target.reading;
    setQuizFb({
      ok,
      msg: ok
        ? `Correct! ${target.word} = ${target.reading} (${target.meaning})`
        : `Expected ${target.reading} for ${target.word} (${target.meaning}).`,
    });
    await recordAssessmentResult('kanji', active.id, active.lesson, ok);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Kanji Grid */}
      <aside className="lg:col-span-5 card-surface p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold">Kanji Studio ({filtered.length})</h2>
          <div className="flex gap-1">
            {(['ALL', 'N5', 'N4'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevel(lvl)}
                className="text-xs px-2 py-1 rounded-lg cursor-pointer"
                style={{
                  backgroundColor: level === lvl ? 'var(--primary)' : 'var(--surface-2)',
                  color: level === lvl ? 'var(--primary-fg)' : 'var(--text)',
                }}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-6 sm:grid-cols-7 gap-1.5 max-h-[60vh] overflow-y-auto">
          {filtered.map((k) => {
            const selected = k.id === active.id;
            return (
              <button
                key={k.id}
                type="button"
                onClick={() => setSelectedId(k.id)}
                className="p-2 rounded-xl border text-center cursor-pointer transition"
                style={{
                  backgroundColor: selected ? 'var(--primary-soft)' : 'var(--surface-2)',
                  borderColor: selected ? 'var(--primary)' : 'var(--border)',
                }}
              >
                <div className="font-kanji text-xl font-bold">{k.char}</div>
                <div className="text-[10px]" style={{ color: 'var(--muted)' }}>
                  L{k.lesson}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Kanji Detail + Writing Practice */}
      <div className="lg:col-span-7 card-surface p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex items-center gap-4">
            <div className="relative w-24 h-24 subcard-surface flex items-center justify-center overflow-hidden p-1.5">
              {parsedSvg ? (
                <svg viewBox="0 0 109 109" className="w-full h-full">
                  <style>{`@keyframes kanjivg-draw { to { stroke-dashoffset: 0; } }`}</style>
                  {/* Ghosted guide strokes */}
                  <g style={{ fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round', opacity: 0.14 }}>
                    {parsedSvg.strokes.map((s) => (
                      <path key={`bg-${s.id}`} d={s.d} />
                    ))}
                  </g>
                  {/* Revealed & animated strokes */}
                  <g style={{ fill: 'none', strokeWidth: 3.5, strokeLinecap: 'round', strokeLinejoin: 'round' }}>
                    {parsedSvg.strokes.slice(0, visibleStrokes).map((s, idx) => {
                      const isCurrent = idx === visibleStrokes - 1;
                      return (
                        <path
                          key={isCurrent ? `${s.id}-${replayNonce}` : s.id}
                          d={s.d}
                          pathLength={1}
                          style={{
                            stroke: isCurrent ? 'var(--primary)' : 'var(--text)',
                            ...(isCurrent
                              ? {
                                  strokeDasharray: 1,
                                  strokeDashoffset: 1,
                                  animation: 'kanjivg-draw 500ms ease-out forwards',
                                }
                              : {}),
                          }}
                        />
                      );
                    })}
                  </g>
                  {/* Stroke numbers */}
                  <g style={{ fontSize: 8, fontWeight: 700 }}>
                    {parsedSvg.numbers.slice(0, visibleStrokes).map((num, idx) => (
                      <text
                        key={`num-${idx}`}
                        transform={num.transform}
                        style={{ fill: idx === visibleStrokes - 1 ? 'var(--primary)' : 'var(--muted)' }}
                      >
                        {num.text}
                      </text>
                    ))}
                  </g>
                </svg>
              ) : (
                <span className="font-kanji text-5xl font-bold">{active.char}</span>
              )}
            </div>
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                Lesson {active.lesson} · {active.level} · {active.strokes} strokes · Radical: {active.radical}
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                <h2 className="text-lg font-extrabold">{active.meanings.join(', ')}</h2>
                <button
                  type="button"
                  onClick={() => speakReading(primaryReading)}
                  className="px-2 py-0.5 rounded-lg text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                  style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
                  title="Pronounce kanji reading"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Pronounce
                </button>
              </div>
              <div className="text-xs mt-1.5 flex flex-wrap items-center gap-2">
                <span className="flex flex-wrap items-center gap-1">
                  <strong>On&apos;yomi:</strong>
                  {active.onyomi.length > 0 ? (
                    active.onyomi.map((r) => (
                      <button
                        key={`on-${r}`}
                        type="button"
                        onClick={() => speakReading(r)}
                        className="subcard-surface px-1.5 py-0.5 text-[11px] cursor-pointer hover:border-[var(--primary)] inline-flex items-center gap-1"
                        title={`Pronounce ${r}`}
                      >
                        <Volume2 className="w-2.5 h-2.5" style={{ color: 'var(--primary)' }} /> {r}
                      </button>
                    ))
                  ) : (
                    '—'
                  )}
                </span>
                <span className="flex flex-wrap items-center gap-1">
                  <strong>Kun&apos;yomi:</strong>
                  {active.kunyomi.length > 0 ? (
                    active.kunyomi.map((r) => (
                      <button
                        key={`kun-${r}`}
                        type="button"
                        onClick={() => speakReading(r)}
                        className="subcard-surface px-1.5 py-0.5 text-[11px] cursor-pointer hover:border-[var(--primary)] inline-flex items-center gap-1"
                        title={`Pronounce ${r}`}
                      >
                        <Volume2 className="w-2.5 h-2.5" style={{ color: 'var(--primary)' }} /> {r}
                      </button>
                    ))
                  ) : (
                    '—'
                  )}
                </span>
              </div>
              {parsedSvg && (
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <button
                    type="button"
                    onClick={handlePlayPause}
                    className="px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                    style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
                  >
                    {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {isPlaying ? 'Pause' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={handleStep}
                    className="subcard-surface px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                  >
                    <SkipForward className="w-3 h-3" /> Step
                  </button>
                  <button
                    type="button"
                    onClick={handleReplay}
                    className="subcard-surface px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Replay
                  </button>
                  <span className="text-[11px] font-semibold ml-1" style={{ color: 'var(--muted)' }}>
                    Stroke {visibleStrokes} / {totalStrokes}
                  </span>
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void queueKanji(active)}
            className="subcard-surface px-3 py-2 text-xs font-semibold cursor-pointer flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5" />
            {queuedIds.has(active.id) ? 'In FSRS' : 'Queue FSRS'}
          </button>
        </div>

        {/* Compounds & Example */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="subcard-surface p-3.5 space-y-1.5">
            <div className="text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
              Core Vocabulary Compounds
            </div>
            {active.compounds.map((c, i) => (
              <div key={i} className="text-xs flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => speakReading(c.reading)}
                    className="p-1 rounded cursor-pointer"
                    style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
                    aria-label={`Pronounce ${c.word}`}
                  >
                    <Volume2 className="w-3 h-3" />
                  </button>
                  <strong>{c.word}</strong> ({c.reading})
                </span>
                <span style={{ color: 'var(--muted)' }}>{c.meaning}</span>
              </div>
            ))}
          </div>
          <div className="subcard-surface p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                Context Sentence
              </span>
              <button
                type="button"
                onClick={() => speakJapanese(active.example.jp)}
                className="p-1.5 rounded-lg cursor-pointer"
                style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-xs sm:text-sm font-medium">{active.example.jp}</div>
            <div className="text-xs" style={{ color: 'var(--muted)' }}>
              {active.example.en}
            </div>
          </div>
        </div>

        {/* Guided Stroke Practice Pad + Reading Check */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <GuidedKanjiPad
            char={active.char}
            strokes={parsedSvg?.strokes ?? []}
            numbers={parsedSvg?.numbers ?? []}
            onCompleteKanji={() => {
              onToast(`Nice! Completed all ${totalStrokes} strokes for ${active.char}!`);
              void recordAssessmentResult('kanji', active.id, active.lesson, true);
            }}
          />

          {active.compounds[0] && (
            <div className="subcard-surface p-3.5 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                  Compound Reading Check
                </div>
                <p className="text-xs">
                  Type the Hiragana reading for <strong className="text-base">{active.compounds[0].word}</strong>:
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={quizAnswer}
                  onChange={(e) => setQuizAnswer(e.target.value)}
                  placeholder="Type reading..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border text-xs"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                />
                <button
                  type="button"
                  onClick={() => void checkCompoundReading()}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
                >
                  Check
                </button>
              </div>
              {quizFb && (
                <div
                  className="p-2 rounded-lg border text-xs"
                  style={{
                    backgroundColor: quizFb.ok ? 'var(--success-soft)' : 'var(--error-soft)',
                    borderColor: quizFb.ok ? 'var(--success)' : 'var(--error)',
                  }}
                >
                  {quizFb.msg}
                </div>
              )}
              <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
                Stroke diagrams powered by KanjiVG (CC BY-SA 3.0).
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
