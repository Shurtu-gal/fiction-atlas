import { waterfront } from '../style.ts';
import { gableRise } from '../../../engine/series/style.ts';
import { cityScale, cityWharf } from '../daru-water.ts';
import { Group } from 'three';
import type { Point } from '../../../engine/series/atlas-types.ts';
import { Facades } from '../../../assets/architecture/facades.ts';
import { drawCrossing, gateTowers } from './daru-crossing.ts';
import { drawOuterRoads, nearOuterRoad } from './daru-roads.ts';
import { daruRoads } from '../daru-roads.ts';
import { pathMargins } from '../../../engine/terrain/ground.ts';
import { buildVegetation, plantSample, scatterVegetation } from '../../../engine/renderer/vegetation.ts';
import type { PlantInstance, VegetationDetail } from '../../../engine/renderer/vegetation.ts';
export { daruRoadHeight } from './daru-roads.ts';

// Anchors in the registered local plate, not world coordinates. See
// series/malazan/research/darujhistan-art.md for the limits of this reconstruction.
// With the wharf at chart X=708, even the easternmost wall at X=114
// must lie west of the Gadrobi anchor at chart X=715.
export const daruScale = cityScale;
export const daruWharf = cityWharf;
export const daruEastWall = 114;
export const gadrobiRelief: Point = [143, 45];

type XYZ = [number, number, number];
type Path = readonly Point[];
const limestone = 0xe7cba1,
  ivory = 0xffedc4,
  bronze = 0xc19657;
const beam = 0x674136,
  shade = 0x333332,
  jade = 0x257778,
  verdigris = 0x399294;
const clayRoofs = [0xc0714e, 0xa44e3b, 0xd38a60, 0xa95238, 0x596873, 0x96523c, 0xcd8153, jade];
const hillRoofs = [jade, verdigris, 0xa25642, 0x587076, 0x4e8579];
const plaster = [0xf0d49c, 0xecc099, 0xd2b08b, 0xd6bc9d, 0xffe5bf, 0xe9cfad];
const pigments = (colour: number, target: number, t: number) => {
  const channel = (shift: number) =>
    Math.round(((colour >>> shift) & 255) * (1 - t) + ((target >>> shift) & 255) * t);
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
};
const curtain: Path = [
  [31, 43],
  [27, 48],
  [26, 57],
  [26, 68],
  [40, 68],
  [55, 69],
  [67, 71],
  [82, 72],
  [99, 72],
  [109, 67],
  [daruEastWall, 62],
  [daruEastWall, 53],
  [111, 45],
  [106, 37],
  [101, 29],
  [94, 23],
  [90, 19],
];
const second: Path = [
  [28.5, 50.45],
  [40, 52],
  [51, 56],
  [64, 53],
  [76, 49],
  [82, 42.4],
  [85, 33],
  [86, 26],
  [90, 19],
];
// The short third-tier curtain runs alongside the lane between the two
// openings. The northern stretch follows the second-tier wall.
const third: Path = [
  [82.65, 40.36],
  [86.75, 45.64],
  [86, 47.5],
  [85.6, 49.36],
  [89, 53],
  [91, 62],
  [96, 71],
];
const strand: Path = [
  [31, 43],
  [38, 42],
  [47, 32],
  [55, 29],
  [65, 29],
  [76, 23],
  [89, 19.5],
];
const streets: Path[] = [
  [
    [26, 68],
    [35, 61],
    [40, 52],
    [49, 46],
    [58, 41],
    [68, 38],
    [78, 36],
    [84, 35],
  ],
  [
    [29, 48],
    [39, 48],
    [50, 43],
    [58, 36],
    [67, 33],
    [75, 30],
    [85, 29],
  ],
  [
    [35, 65],
    [50, 62],
    [58, 62],
    [72, 57],
    [81, 57],
    [91, 62],
  ],
  [
    [48.2, 68.5],
    [48, 63],
    [51, 56],
    [50, 43],
    [49.6, 33],
  ],
  [
    [67, 71],
    [66, 64],
    [64, 53],
    [60, 46],
    [60, 35],
    [57, 30],
  ],
  [
    [43, 57],
    [51, 58],
    [64, 55],
    [76, 51],
    [84, 44],
    [87, 33],
    [88, 25],
  ],
  [
    [72, 70],
    [81, 63],
    [84, 58],
    [82, 55],
    [81, 51],
    [86, 47.5],
    [88, 44],
    [92, 42],
  ],
  [
    [73, 26],
    [75, 31],
    [79, 38],
    [82, 42.4],
    [86, 47.5],
    [92.5, 49.6],
    [97.6, 49.2],
    [101, 48],
    [105, 46],
    [111, 45],
  ],
  [
    [99, 32],
    [103, 40],
    [101, 48],
    [99.7, 50.3],
    [100.4, 53.2],
    [102.6, 56.8],
    [103.9, 62],
    [103, 69],
  ],
  [
    [92.5, 49.6],
    [93.1, 53],
    [97, 56],
    [102.6, 56.8],
    [108, 60],
    [114, 59],
  ],
  [
    [92, 66],
    [97.2, 64],
    [103.9, 62],
    [109, 60],
  ],
  [[52, 31.8], daruWharf, [55, 33], [58, 36]],
  [
    [82, 42.4],
    [78, 46],
    [71, 47],
    [62, 45],
    [53, 45],
    [48, 46],
  ],
];
const streetHalf = (i: number) => (i < 2 || i === 7 || i === 11 ? 0.525 : 0.385);
const bridgeApproach: Path = [
  [16, 41],
  [19.07, 43.05],
  [24.93, 46.95],
  [27, 48.5],
  [29, 48],
];
export const daruRoadMargin = pathMargins(
  [
    ...streets.map((points, i) => ({ points, halfWidth: streetHalf(i) })),
    ...Object.values(daruRoads).map((points) => ({ points, halfWidth: 0.71 })),
    { points: bridgeApproach, halfWidth: 1.03 },
  ],
  2,
);
const architectureMargin = pathMargins(
  [curtain, second, third, strand].map((points) => ({ points, halfWidth: 0.62 })),
  2,
);
const gardens = new WeakMap<Group, VegetationDetail>();
export const daruVegetation = (details: Group) => gardens.get(details);
const interpolate = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
const up = ([x, z]: Point, y: number): XYZ => [x, y, z];
const windowCount = (width: number) => Math.max(1, Math.round(width / 0.65));
function rect(x: number, z: number, w: number, d: number, angle = 0): Point[] {
  const c = Math.cos(angle) * 0.5,
    s = Math.sin(angle) * 0.5;
  return [
    [x - w * c + d * s, z - w * s - d * c],
    [x + w * c + d * s, z + w * s - d * c],
    [x + w * c - d * s, z + w * s + d * c],
    [x - w * c - d * s, z - w * s + d * c],
  ];
}
function ring(x: number, z: number, r: number, count = 10): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const a = (Math.PI * (2 * i + 1)) / count;
    return [x + r * Math.cos(a), z + r * Math.sin(a)];
  });
}
function solid(batch: Facades, foot: Path, bottom: number, top: number, colour: number) {
  foot.forEach((a, i) => {
    const b = foot[(i + 1) % foot.length];
    batch.panel(colour, up(b, bottom), up(a, bottom), up(a, top), up(b, top));
  });
  batch.panel(colour, ...foot.map((p) => up(p, top)).reverse());
}
function eachSpan(
  path: Path,
  length: number,
  visit: (a: Point, b: Point, angle: number, span: number, index: number) => void,
) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      dx = b[0] - a[0],
      dz = b[1] - a[1];
    const d = Math.hypot(dx, dz),
      n = Math.ceil(d / length);
    for (let j = 0; j < n; j++)
      visit(interpolate(a, b, j / n), interpolate(a, b, (j + 1) / n), Math.atan2(dz, dx), d / n, j);
  }
}
function inside(x: number, z: number) {
  const boundary = [...curtain, ...strand.slice().reverse()];
  let ok = false;
  for (let i = 1; i < boundary.length; i++) {
    const [a, b] = boundary[i - 1],
      [c, d] = boundary[i];
    if (b > z !== d > z && ((c - a) * (z - b)) / (d - b) + a > x) ok = !ok;
  }
  return ok;
}

