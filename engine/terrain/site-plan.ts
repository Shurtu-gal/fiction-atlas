import type { Point } from '../series/atlas-types.ts';

type Height = (x: number, z: number) => number;
type Site = 'inland' | 'river' | 'coast' | 'island' | 'lake' | 'ridge';

// Estimate the shore's normal from the nearest wet samples. This keeps the
// long axis of the town parallel to its bank, even on a curved coastline.
export function sitePlan(site: Site, height: Height, style: number, phase: number) {
  let angle = phase * 0.63 - 0.97;
  let shore: number | undefined;
  if (site === 'ridge') {
    const dx = height(66, 45) - height(54, 45);
    const dz = height(60, 51) - height(60, 39);
    if (Math.hypot(dx, dz) > 0.1) angle = Math.atan2(dx, -dz);
  } else if (site !== 'inland') {
    const samples: { angle: number; distance: number }[] = [];
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16;
      for (let d = 1; d <= 36; d += 1.4) {
        if (height(60 + Math.sin(a) * d, 45 - Math.cos(a) * d) < -0.02) {
          samples.push({ angle: a, distance: d });
          break;
        }
      }
    }
    samples.sort((a, b) => a.distance - b.distance);
    if (samples.length) {
      const first = samples[0];
      const close = samples.filter(
        (s) => s.distance <= first.distance + 3 && Math.cos(s.angle - first.angle) > 0.35,
      );
      angle = Math.atan2(
        close.reduce((sum, s) => sum + Math.sin(s.angle), 0),
        close.reduce((sum, s) => sum + Math.cos(s.angle), 0),
      );
      shore = first.distance;
    }
  }
  const along =
    site === 'river' || site === 'coast' || site === 'ridge'
      ? 1.12 + style * 0.24
      : site === 'island'
        ? 0.82 + style * 0.27
        : 0.9 + style * 0.23;
  const across = site === 'ridge' ? 0.68 : site === 'island' ? 0.85 : site === 'inland' ? 1.16 : 0.91;
  const offset = shore === undefined ? 0 : Math.max(-9, Math.min(12, 14 - shore));
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const project = (x: number, z: number): Point => [60 + x * cos - z * sin, 45 + x * sin + z * cos];
  const warp = ([u, v]: Point): Point => {
    const bend = (site === 'inland' ? 0.011 : site === 'river' ? 0.0045 : 0.006) * Math.cos(phase);
    const x = u * along + Math.sin(v / 7 + phase) * 1.25 + (style - 0.5) * v * 0.24;
    const z = v * across + offset + Math.sin(u / 11 - phase) * 1.38 + bend * u * u;
    return project(x, z);
  };
  return { angle, shore, project, warp };
}
