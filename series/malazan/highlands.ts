import { MathUtils } from 'three';
import { paperNoise as noise } from '../../engine/terrain/engraving.ts';
import { divide, dunes } from '../../engine/terrain/landforms.ts';
import type { Bedrock } from '../../engine/terrain/chart-art.ts';

const { smoothstep, lerp } = MathUtils;
const thalas = divide(
  [460, 105, 5, 1],
  [470, 102, 6, 9],
  [474, 100, 4, 6],
  [479, 98, 6, 11],
  [484, 99, 4, 5],
  [488, 98, 6, 10.5],
  [494, 101, 4, 7],
  [502, 104, 3, 1.6],
);
const talgai = divide(
  [571, 66, 3, 1],
  [575, 73, 5, 8.8],
  [574, 78, 4, 3.3],
  [580, 83, 6, 7.7],
  [581, 86, 5, 5],
  [576, 90, 5, 3.6],
  [579, 95, 5, 7],
  [578, 102, 4, 1.5],
);
const spur = divide([584, 70, 3, 1], [587, 76, 3.3, 5.1], [584, 79, 3, 4.9], [580, 82, 4, 3.8]);

// Raraku is a broad dry basin. Do not infer a new lake from later events.
// The low, pale floor grades through windblown sand to a scoured western rim.
function pan(x: number, z: number) {
  const drift = noise(x * 0.17 + z * 0.09, z * 0.16 - x * 0.05);
  const fold = noise(x * 0.07 - z * 0.085, z * 0.09 + x * 0.04);
  const r = Math.hypot((x - 507) / 17, (z - 105 + 0.21 * (x - 507) + 3 * fold) / 10.7) + drift * 0.31;
  const bowl = 1 - smoothstep(r + fold * 0.41, 0.12, 0.69);
  const edge = 1 - smoothstep(r, 0.58, 1.21);
  const lip =
    (1 - smoothstep(Math.abs(r - 0.74), 0.03, 0.39)) *
    smoothstep(0.22 + fold + 0.41 * drift - 0.033 * (x - 507), 0.01, 0.51);
  return { bowl, edge, lip, drift };
}
function oxide(x: number, z: number) {
  if (x < 557 || x > 601 || z < 56 || z > 112) return 0;
  const r = Math.hypot((x - 579) / 19, (z - 84) / 26);
  return 1 - smoothstep(r + 0.34 * noise(x * 0.13, z * 0.1), 0.31, 1);
}

// Two shelves above Silver Lake. Incise the scarp in several places and
// leave a clear bench between the high eastern table and the smaller one.
function laederon(x: number, z: number, h: number) {
  const fold = noise(x * 0.21 - z * 0.12, z * 0.17 + x * 0.13);
  const ledge = noise(x * 0.72, z * 0.47) + fold;
  const north = z + 0.14 * (x - 735) - 149 + 1.94 * fold;
  const block = (u: number, v: number) => Math.hypot(u, v) + 0.086 * ledge;
  const east = block((x - 741.1) / 8.4, north / 4.8);
  const west = block((x - 727.4) / 6.7, (north - 0.74) / 3.6);
  const d = Math.min(east, west);
  const face = 1 - smoothstep(d, 0.79, 1.23),
    top = 1 - smoothstep(d, 0.53, 0.74);
  const shelf = 4.4 + 1.18 * fold + 0.59 * ledge + 1.66 * top + 2.25 * (1 - smoothstep(east, 0.69, 1.26));
  return lerp(h, shelf, face);
}

// Both the chart triangles and the finer relief field use this profile.
// Taper all adjustments out before the shoreline and existing river beds.
export function highlands(x: number, z: number, h: number, channel: number) {
  if (h <= 0.1 || z < 55 || z > 164 || x < 450 || x > 759) return h;
  let target = h;
  if (x > 715 && z > 134) target = laederon(x, z, h);
  else if (x < 532 && z > 83 && z < 127) {
    const { bowl, edge, lip, drift } = pan(x, z);
    const skirt =
      1.12 * lip * (1 + 1.22 * drift) + 0.76 * (0.27 + dunes(0.91 * x - 0.67 * z, 0.67 * x + 0.91 * z));
    const basin = lerp(h, lerp(h * 0.72 + skirt, 0.42 + 0.16 * drift, bowl), edge);
    const rock = thalas(x + 1.6 * drift, z + 1.8 * noise(z * 0.34, x * 0.26));
    target = Math.max(basin, rock * (1 + 0.32 * noise(x * 0.59, z * 0.65)));
  } else {
    const red = oxide(x, z);
    if (!red) return h;
    const u = x + 1.8 * noise(x * 0.21, z * 0.13),
      v = z + 2.4 * noise(z * 0.26, x * 0.29);
    const ledge = smoothstep(noise(u * 0.32 + v * 0.15, v * 0.27 - u * 0.09), -0.045, 0.19);
    const ridge = Math.max(talgai(u, v), spur(u, v));
    const skirt = talgai(578 + 0.64 * (u - 578), v);
    target = lerp(
      h,
      0.58 * h + 0.48 + 0.92 * ledge + 0.34 * skirt + ridge * (0.6 + 0.42 * noise(u * 0.56, v * 0.47)),
      red,
    );
  }
  return lerp(h, target, smoothstep(h, 0.1, 0.85) * (1 - smoothstep(channel, 0.02, 0.85)));
}
export const mineral: Bedrock = (x, z) => {
  const iron = oxide(x, z);
  if (iron) {
    const vein = noise(x * 0.34 + z * 0.18, z * 0.47 - x * 0.2);
    const grit = 52 * vein + 48 * noise(x * 0.14, z * 0.11) + 21 * noise(x * 1.3, z * 0.72);
    return { weight: iron * (0.71 + 0.21 * vein), colour: [170 + grit, 96 + grit, 57 + 0.74 * grit] };
  }
  if (x < 482 || x > 532 || z < 83 || z > 127) return;
  const { bowl, edge, lip, drift } = pan(x, z);
  if (!edge) return;
  const s = 33 * drift + 27 * noise(x * 0.28, z * 0.39);
  return {
    weight: 0.77 * edge,
    colour: [209 + s + 24 * bowl - 26 * lip, 154 + s + 57 * bowl - 48 * lip, 80 + s + 83 * bowl - 29 * lip],
  };
};