export function buildDaru(elevation: (x: number, z: number) => number, redraw?: () => void) {
  const group = new Group();
  const stone = new Facades('Limestone', waterfront.roles['wall.stone']),
    tile = new Facades('Tile', waterfront.roles['roof.tile']),
    wood = new Facades('Carpentry', waterfront.roles['beams.wood']);
  const limewash = new Facades('Plaster', waterfront.roles['wall.finish']);
  const paving = new Facades('Paving', waterfront.roles['road.paving']),
    leaves = new Facades('Gardens');
  const planted: PlantInstance[] = [];
  const foundations: [number, number, number][] = [];
  let seed = 1105;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pick = (choices: number[]) => choices[Math.floor(random() * choices.length)];
  const grade = (p: Point) => elevation(...p);
  const box = (
    m: Facades,
    x: number,
    z: number,
    w: number,
    d: number,
    y: number,
    h: number,
    c: number,
    a = 0,
  ) => solid(m, rect(x, z, w, d, a), y, y + h, c);
  function spire(m: Facades, x: number, z: number, r: number, y: number, h: number, c: number, n = 8) {
    const line = ring(x, z, r, n);
    line.forEach((p, i) => m.panel(c, up(line[(i + 1) % n], y), up(p, y), [x, y + h, z]));
  }
  function tree(x: number, z: number, h: number) {
    const y = elevation(x, z);
    if (y < 0.04) return;
    // Keep the architectural generator on its existing seeded sequence.
    const narrow = random() < 0.34,
      shade = random();
    const form = narrow ? 1 : y < 0.48 ? 2 : 0;
    const bearing = plantSample(Math.round(x * 8), Math.round(z * 8), 1105, 0) * Math.PI * 2;
    planted.push({ x, y, z, height: h, form, bearing, shade });
  }
  function court(x: number, z: number, size: number, angle: number) {
    const rim = rect(x, z, size, size * 0.84, angle),
      bed = rect(x, z, size * 0.6, size * 0.47, angle);
    const levels = rim.map(grade);
    if (Math.min(...levels) < 0.16 || Math.max(...levels) - Math.min(...levels) > 0.52) return;
    const pavingAt = (p: Point) => up(p, grade(p) + 0.072);
    const soilAt = (p: Point) => up(p, grade(p) + 0.094);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      paving.shadedPanel(
        0xb9a181,
        0x9d8561,
        pavingAt(rim[j]),
        pavingAt(rim[i]),
        pavingAt(bed[i]),
        pavingAt(bed[j]),
      );
      leaves.shadedPanel(
        0x62553b,
        0x988162,
        pavingAt(bed[j]),
        pavingAt(bed[i]),
        soilAt(bed[i]),
        soilAt(bed[j]),
      );
    }
    leaves.panel(x > 94 ? 0x758249 : 0x898045, ...bed.map(soilAt).reverse());
  }
  function apertures(foot: Path, top: number, floors: number, step: number, entrance?: number) {
    foot.forEach(([x, z], i) => {
      const [u, v] = foot[(i + 1) % foot.length];
      const dx = u - x,
        dz = v - z,
        d = Math.hypot(dx, dz);
      const n = windowCount(d);
      const point = (t: number, y: number, offset: number): XYZ => [
        x + t * dx + (offset * dz) / d,
        y,
        z + t * dz - (offset * dx) / d,
      ];
      for (let k = 0; k < floors; k++)
        for (let j = 0; j < n; j++) {
          if (i === entrance && k === floors - 1 && j === Math.floor(n / 2)) continue;
          const mid = (j + 0.5) / n,
            w = (i % 2 && d < 1.4 ? 0.085 : 0.112) / d;
          const y = top - k * step - 0.12,
            bottom = y - (i % 2 ? 0.33 : 0.28);
          const color = (j + i) % 3 === 1 ? 0x325e60 : shade;
          if (d > 1.5 || i === entrance)
            wood.shadedPanel(
              0xa99072,
              ivory,
              point(mid + w * 1.34, bottom - 0.034, 0.014),
              point(mid - w * 1.34, bottom - 0.034, 0.014),
              point(mid - w * 1.34, y + 0.039, 0.014),
              point(mid + w * 1.34, y + 0.039, 0.014),
            );
          wood.shadedPanel(
            color,
            0x292e31,
            point(mid + w, bottom, 0.023),
            point(mid - w, bottom, 0.023),
            point(mid - w, y, 0.023),
            point(mid + w, y, 0.023),
          );
        }
    });
  }
  function house(
    x: number,
    z: number,
    w: number,
    d: number,
    angle: number,
    floors: number,
    flat = false,
    entrance = 2,
  ) {
    foundations.push([x, z, Math.hypot(w + 0.17, d + 0.17) * 0.5]);
    const lot = rect(x, z, w, d, angle),
      levels = lot.map(grade);
    const floor = Math.max(...levels),
      bottom = Math.min(...levels) - 0.24,
      y = floor + floors * 0.64;
    const tint = pick(plaster);
    const plinth = pigments(tint, 0x75604e, 0.5),
      upper = pigments(tint, ivory, 0.18);
    lot.forEach((a, i) => {
      const b = lot[(i + 1) % 4];
      const wall = (left: Point, right: Point) => {
        const step = (p: Point) => Math.min(floor + 0.43, grade(p) + 0.26);
        const u = up(left, step(left)),
          v = up(right, step(right));
        stone.shadedPanel(plinth, tint, up(right, bottom), up(left, bottom), u, v);
        limewash.shadedPanel(tint, upper, v, u, up(left, y), up(right, y));
      };
      if (i !== entrance) {
        wall(a, b);
        return;
      }
      const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = windowCount(width),
        mid = (Math.floor(n / 2) + 0.5) / n;
      const left = interpolate(a, b, mid - 0.145 / width),
        right = interpolate(a, b, mid + 0.145 / width);
      const sill = Math.max(grade(left), grade(right)) + 0.045;
      const head = Math.min(floor + 0.54, sill + 0.53);
      wall(a, left);
      wall(right, b);
      stone.panel(plinth, up(right, bottom), up(left, bottom), up(left, sill), up(right, sill));
      limewash.shadedPanel(tint, upper, up(right, head), up(left, head), up(left, y), up(right, y));
      const innerLeft = interpolate(left, [x, z], 0.14),
        innerRight = interpolate(right, [x, z], 0.14);
      const a0 = up(left, sill),
        a1 = up(left, head),
        b0 = up(right, sill),
        b1 = up(right, head);
      const c0 = up(innerLeft, sill),
        c1 = up(innerLeft, head),
        d0 = up(innerRight, sill),
        d1 = up(innerRight, head);
      stone.panel(plinth, a0, c0, c1, a1);
      stone.panel(plinth, d0, b0, b1, d1);
      stone.panel(plinth, b1, a1, c1, d1);
      stone.panel(limestone, a0, b0, d0, c0);
      wood.shadedPanel(0x78513a, 0x3d2b25, d0, c0, c1, d1);
    });
    // Use independent samples so changes to one facade cannot move other lots.
    const craft = plantSample(Math.round(x * 16), Math.round(z * 16), 1105, 7);
    const terrace = flat && craft < 0.69 && w > 1.2 && w < 2;
    const roof = rect(x, z, w + 0.17, d + 0.17, angle);
    roof.forEach((a, i) => {
      const b = roof[(i + 1) % 4];
      wood.shadedPanel(0x46382e, beam, up(b, y - 0.075), up(a, y - 0.075), up(a, y), up(b, y));
    });
    wood.panel(beam, ...roof.map((p) => up(p, y - 0.075)));
    apertures(lot, y - 0.09, floors, 0.64, entrance);
    if (floors > 1 && w < 2 && craft > 0.36) {
      // A street-facing gallery, with its shade roof tucked into the upper
      // eave. Stop at the street or curtain even on oblique corner plots.
      const a = lot[entrance],
        b = lot[(entrance + 1) % 4];
      const front = (t: number, v: number): Point => [
        a[0] + (b[0] - a[0]) * t + (v * (b[1] - a[1])) / w,
        a[1] + (b[1] - a[1]) * t - (v * (b[0] - a[0])) / w,
      ];
      const apron = [front(0.06, 0.28), front(0.94, 0.28), front(0.94, 0), front(0.06, 0)];
      if (apron.every((p) => daruRoadMargin(...p) > 0.03 && architectureMargin(...p) > 0.04)) {
        const deck = y - 0.66,
          shade = craft > 0.75 ? 0xbe633a : x > 82 ? jade : 0x3a8583;
        const [l, r, u, v] = apron;
        wood.panel(beam, up(l, deck), up(v, deck), up(u, deck), up(r, deck));
        wood.shadedPanel(
          beam,
          bronze,
          up(l, deck - 0.065),
          up(r, deck - 0.065),
          up(r, deck + 0.08),
          up(l, deck + 0.08),
        );
        for (const t of [0.11, 0.89]) {
          wood.panel(beam, up(front(t, 0), deck - 0.26), up(front(t, 0), deck), up(front(t, 0.265), deck));
          wood.panel(
            ivory,
            up(front(t, 0), deck + 0.14),
            up(front(t, 0.28), deck + 0.14),
            up(front(t, 0.28), deck + 0.19),
            up(front(t, 0), deck + 0.19),
          );
        }
        for (const t of [0.11, 0.5, 0.89]) {
          const a = front(t - 0.028, 0.25),
            b = front(t + 0.028, 0.25);
          wood.panel(beam, up(a, deck), up(b, deck), up(b, y - 0.15), up(a, y - 0.15));
          wood.panel(
            beam,
            up(a, deck),
            up(a, y - 0.15),
            up(front(t, 0.19), y - 0.13),
            up(front(t, 0.19), deck),
          );
        }
        wood.panel(ivory, up(l, deck + 0.14), up(r, deck + 0.14), up(r, deck + 0.19), up(l, deck + 0.19));
        tile.shadedPanel(
          shade,
          pigments(shade, ivory, 0.38),
          up(l, y - 0.18),
          up(r, y - 0.18),
          up(u, y - 0.056),
          up(v, y - 0.056),
        );
      }
    }
    if (flat) {
      const walk = rect(x, z, w - 0.055, d - 0.055, angle);
      stone.panel(0xc3a380, ...walk.map((p) => up(p, y + 0.065)).reverse());
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4,
          a = roof[i],
          b = roof[j],
          c = walk[j],
          e = walk[i];
        stone.shadedPanel(tint, upper, up(a, y), up(b, y), up(b, y + 0.17), up(a, y + 0.17));
        stone.panel(ivory, up(a, y + 0.17), up(b, y + 0.17), up(c, y + 0.17), up(e, y + 0.17));
        stone.panel(plinth, up(c, y + 0.065), up(e, y + 0.065), up(e, y + 0.17), up(c, y + 0.17));
      }
      if (terrace) {
        // A small open belvedere over the estate roof walk.
        const [cx, cz] = interpolate([x, z], lot[craft > 0.33 ? 0 : 2], 0.22);
        const edge = rect(cx, cz, w * 0.68, d * 0.66, angle);
        const cap = rect(cx, cz, w * (craft > 0.33 ? 0.31 : 0.13), d * 0.18, angle);
        const patina = x > 82 ? jade : craft > 0.33 ? 0xb85a3c : 0x487677;
        edge.forEach((a, i) => {
          const j = (i + 1) % 4;
          const [u, v] = interpolate(a, [cx, cz], 0.23);
          box(wood, u, v, 0.087, 0.087, y + 0.062, 0.624, beam, angle);
          tile.shadedPanel(
            patina,
            pigments(patina, ivory, 0.27),
            up(a, y + 0.57),
            up(edge[j], y + 0.57),
            up(cap[j], y + 0.81),
            up(cap[i], y + 0.81),
          );
        });
        wood.panel(bronze, ...cap.map((p) => up(p, y + 0.81)));
      }
    } else {
      const style = plantSample(Math.round(x * 16), Math.round(z * 16), 1105, 2);
      const gabled = style < 0.34;
      const cross = w < 2 && craft < 0.39;
      const axis = angle + (cross ? Math.PI / 2 : 0);
      const span = cross ? d : w;
      const height =
        y + gableRise(cross ? w : d, waterfront) * (style > 0.78 ? 0.7 : cross ? 1.33 : 1.07) + 0.08;
      const halfRidge = gabled ? (span + 0.17) * 0.5 : span * (style > 0.78 ? 0.17 : 0.38);
      const ridge = (sign: number, off = 0, yOffset = 0): XYZ => [
        x + sign * halfRidge * Math.cos(axis) - off * Math.sin(axis),
        height + yOffset,
        z + sign * halfRidge * Math.sin(axis) + off * Math.cos(axis),
      ];
      const aligned = (points: Path) => (cross ? [points[1], points[2], points[3], points[0]] : points);
      const a = ridge(-1),
        b = ridge(1);
      const [p, q, r, s] = aligned(roof).map((v) => up(v, y));
      const roofTint = pick(x > 82 ? hillRoofs : clayRoofs);
      const eaves = pigments(roofTint, 0x49352e, 0.33),
        ridgeTint = pigments(roofTint, 0xf1cca1, 0.31);
      tile.shadedPanel(eaves, roofTint, q, p, a, b);
      tile.shadedPanel(eaves, roofTint, s, r, b, a);
      if (gabled) {
        const [l, m, n, o] = aligned(lot).map((p) => up(p, y - 0.075));
        stone.panel(tint, l, o, [a[0] + 0.085 * Math.cos(axis), height, a[2] + 0.085 * Math.sin(axis)]);
        stone.panel(tint, n, m, [b[0] - 0.085 * Math.cos(axis), height, b[2] - 0.085 * Math.sin(axis)]);
        for (const [first, last] of [
          [p, a],
          [a, s],
          [r, b],
          [b, q],
        ]) {
          const below = ([u, v, w]: XYZ): XYZ => [u, v - 0.063, w];
          wood.shadedPanel(eaves, roofTint, below(first), below(last), last, first);
        }
      } else {
        tile.panel(roofTint, p, s, a);
        tile.panel(roofTint, r, q, b);
      }
      wood.shadedPanel(
        roofTint,
        ridgeTint,
        ridge(1, -0.055, -0.048),
        ridge(-1, -0.055, -0.048),
        ridge(-1, 0, 0.031),
        ridge(1, 0, 0.031),
      );
      wood.shadedPanel(
        roofTint,
        ridgeTint,
        ridge(-1, 0.055, -0.048),
        ridge(1, 0.055, -0.048),
        ridge(1, 0, 0.031),
        ridge(-1, 0, 0.031),
      );
    }
    if (random() < 0.48 && !terrace) {
      const [cx, cz] = interpolate([x, z], lot[0], 0.53);
      box(stone, cx, cz, 0.22, 0.24, y, 0.65, tint, angle);
      box(wood, cx, cz, 0.27, 0.28, y + 0.63, 0.09, beam, angle);
    }
  }
  function turret(x: number, z: number, r: number, h: number, roof = true) {
    foundations.push([x, z, r * (roof ? 1.26 : 1.12)]);
    const lot = ring(x, z, r, 8);
    const y = Math.max(...lot.map(grade)) + h;
    solid(stone, lot, Math.min(...lot.map(grade)) - 0.38, y, limestone);
    solid(stone, ring(x, z, r * 1.12, 8), y - 0.2, y + 0.08, ivory);
    apertures(lot, y - 0.26, 1, 0.62);
    if (roof) {
      spire(tile, x, z, r * 1.26, y + 0.08, r * 1.32, jade);
      spire(wood, x, z, 0.086, y + r * 1.29, 0.47, bronze);
    } else {
      for (const [a, b] of lot) box(stone, a, b, 0.3, 0.3, y + 0.08, 0.3, limestone);
    }
  }
  // Leave both wall crossings open, and support the streets on the banks.
  const crossesFoss = (z: number) => (z > 67 && z < 70) || (z > 52 && z < 56);
  function marshGrade([x, z]: Point) {
    if (Math.abs(x - 46) >= 2.1 || z < 39 || z > 70) return elevation(x, z);
    return elevation(43.9, z) + ((elevation(48.1, z) - elevation(43.9, z)) * (x - 43.9)) / 4.2;
  }
  const west: Point = [80.68, 43.85];
  const tierTowers: Path = [west, third[0], third[1], third[3]];
  const reservedTowers = [...gateTowers, ...tierTowers];
  // A complete soffit in the same limestone batch as the walls. The
  // stone arch faces leave a through-opening in the geometry and shadow.
  function arcade(
    x: number,
    z: number,
    angle: number,
    r: number,
    d: number,
    spring: number,
    rise: number,
    top: number | ((x: number, z: number) => number),
  ) {
    const at = (u: number, h: number, v: number): XYZ => [
      x + u * Math.cos(angle) - v * Math.sin(angle),
      h,
      z + u * Math.sin(angle) + v * Math.cos(angle),
    ];
    const arch = (i: number, side: number): XYZ =>
      at(Math.cos((i * Math.PI) / 9) * r, spring + Math.sin((i * Math.PI) / 9) * rise, d * side);
    for (let i = 0; i < 9; i++) {
      stone.panel(0x906949, arch(i, -1), arch(i + 1, -1), arch(i + 1, 1), arch(i, 1));
      for (const s of [-1, 1]) {
        const a = arch(i, s),
          b = arch(i + 1, s);
        const upper = ([u, , v]: XYZ): XYZ => [u, typeof top === 'number' ? top : top(u, v), v];
        stone.panel(i % 2 ? limestone : ivory, a, b, upper(b), upper(a));
      }
    }
  }
  function wall(path: Path, h: number, gates: Path) {
    eachSpan(path, 1.02, (a, b, angle, length) => {
      const [x, z] = interpolate(a, b, 0.5);
      const high = Math.max(marshGrade(a), marshGrade(b)) + h;
      const culvert = Math.abs(x - 46) < 1.45 && crossesFoss(z);
      const gate = gates.some(([u, v]) => Math.hypot(x - u, z - v) < 1.42);
      if (gate) return;
      const foot = rect(x, z, length + 0.055, 0.61, angle);
      solid(stone, foot, culvert ? high - h - 0.35 : Math.min(...foot.map(grade)) - 0.27, high, 0xd1b28b);
      box(stone, x, z, length + 0.055, 0.81, high - 0.14, 0.22, ivory, angle);
      for (const t of [0.23, 0.73]) {
        const [u, v] = interpolate(a, b, t);
        box(stone, u, v, 0.28, 0.53, high + 0.07, 0.29, limestone, angle);
      }
    });
    eachSpan(path, 8.5, ([x, z], _b, _a, _l, i) => {
      if (
        !(Math.abs(x - 46) < 2.1 && crossesFoss(z)) &&
        reservedTowers.every(([u, v]) => Math.hypot(u - x, v - z) > 2.1) &&
        gates.every(([u, v]) => Math.hypot(u - x, v - z) > 2.5)
      )
        turret(x, z, h > 1.1 ? 0.82 : 0.61, h + 0.58, i % 2 === 0);
    });
    for (const [x, z] of gates) {
      const next = path[path.findIndex((p) => p[0] === x && p[1] === z) + 1];
      if (!next) continue;
      const angle = Math.atan2(next[1] - z, next[0] - x);
      const y = elevation(x, z),
        archTop = y + (h > 1.2 ? 2.18 : 1.82);
      for (const dir of [-1, 1]) {
        turret(x + dir * 1.55 * Math.cos(angle), z + dir * 1.55 * Math.sin(angle), 0.85, h + 1.1);
        box(
          stone,
          x + dir * 0.91 * Math.cos(angle),
          z + dir * 0.91 * Math.sin(angle),
          0.34,
          0.9,
          y - 0.75,
          archTop - y + 0.75,
          limestone,
          angle,
        );
      }
      arcade(x, z, angle, 0.74, 0.45, y + 1.05, archTop - y - 1.18, archTop);
      box(stone, x, z, 2.5, 1.08, archTop, 0.12, ivory, angle);
    }
  }
  wall([curtain[0], gateTowers[0]], 1.68, []);
  wall([gateTowers[1], curtain[2], [25, 67], [26, 68], [27, 69], ...curtain.slice(4)], 1.68, [
    [26, 68],
    [67, 71],
    [111, 45],
  ]);
  // Let the road pass through the two tier walls between flanking towers.
  wall([...second.slice(0, 5), west], 1.12, [
    [40, 52],
    [51, 56],
    [64, 53],
  ]);
  wall([third[0], ...second.slice(6)], 1.12, []);
  wall(third.slice(0, 2), 1.04, []);
  wall(third.slice(3), 1.04, [[91, 62]]);
  for (const point of tierTowers) turret(...point, 0.79, 2.1);
  for (const point of gateTowers) turret(...point, 1.04, 3.36);
  drawCrossing(stone, paving, elevation, box);
  drawOuterRoads(stone, paving, elevation, box);
  const segments: { a: Point; b: Point; angle: number; r: number }[] = [];
  function street(path: Path, width: number) {
    eachSpan(path, 100, (a, b, angle) => {
      segments.push({ a, b, angle, r: width * 0.5 });
      if (a[0] >= 46 || b[0] <= 46) return;
      const [, z] = interpolate(a, b, (46 - a[0]) / (b[0] - a[0]));
      const deck = (x: number, z: number) => marshGrade([x, z]) + 0.081;
      const opening = 1.09 / Math.cos(angle);
      const rise = Math.max(0.17, deck(46, z) - 0.4);
      arcade(46, z, angle, opening, width * 0.5, 0.15, rise, deck);
      for (const side of [-1, 1]) {
        const point = (s: number, t: number): Point => [
          46 + s * Math.cos(angle) - t * Math.sin(angle),
          z + s * Math.sin(angle) + t * Math.cos(angle),
        ];
        const abutment = [
          point(side * opening, -width * 0.5),
          point(side * 2.02, -width * 0.5),
          point(side * 2.02, width * 0.5),
          point(side * opening, width * 0.5),
        ];
        abutment.forEach((p, i) => {
          const q = abutment[(i + 1) % 4];
          stone.shadedPanel(
            0x897159,
            limestone,
            up(p, -0.55),
            up(q, -0.55),
            up(q, deck(...q)),
            up(p, deck(...p)),
          );
        });
        for (let i = -3; i < 3; i++) {
          const a = point(i * 0.58, side * (width * 0.5 - 0.06)),
            b = point((i + 1) * 0.58, side * (width * 0.5 - 0.06));
          const [px, pz] = interpolate(a, b, 0.5);
          box(stone, px, pz, 0.6, 0.12, deck(px, pz) - 0.09, 0.29, limestone, angle);
        }
      }
    });
    eachSpan(path, 0.52, (a, b, angle, len) => {
      const [x, z] = interpolate(a, b, 0.5);
      const slab = rect(x, z, len + 0.055, width, angle);
      paving.panel(0xe8cca1, ...slab.map((p) => up(p, marshGrade(p) + 0.082)));
    });
  }
  streets.forEach((path, i) => street(path, streetHalf(i) * 2));
  for (const path of [curtain, second, third, strand])
    eachSpan(path, 100, (a, b, angle) => segments.push({ a, b, angle, r: 0.59 }));
  // Slender trees ring the courts without closing the main street axes.
  function cypress(x: number, z: number, h: number) {
    const y = elevation(x, z);
    const foot = ring(x, z, h * 0.097, 6),
      crown = ring(x, z, h * 0.126, 6);
    box(wood, x, z, 0.095, 0.095, y - 0.1, h * 0.3, beam);
    foot.forEach((p, i) => {
      const j = (i + 1) % 6;
      leaves.shadedPanel(
        0x263d30,
        0x485a31,
        up(foot[j], y + h * 0.17),
        up(p, y + h * 0.17),
        up(crown[i], y + h * 0.42),
        up(crown[j], y + h * 0.42),
      );
      leaves.panel(i % 2 ? 0x556837 : 0x435830, up(crown[j], y + h * 0.42), up(crown[i], y + h * 0.42), [
        x,
        y + h,
        z,
      ]);
    });
  }
  // The courts are illustrative. Vary the plan, height and opening of
  // each hall so the summit retains the dominant silhouette.
  const squares = [
    [32, 56, 2.7, 0.9, 'pavilion'],
    [55, 50, 3.25, 1.69, 'hall'],
    [70, 42, 2.95, 1.17, 'dome'],
    [71, 62, 3.18, 1.55, 'market'],
    [95, 45, 2.87, 1.27, 'terrace'],
  ] as const;
  for (const [x, z, r, radius, form] of squares) {
    const base = ring(x, z, r, 12);
    // Carry the full footprint of the market's corner piers, including
    // the setback of the polygon edges between adjacent vertices.
    const inner = ring(x, z, form === 'market' ? 2.2 : radius + 0.35, 12);
    const sill = Math.max(...inner.map(grade)) + 0.14;
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12;
      const paved = (p: Point) => up(p, grade(p) + 0.095);
      paving.panel(0xd3b98e, paved(base[j]), paved(base[i]), paved(inner[i]), paved(inner[j]));
    }
    solid(stone, inner, Math.min(...inner.map(grade)) - 0.19, sill, limestone);
    if (form === 'market') {
      const eave = sill + 1.88;
      for (const side of [-1, 1]) {
        for (const u of [-1.65, -0.55, 0.55, 1.65]) {
          box(stone, x + u, z + side * 0.98, 0.22, 0.23, sill - 0.04, 1.94, limestone);
        }
        for (const u of [-1.1, 0, 1.1])
          arcade(x + u, z + side * 0.98, 0, 0.44, 0.115, sill + 1.24, 0.46, eave);
        box(stone, x + side * 1.65, z, 0.23, 0.24, sill - 0.04, 1.94, limestone);
        box(wood, x, z + side * 0.98, 3.96, 0.27, eave, 0.12, beam);
        const a: XYZ = [x - 2, eave + 0.12, z + side * 1.37],
          b: XYZ = [x + 2, eave + 0.12, z + side * 1.37];
        const c: XYZ = [x + 1.38, eave + 1.02, z],
          d: XYZ = [x - 1.38, eave + 1.02, z];
        tile.shadedPanel(0x814332, 0xcd7449, a, b, c, d);
        const end = x + side * 2;
        tile.panel(0xb3593b, [end, eave + 0.12, z - 1.37], [end, eave + 0.12, z + 1.37], side > 0 ? c : d);
      }
    } else if (form === 'pavilion' || form === 'terrace') {
      const height = form === 'pavilion' ? 1.32 : 1.62;
      gallery(x, z, sill, radius, height, 8);
      if (form === 'pavilion') vault(x, z, sill + height + 0.15, radius * 1.23, 1.06, bronze);
      else spire(tile, x, z, radius * 1.33, sill + height + 0.15, 1.19, jade);
    } else {
      const hall = form === 'hall',
        eave = sill + (hall ? 2.87 : 1.96);
      const drum = ring(x, z, radius, 12);
      solid(stone, drum, sill, eave, hall ? 0xe9ca91 : 0xd49665);
      apertures(drum, eave - 0.22, hall ? 2 : 1, 0.8);
      if (hall) gallery(x, z, sill, radius + 0.25, 1.24, 12);
      solid(stone, ring(x, z, radius + 0.15, 12), eave - 0.17, eave + 0.04, ivory);
      vault(x, z, eave + 0.04, radius + 0.2, radius * 0.94, hall ? jade : 0xd7863b);
    }
    for (const [a, b] of ring(x, z, r - 0.12, form === 'market' ? 4 : 8))
      cypress(a, b, 1.76 + 0.79 * plantSample(Math.round(a), Math.round(b), 1105, 5));
    foundations.push([x, z, r]);
  }
  const reserves = [
    [90, 38, 6.05],
    [108, 58, 2.45],
    [100, 64, 2.42],
    [80, 68, 2.28],
    [76, 32, 2.51],
    [26, 68, 2.6],
    [27, 48.5, 3.5],
    [52, 32, 2.92],
    [62.9, 31.35, 2.58],
    ...squares.map(([x, z, r]) => [x, z, r + 0.76]),
  ];
  // The long lake-facing stores and their covered loading walk flank the
  // approach. The timber supports extend to the sloping apron below them.
  house(62.9, 31.72, 4.56, 1.55, 0, 2, false, 0);
  for (let i = 0; i <= 5; i++) {
    const x = 60.6 + i * 0.92,
      y = elevation(x, 30.17);
    box(wood, x, 30.17, 0.15, 0.16, y - 0.1, 1.42 - y, beam);
  }
  for (let i = 0; i < 5; i++) arcade(61.06 + i * 0.92, 30.17, 0, 0.385, 0.08, 0.99, 0.24, 1.25);
  box(wood, 62.9, 30.17, 4.91, 0.16, 1.24, 0.16, beam);
  tile.shadedPanel(
    0x884431,
    0xd07854,
    [60.37, 1.37, 29.95],
    [65.43, 1.37, 29.95],
    [65.43, 1.67, 31],
    [60.37, 1.67, 31],
  );

  // Keep the printed approach, hilltops and park clear of anonymous lots.
  let houses = 0;
  for (let row = 0; row < 24; row++)
    for (let col = 0; col < 45; col++) {
      const x = 26 + col * 1.97 + 0.39 * Math.sin(row * 0.92) + random() * 0.17;
      const z = 23 + row * 2.03 + 0.38 * Math.sin(col * 0.61) + random() * 0.17;
      if (
        (z > 31 && Math.abs(x - 46) < 2.25) ||
        !inside(x, z) ||
        elevation(x, z) < 0.19 ||
        reserves.some(([u, v, r]) => Math.hypot(x - u, z - v) < r)
      )
        continue;
      let margin = Infinity,
        facing = 0,
        entrance = 2;
      for (const { a, b, angle, r } of segments) {
        const dx = b[0] - a[0],
          dz = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
        const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - r;
        if (d < margin) {
          margin = d;
          facing = angle;
          entrance = dx * (z - a[1]) - dz * (x - a[0]) > 0 ? 0 : 2;
        }
      }
      if (margin < 0.8) {
        if (margin > 0.36 && random() < 0.44) tree(x, z, 0.9 + random() * 0.85);
        continue;
      }
      const size = Math.min(margin * 1.5, 1.5);
      if (random() < (x > 86 ? 0.22 : 0.07)) {
        tree(x, z, 1.3 + random() * 1.55);
        if (margin > 1.05 && (x > 86 || houses % 3 === 0)) court(x, z, Math.min(margin * 1.23, 1.68), facing);
        continue;
      }
      const floors =
        z < 35 && x < 75 ? 1 + (random() < 0.55 ? 1 : 0) : random() < 0.19 ? 1 : random() < 0.64 ? 2 : 3;
      if (random() < 0.028) turret(x, z, 0.65, 2.65 + random() * 1.5);
      else
        house(
          x,
          z,
          size * (0.88 + 0.17 * random()),
          size * (0.69 + 0.19 * random()),
          facing + random() * 0.1 - 0.05,
          floors,
          (x > 95 && z > 49) || random() < 0.14,
          entrance,
        );
      houses++;
    }
  for (let i = 0; i < 42; i++) {
    const x = 73 + random() * 5.5,
      z = 30 + random() * 3.3,
      h = 1.27 + random() * 1.9;
    const road = 75 + (z - 31) * (z < 31 ? 0.4 : 4 / 7);
    const gap = (0.59 + 0.34 * h) * 1.16;
    if (Math.abs(x - road) >= gap) tree(x, z, h);
  }
  // Settlement symbols on the outskirts denote groups of dwellings.
  // Layouts here are illustrative, with no story identities or ownership.
  const hamlets: readonly [number, number, number, number, number][] = [
    [9.7, 38.2, 7, 2, 0.04],
    [11.7, 42.7, 5, 2, 0.11],
    [32.4, 75.3, 7, 2, 0.085],
    [50, 70.9, 3, 1, 0],
    [50, 75.6, 4, 2, -0.08],
    [69.8, 73.6, 2, 1, 0],
    [70.5, 77.5, 3, 2, 0.1],
    [109.9, 29, 6, 3, -0.33],
    [113.3, 36.2, 5, 3, -0.15],
    [112.6, 64.5, 2, 2, -0.25],
    [111, 71.5, 3, 2, -0.2],
  ];
  for (const [cx, cz, n, m, angle] of hamlets) {
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const x = cx + (i - (n - 1) / 2) * 1.6 + 0.2 * random(),
          z = cz + (j - (m - 1) / 2) * 1.67 + angle * (x - cx) + 0.22 * random();
        if (elevation(x, z) > 0.28 && !inside(x, z) && !nearOuterRoad(x, z, 0.54)) {
          house(x, z, 1.05 + random() * 0.23, 0.82 + random() * 0.24, angle, random() > 0.67 ? 2 : 1);
          houses++;
        }
      }
  }
  group.userData.houses = houses;
  // Low enclosure and stones between the river and Gadrobi Road.
  const burial = rect(20.36, 66.5, 2.25, 4.1, 0.43);
  eachSpan([...burial, burial[0]], 0.5, (p, q, a, d) => {
    const [x, z] = interpolate(p, q, 0.5);
    box(stone, x, z, d + 0.02, 0.14, elevation(x, z) - 0.19, 0.49, limestone, a);
  });
  for (let row = 0; row < 6; row++)
    for (let col = -1; col <= 1; col++) {
      const x = 20.36 + col * 0.54 - (row - 2.5) * 0.235,
        z = 66.5 + (row - 2.5) * 0.53 + col * 0.27;
      box(stone, x, z, 0.24, 0.1, elevation(x, z) - 0.13, 0.43, ivory, 0.43);
    }
  // Small stepped plots follow the slope just south of the Raven Hills.
  const crop = [0x9a9a4a, 0xc6a355, 0x899b52, 0xcfb467, 0x768d47];
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 3; j++) {
      const x = 76 + i * 4.65,
        z = 82.5 + j * 2 + 0.45 * Math.sin(i);
      for (let u = 0; u < 9; u++)
        for (let v = 0; v < 4; v++) {
          const patch = rect(x + u * 0.48, z + v * 0.41, 0.484, 0.42);
          leaves.panel(crop[(i * 3 + j) % 5], ...patch.map((p) => up(p, grade(p) + 0.075)));
        }
      if (i % 3 === 0 && !j) house(x + 0.4, z - 0.9, 1.12, 0.81, 0, 1);
    }
  for (const [x, z, h] of [
    [99, 7.1, 1],
    [100.4, 6.4, 0.89],
    [102, 5.7, 1.22],
    [103.3, 6.3, 0.79],
    [104.6, 5.3, 1.19],
    [105.5, 4.2, 0.9],
    [106.9, 4.2, 0.7],
  ])
    tree(x, z, h);

  // Woodland and orchards break up the meeting of the model and its apron.
  for (let i = 0; i < 270; i++) {
    const x = 9 + random() * 105,
      z = 30 + random() * 52;
    if (
      (z > 69 && x < 49 && x > 36) ||
      (x > 74 && x < 111 && z > 80) ||
      hamlets.some(([cx, cz, n, m]) => Math.abs(cx - x) < n + 1.4 && Math.abs(cz - z) < m + 1.6)
    )
      continue;
    if (
      !inside(x, z) &&
      (x < 13 || z > 76 || (x > 104 && z < 34) || (x > 88 && z < 25)) &&
      !nearOuterRoad(x, z, 2)
    ) {
      tree(x, z, 0.85 + random() * 2);
    }
  }
  // Roof profiles run from the eave to the final boss. Each pair is a
  // horizontal radius and a rise, both relative to the springing ring.
  function vault(
    x: number,
    z: number,
    y: number,
    r: number,
    h: number,
    colour: number,
    facets = 12,
    boss = true,
  ) {
    const profile: Path = [
      [1, 0],
      [0.99, 0.19],
      [0.91, 0.43],
      [0.74, 0.67],
      [0.49, 0.86],
      [0.16, 1],
    ];
    let base = ring(x, z, r, facets),
      low = y;
    for (const [radius, rise] of profile.slice(1)) {
      const cap = ring(x, z, radius * r, facets),
        high = y + h * rise;
      base.forEach((p, i) => {
        const j = (i + 1) % facets;
        const tint = i % 2 ? colour : pigments(colour, ivory, 0.12);
        tile.shadedPanel(
          rise === 0.19 ? pigments(tint, shade, 0.3) : tint,
          tint,
          up(base[j], low),
          up(p, low),
          up(cap[i], high),
          up(cap[j], high),
        );
      });
      base = cap;
      low = high;
    }
    if (boss) spire(wood, x, z, r * 0.18, y + h, r * 0.53, bronze);
  }
  function gallery(x: number, z: number, y: number, r: number, h: number, n: number) {
    const width = r * 0.14;
    for (const [a, b] of ring(x, z, r, n)) {
      solid(stone, ring(a, b, width * 0.5, 6), y - 0.04, y + h, limestone);
      solid(stone, ring(a, b, width * 0.76, 6), y + h * 0.85, y + h, ivory);
    }
    solid(stone, ring(x, z, r * 1.14, n), y + h - 0.02, y + h + 0.15, ivory);
  }
  // The summit stands above a stepped retaining wall. The central drum,
  // small half-domes, open lantern and two unequal towers share a dais.
  // These are illustrative forms with no owners or chapter state.
  const crown = elevation(90, 38) + 0.32;
  foundations.push([90, 38, 4.96], [108, 58, 2.08], [20.36, 66.5, 2.49]);
  for (let i = 0; i < 3; i++) {
    const radius = 4.83 - 0.45 * i,
      y = crown + 0.41 * i;
    solid(stone, ring(90, 38, radius, 16), i === 0 ? y - 5 : y - 0.41, y, limestone);
    solid(stone, ring(90, 38, radius + 0.1, 16), y - 0.13, y + 0.08, ivory);
  }
  const hall = ring(90, 38, 2.94, 16);
  solid(stone, hall, crown + 0.86, crown + 4.35, 0xc69568);
  apertures(hall, crown + 4.22, 2, 0.86);
  gallery(90, 38, crown + 0.9, 3.5, 1.85, 16);
  for (const [x, z] of [
    [87.1, 38],
    [92.9, 38],
    [90, 35.1],
    [90, 40.9],
  ]) {
    const wing = ring(x, z, 1.08);
    solid(stone, wing, crown + 0.86, crown + 3.12, limestone);
    apertures(wing, crown + 3, 1, 0.63);
    vault(x, z, crown + 3.12, 1.21, 1.17, verdigris);
  }
  solid(stone, ring(90, 38, 3.14, 16), crown + 4.22, crown + 4.49, ivory);
  vault(90, 38, crown + 4.49, 3.29, 3.37, jade, 24, false);
  solid(stone, ring(90, 38, 0.94), crown + 7.66, crown + 7.97, limestone);
  gallery(90, 38, crown + 7.97, 0.74, 1.19, 8);
  vault(90, 38, crown + 9.31, 0.98, 1.08, bronze);
  for (const [x, z, h] of [
    [86.95, 35, 6.2],
    [93.05, 41, 5.3],
  ]) {
    const tower = ring(x, z, 0.76, 8);
    solid(stone, tower, crown - 0.2, crown + h, limestone);
    apertures(tower, crown + h - 0.21, 3, 1);
    solid(stone, ring(x, z, 0.97, 8), crown + h - 0.19, crown + h + 0.08, ivory);
    gallery(x, z, crown + h + 0.08, 0.68, 1.12, 8);
    spire(tile, x, z, 0.97, crown + h + 1.35, 1.89, jade);
    spire(wood, x, z, 0.11, crown + h + 3.12, 0.61, bronze);
  }
  house(100, 64, 3.2, 2.45, -0.25, 3, true);
  house(80, 68, 3.65, 2.6, 0.06, 3);
  const bell = elevation(108, 58) + 5.62;
  const tower = rect(108, 58, 2.3, 2.3);
  solid(stone, tower, bell - 7, bell, 0xdcc199);
  apertures(tower, bell - 0.4, 3, 1.2);
  box(stone, 108, 58, 2.65, 2.65, bell - 0.22, 0.34, ivory);
  for (const [x, z] of tower) {
    box(stone, x, z, 0.32, 0.32, bell - 6.1, 8.05, ivory);
    box(stone, x, z, 0.48, 0.48, bell + 1.7, 0.25, limestone);
  }
  spire(wood, 108, 58, 0.55, bell + 0.54, 1.4, bronze);
  box(wood, 108, 58, 2.94, 2.94, bell + 1.94, 0.21, beam);
  spire(tile, 108, 58, 2.09, bell + 2.15, 2.47, jade, 4);
  spire(wood, 108, 58, 0.16, bell + 4.4, 0.79, bronze);

  // The broad loading apron joins the registered wharf to the inland lane.
  // Both ends of its central landing stay level with the stone coping.
  eachSpan(strand, 1.2, (a, b, angle, length) => {
    const [x, z] = interpolate(a, b, 0.5);
    if (Math.abs(x - 46.7) < 1.55) return; // Open the quay at the Foss.
    const top = Math.max(0.54, grade(a) + 0.1, grade(b) + 0.1);
    box(stone, x, z, length + 0.08, 1.06, -1, top + 0.87, 0xbda67c, angle);
    box(stone, x, z, length + 0.08, 1.18, top - 0.13, 0.13, limestone, angle);
  });
  box(stone, 52, 30.61, 4.38, 2.95, -1, 1.49, 0xbda67c);
  box(paving, 52, 30.61, 4.62, 3, 0.49, 0.08, limestone);
  // Adapt the arms to the changing bank. Stop short of the shallow ground
  // inside the mole, and leave the mouth of the Foss free for traffic.
  const piers = [
    [35, 42.27, 5, 0.47],
    [39.4, 40.5, 4.4, 0.71],
    [42.6, 36.87, 5.3, 0.66],
    [49, 31.25, 5.1, 0.12],
    [52, 29.25, 7.6, 0],
    [56.5, 29, 4.7, 0],
    [61, 29, 6.3, 0.08],
    [64, 29, 4.2, 0.15],
    [68.1, 27.3, 6.8, 0.39],
    [72.4, 24.97, 5.1, 0.43],
  ];
  for (const [x, z, length, angle] of piers) {
    const main = x === daruWharf[0],
      width = main ? 1.84 : 1.08;
    const along = (t: number, off: number): Point => [
      x - t * Math.sin(angle) + off * Math.cos(angle),
      z - t * Math.cos(angle) - off * Math.sin(angle),
    ];
    const deck = main ? 0.57 : 0.54;
    box(wood, ...along(length / 2, 0), width, length, deck - 0.22, 0.22, beam, -angle);
    const n = Math.ceil(length / 0.32);
    for (let i = 0; i < n; i++) {
      const edge = (j: number, s: number) => up(along((j * length) / n, width * s * 0.5), deck + 0.003);
      wood.panel(
        pick([0x9b6743, 0x885637, 0xb88052]),
        edge(i, -1),
        edge(i, 1),
        edge(i + 1, 1),
        edge(i + 1, -1),
      );
    }
    const spans = Math.ceil(length / 1.4);
    for (let i = 0; i <= spans; i++)
      for (const sign of [-1, 1]) {
        const [u, v] = along(((length - 0.25) * i) / spans + 0.12, (width / 2 - 0.08) * sign);
        solid(wood, ring(u, v, 0.095, 6), Math.min(-0.5, elevation(u, v) - 0.17), deck + 0.24, beam);
      }
    if (x === 39.4 || x === 64 || x === 49) continue;
    const scale = main ? 1.38 : length > 5 ? 1 : 0.83;
    const hull = (t: number, off: number) =>
      along(length * 0.73 + t * scale, width * 0.5 + 0.25 + (0.57 + off) * scale);
    solid(
      wood,
      [hull(-1.21, -0.34), hull(0.32, -0.53), hull(1.65, 0), hull(0.32, 0.53), hull(-1.21, 0.34)],
      -0.3,
      0.32,
      beam,
    );
    box(wood, ...hull(0, 0), 0.68 * scale, 1.85 * scale, 0.31, 0.1, 0xbe8750, -angle);
    box(wood, ...hull(0, 0), 0.065, 0.07, 0.32, 2.55 * scale, beam, -angle);
    if (x !== 61) {
      const peak = up(hull(0, 0), 0.32 + 2.48 * scale),
        foot = up(hull(0.01, 0), 0.69);
      const clew = up(hull(-1.26, -0.77), 0.8),
        belly = up(hull(-0.58, -0.57), 0.4 + 1.32 * scale);
      wood.panel(0xffebbb, peak, belly, clew);
      wood.panel(0xf4d5a2, peak, foot, belly);
      wood.panel(0xe5bd88, foot, clew, belly);
    }
  }

  // On the plan the mole angles out from the northeastern shore,
  // with the harbour light at the turn on its lakeward end.
  eachSpan(
    [
      [89, 19.5],
      [79, 14.6],
      [75, 15.8],
    ],
    1.1,
    (a, b, angle, len) => {
      const [x, z] = interpolate(a, b, 0.5);
      box(stone, x, z, len + 0.05, 1.07, -2, 2.46, 0xab997b, angle);
      box(stone, x, z, len + 0.06, 0.83, 0.42, 0.19, limestone, angle);
    },
  );
  const light = ring(75, 15.8, 1.43, 10);
  solid(stone, light, -2, 0.86, limestone);
  solid(stone, ring(75, 15.8, 0.8, 10), 0.83, 4.28, ivory);
  solid(wood, ring(75, 15.8, 1.05, 10), 4.25, 4.44, beam);
  solid(wood, ring(75, 15.8, 0.68, 8), 4.44, 5.19, 0xffcc71);
  spire(tile, 75, 15.8, 0.96, 5.19, 0.82, jade);
  for (const batch of [stone, limewash, tile, paving, wood, leaves]) group.add(batch.draw(redraw));
  const excludes = (x: number, z: number, radius: number) => {
    if (
      elevation(x, z) < 0.12 ||
      daruRoadMargin(x, z) < radius + 0.15 ||
      architectureMargin(x, z) < radius + 0.08 ||
      (z > 81 && x > 75 && x < 110) ||
      foundations.some(([u, v, r]) => Math.abs(u - x) < r + radius && Math.hypot(u - x, v - z) < r + radius)
    )
      return true;
    return (
      Math.min(
        elevation(x - radius, z),
        elevation(x + radius, z),
        elevation(x, z - radius),
        elevation(x, z + radius),
      ) < 0.055
    );
  };
  // Groups along the two approaches, separated by breaks in the valley.
  // Keep the path, bridge, burial ground and each foundation clear. Use
  // a separate seed so planting never changes street or building choices.
  const orchard = scatterVegetation({ left: 1, top: 22, right: 126, bottom: 95 }, 3409, {
    spacing: 1.19,
    density(x, z) {
      const drifts = 0.53 + 0.24 * Math.sin(x * 0.46 - z * 0.26) + 0.24 * Math.cos(z * 0.57 + x * 0.21);
      const fringe = Math.max(
        1 - Math.hypot((x - 8) / 14, (z - 53) / 13),
        1 - Math.hypot((x - 16) / 12, (z - 69) / 11),
        1 - Math.hypot((x - 35) / 15, (z - 81.6) / 6.9),
        1 - Math.hypot((x - 57) / 19, (z - 83) / 9.2),
        1 - Math.hypot((x - 116) / 10, (z - 42) / 24),
        1 - Math.hypot((x - 110) / 12, (z - 81) / 10),
      );
      const verge = 1 - Math.min(1, daruRoadMargin(x, z) / 3.2);
      return Math.min(0.94, Math.max(0, 1.75 * fringe + 0.59 * verge) * drifts);
    },
    elevation,
    excludes: (x, z, r) =>
      excludes(x, z, r) ||
      inside(x, z) ||
      Math.hypot(x - 20.36, z - 66.5) < 3.2 ||
      Math.hypot(x - 22, z - 45) < 5.3 ||
      nearOuterRoad(x, z, r + 0.25) ||
      hamlets.some(([u, v, n, m]) => Math.abs(x - u) < n + 0.9 && Math.abs(z - v) < m + 1.2),
    height: (_x, _z, roll) => 1.25 + roll * 1.75,
    form: (x, z, roll) => (elevation(x, z) < 0.35 ? 2 : roll < 0.14 ? 1 : 0),
  });
  planted.push(...orchard);
  const grass = scatterVegetation({ left: 1, top: 28, right: 121, bottom: 89 }, 1937, {
    spacing: 0.81,
    density(x, z) {
      const waves = 0.32 * Math.sin(x * 0.47 + z * 0.29) + 0.23 * Math.cos(z * 0.64 - x * 0.12);
      return (inside(x, z) ? 0.15 : 0.53) * Math.max(0, 0.5 + waves);
    },
    elevation,
    excludes,
    height: (_x, _z, roll) => 0.13 + roll * 0.27,
    form: () => 0,
  });
  const vegetation = buildVegetation(
    planted.filter(({ x, z, height }) => !excludes(x, z, height * 0.38)),
    grass,
    elevation,
  );
  gardens.set(group, vegetation);
  group.add(vegetation.object);
  return group;
}
