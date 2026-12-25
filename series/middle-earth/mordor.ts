import { MathUtils } from 'three';
import { paperNoise } from '../../engine/terrain/engraving.ts';
import { waterPolygonSampler } from '../../engine/terrain/water.ts';
import type { Bedrock } from '../../engine/terrain/chart-art.ts';
import type { Geography, Point } from '../../engine/series/atlas-types.ts';
import type { Elevation } from '../../engine/series/scene.ts';

const { smoothstep, lerp } = MathUtils;
// An illustrative geological province bounded by the inner faces of
// Ephel Dúath and Ered Lithui. Keep the pass and the farms of Nurn clear.
const ashEdge = waterPolygonSampler(
  [
    [
      [668, 381],
      [689, 386],
      [715, 379],
      [759, 380],
      [792, 378],
      [828, 384],
      [810, 402],
      [784, 418],
      [767, 427],
      [745, 440],
      [719, 450],
      [687, 444],
      [676, 431],
      [666, 406],
    ],
  ],
  16,
);

function ashCover(x: number, z: number) {
  if (x < 648 || x > 848 || z < 358 || z > 470) return 0;
  const d = ashEdge(x, z);
  if (Math.abs(d) >= 15) return Number(d > 0);
  return smoothstep(d + paperNoise(x * 0.07, z * 0.11) * 6 + paperNoise(x * 0.24, z * 0.28) * 2, -11, 9);
}

// Radial gullies cut across an older, broader foot. Perturb the radius
// less at the summit, leaving a broken ring high above the crater floor.
function cone(x: number, z: number, [east, south]: Point) {
  const dx = x - east,
    dz = z - south;
  const radius = Math.hypot(dx, dz * 1.08);
  const a = Math.atan2(dz, dx),
    warp = paperNoise(x * 0.37, z * 0.31);
  const rim = 2.03 + 0.23 * Math.sin(a * 3) + 0.19 * Math.cos(5 * a + 0.2) + 0.37 * warp;
  const r = radius - rim;
  const fluting = Math.abs(Math.sin(7 * a + 0.29 * radius + 1.9 * warp + 0.53 * Math.cos(3 * a)));
  const cleft = 1 - smoothstep(fluting, 0.04, 0.55);
  const sheet = paperNoise(x * 0.23 + warp, z * 0.29);
  const face = 1 - smoothstep(r, 0, 15 + 2.2 * Math.sin(a * 3) + 3 * sheet);
  const crown = 1 - smoothstep(r, -1.57, -0.08);
  const notch = smoothstep(Math.cos(a - 0.63), 0.81, 0.997);
  const height =
    face *
      (3.4 +
        10.6 * Math.exp(-0.235 * Math.max(0, r)) +
        1.4 * sheet -
        1.8 * cleft * smoothstep(r, -1, 3) -
        2.6 * notch * (1 - smoothstep(r, 0, 4))) -
    6.4 * crown;
  return { height, face, crown, cleft, r };
}

// Broad rafts of old basalt broken by clinker ridges and lighter ash.
// No eruption, fires, army positions or other chapter-dependent signals.
function lavaField(x: number, z: number, [east, south]: Point) {
  const warp = paperNoise(x * 0.071 + 2.4, z * 0.081);
  const fan = paperNoise(0.12 * x + 0.068 * z + warp, 0.225 * z - 0.068 * x + 1.67 * warp);
  const crease = paperNoise(0.42 * x - 0.14 * z + fan, 0.23 * z + 0.14 * x + warp);
  const seam = 1 - smoothstep(Math.abs(fan + crease * 0.24), 0.0, 0.134);
  // Fingers of basalt drain away from the cone and braid down the
  // south-eastern slope. Interrupt their margins with broken clinker.
  const dx = x - east,
    dz = z - south;
  const course = Math.atan2(dz, dx) * 4.5 + 0.027 * dx + 0.53 * warp;
  const drift = paperNoise(0.052 * dx + warp, course + fan * 0.44);
  const flow =
    (1 - smoothstep(Math.abs(drift + 0.14 * crease), 0.016, 0.092)) *
    smoothstep(dx, -4, 9) *
    (1 - smoothstep(dx, 31, 71));
  return { warp, fan, crease, seam, flow };
}

// Take the summit from the released edition, after the sheet fit. If the
// plate lacks this anchor, its original ridges and materials remain intact.
export function mordorTerrain(parent: Elevation, places: readonly Pick<Geography, 'id' | 'at'>[]) {
  const summit = places.find((p) => p.id === 'orodruin')?.at;
  if (!summit) return { relief: parent };
  const [east, south] = summit;
  const relief: Elevation = (x, z) => {
    const h = parent(x, z);
    const cover = ashCover(x, z);
    if (!cover) return h;
    const field = lavaField(x, z, summit);
    const foundation =
      0.93 +
      0.71 * field.warp +
      0.5 * field.fan +
      0.42 * field.crease +
      0.51 * field.seam -
      0.37 * field.flow;
    const d = Math.hypot(x - east, z - south);
    const slopes = d < 23 ? cone(x, z, summit).height : 0;
    // Fold out the old short ridge at Orodruin only. Leave Udûn, the
    // spur beneath Barad-dûr and the surrounding watersheds in register.
    return h * smoothstep(d, 7, 15) + cover * (foundation + slopes);
  };
  const bedrock: Bedrock = (x, z) => {
    const weight = ashCover(x, z);
    if (!weight) return;
    const { warp, fan, seam, crease, flow } = lavaField(x, z, summit);
    const ash = 72 + 21 * warp + 25 * fan + 34 * crease - 15 * seam - 28 * flow;
    const rust = smoothstep(fan + 0.29 * warp + 0.63 * crease, -0.14, 0.49);
    let red = ash + 29 * rust + 25 * flow,
      green = ash - 4 + 6 * rust,
      blue = ash - 1 - 14 * rust;
    if (Math.hypot(x - east, z - south) < 23) {
      const { face, crown, r, cleft } = cone(x, z, summit);
      const scoria = 1 - smoothstep(Math.abs(r), 0, 2.6) + 0.46 * cleft;
      const cinder = 73 + 18 * crease - 23 * cleft - 45 * crown;
      red = lerp(red, cinder + 83 * scoria + 24, face);
      green = lerp(green, cinder + 12 * scoria - 9, face);
      blue = lerp(blue, cinder - 14 * scoria - 7, face);
    }
    return { weight, colour: [red, green, blue] };
  };
  return { relief, bedrock };
}
