import assert from 'node:assert/strict';
import type { Review } from './model.ts';
import type { Point } from '../engine/series/atlas-types.ts';
import { compileReview } from './compile.ts';
import { riverControls } from '../series/river-controls.ts';

// Use piecewise linear interpolation between registered meridians. A single
// monotone fit keeps both sides of shared shores on the same side of a river.
function axis(control: readonly Point[], limit: number) {
  assert.deepEqual(control[0], [0, 0]);
  assert.deepEqual(control.at(-1), [limit, limit]);
  for (let i = 1; i < control.length; i++) {
    const [x, y] = control[i],
      [u, v] = control[i - 1];
    assert.ok(x > u && y > v, 'Fold in sheet fit');
  }
  return (x: number) => {
    assert.ok(x >= 0 && x <= limit, 'Control outside the registered survey');
    const i = control.findIndex(([n]) => n >= x);
    const [a, b] = control[i];
    if (a === x) return b;
    const [u, v] = control[i - 1];
    return v + (b - v) * ((x - u) / (a - u));
  };
}

export function fitSheet(review: Review): Review {
  if (!review.sheetFit) return review;
  const x = axis(review.sheetFit.eastings, 1000),
    z = axis(review.sheetFit.southings, 600);
  const draw = ([a, b]: readonly number[]): Point => [x(a), z(b)];
  // Never transform city-local plans, building geometry, approach anchors,
  // narrative dates, or the raw coordinate record used for source checks.
  const s = structuredClone(review);
  delete s.sheetFit;
  for (const p of s.places) p.at = draw(p.at);
  for (const p of [...s.plates, ...(s.physicalSources ?? [])]) {
    if (p.bounds) {
      const [a, b, c, d] = p.bounds;
      p.bounds = [x(a), z(b), x(c), z(d)];
    }
  }
  for (const line of [
    ...s.water,
    ...s.ridges,
    ...(s.roads ?? []),
    ...(s.strokes ?? []),
    ...(s.cover ?? []),
  ]) {
    line.points = line.points.map(draw);
    if ('holes' in line && line.holes) line.holes = line.holes.map((r) => r.map(draw));
  }
  for (const e of s.events) if (e.via) e.via = e.via.map((leg) => leg.map(draw));
  if (s.northernEdge) s.northernEdge = { ...s.northernEdge, points: s.northernEdge.points.map(draw) };
  if (s.southernEdges)
    s.southernEdges = s.southernEdges.map((edge) => ({ ...edge, points: edge.points.map(draw) }));
  return s;
}

export function compileEdition(review: Review) {
  const water = review.water.map((line) => ({
    ...line,
    points: riverControls(review.id, line.id, line.points),
  }));
  return compileReview(fitSheet({ ...review, water }));
}
