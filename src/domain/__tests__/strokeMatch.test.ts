import { describe, expect, it } from 'vitest';
import { evaluateDrawnStroke } from '../kanji/strokeMatch';

describe('Kanji stroke matching geometry', () => {
  const refHorizontal = [
    { x: 20, y: 50 },
    { x: 40, y: 50 },
    { x: 60, y: 50 },
    { x: 80, y: 50 },
  ];

  it('accepts a stroke drawn left-to-right near the reference path', () => {
    const user = [
      { x: 22, y: 52 },
      { x: 45, y: 49 },
      { x: 65, y: 51 },
      { x: 78, y: 48 },
    ];
    expect(evaluateDrawnStroke(user, refHorizontal).matched).toBe(true);
  });

  it('rejects a stroke drawn backwards (wrong direction)', () => {
    const backwards = [
      { x: 80, y: 50 },
      { x: 60, y: 50 },
      { x: 40, y: 50 },
      { x: 20, y: 50 },
    ];
    const res = evaluateDrawnStroke(backwards, refHorizontal);
    expect(res.matched).toBe(false);
    expect(res.reason).toBe('wrong_start');
  });

  it('rejects a tiny tap', () => {
    const tap = [
      { x: 20, y: 50 },
      { x: 21, y: 50 },
    ];
    expect(evaluateDrawnStroke(tap, refHorizontal).reason).toBe('too_short');
  });
});
