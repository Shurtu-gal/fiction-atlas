import { MathUtils } from 'three';
import { paperNoise as noise } from '../../engine/terrain/engraving.ts';
import { divide, dunes } from '../../engine/terrain/landforms.ts';
import type { Bedrock } from '../../engine/terrain/chart-art.ts';
import type { Geology } from '../chart-profile.ts';
import { hauntedForest } from './haunted-forest.ts';

const { smoothstep, lerp } = MathUtils;

// Physical terrain in the Known World sheet. The three transverse saddles
// are illustrative. No later-volume place or journey is needed to draw them.
const bones = [
  divide(
    [707, 239, 6, 2],
    [718, 236, 10, 11],
    [729, 244, 9, 16],
    [726, 259, 8, 7],
    [733, 273, 12, 14],
    [727, 298, 9, 6],
    [734, 321, 13, 17],
    [729, 341, 9, 8],
    [718, 356, 8, 5],
  ),
  divide(
    [714, 350, 8, 6],
    [716, 366, 12, 16],
    [725, 379, 9, 10],
    [729, 390, 12, 14.1],
    [721, 414, 12, 9],
    [725, 434, 10, 15],
    [719, 459, 9, 4],
  ),
  divide([743, 271, 6, 3], [751, 285, 10, 10], [753, 303, 8, 4], [761, 324, 10, 12], [765, 342, 6, 3]),
  divide(
    [692, 338, 4, 0.5],
    [708, 329, 8, 5],
    [717, 326, 6, 4],
    [734, 321, 10, 13],
    [743, 332, 8, 7],
    [760, 338, 5, 0.5],
  ),
  divide(
    [691, 388, 5, 1],
    [704, 390, 10, 3],
    [710, 385, 7, 7],
    [726, 379, 8, 10],
    [744, 391, 9, 4],
    [758, 389, 6, 1],
  ),
  divide([704, 418, 5, 0.4], [713, 403, 7, 6], [726, 400, 8, 11], [743, 406, 6, 5], [752, 418, 4, 0.5]),
  divide([693, 456, 4, 0.6], [709, 442, 7, 5], [724, 437, 8, 10], [738, 430, 7, 7], [751, 432, 5, 1]),
];
const passages = [
  divide([698, 290, 6, 0], [714, 287, 5, 0.58], [728, 293, 5, 1], [746, 288, 6, 0.55], [765, 287, 5, 0]),
  divide([690, 354, 4, 0], [706, 353, 6, 0.68], [720, 348, 5, 1], [738, 355, 5, 0.49], [757, 350, 6, 0]),
  divide([697, 407, 5, 0], [715, 414, 7, 0.7], [723, 420, 6, 1], [739, 415, 6, 0.6], [754, 427, 4, 0]),
];
const fangs = [
  divide([132, 22, 4, 1], [139, 31, 6, 10], [136, 40, 6, 7], [142, 49, 4, 2]),
  divide([150, 17, 6, 4], [145, 26, 7, 13], [146, 40, 7, 7], [153, 51, 9, 14], [155, 63, 5, 2]),
  divide([131, 48, 4, 1], [135, 55, 7, 10], [135, 61, 6, 7], [142, 68, 5, 2]),
  divide([154, 31, 5, 1], [161, 37, 6, 8], [164, 48, 5, 4], [176, 55, 4, 0.6]),
];
function divideHeight(x: number, z: number, h: number, chain: typeof bones, gaps: typeof passages = []) {
  const fold = noise(x * 0.12, z * 0.09),
    cut = noise(x * 0.34, z * 0.25);
  const u = x + 4.5 * fold + 1.8 * cut,
    v = z + 3.2 * noise(z * 0.16, x * 0.12) + noise(z, x * 0.7);
  let crown = 0,
    pass = 0;
  for (const ridge of chain) crown = Math.max(crown, ridge(u, v));
  for (const gap of gaps) pass = Math.max(pass, gap(x, v));
  const peak = crown * (1 + 0.33 * cut + 0.33 * noise(z * 0.51, x * 0.62));
  return (Math.max(h, peak) + 0.17 * Math.min(h, peak)) * (1 - 0.8 * pass);
}

