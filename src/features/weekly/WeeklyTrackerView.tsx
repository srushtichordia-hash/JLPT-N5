import { useMemo } from 'react';
import type { DayProgressRecord, WeeklyLogRecord } from '../../domain/types';
import { saveWeeklyLogField } from '../../db/actions';

const WEEK_SCOPES = [
  'Pre-lesson + Genki I L1', 'L2 + Weekly Test #1', 'L3 (Kanji 1-15) + Test #2', 'L4 (Kanji 16-29) + Test #3',
  'L5 (Kanji 30-43) + M1 Milestone', 'L6 Te-form (Kanji 44-58)', 'L7 ~ている (Kanji 59-72)', 'L8 Short Forms (Kanji 73-86)',
  'L9 Past Short (Kanji 87-101) + M2', 'L10 Comparisons (Kanji 102-115)', 'L11 ~たい/~たり (Kanji 116-131)', 'L12 Genki I Finish + N5 Diag',
  'Genki II L13-L14 + M3 Milestone', 'L15 Volitional (Kanji 178-193)', 'L16 ~てあげる/時 (Kanji 194-209)', 'L17 + Mid-Point Checkpoint!',
  'L18 Transitivity (Kanji 225-240)', 'L19 Honorifics + M4 Milestone', 'L20 Humble Keigo (Kanji 257-271)', 'L21 Passive (Kanji 272-286)',
  'L22 Causative (Kanji 287-302)', 'L23 Finish + M5 Milestone', 'Exam Prep: Usage & ★ Ordering', 'Exam Prep: Official Mock #1',
  'Exam Prep: Official Mock #2', 'Weak-Point Repair Sprint', 'Exam-Week Taper + Exam Day',
];

interface WeeklyTrackerViewProps {
  dayProgress: DayProgressRecord[];
  weeklyLogs: WeeklyLogRecord[];
}

export function WeeklyTrackerView({ dayProgress, weeklyLogs }: WeeklyTrackerViewProps) {
  const doneSet = useMemo(
    () => new Set(dayProgress.filter((d) => d.completed).map((d) => d.dayNumber)),
    [dayProgress]
  );
  const logMap = useMemo(
    () => new Map(weeklyLogs.map((w) => [w.weekNumber, w])),
    [weeklyLogs]
  );

  return (
    <div className="card-surface p-4 sm:p-6 space-y-3">
      <div>
        <h2 className="text-base font-bold">27-Week Progress Tracker</h2>
        <p className="text-xs" style={{ color: 'var(--muted)' }}>
          Track actual weekly hours, retention, and Green/Yellow/Red gate checks across all 27 weeks.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted)' }}>
              <th className="py-2 pr-3">Week</th>
              <th className="py-2 pr-3">Target Scope</th>
              <th className="py-2 pr-3">Days</th>
              <th className="py-2 pr-3">Hrs</th>
              <th className="py-2 pr-3">Vocab</th>
              <th className="py-2 pr-3">Kanji</th>
              <th className="py-2 pr-3">Listen %</th>
              <th className="py-2 pr-3">Read %</th>
              <th className="py-2 pr-3">Gate</th>
            </tr>
          </thead>
          <tbody>
            {WEEK_SCOPES.map((scope, idx) => {
              const w = idx + 1;
              const startD = idx * 7 + 1;
              const endD = Math.min(185, startD + 6);
              let done = 0;
              for (let d = startD; d <= endD; d++) if (doneSet.has(d)) done++;
              const row = logMap.get(w);

              return (
                <tr key={w} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td className="py-2 pr-3 font-bold">W{w}</td>
                  <td className="py-2 pr-3">{scope}</td>
                  <td className="py-2 pr-3 tabular-nums">
                    {done}/{endD - startD + 1}
                  </td>
                  {(['hrs', 'voc', 'kan', 'lis', 'rea'] as const).map((field) => (
                    <td key={field} className="py-2 pr-3">
                      <input
                        type="number"
                        step={field === 'hrs' ? '0.5' : '1'}
                        value={row?.[field] ?? ''}
                        placeholder={field === 'hrs' ? '15' : field === 'lis' || field === 'rea' ? '%' : '-'}
                        onChange={(e) => void saveWeeklyLogField(w, field, e.target.value)}
                        className="subcard-surface w-14 px-1.5 py-1"
                      />
                    </td>
                  ))}
                  <td className="py-2 pr-3">
                    <select
                      value={row?.gate ?? ''}
                      onChange={(e) => void saveWeeklyLogField(w, 'gate', e.target.value)}
                      className="subcard-surface px-1.5 py-1"
                    >
                      <option value="">-</option>
                      <option value="G">Green</option>
                      <option value="Y">Yellow</option>
                      <option value="R">Red</option>
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
