import { MathUtils } from 'three';
import { paperNoise } from './engraving.ts';

const { smoothstep, lerp } = MathUtils;
type Station = readonly [east: number, south: number, radius: number, height: number];

// Interpolate a divide through unequal summits, saddles and toes. Cap each
// segment at both ends so the influence falls to zero outside the last spur.
export function divide(...stations: [Station, Station, ...Station[]]) {
  const legs = stations.slice(1).map(([x, z, r, h], i) => {
    const [a, b, width, rise] = stations[i],
      dx = x - a,
      dz = z - b;
    const span = Math.max(width, r),
      d = dx * dx + dz * dz;
    if (!d || width <= 0 || r <= 0) throw Error('Invalid ridge stations');
    return {
      a,
      b,
      width,
      rise,
      dx,
      dz,
      r,
      h,
      d,
      west: Math.min(a, x) - span,
      east: Math.max(a, x) + span,
      north: Math.min(b, z) - span,
      south: Math.max(b, z) + span,
    };
  });
  return (x: number, z: number) => {
    let h = 0;
    for (const leg of legs) {
      if (x < leg.west || x > leg.east || z < leg.north || z > leg.south) continue;
      const { a, b, dx, dz, r, h: peak, rise, width, d } = leg;
      const u = x - a,
        v = z - b,
        t = Math.max(0, Math.min(1, (u * dx + v * dz) / d));
      const side = Math.hypot(u - dx * t, v - dz * t) / lerp(width, r, t);
      if (side >= 1) continue;
      // The foot is tangent to the plain. Retain the angular break at the crest.
      h = Math.max(h, lerp(rise, peak, t) * (1 - side) ** 2 * (1 + 0.66 * side));
    }
    return h;
  };
}

// Offset one train of slip faces by a second wind field. Each dune has
// a long windward foot and a narrow lee. Bedrock breaks the crests apart.
export function dunes(u: number, v: number) {
  const broad = paperNoise(u * 0.052, v * 0.039);
  const gust = paperNoise(u * 0.15 + broad, v * 0.068);
  const reach =
    smoothstep(0.56 + broad + 0.47 * gust, 0.14, 0.67) * (0.75 + 0.64 * paperNoise(u * 0.13, v * 0.12));
  const crest = (along: number, across: number) => {
    const phase = along + 0.87 * paperNoise(across, along * 0.38);
    const q = phase - Math.floor(phase);
    return smoothstep(q, 0.01, 0.67) * (1 - smoothstep(q, 0.67, 1));
  };
  const drift = u * 0.214 + 1.81 * broad + 0.72 * gust;
  return reach * (crest(drift, v * 0.117) + 0.34 * crest(1.89 * drift + gust + 0.26, v * 0.19) - 0.26);
}
