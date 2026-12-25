import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { playTimerChime } from '../../lib/speech';

interface StudyTimerProps {
  externalPreset?: { mins: number; label: string; nonce: number } | null;
  onComplete?: (label: string) => void;
}

export function StudyTimer({ externalPreset, onComplete }: StudyTimerProps) {
  const [initialMins, setInitialMins] = useState(25);
  const [seconds, setSeconds] = useState(25 * 60);
  const [label, setLabel] = useState('25m Deep Study');
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (externalPreset) {
      setRunning(false);
      setInitialMins(externalPreset.mins);
      setSeconds(externalPreset.mins * 60);
      setLabel(externalPreset.label);
    }
  }, [externalPreset]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playTimerChime();
          onComplete?.(label);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, label, onComplete]);

  const applyPreset = (mins: number, nextLabel: string) => {
    setRunning(false);
    setInitialMins(mins);
    setSeconds(mins * 60);
    setLabel(nextLabel);
  };

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <div className="card-surface p-4 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
          <Timer className="w-3.5 h-3.5" /> Focus Timer
        </span>
        <span className="text-xs font-semibold" style={{ color: 'var(--primary)' }}>
          {label}
        </span>
      </div>
      <div className="text-4xl font-mono font-extrabold tabular-nums text-center py-1">
        {mm}:{ss}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {[
          [25, '25m Deep Study'],
          [15, '15m Listening'],
          [10, '10m FSRS / Vocab'],
          [5, '5m Break'],
        ].map(([m, l]) => (
          <button
            key={String(m)}
            type="button"
            onClick={() => applyPreset(Number(m), String(l))}
            className="subcard-surface text-xs px-2.5 py-1 cursor-pointer hover:opacity-80"
          >
            {m}m
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="flex-1 text-xs py-2 rounded-xl font-semibold cursor-pointer flex items-center justify-center gap-1.5"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
        >
          {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {running ? 'Pause' : seconds === 0 ? 'Done' : seconds < initialMins * 60 ? 'Resume' : 'Start'}
        </button>
        <button
          type="button"
          onClick={() => applyPreset(initialMins, label)}
          className="subcard-surface text-xs px-3 py-2 cursor-pointer flex items-center gap-1"
          aria-label="Reset timer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>
    </div>
  );
}
