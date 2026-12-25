import { MathUtils } from 'three';
import { paperNoise as noise } from '../../engine/terrain/engraving.ts';
import { divide } from '../../engine/terrain/landforms.ts';
import { mordorTerrain } from './mordor.ts';
import type { Geology } from '../chart-profile.ts';

const { smoothstep, lerp } = MathUtils;

// The narrow southern valley opens toward the Running River and Long Lake.
// Unequal spurs radiate from a single summit rather than a continuous range.
const arms = [
  divide([0, 0, 5, 13.4], [-3, -4, 4, 7.4], [-9, -7, 2, 1.1]),
  divide([0, 0, 5, 11], [-6, 0, 6, 5.7], [-10, 4, 4, 2.1], [-14, 3, 2, 0.6]),
  divide([0, 0, 5, 12], [-3.5, 2.9, 3.8, 4.2], [-4, 7, 2.4, 1.9], [-8, 10, 2, 0.3]),
  divide([0, 0, 4, 12], [4, 2, 4.1, 6.1], [8, 5.5, 3.3, 2.1], [11, 5, 1.8, 0.3]),
  divide([0, 0, 5, 13], [4, -3, 4.6, 7.8], [11, -2, 4, 2.2], [14, -4, 2, 0.5]),
  divide([0, 0, 4.8, 11], [1, -6, 3.4, 4.2], [5, -10, 2, 0.4]),
];
function lonelyMountain(x: number, z: number, base: number) {
  const d = Math.hypot(x, z);
  if (d >= 19) return base;
  const warp = smoothstep(d, 0, 4);
  const u = x + warp * 1.28 * noise(x * 0.64, z * 0.46),
    v = z + warp * 1.5 * noise(z * 0.71, x * 0.35);
  const foot = 3.7 * (1 - smoothstep(Math.hypot(u * 0.88, v) + 2 * noise(u * 0.27, v * 0.15), 1, 13));
  let height = 0;
  for (const arm of arms) height = Math.max(height, arm(u, v));
  const scree = 0.86 * noise(1.4 * u, 0.9 * v) + 1.62 * noise(0.44 * v, 0.49 * u);
  return lerp(foot + height * (0.76 + 0.14 * scree), base, smoothstep(d, 8, 19));
}

// Broken teeth above Hollin and Moria. A lower transverse saddle above
// Rivendell separates these from the northern massif and the upper Bruinen.
const southernCrown = divide(
  [491, 170, 8, 6],
  [488, 181, 10, 12.5],
  [476, 197, 6, 7],
  [473, 205, 9.5, 14],
  [475, 210, 6, 8],
  [472, 219, 8, 13],
  [464, 230, 7, 7],
  [459, 240, 10, 10],
  [446, 254, 6, 3],
);
const northernCrown = divide(
  [502, 101, 7, 6],
  [507, 116, 11, 11],
  [506, 122, 6, 5],
  [504, 134, 9, 12.2],
  [500, 145, 7, 4],
);
const saddle = divide(
  [472, 160, 5, 0],
  [487, 154, 6, 1],
  [498, 154, 5.1, 1],
  [509, 159, 5.3, 0.64],
  [523, 158, 4, 0],
);

export const westlandsTerrain: Geology = (base, places) => {
  const old = mordorTerrain(base, places);
  const summit = places.find((p) => p.id === 'erebor')?.at;
  const spine = places.some((p) => p.id === 'misty-mountains');
  const relief = (x: number, z: number) => {
    const h = old.relief(x, z);
    if (summit && Math.abs(x - summit[0]) < 19 && Math.abs(z - summit[1]) < 19)
      return lonelyMountain(x - summit[0], z - summit[1], h);
    if (!spine || x < 422 || x > 534 || z < 83 || z > 275) return h;
    const drift = noise(x * 0.15, z * 0.11),
      u = x + 3.6 * drift + 0.54 * noise(z, x);
    const v = z + 3.2 * noise(z * 0.26, x * 0.16);
    const ridge = Math.max(northernCrown(u, v), southernCrown(u, v));
    const ice = 1 + 0.22 * noise(x * 0.4, v * 0.61) + 0.27 * noise(x * 0.14, z * 0.26);
    return Math.max(h, ridge * ice + 0.21 * h * smoothstep(ridge, 0, 6)) * (1 - 0.79 * saddle(x, v));
  };
  const confinement = (x: number, z: number) =>
    summit ? 0.75 * (1 - smoothstep(Math.hypot(x - summit[0], z - summit[1]), 2.8, 10)) : 0;
  return { ...old, relief, confinement };
};
