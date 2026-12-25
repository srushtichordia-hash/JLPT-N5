import type {
  DayCurriculumMap,
  GrammarConcept,
  KanjiItem,
  PlanDataset,
  ReadingPassage,
  VocabItem,
} from '../domain/types';

export interface LoadedCurriculum {
  plan: PlanDataset;
  grammar: GrammarConcept[];
  vocab: VocabItem[];
  kanji: KanjiItem[];
  reading: ReadingPassage[];
  dayMap: DayCurriculumMap[];
  grammarById: Map<string, GrammarConcept>;
  vocabById: Map<string, VocabItem>;
  kanjiById: Map<string, KanjiItem>;
  readingById: Map<string, ReadingPassage>;
  dayMapByDay: Map<number, DayCurriculumMap>;
}

let cached: LoadedCurriculum | null = null;

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url} (${res.status})`);
  return (await res.json()) as T;
}

export async function loadCurriculum(): Promise<LoadedCurriculum> {
  if (cached) return cached;
  const [plan, grammar, vocab, kanji, reading, dayMap] = await Promise.all([
    fetchJson<PlanDataset>('/data/plan.json'),
    fetchJson<GrammarConcept[]>('/data/grammar.json'),
    fetchJson<VocabItem[]>('/data/vocab.json'),
    fetchJson<KanjiItem[]>('/data/kanji.json'),
    fetchJson<ReadingPassage[]>('/data/reading.json'),
    fetchJson<DayCurriculumMap[]>('/data/day_map.json'),
  ]);

  cached = {
    plan,
    grammar,
    vocab,
    kanji,
    reading,
    dayMap,
    grammarById: new Map(grammar.map((g) => [g.id, g])),
    vocabById: new Map(vocab.map((v) => [v.id, v])),
    kanjiById: new Map(kanji.map((k) => [k.id, k])),
    readingById: new Map(reading.map((r) => [r.id, r])),
    dayMapByDay: new Map(dayMap.map((m) => [m.day, m])),
  };
  return cached;
}
