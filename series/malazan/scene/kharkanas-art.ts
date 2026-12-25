import * as THREE from 'three';
import {
  architectureSurface as surface,
  shadeArchitecture,
} from '../../../assets/architecture/micro-surfaces.ts';
import { plantSample } from '../../../engine/renderer/vegetation.ts';
import type { Point } from '../../../engine/series/atlas-types.ts';
import { waterLineDistance, waterSegmentDistanceSq } from '../../../engine/terrain/water.ts';

type Height = (x: number, z: number) => number;
type Lot = { x: number; z: number; width: number; depth: number };
type Roof = 'gable' | 'hip' | 'flat' | 'tower';
type Paint = { walls: string[]; roofs: string[]; stone: string; pitch?: number; parapet?: number };
type Architecture = (
  lot: Lot,
  roof: Roof,
  project: (point: Point) => Point,
  height: number,
  palette: Paint,
) => void;
type Finish = (typeof surface)[keyof typeof surface];
type Vertex = readonly [number, number, number];
type Oval = readonly [x: number, z: number, width: number, depth: number];

const river: readonly Point[] = [
  [-4, 12],
  [2, 18],
  [7, 25],
  [10, 32],
  [15, 36],
  [22, 38],
  [32, 38],
  [42, 41],
  [51, 45],
  [59, 49],
  [68, 51],
  [80, 51.4],
  [91, 51.2],
  [100, 53],
  [109, 57.7],
  [117, 63],
  [124, 69],
];
const settlingPools: readonly Oval[] = [
  [9, 48, 1.35, 0.91],
  [22, 76, 2.8, 1.1],
  [29, 82, 1.2, 2.25],
  [63, 78, 3.5, 1.65],
];
const mounds: readonly Oval[] = [
  [8, 43, 3, 2.8],
  [7, 54, 4, 3],
  [14, 57, 5, 4],
  [20, 65, 6, 3],
  [10, 82, 4.6, 4.0],
  [29, 85, 4.5, 3.8],
  [60, 86, 6.6, 3.8],
  [75, 84, 4.5, 3.5],
  [110, 38, 5, 3.9],
];
const quarry: Oval = [105, 47, 8.4, 4.9];
const openGround: Oval = [97, 30, 7.8, 8.9];
const market: Oval = [25, 32.7, 5.4, 3.5];
const citadel: Oval = [49.5, 53.9, 7.3, 6.6];
const bridge: readonly [Point, Point] = [
  [51.7, 40.9],
  [48.4, 50.3],
];

const within = (x: number, z: number, [cx, cz, w, d]: Oval) => Math.hypot((x - cx) / w, (z - cz) / d);
const swell = (x: number, z: number, oval: Oval) => Math.exp(-(within(x, z, oval) ** 2));
const clamp = THREE.MathUtils.clamp;
const interpolate = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

export function kharkanasHeight(x: number, z: number): number {
  const width = 2.15 + 0.32 * Math.sin(x * 0.11) + 0.18 * Math.cos(x * 0.24);
  const bank = waterLineDistance(river, x, z) - width;
  const bankside = clamp(bank * 0.37, -0.97, 1);
  const bluff = 0.93 * swell(x, z, [48, 54, 9, 7]) + 0.62 * swell(x, z, [59, 19, 34, 27]);
  const rolling = 0.12 * Math.sin(x * 0.23 + z * 0.12) + 0.15 * Math.cos(z * 0.16 - x * 0.12);
  const spoil = mounds.reduce((rise, oval) => rise + 0.98 * swell(x, z, oval) ** 3, 0);
  const pit = 0.94 * swell(x, z, quarry) ** 4;
  const dry = bankside + clamp(bank * 0.29, 0, 1) * (bluff + rolling + spoil - pit);
  return settlingPools.reduce((level, oval) => Math.min(level, 0.82 * (within(x, z, oval) - 1)), dry);
}

