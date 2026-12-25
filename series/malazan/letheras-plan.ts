import type { Point } from '../../engine/series/atlas-types.ts';

// Central Letheras, Midnight Tides opening map 2. Measurements are in the
// larger standalone plate, viewed north up. The small shear reconciles the
// two ends of the river with the regional drawing. No metric scale is implied.
export function local([east, south]: Point): Point {
  const x = 0.109 * east;
  return [x, 1.35 + 0.108 * south - 0.067 * x];
}
export const line = (...nodes: Point[]): Point[] => nodes.map(local);

// Generalised centre lines. Widths are exaggerated for legibility at city scale.
export const river = line(
  [-220, 718],
  [-145, 658],
  [-57, 603],
  [28, 666],
  [125, 646],
  [218, 635],
  [295, 620],
  [326, 596],
  [350, 563],
  [361, 540],
  [356, 518],
  [382, 506],
  [410, 505],
  [439, 519],
  [474, 536],
  [515, 537],
  [565, 521],
  [619, 528],
  [667, 543],
  [730, 577],
  [780, 593],
  [832, 598],
  [907, 582],
  [992, 561],
  [1064, 519],
  [1120, 484],
  [1205, 386],
  [1270, 364],
  [1450, 355],
);
export const creeper = line(
  [295, 173],
  [252, 252],
  [412, 232],
  [490, 222],
  [631, 212],
  [765, 210],
  [790, 225],
  [807, 254],
  [805, 287],
  [790, 329],
);
export const main = line([490, 222], [410, 381], [376, 459], [352, 514]);
export const quillas = line([580, 524], [632, 477], [733, 392], [790, 329]);
export const sludge = line([632, 477], [695, 501], [773, 539], [813, 560], [824, 596]);
// An exaggerated dry strip preserves the ambiguity of the drain's outlet
// even with the wider water used on the small screen.
export const drain = line([887, 463], [927, 467], [961, 484], [988, 514], [992, 523]);
export const lake = local([630, 312]);
export const avenue = line([60, 301], [166, 325], [240, 310], [321, 298], [395, 302], [426, 308]);
export const quarry = line([792, 329], [846, 304], [914, 277]);
export const docks = [
  line([459, 517], [488, 522], [515, 522], [536, 515]),
  line([596, 510], [623, 513], [649, 520]),
] as const;
export const yards = line([197, 605], [246, 590], [293, 573]);
export const markets = [local([239, 375]), local([818, 435])] as const;
export const corridors = [
  { points: river, radius: 1.84 },
  { points: creeper, radius: 0.88 },
  { points: main, radius: 0.99 },
  { points: quillas, radius: 0.99 },
  { points: sludge, radius: 0.8 },
  { points: drain, radius: 0.81 },
  { points: line([252, 252], [176, 393], [69, 586]), radius: 0.75 },
  { points: line([176, 393], [262, 423], [376, 459], [410, 477]), radius: 0.75 },
  { points: line([410, 381], [477, 366], [568, 342]), radius: 0.75 },
];

// A sparse grid keeps the distance calculation local even on the subdivided
// terrain mesh. The same wet edge is sampled by the houses, quays and streets.
interface Segment {
  a: Point;
  dx: number;
  dz: number;
  lengthSq: number;
  radius: number;
}
const grid = new Map<number, Segment[]>();
const key = (i: number, j: number) => i + j * 128;
for (const { points, radius } of corridors) {
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1],
      b = points[k],
      dx = b[0] - a[0],
      dz = b[1] - a[1];
    const segment = { a, dx, dz, lengthSq: dx * dx + dz * dz, radius };
    const west = Math.floor((Math.min(a[0], b[0]) - 9) / 8),
      east = Math.floor((Math.max(a[0], b[0]) + 9) / 8);
    const north = Math.floor((Math.min(a[1], b[1]) - 9) / 8),
      south = Math.floor((Math.max(a[1], b[1]) + 9) / 8);
    for (let i = west; i <= east; i++)
      for (let j = north; j <= south; j++) {
        const bucket = key(i, j);
        if (!grid.has(bucket)) grid.set(bucket, []);
        grid.get(bucket)!.push(segment);
      }
  }
}
export function bankDistance(x: number, z: number) {
  const segments = grid.get(key(Math.floor(x / 8), Math.floor(z / 8)));
  let d = Math.min(6, Math.sqrt((x - lake[0]) ** 2 * 0.73 + (z - lake[1]) ** 2) - 2.05);
  if (segments)
    for (const { a, dx, dz, lengthSq, radius } of segments) {
      const u = x - a[0],
        v = z - a[1];
      const t = Math.max(0, Math.min(1, (u * dx + v * dz) / lengthSq));
      d = Math.min(d, Math.sqrt((u - t * dx) ** 2 + (v - t * dz) ** 2) - radius);
    }
  return d;
}

export function wardHeight(x: number, z: number) {
  const distance = bankDistance(x, z);
  if (distance < 0) return distance * 0.58;
  const rise = 1 - Math.exp(-distance * 0.43);
  const contour = 0.13 * Math.sin(x * 0.26 - z * 0.17) + 0.08 * Math.sin(z * 0.57);
  return rise * (1.29 + contour + Math.min(0.55, Math.max(0, (z - 59) * 0.034)));
}
