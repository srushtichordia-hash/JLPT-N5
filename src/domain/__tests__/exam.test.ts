import { describe, expect, it } from 'vitest';
import { evaluateJlptScore } from '../exam/evaluator';

describe('JLPT dual-hurdle evaluator', () => {
  it('passes N4 only when BOTH sectional minimums (38, 19) AND total >= 90 are met', () => {
    const pass = evaluateJlptScore('N4', 65, 30);
    expect(pass.passed).toBe(true);
    expect(pass.total).toBe(95);
    expect(pass.cefr).toBe('A2');

    // Fails listening hurdle even with total >= 90
    const failListen = evaluateJlptScore('N4', 80, 18);
    expect(failListen.passed).toBe(false);
    expect(failListen.cefr).toBeNull();

    // Fails overall even with both hurdles >= min
    const failTotal = evaluateJlptScore('N4', 45, 25);
    expect(failTotal.total).toBe(70);
    expect(failTotal.passed).toBe(false);
  });
});
