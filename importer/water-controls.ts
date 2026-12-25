import type { Point } from '../engine/series/atlas-types.ts';
import { waterSegmentDistanceSq } from '../engine/terrain/water.ts';

// Interpolate *through* the registered stations. A chord-length limit
// keeps a short headland between longer stretches from overshooting.
// Endpoints, freshwater confluences and the neatline remain fixed.
export function fairWater(
  points: Point[],
  closed: boolean,
  shoreControls?: readonly Point[],
  islands: readonly Point[] = [],
  spacing = 2.5,
): Point[] {
  const n = points.length;
  const result: Point[] = [];
  const span = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // Two stretches meeting at a narrow cape can overlap near the tip
  // even when every other control point is far away from the cape.
  const tightTurn = (a: Point, b: Point, c: Point) =>
    (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) < 0;
  for (let i = 0; i < n; i++) {
    const a = points[i],
      b = points[(i + 1) % n];
    result.push(a);
    if (!closed && i === n - 1) break;
    const prev = i || closed ? points[(i + n - 1) % n] : a;
    const next = i + 2 < n || closed ? points[(i + 2) % n] : b;
    const length = span(a, b);
    if (!length) continue;
    // Small islands and inlets are also viewed at street scale. Preserve
    // their tangent between closely spaced stations at maximum zoom.
    const edge =
      (a[0] === b[0] && (a[0] === 0 || a[0] === 1000)) || (a[1] === b[1] && (a[1] === 0 || a[1] === 600));
    const rough =
      shoreControls &&
      !edge &&
      length > 2.2 &&
      !tightTurn(prev, a, b) &&
      !tightTurn(a, b, next) &&
      !points.some((p) => p !== a && p !== b && waterSegmentDistanceSq(p[0], p[1], a, b) < 6.25) &&
      !shoreControls.some((p) => waterSegmentDistanceSq(p[0], p[1], a, b) < 144) &&
      !islands.some((p) => waterSegmentDistanceSq(p[0], p[1], a, b) < 36);
    const segments = rough
      ? Math.min(48, Math.max(4, Math.ceil(length / 1.35)))
      : Math.min(9, Math.max(closed ? 4 : 1, Math.ceil(length / spacing)));
    const s = (0.86 * length) / (length + span(a, prev)),
      e = (0.86 * length) / (length + span(b, next));
    for (let k = 1; k < segments; k++) {
      const t = k / segments,
        u = 1 - t;
      // Small illustrative scallops between stations. The envelope vanishes
      // at both ends so that estuaries, piers and atlas joins stay fixed.
      const phase = (a[0] * 13.73 + a[1] * 7.31) % 53;
      const swell = rough
        ? Math.min(0.135, 1.9 / length) *
          4 *
          t *
          u *
          (0.58 * Math.sin(phase + k * 0.91) +
            0.41 * Math.sin(phase * 7 + k * 2.37) +
            0.33 * Math.cos(phase * 5 + k * 0.43))
        : 0;
      const axis = (j: 0 | 1, max: number) => {
        if (a[j] === b[j] && (a[j] === 0 || a[j] === max)) return a[j];
        const value =
          a[j] +
          (b[j] - a[j]) * t * t * (3 - 2 * t) +
          t * u * (s * u * (b[j] - prev[j]) - e * t * (next[j] - a[j])) +
          swell * (j === 0 ? a[1] - b[1] : b[0] - a[0]);
        return Math.round(Math.min(max, Math.max(0, value)) * 1000) / 1000;
      };
      result.push([axis(0, 1000), axis(1, 600)]);
    }
  }
  return result;
}
