import type { Point } from '../series/atlas-types.ts';

// The illustrated sheet has a fixed drawing space. Source coordinates may use
// arbitrary units and origins. Local street diagrams have their own frames.
export const chartWidth = 1000,
  chartDepth = 600;
export function frameFor(bounds: readonly number[]) {
  const [left, top, right, bottom] = bounds;
  if (bounds.length !== 4 || !bounds.every(Number.isFinite) || right <= left || bottom <= top)
    throw new Error('Degenerate chart');
  const sx = chartWidth / (right - left),
    sz = chartDepth / (bottom - top);
  return {
    toChart: ([x, z]: Point): Point => [(x - left) * sx, (z - top) * sz],
    fromChart: ([x, z]: Point): Point => [x / sx + left, z / sz + top],
  };
}
