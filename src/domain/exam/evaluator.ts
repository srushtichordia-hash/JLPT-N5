import type { JlptLevel } from '../types';

export interface JlptEvalResult {
  level: JlptLevel;
  passed: boolean;
  total: number;
  maxTotal: number;
  passTotal: number;
  cefr: string | null;
  hurdles: { label: string; score: number; min: number; max: number; passed: boolean }[];
}

export function evaluateJlptScore(
  level: 'N5' | 'N4' | 'N3' | 'N2',
  sec1or12: number,
  secListening: number,
  secReading?: number
): JlptEvalResult {
  if (level === 'N5' || level === 'N4') {
    const s12 = Math.max(0, Math.min(120, sec1or12));
    const s3 = Math.max(0, Math.min(60, secListening));
    const total = s12 + s3;
    const passTotal = level === 'N5' ? 80 : 90;
    const hurdles = [
      { label: 'Language Knowledge & Reading', score: s12, min: 38, max: 120, passed: s12 >= 38 },
      { label: 'Listening', score: s3, min: 19, max: 60, passed: s3 >= 19 },
    ];
    const passed = hurdles.every((h) => h.passed) && total >= passTotal;
    return {
      level,
      passed,
      total,
      maxTotal: 180,
      passTotal,
      cefr: passed ? (level === 'N5' ? 'A1' : 'A2') : null,
      hurdles,
    };
  }

  const s1 = Math.max(0, Math.min(60, sec1or12));
  const s2 = Math.max(0, Math.min(60, secReading ?? 0));
  const s3 = Math.max(0, Math.min(60, secListening));
  const total = s1 + s2 + s3;
  const passTotal = level === 'N3' ? 95 : 90;
  const hurdles = [
    { label: 'Language Knowledge', score: s1, min: 19, max: 60, passed: s1 >= 19 },
    { label: 'Reading', score: s2, min: 19, max: 60, passed: s2 >= 19 },
    { label: 'Listening', score: s3, min: 19, max: 60, passed: s3 >= 19 },
  ];
  const passed = hurdles.every((h) => h.passed) && total >= passTotal;
  return {
    level,
    passed,
    total,
    maxTotal: 180,
    passTotal,
    cefr: passed ? (level === 'N3' ? 'B1' : 'B2') : null,
    hurdles,
  };
}