// Several fans emerge from the western foot of the Bones. The wind has
// cut the higher clay into shelves and deposited sand on the lower floor.
function waste(x: number, z: number) {
  if (x < 608 || x > 723 || z < 363 || z > 473) return 0;
  const width = Math.hypot((x - 665) / 52, (z - 418 + (x - 665) * 0.11) / 46);
  return 1 - smoothstep(width + noise(x * 0.08, z * 0.057) * 0.28, 0.52, 1);
}
function clay(x: number, z: number) {
  const fan = noise(x * 0.039 - z * 0.057, x * 0.064 + z * 0.05);
  const drift = noise(x * 0.072 + z * 0.045 + fan, z * 0.081 - x * 0.026 + 0.64 * fan);
  const ribs = noise(x * 0.064 + z * 0.041 + drift, z * 0.19 - x * 0.071 + 0.48 * drift + fan);
  const beds = noise(x * 0.13 + z * 0.07 + drift, z * 0.08 - x * 0.048 + 0.52 * fan) - ribs * 0.4;
  const terrace = smoothstep(beds + 0.6 * drift, 0.01, 0.21) + 0.64 * smoothstep(beds, 0.18, 0.31);
  const wash = 1 - smoothstep(Math.abs(ribs + 0.25 * drift), 0.012, 0.094);
  return { drift, terrace, wash };
}

// Broken volcanic arc on the surviving headlands and islands only.
// Do not reinstate the lost peninsula or extend the land across channels.
function remnants(x: number, z: number) {
  if (x < 412 || x > 500 || z < 395 || z > 514) return 0;
  return (
    1 - smoothstep(Math.hypot((x - 456) / 39, (z - 455) / 54) + 0.18 * noise(x * 0.09, z * 0.14), 0.45, 1)
  );
}
function caldera(x: number, z: number) {
  const r =
    Math.hypot((x - 454) * 0.91, z - 451) + 3.8 * noise(x * 0.13, z * 0.17) + noise(x * 0.63, z * 0.72);
  const rim = 1 - smoothstep(Math.abs(r - 18), 0, 7);
  const cinders = noise(x * 0.23, z * 0.32) + 0.52 * noise(x * 0.62, z * 0.75);
  return { rim, cinders };
}
const bedrock: Bedrock = (x, z) => {
  const basalt = remnants(x, z);
  if (basalt) {
    const { rim, cinders } = caldera(x, z);
    const rock = 79 + 58 * cinders + 25 * rim;
    return { weight: 0.94 * basalt, colour: [rock + 22 + 15 * rim, rock, rock - 4] };
  }
  const red = waste(x, z);
  if (!red) return;
  const { drift, terrace, wash } = clay(x, z);
  const s = 48 * drift - 22 * wash - 18 * terrace;
  return { weight: 0.62 * red, colour: [204 + s, 124 + s, 73 + s * 0.68] };
};
export const iceAndFireTerrain: Geology = (base) => {
  const relief = (x: number, z: number) => {
    let h = base(x, z);
    if (x > 118 && x < 185 && z > 7 && z < 76) return divideHeight(x, z, h, fangs);
    if (x > 676 && x < 784 && z > 220 && z < 474) h = divideHeight(x, z, h, bones, passages);
    const red = waste(x, z);
    if (red) {
      const { drift, terrace, wash } = clay(x, z);
      const floor =
        0.38 + 0.66 * terrace + 0.33 * dunes(x * 0.82 - z * 0.35, z * 0.82 + x * 0.35) + 0.42 * drift;
      return h + red * (1 - smoothstep(h, 1, 5)) * (floor * (1 - 0.85 * wash));
    }
    const basalt = remnants(x, z);
    if (!basalt) return h;
    const { rim, cinders } = caldera(x, z);
    return lerp(h, h * 0.46 + (0.84 + 4.7 * rim) * (1 + 0.85 * cinders), basalt);
  };
  const confinement = (x: number, z: number) =>
    x < 200 ? 0.64 * (1 - smoothstep(Math.hypot(x - 150, z - 40), 15, 32)) : 0.92 * remnants(x, z);
  return { relief, bedrock, confinement, winterStand: hauntedForest };
};
