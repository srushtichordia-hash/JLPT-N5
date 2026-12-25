import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  BookOpenText,
  Calendar,
  Download,
  Flame,
  GraduationCap,
  Info,
  Languages,
  Layers,
  Moon,
  Search,
  Settings,
  Sun,
  Target,
  Upload,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db/database';
import {
  useAllAssessments,
  useAllDayProgress,
  useAllFsrsCards,
  useAllLessonProgress,
  useAllMockAttempts,
  useAllWeeklyLogs,
  useRecentReviewLogs,
  useUserSettings,
} from './db/hooks';
import { resetAllProgress, updateUserSettings } from './db/actions';
import { exportBackupV2, importBackupAnyVersion } from './db/backup';
import type { DailyBudget, ExamTrack } from './domain/types';
import { loadCurriculum, type LoadedCurriculum } from './lib/curriculum';
import { DailySessionView, type NavTab } from './features/daily/DailySessionView';
import { GrammarStudio } from './features/grammar/GrammarStudio';
import { VocabStudio } from './features/vocab/VocabStudio';
import { KanjiStudio } from './features/kanji/KanjiStudio';
import { ReadingStudio } from './features/reading/ReadingStudio';
import { OnboardingModal } from './features/onboarding/OnboardingModal';
import { RevisionQueueView } from './features/revision/RevisionQueueView';
import { AnalyticsView } from './features/analytics/AnalyticsView';
import { HeatmapCalendarView } from './features/calendar/HeatmapCalendarView';
import { WeeklyTrackerView } from './features/weekly/WeeklyTrackerView';
import { MockLabView } from './features/mock/MockLabView';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(err: Error) {
    return { hasError: true, message: err.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="card-surface max-w-md p-6 space-y-3 text-center">
            <h1 className="text-lg font-bold">Something went wrong</h1>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
            >
              Reload NihongoOS
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'daily', label: 'Today', icon: Target },
  { id: 'grammar', label: 'Grammar', icon: BookOpen },
  { id: 'vocab', label: 'Vocab', icon: Languages },
  { id: 'kanji', label: 'Kanji', icon: GraduationCap },
  { id: 'reading', label: 'Reading', icon: BookOpenText },
  { id: 'revision', label: 'FSRS Queue', icon: Layers },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'calendar', label: 'Heatmap', icon: Calendar },
  { id: 'weekly', label: '27 Weeks', icon: Award },
  { id: 'mock', label: 'Mock Lab', icon: Flame },
];

