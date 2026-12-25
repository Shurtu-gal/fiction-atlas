import type { Point } from '../../engine/series/atlas-types.ts';

// Shared control lines for the campaign ink, relief and lettering. The
// Maiten leaves the city sheet southwest, the Catlin meets the coast below
// Capustan. The bends between the plate landmarks are schematic.
export const maitenLocal: readonly Point[] = [
  [18.8, 62],
  [17.5, 65],
  [15, 68],
  [7, 72],
  [-5, 74],
  [-20, 78],
  [-32, 79],
  [-45, 81],
  [-56, 85],
  [-70, 96],
  [-83, 104],
  [-94, 117],
  [-112, 129],
];
export const cityScale = 0.103;
export const cityWharf: Point = [52, 32];
function chart([x, z]: Point): Point {
  return [708 + (x - cityWharf[0]) * cityScale, 232 + (z - cityWharf[1]) * cityScale];
}
// Ease the two schematic elbows below the bridge. The straight reach
// through the bridge and the outflow into the countryside stay fixed.
const urbanMaiten: readonly Point[] = [
  [21.5, 31],
  [22.5, 43],
  [20.2, 49.9],
  [19.76, 51.4],
  [19.68, 52.45],
  [19.91, 57.8],
  [19.87, 59.05],
  [19.6, 60],
];
export const maiten: readonly Point[] = [...urbanMaiten, ...maitenLocal].map(chart);
export const catlin: readonly Point[] = [
  [723, 235.5],
  [723.4, 234.9],
  [724, 233.7],
  [726.3, 232.9],
  [728.3, 230.75],
  [729.8, 230.82],
  [732.7, 232.65],
  [735.5, 233.1],
  [737, 234.15],
  [740, 236.17],
  [741.5, 236.63],
  [744, 236.45],
  [746, 236],
];
export const catlinHead: readonly Point[] = [
  [727, 225],
  [726.7, 227.1],
  [727.3, 229.4],
  [728.3, 230.75],
];
// Lake to south road. The inner bends between the wharves and the Marsh
// District are schematic. Start in open water to avoid a lip at the shore.
export const fossLocal: readonly Point[] = [
  [46.7, 27],
  [46.7, 33.6],
  [45.4, 37],
  [45.3, 39.8],
  [46, 42],
  [46, 47],
  [45.65, 49.7],
  [46, 52],
  [46, 55.4],
  [46, 61.7],
  [46, 69],
  [46, 73],
  [46, 75],
  [44.8, 78],
  [43.6, 79.8],
  [41.6, 81.5],
  [39.8, 84],
  [39, 86.6],
  [38.85, 90],
  [38.6, 94],
];
export const tenderAxis: readonly Point[] = [
  [97.4, 8],
  [103, 5.8],
  [108.6, 3.6],
];
