import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { evaluateJlptScore } from '../../domain/exam/evaluator';
import type { MockAttemptRecord } from '../../domain/types';
import { addMockAttempt, deleteMockAttempt } from '../../db/actions';

interface MockLabViewProps {
  mockAttempts: MockAttemptRecord[];
  onStartSectionTimer: (mins: number, label: string) => void;
  onToast: (msg: string) => void;
}

export function MockLabView({
  mockAttempts,
  onStartSectionTimer,
  onToast,
}: MockLabViewProps) {
  const [s12, setS12] = useState(68);
  const [s3, setS3] = useState(34);
  const [weakNote, setWeakNote] = useState('');

  const result = evaluateJlptScore('N4', s12, s3);

  const handleLog = async () => {
    await addMockAttempt(s12, s3, weakNote.trim() || 'General review');
    setWeakNote('');
    onToast('Mock score logged!');
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card-surface p-4 sm:p-5 space-y-3">
          <h2 className="text-base font-bold">JLPT N4 Dual-Hurdle Score Simulator</h2>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Passing N4 requires BOTH sectional minimums (38/120 &amp; 19/60) AND overall &ge; 90 / 180 (CEFR A2).
          </p>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs space-y-1 block">
              <span style={{ color: 'var(--muted)' }}>Sec 1+2 (0–120, min 38)</span>
              <input
                type="number"
                min={0}
                max={120}
                value={s12}
                onChange={(e) => setS12(Number(e.target.value))}
                className="subcard-surface w-full px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs space-y-1 block">
              <span style={{ color: 'var(--muted)' }}>Sec 3: Listening (0–60, min 19)</span>
              <input
                type="number"
                min={0}
                max={60}
                value={s3}
                onChange={(e) => setS3(Number(e.target.value))}
                className="subcard-surface w-full px-3 py-2 text-sm"
              />
            </label>
          </div>
          <div className="subcard-surface p-3 text-xs space-y-1">
            <div className="flex items-center justify-between font-bold text-sm">
              <span>
                Total: {result.total} / {result.maxTotal}
              </span>
              <span style={{ color: result.passed ? 'var(--success)' : 'var(--error)' }}>
                {result.passed ? `PASS (CEFR ${result.cefr})` : 'FAIL (Dual-Hurdle Not Met)'}
              </span>
            </div>
            <div>
              {result.hurdles.map((h) => (
                <span key={h.label} className="mr-3">
                  {h.label}: {h.score}/{h.max} ({h.passed ? `PASS ≥${h.min}` : `BELOW ${h.min}`})
                </span>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={weakNote}
              onChange={(e) => setWeakNote(e.target.value)}
              placeholder="Weakest area (e.g. Usage 用法, ★ Ordering, Listening)..."
              className="subcard-surface flex-1 px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() => void handleLog()}
              className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
            >
              Log Score
            </button>
          </div>
        </div>

        <div className="card-surface p-4 sm:p-5 space-y-3">
          <h2 className="text-base font-bold">Official N4 Section Timer (25 / 55 / 35 min)</h2>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Use strict post-Dec 2020 timings with Official Practice Workbooks Vol. 1 &amp; 2.
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              [25, 'Sec 1: Vocab', '25 minutes'],
              [55, 'Sec 2: Gram/Read', '55 minutes'],
              [35, 'Sec 3: Listening', '~35 minutes'],
            ].map(([mins, title, sub]) => (
              <button
                key={String(title)}
                type="button"
                onClick={() => onStartSectionTimer(Number(mins), `N4 ${title} (${mins}m)`)}
                className="subcard-surface p-3 text-left text-xs cursor-pointer hover:border-[var(--primary)]"
              >
                <div className="font-bold">{title}</div>
                <div style={{ color: 'var(--muted)' }}>{sub}</div>
              </button>
            ))}
          </div>
          <div className="text-xs pt-1" style={{ color: 'var(--muted)' }}>
            Official Practice Workbooks:{' '}
            <a
              href="https://www.jlpt.jp/e/samples/forlearners.html"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
              style={{ color: 'var(--primary)' }}
            >
              jlpt.jp/e/samples/forlearners.html
            </a>
          </div>
        </div>
      </div>

      <div className="card-surface p-4 sm:p-5 space-y-3">
        <h2 className="text-base font-bold">Logged Mock Attempts &amp; Error Analysis</h2>
        {mockAttempts.length === 0 ? (
          <div className="text-xs" style={{ color: 'var(--muted)' }}>
            No mock scores logged yet.
          </div>
        ) : (
          <div className="space-y-2 text-xs">
            {mockAttempts.map((m) => (
              <div key={m.id} className="subcard-surface flex flex-wrap items-center justify-between gap-2 p-2.5">
                <div>
                  <strong>{m.date}</strong> — Total <strong>{m.total}/180</strong> (Sec 1+2: {m.s12}, Sec 3: {m.s3}) ·{' '}
                  <em>{m.note}</em>
                </div>
                {m.id !== undefined && (
                  <button
                    type="button"
                    onClick={() => void deleteMockAttempt(m.id!)}
                    className="cursor-pointer flex items-center gap-1"
                    style={{ color: 'var(--error)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
