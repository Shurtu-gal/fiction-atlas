import { shade, type Masonry, type Dye } from '../../assets/architecture/structure.ts';
import type { SitePlan } from '../../engine/series/site-plan.ts';
import { paperNoise, fleck } from '../../engine/terrain/engraving.ts';

type Cottage = [number, number, number, number, number, number];
const oak = '#503629',
  lintel = '#362522',
  slate = '#343743',
  snow = '#d7e3ec';
// Mole's Town is on the continuation of the road south of the local sheet.
// These are the exposed portions of the buildings. The inn, stores and
// cluster of covered cellar entrances are an illustrative arrangement.
const cottages: Cottage[] = [
  [49, 96.5, 5.1, 3.6, 2.15, -11],
  [43.2, 101.1, 5.4, 3.9, 1.74, -42],
  [53.4, 101.6, 8.8, 5.1, 3.48, 12],
  [47.2, 109, 6.2, 4, 1.79, -33],
  [52.9, 113.2, 4.5, 3.2, 1.98, -55],
  [41, 111.8, 4.3, 3.4, 1.63, 2],
  [66.7, 97.5, 5.6, 4.1, 2.47, 44],
  [71.8, 103.1, 5.1, 3.6, 1.72, 16],
  [65.8, 107.3, 5.7, 4.5, 1.88, 75],
  [70.2, 113.8, 5.5, 3.5, 2.22, 118],
  [63.6, 116.4, 5.8, 4.1, 2.41, 32],
  [52.7, 121.8, 4.4, 3.7, 1.6, -33],
];

export function villageClearing(x: number, z: number) {
  if (z < 89 || z > 128) return false;
  if (z > 97 && z < 120 && x > 48 && x < 69) return true;
  return cottages.some(([u, v, w, d]) => (x - u) ** 2 + (z - v) ** 2 < (0.54 * Math.hypot(w, d) + 1.36) ** 2);
}

