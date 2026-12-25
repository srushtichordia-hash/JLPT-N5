import { useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, Layers, Volume2 } from 'lucide-react';
import { createInitialFsrsRecord, makeCardId } from '../../domain/fsrs/scheduler';
import type { FsrsCardRecord, KanjiItem } from '../../domain/types';
import { db } from '../../db/database';
import { recordAssessmentResult } from '../../db/actions';
import type { LoadedCurriculum } from '../../lib/curriculum';
import { speakJapanese } from '../../lib/speech';

interface KanjiStudioProps {
  curriculum: LoadedCurriculum;
  fsrsCards: FsrsCardRecord[];
  initialFocusId?: string;
  onToast: (msg: string) => void;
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
  const [quizAnswer, setQuizAnswer] = useState('');
  const [quizFb, setQuizFb] = useState<{ ok: boolean; msg: string } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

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

  // Lazy-load KanjiVG SVG if cached/present under /kanjivg/{codepoint}.svg
  useEffect(() => {
    if (!active) return;
    setSvgMarkup(null);
    setQuizFb(null);
    setQuizAnswer('');
    let cancelled = false;
    fetch(`/kanjivg/${active.codepoint}.svg`)
      .then((r) => (r.ok && r.headers.get('content-type')?.includes('svg') ? r.text() : null))
      .then((txt) => {
        if (!cancelled && txt) setSvgMarkup(txt);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [active]);

  const clearCanvas = () => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    ctx?.clearRect(0, 0, cvs.width, cvs.height);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    const rect = cvs.getBoundingClientRect();
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--primary') || '#1E3A5F';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const rect = canvasRef.current.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  if (!active) return null;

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
            <div className="relative w-20 h-20 subcard-surface flex items-center justify-center overflow-hidden">
              {svgMarkup ? (
                <div
                  className="w-16 h-16"
                  dangerouslySetInnerHTML={{ __html: svgMarkup }}
                />
              ) : (
                <span className="font-kanji text-5xl font-bold">{active.char}</span>
              )}
            </div>
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                Lesson {active.lesson} · {active.level} · {active.strokes} strokes · Radical: {active.radical}
              </div>
              <h2 className="text-lg font-extrabold mt-0.5">{active.meanings.join(', ')}</h2>
              <div className="text-xs mt-1 space-x-3">
                <span>
                  <strong>On&apos;yomi:</strong> {active.onyomi.join('・') || '—'}
                </span>
                <span>
                  <strong>Kun&apos;yomi:</strong> {active.kunyomi.join('・') || '—'}
                </span>
              </div>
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
                <span>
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

        {/* Practice Writing Grid + Reading Check */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="subcard-surface p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                Writing Practice Pad
              </span>
              <button
                type="button"
                onClick={clearCanvas}
                className="text-xs flex items-center gap-1 cursor-pointer"
                style={{ color: 'var(--primary)' }}
              >
                <Eraser className="w-3.5 h-3.5" /> Clear
              </button>
            </div>
            <div className="relative w-[180px] h-[180px] mx-auto border rounded-xl overflow-hidden" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>
              <span className="font-kanji text-[120px] leading-none absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none select-none">
                {active.char}
              </span>
              <canvas
                ref={canvasRef}
                width={180}
                height={180}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className="relative z-10 touch-none cursor-crosshair"
              />
            </div>
          </div>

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