const lanes: readonly { width: number; path: readonly Point[] }[] = [
  {
    width: 1.45,
    path: [
      [2, 9],
      [13, 13],
      [25, 18],
      [37, 21],
      [47, 25],
      [55, 28],
      [66, 28],
      [77, 26],
      [88, 23],
      [101, 19],
    ],
  },
  {
    width: 1.38,
    path: [
      [7, 23],
      [13, 28],
      [19, 31],
      [21, 33],
      [30, 34],
      [40, 36],
      [51.7, 40.9],
      [61, 43],
      [73, 46],
      [83, 47],
      [93, 47],
      [101, 48],
    ],
  },
  {
    width: 1.92,
    path: [
      [51.7, 40.9],
      [54, 35],
      [62, 28],
      [69, 23],
      [77, 16],
      [89, 7],
    ],
  },
  {
    width: 1.11,
    path: [
      [38, 3],
      [39, 14],
      [41, 25],
      [45, 32],
      [51.7, 40.9],
    ],
  },
  {
    width: 1.03,
    path: [
      [16, 4],
      [24, 10],
      [31, 17],
      [35, 26],
      [38, 31],
      [45, 39],
    ],
  },
  {
    width: 0.93,
    path: [
      [2, 17],
      [17, 20],
      [27, 25],
      [36, 29],
      [46, 32],
      [55, 33],
      [65, 34],
      [75, 31],
      [91, 28],
    ],
  },
  {
    width: 0.99,
    path: [
      [12, 31],
      [14, 22],
      [21, 15],
      [29, 10],
      [32, 3],
    ],
  },
  {
    width: 1.07,
    path: [
      [28, 34],
      [33, 29],
      [41, 25],
      [52, 21],
      [61, 15],
      [69, 9],
      [78, 3],
    ],
  },
  {
    width: 0.91,
    path: [
      [56, 38],
      [61, 38],
      [68, 37],
      [78, 36],
      [87, 34],
      [91, 30],
      [94, 25],
    ],
  },
  {
    width: 1.17,
    path: [
      [59, 42],
      [65, 36],
      [72, 32],
      [81, 25],
      [94, 16],
      [101, 11],
    ],
  },
  {
    width: 0.89,
    path: [
      [69, 44],
      [73, 39],
      [80, 36],
      [88, 40],
      [98, 40],
      [100, 43],
    ],
  },
  {
    width: 0.95,
    path: [
      [82, 46],
      [84, 40],
      [86, 33],
      [84, 28],
      [82, 25],
    ],
  },
  {
    width: 0.85,
    path: [
      [46, 12],
      [53, 14],
      [61, 15],
      [68, 17],
      [76, 19],
      [88, 18],
    ],
  },
  {
    width: 1.26,
    path: [
      [11, 35],
      [18, 41],
      [29, 42],
      [36, 42],
      [43, 46],
      [46, 48],
    ],
  },
  {
    width: 1.35,
    path: [
      [13, 48],
      [21, 48],
      [29, 48],
      [36, 49],
      [43, 53],
      [47, 55],
    ],
  },
  {
    width: 1.15,
    path: [
      [21, 62],
      [29, 57],
      [36, 54],
      [43, 53],
      [48, 50.3],
    ],
  },
  {
    width: 1.37,
    path: [
      [10, 77],
      [23, 70],
      [34, 64],
      [43, 58],
      [47, 55],
    ],
  },
  {
    width: 1.22,
    path: [
      [25, 78],
      [32, 72],
      [40, 69],
      [45, 64],
      [48, 59],
    ],
  },
  {
    width: 1.27,
    path: [
      [36, 80],
      [43, 75],
      [49, 68],
      [55, 61],
      [60, 56],
      [68, 54.8],
      [80, 55.1],
      [91, 55],
      [101, 57],
      [111, 63],
      [117, 67],
    ],
  },
  {
    width: 1.51,
    path: [
      [56, 56],
      [61, 62],
      [65, 68],
      [69, 74],
      [72, 81],
    ],
  },
  {
    width: 1.18,
    path: [
      [63, 57],
      [72, 60],
      [83, 61],
      [94, 58.8],
      [101, 59],
    ],
  },
  {
    width: 0.93,
    path: [
      [51, 65],
      [59, 68],
      [70, 67],
      [79, 62],
      [86, 56],
    ],
  },
  {
    width: 1.08,
    path: [
      [38, 77],
      [49, 76],
      [58, 73],
      [65, 68],
      [76, 71],
      [81, 78],
    ],
  },
];
const roadEdges = lanes.flatMap(({ path, width }) =>
  path.slice(1).map((b, i) => ({
    a: path[i],
    b,
    width,
    angle: Math.atan2(b[1] - path[i][1], b[0] - path[i][0]),
  })),
);

