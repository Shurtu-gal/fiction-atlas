import { MathUtils } from 'three';
import { paperNoise as noise } from '../../engine/terrain/engraving.ts';
import { waterPolygonSampler } from '../../engine/terrain/water.ts';

const { smoothstep } = MathUtils;
// Illustrative tree line on the Known World sheet. Follow the low ground
// east of the Milkwater, with fingers extending out of the snowfields and
// a break on the river. The small wood in Brandon's Gift stands apart.
const forest = waterPolygonSampler(
  [
    [
      [169, 79],
      [171, 74],
      [174, 71],
      [173, 67],
      [170, 66],
      [165, 72],
      [161, 70],
      [166, 64],
      [163, 61],
      [156, 62],
      [155, 59],
      [163, 56],
      [160, 53],
      [155, 52],
      [157, 47],
      [151, 44],
      [155, 41],
      [159, 42],
      [165, 48],
      [168, 48],
      [165, 41],
      [159, 37],
      [159, 33],
      [164, 36],
      [164, 32],
      [167, 32],
      [170, 36],
      [171, 43],
      [175, 44],
      [174, 38],
      [177, 35],
      [175, 32],
      [179, 31],
      [182, 35],
      [187, 33],
      [191, 29],
      [193, 34],
      [188, 40],
      [188, 44],
      [184, 46],
      [189, 48],
      [193, 43],
      [194, 49],
      [191, 54],
      [194, 59],
      [199, 56],
      [202, 53],
      [206, 46],
      [209, 46],
      [210, 51],
      [206, 57],
      [205, 62],
      [210, 65],
      [211, 70],
      [207, 74],
      [202, 74],
      [205, 79],
      [200, 81],
      [190, 79],
      [187, 77],
      [184, 80],
      [177, 78],
      [173, 80],
    ],
  ],
  5,
);
const gift = waterPolygonSampler(
  [
    [
      [168, 87],
      [172, 84],
      [177, 83],
      [180, 86],
      [176, 88],
      [175, 93],
      [172, 90],
      [169, 91],
    ],
  ],
  4,
);

// Undefined leaves the ordinary biome map in charge. Zero is a deliberate
// clearing. Preserve the cleared strip even where wind breaks up the edge.
export function hauntedForest(x: number, z: number) {
  if (x < 146 || x > 215 || z < 20 || z > 97) return;
  const wind = noise(x * 0.39, z * 0.27),
    clumps = noise(x * 1.21, z * 0.89);
  const u = x + 3.9 * wind + 1.34 * clumps,
    v = z + 3.7 * noise(z * 0.26, x * 0.42) + 1.12 * noise(z, x * 1.63);
  const edge = z < 81 ? forest(u, v) : gift(u, v);
  const line = z < 81 ? 80 + (x - 180) * 0.018 - z : z - 80;
  const bank = smoothstep(line + wind * 1.12 + clumps * 0.55, 0.67, 1.57);
  const thickets = 0.87 + 0.29 * noise(x * 0.17, z * 0.23) + 0.29 * clumps + 0.14 * wind;
  const breakUp = smoothstep(edge + 1.18 * noise(z * 2.1, x * 2.4), -1.09, 1.36);
  return bank * breakUp * Math.min(1, thickets);
}
