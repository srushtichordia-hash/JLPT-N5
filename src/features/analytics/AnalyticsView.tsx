import { useMemo, useState } from 'react';
import { AlertTriangle, Award, TrendingUp } from 'lucide-react';
import { computeWeaknessScore, isLeech, State } from '../../domain/fsrs/scheduler';
import { evaluateCheckpoint } from '../../domain/planner/budget';
import type {
  AssessmentRecord,
  DayProgressRecord,
  FsrsCardRecord,
  MockAttemptRecord,
  ReviewLogRecord,
} from '../../domain/types';
import type { LoadedCurriculum } from '../../lib/curriculum';
import type { NavTab } from '../daily/DailySessionView';

interface AnalyticsViewProps {
  curriculum: LoadedCurriculum;
  fsrsCards: FsrsCardRecord[];
  reviewLogs: ReviewLogRecord[];
  assessments: AssessmentRecord[];
  dayProgress: DayProgressRecord[];
  mockAttempts: MockAttemptRecord[];
  leechThreshold: number;
  onNavigate: (tab: NavTab, focusId?: string) => void;
}

export function AnalyticsView({
  curriculum,
  fsrsCards,
  reviewLogs,
  assessments,
  dayProgress,
  mockAttempts,
  leechThreshold,
  onNavigate,
}: AnalyticsViewProps) {
  const [cpLesson, setCpLesson] = useState(17);
  const [cpKanji, setCpKanji] = useState(224);
  const [cpRet, setCpRet] = useState(80);
  const [cpHrs, setCpHrs] = useState(15.5);

  const skillMastery = useMemo(() => {
    const computeSkill = (kind: 'grammar' | 'vocab' | 'kanji') => {
      const cards = fsrsCards.filter((c) => c.kind === kind);
      const mature = cards.filter((c) => c.state === State.Review && c.lapses < 2).length;
      const assess = assessments.filter((a) => a.kind === kind);
      const assessAcc = assess.length
        ? Math.round((assess.filter((a) => a.correct).length / assess.length) * 100)
        : null;
      const cardPct = cards.length ? Math.round((mature / cards.length) * 100) : 0;
      const score = assessAcc !== null ? Math.round((cardPct + assessAcc) / 2) : cardPct;
      return {
        totalCards: cards.length,
        mature,
        assessCount: assess.length,
        assessAcc,
        score,
      };
    };

    const readingDone = dayProgress.filter((d) => d.checks?.rd).length;
    const listeningDone = dayProgress.filter((d) => d.checks?.ls).length;
    const latestMock = mockAttempts[0];

    return {
      grammar: computeSkill('grammar'),
      vocab: computeSkill('vocab'),
      kanji: computeSkill('kanji'),
      readingPct: Math.min(100, Math.round((readingDone / 60) * 100)),
      listeningPct: latestMock
        ? Math.round((latestMock.s3 / 60) * 100)
        : Math.min(100, Math.round((listeningDone / 60) * 100)),
    };
  }, [fsrsCards, assessments, dayProgress, mockAttempts]);

  const weakItems = useMemo(() => {
    return fsrsCards
      .map((c) => ({
        card: c,
        score: computeWeaknessScore(c, reviewLogs),
        leech: isLeech(c, leechThreshold),
      }))
      .filter((x) => x.score > 0 || x.leech)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  }, [fsrsCards, reviewLogs, leechThreshold]);

  const cp = evaluateCheckpoint(cpLesson, cpKanji, cpRet, cpHrs);

  const labelForCard = (c: FsrsCardRecord) => {
    if (c.kind === 'grammar') return curriculum.grammarById.get(c.itemId)?.structure ?? c.itemId;
    if (c.kind === 'vocab') return curriculum.vocabById.get(c.itemId)?.word ?? c.itemId;
    return curriculum.kanjiById.get(c.itemId)?.char ?? c.itemId;
  };

  return (
    <div className="space-y-4">
      {/* 5-Skill Mastery (Separated from Lesson Completion) */}
      <div className="card-surface p-4 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold flex items-center gap-2">
            <Award className="w-4 h-4" style={{ color: 'var(--primary)' }} /> 5-Skill Mastery Breakdown
          </h2>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Computed from FSRS review stability, lapses, and exercise accuracy — never equated with checking off a lesson.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            ['Grammar', skillMastery.grammar.score, `${skillMastery.grammar.mature}/${skillMastery.grammar.totalCards} mature`],
            ['Vocabulary', skillMastery.vocab.score, `${skillMastery.vocab.mature}/${skillMastery.vocab.totalCards} mature`],
            ['Kanji', skillMastery.kanji.score, `${skillMastery.kanji.mature}/${skillMastery.kanji.totalCards} mature`],
            ['Reading', skillMastery.readingPct, 'Practice & passages'],
            ['Listening', skillMastery.listeningPct, 'Audio & mock score'],
          ].map(([name, pct, sub]) => (
            <div key={String(name)} className="subcard-surface p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{name}</span>
                <span style={{ color: 'var(--primary)' }}>{pct}%</span>
              </div>
              <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border)' }}>
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${pct}%`, backgroundColor: 'var(--primary)' }}
                />
              </div>
              <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
                {sub}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Weakness Analysis */}
      <div className="card-surface p-4 sm:p-6 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" style={{ color: 'var(--accent-2)' }} /> Weakness Analysis &amp; Leech Radar
            </h2>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              Concepts with repeated lapses or &quot;Again&quot; ratings automatically surface here for targeted practice.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('revision')}
            className="text-xs px-3 py-1.5 rounded-xl font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
          >
            Drill Weak Items
          </button>
        </div>

        {weakItems.length === 0 ? (
          <div className="subcard-surface p-4 text-xs" style={{ color: 'var(--muted)' }}>
            No weak spots detected yet. As you review cards in FSRS and answer exercises, any confused grammar, forgotten vocab, or misread kanji will appear here.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {weakItems.map(({ card, score, leech }) => (
              <button
                key={card.id}
                type="button"
                onClick={() =>
                  onNavigate(
                    card.kind === 'grammar' ? 'grammar' : card.kind === 'vocab' ? 'vocab' : 'kanji',
                    card.itemId
                  )
                }
                className="subcard-surface p-3 text-left flex items-center justify-between gap-2 cursor-pointer hover:border-[var(--primary)]"
              >
                <div>
                  <div className="text-xs font-bold">
                    {labelForCard(card)}{' '}
                    <span className="font-normal uppercase text-[10px]" style={{ color: 'var(--muted)' }}>
                      ({card.kind} · L{card.lessonId})
                    </span>
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
                    Lapses: {card.lapses} · Weakness index: {score}
                  </div>
                </div>
                {leech && (
                  <span
                    className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                    style={{ backgroundColor: 'var(--accent-2-soft)', color: 'var(--accent-2)' }}
                  >
                    LEECH
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mid-April Go / No-Go Checkpoint */}
      <div className="card-surface p-4 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <TrendingUp className="w-4 h-4" style={{ color: 'var(--primary)' }} /> Mid-April Go / No-Go Checkpoint (Week 16)
            </h2>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              Test whether July 4 remains realistic or whether to switch to the December 5 balanced track.
            </p>
          </div>
          <span
            className="text-xs px-3 py-1 rounded-full font-bold"
            style={{
              backgroundColor:
                cp.verdict === 'GREEN'
                  ? 'var(--success)'
                  : cp.verdict === 'YELLOW'
                    ? 'var(--warning)'
                    : 'var(--error)',
              color: '#fff',
            }}
          >
            {cp.headline}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label className="text-xs space-y-1 block">
            <span style={{ color: 'var(--muted)' }}>Lesson Reached (Target: L17)</span>
            <input
              type="number"
              min={1}
              max={23}
              value={cpLesson}
              onChange={(e) => setCpLesson(Number(e.target.value))}
              className="subcard-surface w-full px-2.5 py-1.5 text-sm"
            />
          </label>
          <label className="text-xs space-y-1 block">
            <span style={{ color: 'var(--muted)' }}>Kanji Recognized (Target: 224)</span>
            <input
              type="number"
              min={0}
              max={317}
              value={cpKanji}
              onChange={(e) => setCpKanji(Number(e.target.value))}
              className="subcard-surface w-full px-2.5 py-1.5 text-sm"
            />
          </label>
          <label className="text-xs space-y-1 block">
            <span style={{ color: 'var(--muted)' }}>Retention % (Target: 75%+)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={cpRet}
              onChange={(e) => setCpRet(Number(e.target.value))}
              className="subcard-surface w-full px-2.5 py-1.5 text-sm"
            />
          </label>
          <label className="text-xs space-y-1 block">
            <span style={{ color: 'var(--muted)' }}>Avg Weekly Hrs (Target: 15+)</span>
            <input
              type="number"
              min={0}
              max={40}
              step={0.5}
              value={cpHrs}
              onChange={(e) => setCpHrs(Number(e.target.value))}
              className="subcard-surface w-full px-2.5 py-1.5 text-sm"
            />
          </label>
        </div>

        <div className="subcard-surface p-3 text-xs">{cp.guidance}</div>
      </div>
    </div>
  );
}