const ashlar = new THREE.Color(0x8e858b);
const stone = new THREE.Color(0x6f696c);
const paving = new THREE.Color(0xa2978e);
const slate = {
  walls: ['aaa09a', '93878a', 'aa9c98'],
  roofs: ['5e5964', '74656a', '5c5965', '797068'],
  stone: '817780',
  pitch: 0.78,
};
const riverWard = {
  walls: ['a29d94', 'a79b8d', '94908b'],
  roofs: ['706464', '585d63', '6f6369'],
  stone: '7f7980',
  pitch: 0.73,
};
const workshop = {
  walls: ['887c77', '97867a', '888584'],
  roofs: ['5e5153', '68585b', '53545c'],
  stone: '777178',
  pitch: 0.67,
};
const civic = {
  walls: ['928997', 'a1979c', '8d818e'],
  roofs: ['57535e', '625864', '595763'],
  stone: '716b76',
  pitch: 0.83,
  parapet: 0.23,
};

function strip(a: Point, b: Point, width: number): Point[] {
  const scale = width / (2 * Math.hypot(b[0] - a[0], b[1] - a[1]));
  const nx = (b[1] - a[1]) * scale,
    nz = (a[0] - b[0]) * scale;
  return [
    [a[0] + nx, a[1] + nz],
    [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz],
    [a[0] - nx, a[1] - nz],
  ];
}

function panelGeometry() {
  const positions: number[] = [],
    colors: number[] = [],
    architecture: number[] = [];
  function panel(points: readonly Vertex[], color: THREE.Color, finish: Finish) {
    const [a, b, c] = points;
    const across = new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a));
    const normal = new THREE.Vector3()
      .crossVectors(across, new THREE.Vector3().fromArray(c).sub(new THREE.Vector3().fromArray(a)))
      .normalize();
    const tangent = new THREE.Vector3(-normal.z, 0, normal.x).normalize();
    const vertical = new THREE.Vector3().crossVectors(tangent, normal);
    const base = Math.min(...points.map((p) => p[1]));
    const coordinates = points.map(([x, y, z]) =>
      Math.abs(normal.y) > 0.65
        ? [x, z]
        : [x * tangent.x + z * tangent.z, x * vertical.x + (y - base) * vertical.y + z * vertical.z],
    );
    for (let i = 1; i < points.length - 1; i++)
      for (const j of [0, i, i + 1]) {
        positions.push(...points[j]);
        colors.push(color.r, color.g, color.b);
        architecture.push(...coordinates[j], finish, 1);
      }
  }
  const at = ([x, z]: Point, y: number): Vertex => [x, y, z];
  function groundFace(ring: readonly Point[], top: readonly number[], color: THREE.Color, finish: Finish) {
    panel(ring.map((p, i) => at(p, top[i])).reverse(), color, finish);
  }
  function block(
    ring: readonly Point[],
    low: readonly number[],
    top: readonly number[],
    color: THREE.Color,
    cap: Finish = surface.masonry,
  ) {
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length;
      panel(
        [at(ring[i], low[i]), at(ring[i], top[i]), at(ring[j], top[j]), at(ring[j], low[j])],
        color,
        surface.masonry,
      );
    }
    groundFace(ring, top, color, cap);
  }
  function mesh(name: string, castShadow = true) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('architecture', new THREE.Float32BufferAttribute(architecture, 4));
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 });
    shadeArchitecture(material);
    const result = new THREE.Mesh(geometry, material);
    result.name = name;
    result.castShadow = castShadow;
    result.receiveShadow = true;
    return result;
  }
  return { panel, groundFace, block, mesh };
}

