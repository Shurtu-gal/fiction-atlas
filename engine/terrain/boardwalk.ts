import type { Point } from '../series/atlas-types.ts';
import type { SitePlan } from '../series/site-plan.ts';
import type { Elevation } from '../series/scene.ts';
import { waterLineDistance } from './water.ts';

type Run = SitePlan['paths'][number];

// A walkway can run along the bank before its jetties turn out to sea.
// Support a level deck across each connected group. A height from just
// the first point can bury the next span in the hillside.
export function boardwalks(paths: SitePlan['paths'], height: Elevation) {
  const spans = paths.filter(([kind]) => kind === 'pier');
  const levels = new Map<Run, number>();
  const links = spans.map((run, i) => {
    const [, line, width, rise] = run;
    const [[x, z], [u, v]] = line;
    const length = Math.hypot(u - x, v - z);
    if (length <= 0.001) return [];
    const dx = (u - x) / length,
      dz = (v - z) / length;
    const count = Math.ceil(length / 0.45);
    let top = 0.1;
    for (let n = 0; n <= count; n++) {
      const s = (length * n) / count;
      for (const offset of [-0.49, -0.25, 0, 0.25, 0.49]) {
        top = Math.max(top, height(x + dx * s - width * offset * dz, z + dz * s + width * offset * dx));
      }
    }
    levels.set(run, top + Math.max(0.19, Math.min(0.5, rise)));
    const touches = (a: Point[], b: Point[], gap: number) => a.some((p) => waterLineDistance(b, ...p) <= gap);
    return spans.flatMap((other, j) =>
      j < i && (touches(line, other[1], other[2] / 2) || touches(other[1], line, width / 2)) ? [other] : [],
    );
  });
  const seen = new Set<Run>();
  for (const root of spans) {
    if (seen.has(root)) continue;
    const group = new Set<Run>([root]);
    let level = 0;
    for (const span of group) {
      seen.add(span);
      level = Math.max(level, levels.get(span) ?? 0);
      const i = spans.indexOf(span);
      for (const peer of links[i]) group.add(peer);
      for (let j = i + 1; j < links.length; j++) if (links[j].includes(span)) group.add(spans[j]);
    }
    for (const run of group) levels.set(run, level);
  }
  return levels;
}
