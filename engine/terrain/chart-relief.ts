import type { Point } from '../series/atlas-types.ts';
import { waterBounds, waterLineDistance } from './water.ts';
import { fleck, paperNoise } from './engraving.ts';

export interface Crest {
  points: Point[];
  width: number;
  height: number;
}

// Walk by distance along the divide, independent of the spacing of the
// traced controls. A mid-slope fork and a lower distal spur create alternating
// interfluves. The floor of each mapped river is still cut by the water field.
function foothills({ points, width, height }: Crest): Crest[] {
  const ribs: Crest[] = [];
  if (width < 5 || height < 3.6) return ribs;
  const [a, b] = points[0];
  let seed = Math.round(a * 617 + b * 193);
  const roll = () => fleck(seed++, 317);
  let remaining = width * (0.4 + 0.5 * roll());
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      dx = points[i][0] - x,
      dz = points[i][1] - z;
    const length = Math.hypot(dx, dz);
    if (!length) continue;
    const u = dx / length,
      v = dz / length;
    while (remaining < length) {
      const bend = roll() - 0.5;
      for (const side of [-1, 1]) {
        const reach = width * (1.35 + 1.37 * roll()),
          spread = width * (0.24 + 0.24 * roll());
        const slope = height * (0.32 + 0.24 * roll());
        const offset = remaining + width * (roll() - 0.5) * 0.6;
        const at = (t: number, turn: number): Point => {
          const run = offset + reach * (bend * t + turn),
            rise = side * reach * t;
          return [x + u * run - v * rise, z + v * run + u * rise];
        };
        const foot = at(0.59, 0.18 * roll() - 0.09),
          elbow = at(0.32, 0.22 * roll() - 0.11);
        ribs.push({ points: [at(0.14, 0), elbow, foot], width: spread, height: slope });
        ribs.push({
          points: [foot, at(0.81, 0.24 * roll() - 0.12), at(1, 0.43 * roll() - 0.215)],
          width: spread * 0.81,
          height: slope * (0.43 + 0.28 * roll()),
        });
      }
      remaining += width * (0.83 + roll() * 0.98);
    }
    remaining -= length;
  }
  return ribs;
}

// A ridge is an authored watershed. Distort its spine by less than a third
// of its breadth, then split the slopes into tributary ridges. Always use
// chart coordinates so a zoomed patch samples the same folds as the paper.
export function chartRelief(controls: readonly Crest[]) {
  const ridges = [...controls, ...controls.flatMap(foothills)].map((crest) => {
    const b = waterBounds(crest.points),
      margin = crest.width * 3.3;
    return {
      ...crest,
      left: b.left - margin,
      right: b.right + margin,
      top: b.top - margin,
      bottom: b.bottom + margin,
    };
  });
  // Most of an atlas is open ground. Keep the same candidate order in each bin.
  const margin = 5,
    stride = 32 + margin * 2,
    rows = 19 + margin * 2;
  const bins = Array.from({ length: stride * rows }, () => [] as typeof ridges);
  for (const r of ridges) {
    for (let j = Math.max(0, (r.top >> 5) + margin); j <= Math.min(rows - 1, (r.bottom >> 5) + margin); j++)
      for (
        let i = Math.max(0, (r.left >> 5) + margin);
        i <= Math.min(stride - 1, (r.right >> 5) + margin);
        i++
      )
        bins[i + j * stride].push(r);
  }
  return (x: number, z: number) => {
    let influence = 0,
      warpX = 0,
      warpZ = 0,
      near = false;
    const col = (x >> 5) + margin,
      row = (z >> 5) + margin;
    const local = col >= 0 && col < stride && row >= 0 && row < rows ? bins[col + row * stride] : ridges;
    for (const r of local) {
      if (x < r.left || x > r.right || z < r.top || z > r.bottom) continue;
      if (!near) {
        near = true;
        warpX =
          0.4 * paperNoise(x / 21, z / 21) +
          0.19 * paperNoise(x / 7, z / 8) +
          0.095 * paperNoise(x / 3 + 19, z / 3);
        warpZ =
          0.4 * paperNoise(x / 22 + 45, z / 22) +
          0.19 * paperNoise(x / 8 + 29, z / 8) +
          0.095 * paperNoise(x / 3, z / 3 + 9);
      }
      const d = waterLineDistance(r.points, x + warpX * r.width, z + warpZ * r.width) / r.width;
      if (d >= 3) continue;
      // Narrow arête over a broad foot. The skirt dies away before the
      // next valley, including where the ends of two spines meet.
      const mass = r.height * (0.4 * Math.exp(-2.5 * d) + 0.6 * Math.exp(-d * d * 0.72));
      influence = Math.max(influence, mass);
    }
    if (influence < 0.003) return 0;
    const a = x + 0.53 * z + warpX * 12,
      b = z - 0.53 * x + warpZ * 12;
    const shoulder = paperNoise(a / 20, b / 22);
    const cleft = Math.abs(paperNoise(b / 10 + shoulder * 0.77, a / 8 + shoulder));
    const ledge = Math.abs(paperNoise((0.6 * a + 0.8 * b) / 4 + cleft, (0.6 * b - 0.8 * a) / 5));
    const spurs = paperNoise((a - b * 0.5) / 12, (b + a * 0.5) / 15);
    // Large folds lift groups of summits together. Break the repeated
    // light-facing sides of neighbouring divides into shorter, uneven facets.
    const fold = paperNoise(x / 37 - warpZ, z / 33 + warpX);
    const talus = Math.abs(
      paperNoise((a * 0.52 + b * 0.86) / 6 + 2 * shoulder, (b * 0.52 - a * 0.86) / 4 + fold),
    );
    const corrie = Math.max(0, 0.16 - cleft) * talus;
    return (
      influence *
      Math.max(
        0.32,
        1.17 +
          0.49 * shoulder +
          0.22 * spurs -
          0.76 * cleft -
          0.46 * ledge +
          0.57 * fold -
          0.37 * talus +
          2.4 * corrie,
      )
    );
  };
}