const rect = (x: number, z: number, w: number, d: number): Point[] => [
  [x - w / 2, z - d / 2],
  [x + w / 2, z - d / 2],
  [x + w / 2, z + d / 2],
  [x - w / 2, z + d / 2],
];
const same = (point: Point) => point;

export function buildKharkanas(height: Height, house: Architecture): THREE.Group {
  const city = new THREE.Group();
  city.name = 'Kharkanas inset architecture';
  const roads = panelGeometry(),
    civicWorks = panelGeometry(),
    crossing = panelGeometry(),
    industry = panelGeometry();
  const grade = (ring: readonly Point[], offset = 0) => ring.map(([x, z]) => height(x, z) + offset);
  function pave(ring: readonly Point[], offset: number, color = paving) {
    if (grade(ring).some((y) => y < 0.03)) return;
    roads.groundFace(ring, grade(ring, offset), color, surface.paving);
  }
  for (const [index, { a, b, width }] of roadEdges.entries()) {
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.68);
    const lift = 0.039 + index * 0.0002;
    for (let j = 0; j < steps; j++) {
      const first = interpolate(a, b, (j - 0.025) / steps),
        last = interpolate(a, b, (j + 1.025) / steps);
      pave(strip(first, last, width), lift);
    }
    const join = Array.from({ length: 8 }, (_, i): Point => {
      const theta = (i * Math.PI) / 4;
      return [b[0] + (Math.cos(theta) * width) / 2, b[1] + (Math.sin(theta) * width) / 2];
    });
    pave(join, lift + 0.0001);
  }

  // The inset's one crossing joins the dense upper-bank streets to the enclosure.
  const [a, b] = bridge;
  const deck = (t: number) =>
    height(...a) * (1 - t) + height(...b) * t + 0.045 + 0.86 * Math.sin(Math.PI * t);
  const spring = (t: number) => {
    const arch = Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.4) ** 2));
    return Math.min(deck(t) - 0.26, -0.46 + 1.61 * arch);
  };
  for (let i = 0; i < 30; i++) {
    const t = i / 30,
      u = (i + 1) / 30;
    const start = interpolate(a, b, t),
      end = interpolate(a, b, u);
    const ring = strip(start, end, 1.96);
    const deckLevels = [deck(t), deck(u), deck(u), deck(t)];
    const springLevels = [spring(t), spring(u), spring(u), spring(t)];
    crossing.block(ring, springLevels, deckLevels, stone, surface.paving);
    crossing.panel(
      ring.map(([x, z], j) => [x, springLevels[j], z]),
      stone,
      surface.masonry,
    );
    for (const [first, last] of [
      [0, 1],
      [3, 2],
    ]) {
      const rail = strip(ring[first], ring[last], 0.17);
      const lower = [deckLevels[first], deckLevels[last], deckLevels[last], deckLevels[first]];
      const upper = lower.map((y) => y + 0.3 + (i % 8 === 0 ? 0.09 : 0));
      crossing.block(rail, lower, upper, ashlar);
    }
  }

  const bounds: readonly Point[] = [
    [43.9, 48.3],
    [46.4, 53.1],
    [44.7, 56],
    [48.2, 58.7],
    [52.7, 56.9],
    [57.2, 51.9],
    [55.3, 49.6],
    [51.5, 51.7],
    [49.5, 50.8],
  ];
  pave(
    [
      [45.4, 53],
      [50.4, 51.8],
      [54.9, 51.4],
      [53.4, 55.5],
      [48.8, 57],
      [46.7, 55.7],
    ],
    0.061,
  );
  for (const [i, p] of bounds.entries()) {
    const next = bounds[(i + 1) % bounds.length];
    const breaks = i === 0 || i === 8;
    const end = breaks ? interpolate(p, next, 0.66) : next;
    const wall = strip(p, end, 0.46);
    if (grade(wall).some((y) => y < 0.15)) continue;
    civicWorks.block(wall, grade(wall, -0.23), grade(wall, 1.41), stone);
    const coping = strip(p, end, 0.65);
    civicWorks.block(coping, grade(coping, 1.34), grade(coping, 1.54), ashlar);
    const length = Math.hypot(p[0] - end[0], p[1] - end[1]);
    for (let step = 0.47; step < length - 0.22; step += 0.75) {
      const block = strip(
        interpolate(p, end, (step - 0.18) / length),
        interpolate(p, end, (step + 0.18) / length),
        0.42,
      );
      civicWorks.block(block, grade(block, 1.5), grade(block, 1.82), stone);
    }
    const tower = rect(...p, 0.96, 0.96);
    civicWorks.block(tower, grade(tower, -0.19), grade(tower, 2.1), stone);
    const crown = rect(...p, 1.11, 1.11);
    civicWorks.block(crown, grade(crown, 2.07), grade(crown, 2.29), ashlar);
  }

  // An open paved market with short stalls, and broad workshop ranges to the south.
  const stalls: { lot: Lot; roof: Roof; angle: number; rise: number; paint: Paint }[] = [];
  function stall(
    x: number,
    z: number,
    width: number,
    depth: number,
    roof: Roof,
    angle: number,
    rise: number,
    paint: Paint,
  ) {
    stalls.push({ lot: { x, z, width, depth }, roof, angle, rise, paint });
  }
  const ellipse = (oval: Oval, n: number, start = 0) =>
    Array.from({ length: n }, (_, i): Point => {
      const [x, z, w, d] = oval,
        angle = start + (2 * Math.PI * i) / n;
      return [x + w * Math.cos(angle), z + d * Math.sin(angle)];
    });
  const court = ellipse([25.1, 32.2, 4.0, 2.56], 14);
  for (const [i, p] of court.entries()) pave([[25.1, 32.2], p, court[(i + 1) % court.length]], 0.068);
  for (const [i, [x, z]] of ellipse([25.1, 32.2, 4.31, 2.74], 10, 0.3).entries()) {
    if (i !== 5 && i !== 6) stall(x, z, 1.22, 0.88, 'hip', i * 0.63, 0.65, riverWard);
  }
  stall(48.6, 55.1, 2.43, 2.35, 'tower', 0.27, 3.75, civic);
  stall(52.4, 53.9, 2.51, 1.94, 'flat', -0.64, 2.35, civic);
  stall(46.8, 55.4, 1.03, 1.35, 'flat', 0.28, 2.28, civic);
  for (const [x, z, w, d, angle] of [
    [19, 69, 6.3, 2.7, -0.81],
    [27.8, 66.2, 5.4, 2.45, -0.67],
    [29.8, 74.0, 4.4, 3.1, -0.64],
    [38, 72.2, 5.2, 3.4, -0.67],
    [38.8, 80, 6.3, 2.8, -0.17],
    [46, 78.9, 5.9, 2.67, -0.32],
    [51, 73.2, 5.5, 3, -0.34],
    [55, 81, 5.2, 3.1, -0.31],
    [59.5, 75, 5.9, 2.92, -0.13],
    [65.2, 71.7, 4.9, 2.5, 0.44],
  ]) {
    stall(x, z, w, d, 'gable', angle, 1.97, workshop);
    const stackX = x - 0.3 * w * Math.cos(angle),
      stackZ = z - 0.3 * w * Math.sin(angle);
    const stack = ellipse([stackX, stackZ, 0.43, 0.43], 8);
    if (grade(stack).some((y) => y < 0.12)) continue;
    const foot = Math.max(...grade(stack));
    industry.block(
      stack,
      stack.map(() => foot - 0.31),
      stack.map(() => foot + 3.83),
      stone,
    );
    industry.block(
      ellipse([stackX, stackZ, 0.49, 0.49], 8),
      stack.map(() => foot + 3.8),
      stack.map(() => foot + 3.91),
      ashlar,
    );
  }

  // Generated frontage follows the roads and leaves the surveyed open areas legible.
  const placed: Lot[] = [];
  function build(lot: Lot, roof: Roof, rotation: number, rise: number, paint: Paint, authored = false) {
    const sin = Math.sin(rotation),
      cos = Math.cos(rotation);
    const project = rotation
      ? ([x, z]: Point): Point => [
          lot.x + (x - lot.x) * cos - (z - lot.z) * sin,
          lot.z + (x - lot.x) * sin + (z - lot.z) * cos,
        ]
      : same;
    const corners = rect(lot.x, lot.z, lot.width + 0.25, lot.depth + 0.25).map(project);
    if (corners.some(([x, z]) => x < 0.5 || x > 119.5 || z < 0.5 || z > 89.5 || height(x, z) < 0.22)) return;
    if (
      !authored &&
      placed.some(
        (p) =>
          Math.hypot(p.x - lot.x, p.z - lot.z) <
          (Math.max(p.width, p.depth) + Math.max(lot.width, lot.depth)) * 0.61,
      )
    )
      return;
    placed.push(lot);
    house(lot, roof, project, rise, paint);
  }
  for (const { lot, roof, angle, rise, paint } of stalls) build(lot, roof, angle, rise, paint, true);

  for (let j = 0; j < 43; j++)
    for (let i = 0; i < 58; i++) {
      const sample = (channel: number) => plantSample(i, j, 317, channel);
      const x = (i + 0.18 + sample(0) * 0.65) * 2.07,
        z = (j + 0.18 + sample(1) * 0.65) * 2.07;
      const inNorth = within(x, z, [48, 20, 52, 30]);
      const inSouth = Math.min(within(x, z, [47, 63, 36, 21]), within(x, z, [77, 56.4, 38, 9.1]));
      if (Math.min(inNorth, inSouth) > 1 + 0.07 * sample(2)) continue;
      if ([openGround, quarry, market, citadel, ...mounds].some((oval) => within(x, z, oval) < 1.12))
        continue;
      const nearest = roadEdges.reduce(
        (best, road) => {
          const distance = Math.sqrt(waterSegmentDistanceSq(x, z, road.a, road.b)) - road.width * 0.5;
          return distance < best.distance ? { distance, angle: road.angle } : best;
        },
        { distance: Infinity, angle: 0 },
      );
      const bank = waterLineDistance(river, x, z);
      if (nearest.distance < 0.94 || (nearest.distance > 4.4 && bank > 4.3)) continue;
      if (sample(3) > (nearest.distance < 2.6 || bank < 4.3 ? 0.94 : 0.63)) continue;
      const width = 1.09 + sample(4) * 0.83,
        depth = 0.84 + sample(5) * 0.81;
      const roof = sample(6) < 0.16 ? 'flat' : sample(6) < 0.42 ? 'hip' : 'gable';
      build(
        { x, z, width, depth },
        roof,
        nearest.angle,
        0.81 + sample(7) * 0.69,
        bank < 4.4 ? riverWard : inSouth < inNorth && z > 66 ? workshop : slate,
      );
    }

  city.add(
    roads.mesh('Paving and open courts', false),
    crossing.mesh('Masonry river crossing'),
    civicWorks.mesh('Central enclosure walls'),
    industry.mesh('Workshop stacks'),
  );
  return city;
}