function NihongoApp() {
  const [curriculum, setCurriculum] = useState<LoadedCurriculum | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('daily');
  const [focusId, setFocusId] = useState<string | undefined>(undefined);
  const [furigana, setFurigana] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [timerPreset, setTimerPreset] = useState<{ mins: number; label: string; nonce: number } | null>(null);

  const settings = useUserSettings();
  const onboardingMeta = useLiveQuery(async () => (await db.meta.get('onboardingDone')) ?? null, []);
  const dayProgress = useAllDayProgress();
  const lessonProgress = useAllLessonProgress();
  const fsrsCards = useAllFsrsCards();
  const reviewLogs = useRecentReviewLogs(500);
  const assessments = useAllAssessments();
  const weeklyLogs = useAllWeeklyLogs();
  const mockAttempts = useAllMockAttempts();

  // Preferences draft state
  const [draftStart, setDraftStart] = useState(settings.startDate);
  const [draftTrack, setDraftTrack] = useState<ExamTrack>(settings.examTrack);
  const [draftBudget, setDraftBudget] = useState<DailyBudget>(settings.dailyBudget);
  const [draftGenki, setDraftGenki] = useState(settings.genkiMode);

  useEffect(() => {
    setDraftStart(settings.startDate);
    setDraftTrack(settings.examTrack);
    setDraftBudget(settings.dailyBudget);
    setDraftGenki(settings.genkiMode);
  }, [settings]);

  useEffect(() => {
    if (onboardingMeta === null) {
      setOnboardingOpen(true);
    }
  }, [onboardingMeta]);

  useEffect(() => {
    loadCurriculum()
      .then(setCurriculum)
      .catch((e: Error) => setLoadError(e.message));
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  };

  // Global keyboard shortcuts (ArrowLeft/Right on Daily, Cmd/Ctrl+K search, Esc modals)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
        return;
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setPrefsOpen(false);
        setCreditsOpen(false);
        return;
      }
      if (activeTab !== 'daily') return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.key === 'ArrowLeft' && settings.currentDay > 1) {
        void updateUserSettings({ currentDay: settings.currentDay - 1 });
      } else if (e.key === 'ArrowRight' && settings.currentDay < 185) {
        void updateUserSettings({ currentDay: settings.currentDay + 1 });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, settings.currentDay]);

  const kpis = useMemo(() => {
    const doneDays = dayProgress.filter((d) => d.completed);
    const doneSet = new Set(doneDays.map((d) => d.dayNumber));
    const maxD = doneDays.length ? Math.max(...doneDays.map((d) => d.dayNumber)) : 0;
    let streak = 0;
    for (let i = maxD; i >= 1; i--) {
      if (doneSet.has(i)) streak++;
      else break;
    }
    const nowIso = new Date().toISOString();
    const dueCount = fsrsCards.filter((c) => c.due <= nowIso).length;
    const pct = Math.round((doneDays.length / 185) * 100);
    return { doneCount: doneDays.length, streak, dueCount, pct };
  }, [dayProgress, fsrsCards]);

  const searchResults = useMemo(() => {
    if (!curriculum || !searchQuery.trim()) return [];
    const q = searchQuery.trim().toLowerCase();
    const dayHits = curriculum.plan.days
      .filter((d) => `${d.d} ${d.tb} ${d.gr} ${d.vo} ${d.kj}`.toLowerCase().includes(q))
      .slice(0, 8)
      .map((d) => ({ kind: 'Day', title: `Day ${d.n} — ${d.tb}`, tab: 'daily' as NavTab, day: d.n }));
    const gHits = curriculum.grammar
      .filter((g) => `${g.structure} ${g.meaning}`.toLowerCase().includes(q))
      .slice(0, 6)
      .map((g) => ({ kind: 'Grammar', title: `${g.structure} (${g.meaning})`, tab: 'grammar' as NavTab, id: g.id }));
    const vHits = curriculum.vocab
      .filter((v) => `${v.word} ${v.reading} ${v.meaning}`.toLowerCase().includes(q))
      .slice(0, 6)
      .map((v) => ({ kind: 'Vocab', title: `${v.word} [${v.reading}] — ${v.meaning}`, tab: 'vocab' as NavTab, id: v.id }));
    return [...dayHits, ...gHits, ...vHits];
  }, [curriculum, searchQuery]);

  const handleExport = async () => {
    const data = await exportBackupV2();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'nihongo-os-backup-v2.json';
    a.click();
    showToast('Exported v2 IndexedDB backup!');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importBackupAnyVersion(text);
      showToast(`Imported v${res.importedVersion} backup!`);
      setPrefsOpen(false);
    } catch {
      showToast('Invalid JSON backup file.');
    }
  };

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="card-surface max-w-md p-6 space-y-3 text-center">
          <h1 className="text-base font-bold">Failed to load curriculum data</h1>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            {loadError}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!curriculum) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-sm" style={{ color: 'var(--muted)' }}>
        Loading NihongoOS 185-day curriculum...
      </div>
    );
  }

  const navigate = (tab: NavTab, id?: string) => {
    setFocusId(id);
    setActiveTab(tab);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Desktop Left Rail */}
      <aside
        className="hidden md:flex md:w-60 md:flex-col md:shrink-0 p-4 justify-between border-r"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="space-y-5">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm"
              style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
            >
              日本
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight">NihongoOS</div>
              <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
                JLPT N5 &rarr; N4 · Local-First
              </div>
            </div>
          </div>

          <nav className="space-y-1" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigate(id)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition"
                  style={{
                    backgroundColor: active ? 'var(--primary)' : 'transparent',
                    color: active ? 'var(--primary-fg)' : 'var(--text)',
                  }}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" /> {label}
                  </span>
                  {id === 'revision' && kpis.dueCount > 0 && (
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded-full font-bold"
                      style={{
                        backgroundColor: active ? 'rgba(255,255,255,0.2)' : 'var(--accent-2-soft)',
                        color: active ? '#fff' : 'var(--accent-2)',
                      }}
                    >
                      {kpis.dueCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Streak Hanko & Progress */}
        <div className="space-y-3">
          <div className="subcard-surface p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>{kpis.doneCount} / 185 days</span>
              <span style={{ color: 'var(--accent-2)' }}>{kpis.streak}d streak</span>
            </div>
            <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border)' }}>
              <div
                className="h-full rounded-full"
                style={{ width: `${kpis.pct}%`, backgroundColor: 'var(--primary)' }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCreditsOpen(true)}
            className="w-full text-left text-[11px] flex items-center gap-1.5 px-1 cursor-pointer hover:underline"
            style={{ color: 'var(--muted)' }}
          >
            <Info className="w-3.5 h-3.5" /> Open Data Licenses &amp; Credits
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-6">
        {/* Sticky Top Bar */}
        <header
          className="sticky top-0 z-30 px-4 py-3 border-b flex items-center justify-between gap-2 backdrop-blur-md"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="md:hidden font-extrabold text-sm">NihongoOS</span>
            <span className="hidden sm:inline text-xs px-2.5 py-1 rounded-full subcard-surface font-medium">
              Day {settings.currentDay}/185 · {settings.dailyBudget}m budget
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="subcard-surface px-2.5 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
              aria-label="Search curriculum"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden sm:inline text-[10px] opacity-60">Ctrl+K</kbd>
            </button>

            <button
              type="button"
              onClick={() => setFurigana((f) => !f)}
              className="subcard-surface px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Furigana: {furigana ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() =>
                void updateUserSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              className="subcard-surface p-2 cursor-pointer"
              aria-label="Toggle theme"
            >
              {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setPrefsOpen(true)}
              className="subcard-surface px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Plan &amp; Backup</span>
            </button>
          </div>
        </header>

        {/* Active Workspace View */}
        <main className="max-w-6xl w-full mx-auto p-3 sm:p-6">
          {activeTab === 'daily' && (
            <DailySessionView
              curriculum={curriculum}
              settings={settings}
              dayProgressList={dayProgress}
              fsrsCards={fsrsCards}
              timerPreset={timerPreset}
              onNavigate={navigate}
              onToast={showToast}
            />
          )}
          {activeTab === 'grammar' && (
            <GrammarStudio
              curriculum={curriculum}
              lessonProgress={lessonProgress}
              furiganaEnabled={furigana}
              initialFocusId={focusId}
              onToast={showToast}
            />
          )}
          {activeTab === 'vocab' && (
            <VocabStudio
              curriculum={curriculum}
              fsrsCards={fsrsCards}
              furiganaEnabled={furigana}
              onToast={showToast}
            />
          )}
          {activeTab === 'kanji' && (
            <KanjiStudio
              curriculum={curriculum}
              fsrsCards={fsrsCards}
              initialFocusId={focusId}
              onToast={showToast}
            />
          )}
          {activeTab === 'reading' && (
            <ReadingStudio
              curriculum={curriculum}
              furiganaEnabled={furigana}
              onToast={showToast}
            />
          )}
          {activeTab === 'revision' && (
            <RevisionQueueView
              curriculum={curriculum}
              fsrsCards={fsrsCards}
              currentDay={settings.currentDay}
              leechThreshold={settings.leechThreshold}
              onToast={showToast}
            />
          )}
          {activeTab === 'analytics' && (
            <AnalyticsView
              curriculum={curriculum}
              fsrsCards={fsrsCards}
              reviewLogs={reviewLogs}
              assessments={assessments}
              dayProgress={dayProgress}
              mockAttempts={mockAttempts}
              leechThreshold={settings.leechThreshold}
              onNavigate={navigate}
            />
          )}
          {activeTab === 'calendar' && (
            <HeatmapCalendarView
              days={curriculum.plan.days}
              startDate={settings.startDate}
              currentDay={settings.currentDay}
              dayProgress={dayProgress}
              onSelectDay={(d) => {
                void updateUserSettings({ currentDay: d });
                navigate('daily');
              }}
            />
          )}
          {activeTab === 'weekly' && (
            <WeeklyTrackerView dayProgress={dayProgress} weeklyLogs={weeklyLogs} />
          )}
          {activeTab === 'mock' && (
            <MockLabView
              mockAttempts={mockAttempts}
              onStartSectionTimer={(mins, label) => {
                setTimerPreset({ mins, label, nonce: Date.now() });
                navigate('daily');
              }}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t flex items-center overflow-x-auto px-2 py-1.5 gap-1"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigate(id)}
              className="flex flex-col items-center justify-center px-2.5 py-1 rounded-lg text-[10px] font-semibold shrink-0 cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--primary-soft)' : 'transparent',
                color: active ? 'var(--primary)' : 'var(--muted)',
              }}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              {label}
            </button>
          );
        })}
      </nav>

      {/* Preferences & Backup Modal */}
      {prefsOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card-surface max-w-lg w-full p-5 space-y-4">
              <div className="flex items-center justify-between pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
              <h2 className="text-base font-bold">Study Plan &amp; Backup</h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPrefsOpen(false);
                    setOnboardingOpen(true);
                  }}
                  className="text-xs underline cursor-pointer"
                  style={{ color: 'var(--primary)' }}
                >
                  Setup Wizard
                </button>
                <button type="button" onClick={() => setPrefsOpen(false)} className="text-xs underline cursor-pointer">
                  Close
                </button>
              </div>
            </div>
            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span style={{ color: 'var(--muted)' }}>Plan Start Date</span>
                <input
                  type="date"
                  value={draftStart}
                  onChange={(e) => setDraftStart(e.target.value)}
                  className="subcard-surface w-full px-3 py-2 text-sm"
                />
              </label>
              <label className="block space-y-1">
                <span style={{ color: 'var(--muted)' }}>Exam Track</span>
                <select
                  value={draftTrack}
                  onChange={(e) => setDraftTrack(e.target.value as ExamTrack)}
                  className="subcard-surface w-full px-3 py-2 text-sm"
                >
                  <option value="jul2027">JLPT N4 — July 4, 2027 (Provisional)</option>
                  <option value="dec2027">JLPT N4 — December 5, 2027 (Provisional)</option>
                  <option value="self">Self-Paced Mastery</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span style={{ color: 'var(--muted)' }}>Daily Time Budget</span>
                <select
                  value={draftBudget}
                  onChange={(e) => setDraftBudget(Number(e.target.value) as DailyBudget)}
                  className="subcard-surface w-full px-3 py-2 text-sm"
                >
                  <option value={120}>120+ min/day (Full July Pace)</option>
                  <option value={90}>90 min/day (Balanced)</option>
                  <option value={60}>60 min/day (Busy Day — Protects Grammar &amp; FSRS)</option>
                </select>
              </label>
              <label className="subcard-surface flex items-center gap-2 p-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftGenki}
                  onChange={(e) => setDraftGenki(e.target.checked)}
                />
                <span>Genki I &amp; II (3rd Ed) Companion Mode (page/workbook refs)</span>
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleExport()}
                  className="subcard-surface px-3 py-1.5 text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export JSON
                </button>
                <label className="subcard-surface px-3 py-1.5 text-xs flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Import v1/v2
                  <input type="file" accept=".json" onChange={(e) => void handleImport(e)} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Reset all IndexedDB progress?')) {
                      void resetAllProgress();
                      showToast('Progress reset');
                      setPrefsOpen(false);
                    }
                  }}
                  className="text-xs px-2 py-1.5 cursor-pointer"
                  style={{ color: 'var(--error)' }}
                >
                  Reset
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  void updateUserSettings({
                    startDate: draftStart,
                    examTrack: draftTrack,
                    dailyBudget: draftBudget,
                    genkiMode: draftGenki,
                  });
                  setPrefsOpen(false);
                  showToast('Settings saved!');
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
              >
                Save Plan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cmd+K Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-start justify-center p-4 pt-20">
          <div className="card-surface max-w-xl w-full p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4" style={{ color: 'var(--muted)' }} />
              <input
                autoFocus
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any day, grammar point, vocab, or kanji..."
                className="flex-1 bg-transparent text-sm outline-none"
              />
              <button type="button" onClick={() => setSearchOpen(false)} className="text-xs underline cursor-pointer">
                Esc
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y" style={{ borderColor: 'var(--border)' }}>
              {searchResults.map((r, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    if ('day' in r && r.day) void updateUserSettings({ currentDay: r.day });
                    navigate(r.tab, 'id' in r ? r.id : undefined);
                    setSearchOpen(false);
                  }}
                  className="w-full text-left py-2 px-1 text-xs flex items-center justify-between gap-2 cursor-pointer hover:opacity-80"
                >
                  <span className="truncate">{r.title}</span>
                  <span className="subcard-surface px-2 py-0.5 text-[10px] shrink-0">{r.kind}</span>
                </button>
              ))}
              {searchQuery && searchResults.length === 0 && (
                <div className="py-4 text-center text-xs" style={{ color: 'var(--muted)' }}>
                  No matches found.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Open-Source Credits & Copyright Modal */}
      {creditsOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card-surface max-w-lg w-full p-5 space-y-3 text-xs leading-relaxed">
            <div className="flex items-center justify-between pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
              <h2 className="text-base font-bold">Open Licenses &amp; Copyright</h2>
              <button type="button" onClick={() => setCreditsOpen(false)} className="underline cursor-pointer">
                Close
              </button>
            </div>
            <p>
              <strong>NihongoOS</strong> hosts zero copyrighted textbook content, scans, or publisher audio. Companion Mode displays optional lesson/page checklists only.
            </p>
            <ul className="list-disc pl-4 space-y-1">
              <li>
                <strong>ts-fsrs</strong> (Spaced Repetition Engine) — MIT License.
              </li>
              <li>
                <strong>KanjiVG</strong> (Kanji stroke-order SVG data) — CC BY-SA 3.0 (Ulrich Apel).
              </li>
              <li>
                <strong>JMdict / KANJIDIC2</strong> (Dictionary &amp; Kanji metadata) — CC BY-SA 4.0 (EDRDG).
              </li>
              <li>
                <strong>Tatoeba</strong> (Example sentence corpus) — CC BY 2.0 FR.
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Onboarding Wizard */}
      <OnboardingModal
        open={onboardingOpen}
        initialSettings={settings}
        onComplete={(msg) => showToast(msg)}
        onClose={() => setOnboardingOpen(false)}
      />

      {/* Toast */}
      {toast && (
        <div
          className="fixed bottom-20 md:bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg"
          style={{ backgroundColor: 'var(--text)', color: 'var(--bg)' }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NihongoApp />
    </ErrorBoundary>
  );
}
