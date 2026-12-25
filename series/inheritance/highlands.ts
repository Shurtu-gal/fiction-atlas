import { MathUtils } from 'three';
import { paperNoise as noise } from '../../engine/terrain/engraving.ts';
import { divide, dunes } from '../../engine/terrain/landforms.ts';
import type { Bedrock } from '../../engine/terrain/chart-art.ts';
import type { Geology } from '../chart-profile.ts';

const { smoothstep, lerp } = MathUtils;

// Four fins of the same exposed rock. The ridges join at the foot but
// their different pitches leave air between the tips when seen obliquely.
const fins = [
  divide([-8.8, -1, 2, 0.8], [-6.1, -2.7, 2.9, 6.3], [-5.3, -2, 3, 7.2], [-4.8, 1.2, 2, 3.2]),
  divide([-2, -4, 1.6, 2], [-2.5, -0.5, 3.6, 9.2], [-1.7, 0.4, 3.4, 11.4], [-3.3, 3.7, 2.8, 1]),
  divide([1.5, -3, 1.4, 1], [1.4, -1.7, 2.3, 5.7], [2.2, 1.1, 2.6, 4.2], [1.6, 2.9, 2.2, 1.7]),
  divide([4.6, -2, 1.3, 1], [5.1, 0.7, 3.5, 7.9], [6.4, 2, 3.2, 5.1], [8, 3.2, 2.5, 0.7]),
];
function helgrind(x: number, z: number, h: number) {
  const u = x + 1.08 * noise(x * 0.96, z * 0.49),
    v = z + 1.04 * noise(z * 0.52, x * 0.53);
  const r = Math.hypot(0.65 * u, v - u * 0.23);
  const talus = (1 - smoothstep(r, 2.1, 11)) * (4.8 + 3.4 * noise(u * 0.39, v * 0.48));
  let spire = 0;
  for (const fin of fins) spire = Math.max(spire, fin(u, v));
  return lerp(talus + spire * (0.89 + 0.29 * noise(x * 1.6, z * 1.2)), h, smoothstep(r, 6, 12));
}

// Look down into the hollow crown. Its northern breach is aligned with
// the mapped Az Ragni, leaving the pool, river and interior floor low.
function farthenDur(x: number, z: number, h: number) {
  const a = Math.atan2(z, x),
    r = Math.hypot(x * 0.92, z);
  const coarse = noise(x * 0.14, z * 0.11),
    tooth = noise(z * 0.58, x * 0.47);
  const wall = r - 15.3 - 2.7 * coarse - 1.3 * Math.cos(3 * a) - 0.73 * Math.sin(8 * a) - 0.63 * tooth;
  const breach = smoothstep(-z, 5, 10) * (1 - smoothstep(Math.abs(x + 0.6), 0.6, 4.7));
  const cliff = smoothstep(wall, -6.3, -0.4) * (1 - smoothstep(wall, 0, 15 + 6 * coarse));
  const summit = 12.3 + 4.2 * coarse + 2 * tooth + 1.8 * Math.cos(3 * a) - 4.1 * smoothstep(z, 0.5, 15);
  const rim = cliff * summit * (1 - 0.86 * breach);
  const inner = 0.65 + 0.45 * coarse;
  return lerp(inner + rim, Math.max(h, rim), smoothstep(wall, -1, 8));
}

// A set of high, broken horns above the shelf along the northern Beors.
// The existing ridges carry on underneath, including the valleys between groups.
const horns = [
  divide([656, 426, 9, 4], [668, 400, 12, 16], [680, 412, 8, 6], [691, 401, 10, 13], [707, 420, 9, 4]),
  divide(
    [715, 426, 7, 4],
    [729, 401, 10, 16],
    [739, 421, 9, 6],
    [751, 411, 14, 18],
    [760, 425, 9, 9],
    [773, 421, 8, 4],
  ),
  divide([747, 473, 8, 4], [755, 452, 12, 13], [765, 433, 11, 15], [778, 453, 7, 4]),
  divide([782, 444, 7, 3], [797, 396, 13, 15], [814, 421, 8, 4]),
];
function beors(x: number, z: number, h: number) {
  const u = x + 4 * noise(x * 0.19, z * 0.18),
    v = z + 5 * noise(x * 0.082, z * 0.133);
  let crown = 0;
  for (const peak of horns) crown = Math.max(crown, peak(u, v));
  return Math.max(h, crown * (1 + 0.4 * noise(u * 0.3, v * 0.45)) + 0.23 * h * smoothstep(crown, 0, 7));
}

export const alagaesiaTerrain: Geology = (base, places) => {
  const spires = places.find((p) => p.id === 'helgrind')?.at;
  const hollow = places.find((p) => p.id === 'farthen-dur')?.at;
  const desert = places.find((p) => p.id === 'hadarac')?.at;
  const range = places.some((p) => p.id === 'beor-mountains');
  const relief = (x: number, z: number) => {
    const h = base(x, z);
    if (spires && Math.abs(x - spires[0]) < 20 && Math.abs(z - spires[1]) < 18)
      return helgrind(x - spires[0], z - spires[1], h);
    if (hollow && Math.abs(x - hollow[0]) < 44 && Math.abs(z - hollow[1]) < 44)
      return farthenDur(x - hollow[0], z - hollow[1], h);
    if (range && x > 638 && x < 832 && z > 377 && z < 490) return beors(x, z, h);
    if (desert && Math.abs(x - desert[0]) < 145 && Math.abs(z - desert[1]) < 80) {
      const u = x - desert[0],
        v = z - desert[1];
      const dry = 1 - smoothstep(Math.hypot(u / 145, v / 80), 0.56, 1);
      return (
        h + 0.41 * dry * (1 - smoothstep(h, 0, 2)) * (0.28 + dunes(0.47 * u + 0.76 * v, 0.76 * u - 0.47 * v))
      );
    }
    return h;
  };
  const bedrock: Bedrock | undefined = spires
    ? (east, south) => {
        const x = east - spires[0],
          z = south - spires[1];
        if (Math.abs(x) > 18 || Math.abs(z) > 15) return;
        const vein = noise(x * 1.5, z * 0.47);
        const weight = 1 - smoothstep(Math.hypot(0.63 * x, z - 0.23 * x) + vein, 3.5, 10.5);
        if (!weight) return;
        const stone = 88 + 51 * vein + 45 * noise(x * 0.28, z * 0.16);
        return { weight, colour: [stone + 5, stone, stone + 7] };
      }
    : undefined;
  const confinement = hollow
    ? (x: number, z: number) => 1 - smoothstep(Math.hypot(x - hollow[0], z - hollow[1]), 17, 30)
    : undefined;
  return { relief, bedrock, confinement };
};
