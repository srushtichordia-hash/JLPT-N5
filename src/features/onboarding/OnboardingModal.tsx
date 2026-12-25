import { useState } from 'react';
import { BookOpen, Calendar, Clock, Sparkles } from 'lucide-react';
import { db } from '../../db/database';
import { updateUserSettings } from '../../db/actions';
import type { DailyBudget, ExamTrack, UserSettings } from '../../domain/types';

interface OnboardingModalProps {
  open: boolean;
  initialSettings: UserSettings;
  onComplete: (msg: string) => void;
  onClose: () => void;
}

type StartingLevel = 'kana' | 'n5_done';

export function OnboardingModal({
  open,
  initialSettings,
  onComplete,
  onClose,
}: OnboardingModalProps) {
  const [startingLevel, setStartingLevel] = useState<StartingLevel>(
    initialSettings.currentDay >= 81 ? 'n5_done' : 'kana'
  );
  const [examTrack, setExamTrack] = useState<ExamTrack>(initialSettings.examTrack);
  const [dailyBudget, setDailyBudget] = useState<DailyBudget>(
    initialSettings.dailyBudget === 60 || initialSettings.dailyBudget === 90
      ? initialSettings.dailyBudget
      : 120
  );
  const [genkiMode, setGenkiMode] = useState<boolean>(initialSettings.genkiMode);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      const targetDay = startingLevel === 'n5_done' ? 81 : 1;
      await updateUserSettings({
        currentDay: targetDay,
        examTrack,
        dailyBudget,
        genkiMode,
      });
      await db.meta.put({
        key: 'onboardingDone',
        value: {
          completedAt: new Date().toISOString(),
          startingLevel,
        },
      });
      onComplete(
        `Welcome to NihongoOS! Starting at Day ${targetDay} (${dailyBudget}m/day, ${
          examTrack === 'jul2027' ? 'July 4' : examTrack === 'dec2027' ? 'Dec 5' : 'Self-Paced'
        }).`
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = async () => {
    await db.meta.put({
      key: 'onboardingDone',
      value: { completedAt: new Date().toISOString(), skipped: true },
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="card-surface max-w-lg w-full p-5 sm:p-6 space-y-4">
        <div
          className="flex items-start justify-between gap-3 pb-3"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <div>
            <div
              className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5"
              style={{ color: 'var(--primary)' }}
            >
              <Sparkles className="w-3.5 h-3.5" /> NihongoOS Setup
            </div>
            <h2 id="onboarding-title" className="text-lg font-extrabold mt-0.5">
              Personalize Your JLPT N4 Plan
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
              100% offline &amp; local-first. You can adjust any of these later in Plan &amp; Backup.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleSkip()}
            className="text-xs underline cursor-pointer shrink-0"
            style={{ color: 'var(--muted)' }}
          >
            Skip
          </button>
        </div>

        <div className="space-y-4 text-xs">
          {/* 1. Starting Level */}
          <div className="space-y-1.5">
            <label className="font-bold uppercase tracking-wide flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
              <BookOpen className="w-3.5 h-3.5" /> 1. Starting Level
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStartingLevel('kana')}
                className="subcard-surface p-3 text-left cursor-pointer transition"
                style={{
                  borderColor: startingLevel === 'kana' ? 'var(--primary)' : 'var(--border)',
                  backgroundColor: startingLevel === 'kana' ? 'var(--primary-soft)' : 'var(--surface-2)',
                }}
              >
                <div className="font-bold text-sm">Kana Ready</div>
                <div className="mt-0.5" style={{ color: 'var(--muted)' }}>
                  Start Day 1 (N5 Foundation → N4)
                </div>
              </button>
              <button
                type="button"
                onClick={() => setStartingLevel('n5_done')}
                className="subcard-surface p-3 text-left cursor-pointer transition"
                style={{
                  borderColor: startingLevel === 'n5_done' ? 'var(--primary)' : 'var(--border)',
                  backgroundColor: startingLevel === 'n5_done' ? 'var(--primary-soft)' : 'var(--surface-2)',
                }}
              >
                <div className="font-bold text-sm">N5 Done</div>
                <div className="mt-0.5" style={{ color: 'var(--muted)' }}>
                  Jump to Day 81 (Phase 2 · N4 Core)
                </div>
              </button>
            </div>
          </div>

          {/* 2. Exam Track */}
          <div className="space-y-1.5">
            <label className="font-bold uppercase tracking-wide flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
              <Calendar className="w-3.5 h-3.5" /> 2. Target Exam Track
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'jul2027', label: 'July 4, 2027', sub: '185-day sprint' },
                  { id: 'dec2027', label: 'Dec 5, 2027', sub: 'Balanced pace' },
                  { id: 'self', label: 'Self-Paced', sub: 'No deadline' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setExamTrack(t.id)}
                  className="subcard-surface p-2.5 text-left cursor-pointer transition"
                  style={{
                    borderColor: examTrack === t.id ? 'var(--primary)' : 'var(--border)',
                    backgroundColor: examTrack === t.id ? 'var(--primary-soft)' : 'var(--surface-2)',
                  }}
                >
                  <div className="font-bold text-xs">{t.label}</div>
                  <div className="text-[11px] mt-0.5" style={{ color: 'var(--muted)' }}>
                    {t.sub}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 3. Daily Budget */}
          <div className="space-y-1.5">
            <label className="font-bold uppercase tracking-wide flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
              <Clock className="w-3.5 h-3.5" /> 3. Daily Time Budget
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { val: 60 as DailyBudget, label: '60 min/day', sub: 'Protects Grammar & FSRS' },
                  { val: 90 as DailyBudget, label: '90 min/day', sub: 'Balanced daily mix' },
                  { val: 120 as DailyBudget, label: '120 min/day', sub: 'Full 185-day pace' },
                ]
              ).map((b) => (
                <button
                  key={b.val}
                  type="button"
                  onClick={() => setDailyBudget(b.val)}
                  className="subcard-surface p-2.5 text-left cursor-pointer transition"
                  style={{
                    borderColor: dailyBudget === b.val ? 'var(--primary)' : 'var(--border)',
                    backgroundColor: dailyBudget === b.val ? 'var(--primary-soft)' : 'var(--surface-2)',
                  }}
                >
                  <div className="font-bold text-xs">{b.label}</div>
                  <div className="text-[11px] mt-0.5" style={{ color: 'var(--muted)' }}>
                    {b.sub}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 4. Companion Mode */}
          <label className="subcard-surface flex items-start gap-2.5 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={genkiMode}
              onChange={(e) => setGenkiMode(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[var(--primary)]"
            />
            <div>
              <div className="font-bold text-xs">Textbook Companion Mode (Genki I &amp; II 3rd Ed.)</div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--muted)' }}>
                Show textbook page/workbook references alongside built-in Open Track lessons. Turn off if studying 100% textbook-free.
              </div>
            </div>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => void handleSkip()}
            className="subcard-surface px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            Skip for now
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
          >
            {saving ? 'Saving...' : 'Start Studying'}
          </button>
        </div>
      </div>
    </div>
  );
}
