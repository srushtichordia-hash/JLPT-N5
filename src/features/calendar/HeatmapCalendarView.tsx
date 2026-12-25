import { useMemo } from 'react';
import type { DayProgressRecord, StudyDay } from '../../domain/types';

interface HeatmapCalendarViewProps {
  days: StudyDay[];
  startDate: string;
  currentDay: number;
  dayProgress: DayProgressRecord[];
  onSelectDay: (dayNumber: number) => void;
}

export function HeatmapCalendarView({
  days,
  startDate,
  currentDay,
  dayProgress,
  onSelectDay,
}: HeatmapCalendarViewProps) {
  const doneSet = useMemo(
    () => new Set(dayProgress.filter((d) => d.completed).map((d) => d.dayNumber)),
    [dayProgress]
  );

  const months = useMemo(() => {
    const base = (startDate || '2027-01-01').split('-').map(Number);
    const buckets: Record<string, { title: string; items: { n: number; dom: number; dow: number }[] }> = {};
    for (let i = 1; i <= days.length; i++) {
      const dt = new Date(base[0], base[1] - 1, base[2] + (i - 1));
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      if (!buckets[key]) {
        buckets[key] = {
          title: dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          items: [],
        };
      }
      buckets[key].items.push({ n: i, dom: dt.getDate(), dow: (dt.getDay() + 6) % 7 });
    }
    return Object.values(buckets);
  }, [days.length, startDate]);

  return (
    <div className="space-y-4">
      <div className="card-surface p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">7-Month Study Heatmap (185 Days)</h2>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Click any date to open that day&apos;s learning session.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded border bg-[var(--p1-bg)] border-[var(--p1-bd)] inline-block" /> Phase 1: N5
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded border bg-[var(--p2-bg)] border-[var(--p2-bd)] inline-block" /> Phase 2: N4
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded border bg-[var(--p3-bg)] border-[var(--p3-bd)] inline-block" /> Phase 3: Exam Prep
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded inline-block" style={{ backgroundColor: 'var(--success)' }} /> Completed
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {months.map((m) => (
          <div key={m.title} className="card-surface p-4 space-y-2">
            <h3 className="text-sm font-bold">{m.title}</h3>
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold" style={{ color: 'var(--muted)' }}>
              <div>M</div><div>T</div><div>W</div><div>T</div><div>F</div><div>S</div><div>S</div>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: m.items[0].dow }).map((_, k) => (
                <div key={`pad-${k}`} />
              ))}
              {m.items.map((item) => {
                const d = days[item.n - 1];
                const done = doneSet.has(item.n);
                const phaseCls =
                  d.p === 1
                    ? 'bg-[var(--p1-bg)] border-[var(--p1-bd)]'
                    : d.p === 2
                      ? 'bg-[var(--p2-bg)] border-[var(--p2-bd)]'
                      : 'bg-[var(--p3-bg)] border-[var(--p3-bd)]';
                return (
                  <button
                    key={item.n}
                    type="button"
                    title={`Day ${item.n}: ${d.tb}`}
                    onClick={() => onSelectDay(item.n)}
                    className={`border rounded-lg p-1.5 text-center text-xs font-semibold transition cursor-pointer hover:-translate-y-0.5 ${
                      done ? 'text-white' : phaseCls
                    } ${item.n === currentDay ? 'ring-2 ring-[var(--primary)]' : ''}`}
                    style={done ? { backgroundColor: 'var(--success)', borderColor: 'var(--success)' } : undefined}
                  >
                    {item.dom}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
