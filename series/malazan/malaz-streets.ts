import type { Point } from '../../engine/series/atlas-types.ts';

// Local controls for the two banks and the eastern wharves, plate 6.3.
// Keep the lettering, paving, building setbacks and path heights together.
export const northWalk: Point[] = [
  [61.5, 49.4],
  [64.6, 48.6],
  [70.6, 44.7],
  [78.3, 40.8],
  [82, 40.3],
];
export const southWalk: Point[] = [
  [60.8, 58.5],
  [67.5, 60.1],
  [74, 60.2],
  [79, 58.65],
];
export const rampartWay: Point[] = [
  [79, 33],
  [80, 30.3],
  [78.6, 28.8],
  [84.5, 26.1],
  [85, 23],
];
export const spans = [
  [60, 50.75, 57.45],
  [75.9, 35.65, 42.6],
  [77.1, 50.3, 57.8],
] as const;
export const walks: Point[][] = [
  [[60, 49.6], ...northWalk],
  [[60, 58.6], ...southWalk],
  [[75.9, 34.5], ...rampartWay],
  [
    [75.9, 43.7],
    [76.4, 41.8],
  ],
  [
    [77.1, 49.15],
    [79.6, 48],
    [80.1, 44],
    [78.3, 40.8],
  ],
];