function home({ height, add, ground }: Masonry, [x, z, w, d, h, turn]: Cottage) {
  const a = (-turn * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    y = height(x, z);
  function put(
    part: Parameters<Masonry['add']>[0],
    u: number,
    k: number,
    v: number,
    width: number,
    rise: number,
    depth: number,
    tone: Dye,
    spin = 0,
    tilt = 0,
  ) {
    add(part, x + c * u + s * v, y + k, z - s * u + c * v, width, rise, depth, tone, a + spin, tilt);
  }
  const inn = h > 3,
    dug = h < 2,
    edge = d / 2;
  const wood = shade(oak, 1.2 + paperNoise(x, z)),
    stone = shade('#665d57', 0.9 + 0.33 * Math.sin(x));
  const rise = dug ? 1.03 : d * (inn ? 0.52 : 0.41);
  // Wind-carved snow banks taper into the actual parent hillside. The
  // ridge curls down the back of a buried room, clear of the entrance.
  type Point = [number, number, number];
  function bank(hand: number) {
    let last: Point[] = [];
    for (let j = 0; j <= 13; j++) {
      const t = j / 13,
        v = (1.44 * t - 0.79) * d;
      const p = Math.sin(Math.PI * t) ** 0.68,
        offset = fleck(j, Math.round(z)) - 0.5;
      const ring: Point[] = [];
      for (const [across, crest] of [
        [-0.6, 0.76],
        [0.07, 1],
        [0.37, 0.76],
        [0.77, 0.23],
        [1, 0],
      ]) {
        const u = hand * (w * 0.46 + across * (dug ? 3.11 : 1.55) * (0.71 + 0.52 * p + offset * 0.44));
        const east = x + c * u + s * v,
          south = z - s * u + c * v;
        const base = height(east, south);
        ring.push([east, base - 0.18 + p * crest * (dug ? h * 1.36 : 1.02) * (0.94 + offset * 0.32), south]);
      }
      if (j)
        for (let i = 1; i < ring.length; i++) {
          const tint = i === 1 ? 0x78889b : i === 2 ? 0xb6c6d6 : i === 3 ? 0xc7d6e0 : 0xa4b6c9;
          ground.panel(tint, last[i - 1], last[i], ring[i], ring[i - 1]);
        }
      last = ring;
    }
  }
  bank(1);
  bank(-1);
  put('block', 0, h * 0.5 - 0.55, 0, w, h + 1.1, d, stone);
  put('joinery', 0, h - 0.21, 0, w + 0.32, 0.46, d + 0.33, lintel);
  if (dug) {
    // Windpack follows the banks of the earth roof. Leave its sill and
    // chimney exposed, with a deep reveal in the snow on either side.
    put('hip', 0, h + 0.49, 0, w + 0.79, 1.22, d + 0.68, '#524939');
    for (const hand of [-1, 1]) {
      put('block', hand * 0.92, 0.27, edge + 0.45, 0.53, 1.56, 1.72, stone);
      put('block', hand * 0.92, 1.04, edge + 0.45, 0.62, 0.17, 1.77, snow);
    }
  } else {
    put('pediment', 0, h + rise * 0.37, 0, w, rise * 0.89, d, wood);
    put('gable', 0, h + rise * 0.44, 0, w + 0.99, rise, d + 0.94, slate);
    put('joinery', 0, h + rise * 0.937, 0, w + 1, 0.16, 0.25, snow);
  }
  const chimney = w * (Math.cos(z) < 0 ? -0.28 : 0.28),
    flue = h + rise + 0.65 + 0.37 * Math.sin(x);
  put('block', chimney, (h + flue) / 2 - 0.32, -0.56, 0.68, flue - h + 0.71, 0.78, stone);
  put('block', chimney, flue, -0.56, 0.82, 0.23, 0.91, lintel);
  put('block', chimney, flue + 0.16, -0.56, 0.81, 0.11, 0.88, snow);
  put('joinery', chimney, flue + 0.22, -0.56, 0.41, 0.05, 0.51, '#201c1c');
  put('joinery', 0, 0.8, edge, 1.48, 2.18, 0.41, lintel);
  put('joinery', 0, 0.75, edge + 0.21, 1.08, 1.99, 0.12, wood);
  for (const j of [0.33, 1.32]) put('joinery', 0, j, edge + 0.31, 1.04, 0.11, 0.11, lintel);
  put('pediment', 0, 2.13, edge + 0.19, 2.21, 0.78, 1.89, wood, Math.PI * 0.5);
  put('gable', 0, 2.18, edge + 0.29, 2.39, 0.89, 2.46, slate, Math.PI * 0.5);
  for (const hand of [-1, 1]) {
    put('joinery', hand * 0.77, 0.72, edge + 0.97, 0.19, 2.21, 0.18, lintel);
    const u = w * hand * 0.33,
      k = inn ? 1.83 : 1.09;
    put('joinery', u, k, edge, 0.94, 0.86, 0.34, lintel);
    put('pane', u, k, edge + 0.18, 0.71, 0.57, 0.051, inn ? '#ffad50' : '#d58041');
    put('joinery', u, k, edge + 0.23, 0.069, 0.71, 0.082, oak);
    put('joinery', u, k + 0.01, edge + 0.23, 0.81, 0.076, 0.082, oak);
    put('joinery', u * 0.8, k, -edge, 0.76, 0.82, 0.22, lintel);
    put('joinery', u * 0.8, k - 0.38, -edge - 0.12, 0.91, 0.11, 0.31, snow);
    if (!dug) {
      put('joinery', 0, h * 0.55, -edge, 0.2, h, 0.17, wood);
      put(
        'joinery',
        u * 0.65,
        h * 0.42,
        -edge,
        Math.hypot(w * 0.38, h * 0.81),
        0.17,
        0.22,
        wood,
        0,
        hand * 0.72,
      );
      put('joinery', hand * w * 0.502, h + rise * 0.26, 0, 0.17, rise * 0.92, 0.19, lintel);
      put('joinery', hand * w * 0.502, h - 0.15, 0, 0.21, 0.25, d + 0.67, lintel);
      put('joinery', hand * w * 0.502, h * 0.6, 0, 0.19, 0.73, 0.89, lintel);
      put('pane', hand * (w * 0.5 + 0.115), h * 0.61, 0, 0.048, 0.5, 0.5, '#da8544');
    }
    if (inn) {
      put('joinery', u + hand * 0.68, h * 0.5, edge + 0.13, 0.19, h, 0.24, wood);
      put('joinery', u - hand * 0.99, h * 0.62, edge + 0.13, 0.2, h * 0.51, 0.18, wood, 0, -hand * 0.71);
      put('pediment', u, h + 0.82, edge - 0.86, 2.27, 1.57, 2.1, wood, Math.PI * 0.5);
      put('gable', u, h + 0.87, edge - 0.88, 2.84, 1.68, 2.71, slate, Math.PI * 0.5);
      put('joinery', u, h + 0.51, edge + 0.23, 0.73, 0.81, 0.15, oak);
      put('pane', u, h + 0.53, edge + 0.32, 0.48, 0.62, 0.07, '#e98d41');
      put('joinery', u, h + 0.51, edge + 0.39, 0.068, 0.74, 0.05, lintel);
    }
  }
}

export function village(kit: Masonry): SitePlan['paths'] {
  for (const house of cottages) home(kit, house);
  // Roadside hitching rails and marker posts. Vary each span with the
  // terrain, leaving the branches to the cellars open.
  for (const [x, z, count, bearing] of [
    [63, 84, 5, 0.1],
    [58, 98, 3, -0.12],
    [64, 101, 3, -0.24],
    [61.1, 112, 6, -0.19],
    [50, 114, 3, 0.15],
    [56, 129, 4, 0.27],
  ]) {
    const dx = 1.71 * Math.sin(bearing),
      dz = 1.71 * Math.cos(bearing);
    for (let i = 0; i < count; i++) {
      const u = x + i * dx,
        v = z + i * dz,
        y = kit.height(u, v);
      kit.add('joinery', u, y + 0.55, v, 0.23, 1.67, 0.22, lintel);
      kit.add('block', u, y + 1.42, v, 0.29, 0.13, 0.29, snow);
      if (i) {
        const prev = kit.height(u - dx, v - dz),
          slope = Math.atan2(y - prev, 1.71);
        for (const k of [0.42, 1.04])
          kit.add(
            'joinery',
            u - dx / 2,
            (y + prev) / 2 + k,
            v - dz / 2,
            1.8,
            0.12,
            0.12,
            oak,
            bearing - Math.PI / 2,
            slope,
          );
      }
    }
  }
  return [
    [
      'road',
      [
        [60, 90],
        [60.4, 94],
        [61.45, 98],
        [61.84, 101],
        [61.4, 104],
        [59.9, 108],
        [58.3, 112.7],
        [57.9, 118],
        [58.1, 124],
        [59.7, 133],
        [60.5, 143],
        [59.1, 157],
        [57, 165],
        [56.3, 175],
        [57, 184],
        [60, 201],
        [61.5, 229],
        [60, 260],
      ],
      2.44,
      0,
      '#86786f',
    ],
    [
      'road',
      [
        [61, 104.7],
        [57, 106.6],
        [51.5, 106],
        [46.9, 104],
        [44, 104.2],
      ],
      1.61,
      0,
      '#948478',
    ],
    [
      'road',
      [
        [52.3, 106],
        [50, 110],
        [45, 113.7],
        [41, 114.1],
      ],
      1.09,
      0,
      '#8a7d79',
    ],
    [
      'road',
      [
        [58.6, 112],
        [62, 111.2],
        [65.5, 111.1],
        [69, 110],
        [71, 106],
      ],
      1.19,
      0,
      '#9c8d7c',
    ],
  ];
}
