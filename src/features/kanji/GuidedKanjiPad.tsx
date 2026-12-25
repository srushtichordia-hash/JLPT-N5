import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Eraser, Eye, EyeOff, RotateCcw, Undo2 } from 'lucide-react';
import { evaluateDrawnStroke, type Point2D } from '../../domain/kanji/strokeMatch';

interface GuidedKanjiPadProps {
  char: string;
  strokes: { id: string; d: string }[];
  numbers: { transform: string; text: string }[];
  onCompleteKanji?: () => void;
}

const PAD_SIZE = 240;
const KVG_SIZE = 109;

export function GuidedKanjiPad({
  char,
  strokes,
  numbers,
  onCompleteKanji,
}: GuidedKanjiPadProps) {
  const [guidedMode, setGuidedMode] = useState(true);
  const [showGhost, setShowGhost] = useState(true);
  const [completedCount, setCompletedCount] = useState(0);
  const [freePaths, setFreePaths] = useState<Point2D[][]>([]);
  const [activeStrokePts, setActiveStrokePts] = useState<Point2D[]>([]);
  const [hintMsg, setHintMsg] = useState<string | null>(null);
  const [errorFlash, setErrorFlash] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const drawingRef = useRef(false);

  // Reset when kanji changes
  useEffect(() => {
    setCompletedCount(0);
    setFreePaths([]);
    setActiveStrokePts([]);
    setHintMsg(null);
    setErrorFlash(false);
  }, [char, strokes.length]);

  // Sample reference points & start/end markers from actual SVG paths
  const strokeMeta = useMemo(() => {
    if (typeof document === 'undefined' || strokes.length === 0) return [];
    const ns = 'http://www.w3.org/2000/svg';
    return strokes.map((s) => {
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', s.d);
      const totalLen = p.getTotalLength ? p.getTotalLength() : 0;
      const samples: Point2D[] = [];
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        if (p.getPointAtLength) {
          const pt = p.getPointAtLength((totalLen * i) / steps);
          samples.push({ x: pt.x, y: pt.y });
        }
      }
      return {
        ...s,
        samples,
        start: samples[0] ?? { x: 54, y: 54 },
        end: samples[samples.length - 1] ?? { x: 54, y: 54 },
      };
    });
  }, [strokes]);

  const toKvgCoords = (e: React.PointerEvent<SVGSVGElement>): Point2D => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * KVG_SIZE;
    const y = ((e.clientY - rect.top) / rect.height) * KVG_SIZE;
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (guidedMode && strokes.length > 0 && completedCount >= strokes.length) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events without active pointerId
    }
    drawingRef.current = true;
    setHintMsg(null);
    setErrorFlash(false);
    setActiveStrokePts([toKvgCoords(e)]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawingRef.current) return;
    const pt = toKvgCoords(e);
    setActiveStrokePts((prev) => {
      const last = prev[prev.length - 1];
      if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 1.2) return prev;
      return [...prev, pt];
    });
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;

    if (!guidedMode || strokeMeta.length === 0) {
      if (activeStrokePts.length >= 2) {
        setFreePaths((prev) => [...prev, activeStrokePts]);
      }
      setActiveStrokePts([]);
      return;
    }

    const target = strokeMeta[completedCount];
    if (!target) {
      setActiveStrokePts([]);
      return;
    }

    const res = evaluateDrawnStroke(activeStrokePts, target.samples);
    setActiveStrokePts([]);

    if (res.matched) {
      const next = completedCount + 1;
      setCompletedCount(next);
      setHintMsg(null);
      if (next >= strokeMeta.length) {
        onCompleteKanji?.();
      }
    } else {
      setErrorFlash(true);
      window.setTimeout(() => setErrorFlash(false), 380);
      if (res.reason === 'wrong_start') {
        setHintMsg('Start at the glowing dot on the highlighted stroke.');
      } else if (res.reason === 'wrong_end') {
        setHintMsg('Follow the stroke all the way to its end.');
      } else if (res.reason === 'off_path') {
        setHintMsg('Trace closely along the highlighted stroke.');
      } else {
        setHintMsg('Draw a full stroke from the glowing dot.');
      }
    }
  };

  const toSmoothSvgPath = (pts: Point2D[]): string => {
    if (pts.length < 2) return '';
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) / 2;
      const midY = (pts[i].y + pts[i + 1].y) / 2;
      d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
    return d;
  };

  const isFinished = guidedMode && strokes.length > 0 && completedCount >= strokes.length;
  const activeTarget = guidedMode ? strokeMeta[completedCount] : undefined;

  return (
    <div className="subcard-surface p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
            {guidedMode && strokes.length > 0
              ? `Guided Trace (${completedCount}/${strokes.length})`
              : 'Free Practice Pad'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {strokes.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setGuidedMode((g) => !g);
                setHintMsg(null);
              }}
              className="px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: guidedMode ? 'var(--primary-soft)' : 'var(--surface)',
                color: guidedMode ? 'var(--primary)' : 'var(--text)',
              }}
            >
              {guidedMode ? 'Guided' : 'Free'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowGhost((g) => !g)}
            className="p-1.5 rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
            title={showGhost ? 'Hide guide' : 'Show guide'}
            aria-label="Toggle guide"
          >
            {showGhost ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>
          {!guidedMode && freePaths.length > 0 && (
            <button
              type="button"
              onClick={() => setFreePaths((p) => p.slice(0, -1))}
              className="p-1.5 rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
              title="Undo last stroke"
              aria-label="Undo"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setCompletedCount(0);
              setFreePaths([]);
              setActiveStrokePts([]);
              setHintMsg(null);
            }}
            className="p-1.5 rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
            title="Reset pad"
            aria-label="Reset pad"
          >
            {isFinished ? <RotateCcw className="w-3.5 h-3.5" /> : <Eraser className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Interactive Duolingo-style Square Practice Canvas */}
      <div
        className={`relative mx-auto rounded-2xl border-2 overflow-hidden transition ${
          errorFlash ? 'ring-2 ring-[var(--error)]' : ''
        }`}
        style={{
          width: PAD_SIZE,
          height: PAD_SIZE,
          borderColor: isFinished ? 'var(--success)' : errorFlash ? 'var(--error)' : 'var(--border)',
          backgroundColor: 'var(--surface)',
        }}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 109 109"
          className="w-full h-full touch-none select-none cursor-crosshair"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <style>{`@keyframes pulse-dot { 0%, 100% { r: 3.4; opacity: 0.95; } 50% { r: 5.2; opacity: 0.45; } }`}</style>

          {/* 十字 Crosshair Practice Grid */}
          <g stroke="var(--border)" strokeWidth="0.7" strokeDasharray="2.5 2.5" opacity="0.85">
            <line x1="54.5" y1="0" x2="54.5" y2="109" />
            <line x1="0" y1="54.5" x2="109" y2="54.5" />
            <line x1="0" y1="0" x2="109" y2="109" opacity="0.35" />
            <line x1="109" y1="0" x2="0" y2="109" opacity="0.35" />
          </g>

          {/* Ghosted background guide */}
          {showGhost && strokeMeta.length > 0 && (
            <g fill="none" stroke="var(--text)" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.11">
              {strokeMeta.map((s) => (
                <path key={`ghost-${s.id}`} d={s.d} />
              ))}
            </g>
          )}

          {/* Fallback character ghost if SVG not loaded */}
          {showGhost && strokeMeta.length === 0 && (
            <text
              x="54.5"
              y="78"
              textAnchor="middle"
              fontSize="76"
              fill="var(--text)"
              opacity="0.12"
              className="font-kanji"
            >
              {char}
            </text>
          )}

          {/* Guided Mode: Completed crisp strokes + Active highlighted stroke */}
          {guidedMode && strokeMeta.length > 0 && (
            <>
              <g fill="none" stroke="var(--text)" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round">
                {strokeMeta.slice(0, completedCount).map((s) => (
                  <path key={`done-${s.id}`} d={s.d} />
                ))}
              </g>
              {activeTarget && (
                <>
                  <path
                    d={activeTarget.d}
                    fill="none"
                    stroke="var(--primary)"
                    strokeWidth="5.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.38"
                    strokeDasharray="3 2"
                  />
                  {/* Pulsing Start Dot */}
                  <circle
                    cx={activeTarget.start.x}
                    cy={activeTarget.start.y}
                    r="3.8"
                    fill="var(--accent-2)"
                    style={{ animation: 'pulse-dot 1.2s ease-in-out infinite' }}
                  />
                  {numbers[completedCount] && (
                    <text
                      transform={numbers[completedCount].transform}
                      fontSize="8"
                      fontWeight="800"
                      fill="var(--accent-2)"
                    >
                      {numbers[completedCount].text}
                    </text>
                  )}
                </>
              )}
            </>
          )}

          {/* Free Mode strokes */}
          {!guidedMode && (
            <g fill="none" stroke="var(--text)" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round">
              {freePaths.map((pts, i) => (
                <path key={`free-${i}`} d={toSmoothSvgPath(pts)} />
              ))}
            </g>
          )}

          {/* User's live ink stroke */}
          {activeStrokePts.length > 1 && (
            <path
              d={toSmoothSvgPath(activeStrokePts)}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>

        {isFinished && (
          <div
            className="absolute bottom-2 inset-x-2 px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow"
            style={{ backgroundColor: 'var(--success)', color: '#fff' }}
          >
            <CheckCircle2 className="w-4 h-4" /> Complete! Tap reset to trace again
          </div>
        )}
      </div>

      {hintMsg && (
        <div className="text-[11px] text-center font-medium" style={{ color: 'var(--error)' }}>
          {hintMsg}
        </div>
      )}
    </div>
  );
}
