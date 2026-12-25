export interface Point2D {
  x: number;
  y: number;
}

export interface StrokeMatchResult {
  matched: boolean;
  reason?: 'too_short' | 'wrong_start' | 'wrong_end' | 'off_path';
}

export function dist2D(a: Point2D, b: Point2D): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function pathLength2D(pts: Point2D[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += dist2D(pts[i - 1], pts[i]);
  }
  return len;
}

/**
 * Evaluates a user's drawn stroke (normalized to 0..109 KanjiVG coordinates)
 * against sampled points from the reference KanjiVG SVG path.
 */
export function evaluateDrawnStroke(
  userPoints: Point2D[],
  refSamples: Point2D[]
): StrokeMatchResult {
  if (userPoints.length < 2 || refSamples.length < 2) {
    return { matched: false, reason: 'too_short' };
  }

  const refLen = pathLength2D(refSamples);
  const userLen = pathLength2D(userPoints);
  if (userLen < Math.max(4, refLen * 0.25)) {
    return { matched: false, reason: 'too_short' };
  }

  // Generous tolerances for mouse/touch while enforcing start, direction, and shape
  const startTol = Math.max(24, refLen * 0.42);
  const endTol = Math.max(26, refLen * 0.45);

  const startDist = dist2D(userPoints[0], refSamples[0]);
  if (startDist > startTol) {
    return { matched: false, reason: 'wrong_start' };
  }

  const endDist = dist2D(userPoints[userPoints.length - 1], refSamples[refSamples.length - 1]);
  if (endDist > endTol) {
    return { matched: false, reason: 'wrong_end' };
  }

  // Average distance from user points to closest reference sample
  let sumDist = 0;
  for (const up of userPoints) {
    let minD = Infinity;
    for (const rp of refSamples) {
      const d = dist2D(up, rp);
      if (d < minD) minD = d;
    }
    sumDist += minD;
  }
  const avgDist = sumDist / userPoints.length;
  if (avgDist > 18) {
    return { matched: false, reason: 'off_path' };
  }

  return { matched: true };
}
