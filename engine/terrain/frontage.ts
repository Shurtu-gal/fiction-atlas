import type { Point } from '../series/atlas-types.ts';

// Clip before resampling. A single long regional segment may cross the
// entire local sheet without a control point anywhere near the village.
export function streetTraces(paths: readonly (readonly Point[])[], width = 120, depth = 90) {
  const traces: Point[][] = [];
  for (const path of paths) {
    let run: Point[] = [];
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        dx = path[i][0] - x,
        dz = path[i][1] - z;
      let lo = 0,
        hi = 1;
      for (const [start, delta, extent] of [
        [x, dx, width],
        [z, dz, depth],
      ]) {
        if (delta === 0) {
          if (start < 0 || start > extent) hi = -1;
          continue;
        }
        const a = -start / delta,
          b = (extent - start) / delta;
        lo = Math.max(lo, Math.min(a, b));
        hi = Math.min(hi, Math.max(a, b));
      }
      if (hi <= lo || (!dx && !dz)) {
        run = [];
        continue;
      }
      if (!run.length || lo > 0) {
        run = [];
        traces.push(run);
      }
      const count = Math.ceil(Math.hypot(dx, dz) * (hi - lo));
      for (let k = run.length ? 1 : 0; k <= count; k++) {
        const t = lo + ((hi - lo) * k) / count;
        run.push([x + dx * t, z + dz * t]);
      }
      if (hi < 1) run = [];
    }
  }
  return traces;
}
