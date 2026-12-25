import * as THREE from 'three';
import {
  architectureSurface as surface,
  shadeArchitecture,
} from '../../../assets/architecture/micro-surfaces.ts';
import { buildVegetation, scatterVegetation } from '../../../engine/renderer/vegetation.ts';
import type { Point } from '../../../engine/series/atlas-types.ts';
import { waterLineDistance } from '../../../engine/terrain/water.ts';

type Height = (x: number, z: number) => number;
type Lot = { x: number; z: number; width: number; depth: number };
type Paint = { walls: string[]; roofs: string[]; stone: string };
type Architecture = (
  lot: Lot,
  roof: 'gable' | 'hip' | 'flat' | 'tower',
  project: (point: Point) => Point,
  height: number,
  paint: Paint,
) => void;
type Finish = (typeof surface)[keyof typeof surface];

const earlyPaint = {
  walls: ['baa385', 'cab292', 'b8ad9b'],
  roofs: ['90664f', '835b49', '726456', '76766d'],
  stone: 'a69b88',
};
const laterPaint = {
  walls: ['aaa18f', 'b8ad96', '96938a'],
  roofs: ['454a50', '535963', '68616a', '77695b'],
  stone: '8e8a7b',
};
const sand = new THREE.Color(0xb9a587);
const stone = new THREE.Color(0xa69b87);
const coping = new THREE.Color(0xbeb19a);
const timber = new THREE.Color(0x7d6550);
const found = new THREE.Color(0x8f8573);

const earlyRoads: readonly (readonly Point[])[] = [
  [
    [42, 36],
    [53, 36],
    [67, 37],
    [79, 39],
    [94, 38],
    [107, 39],
  ],
  [
    [53, 40],
    [63, 43],
    [74, 46],
    [87, 47],
    [99, 44],
    [109, 41],
  ],
  [
    [62, 49],
    [67, 43],
    [70, 35],
    [71, 30],
  ],
  [
    [82, 31],
    [81, 39],
    [83, 47],
    [85, 53],
  ],
  [
    [96, 32],
    [94, 38],
    [94, 44],
    [95, 48],
  ],
];
const lateRoads: readonly (readonly Point[])[] = [
  [
    [45, 37],
    [57, 37],
    [73, 36],
    [89, 37],
    [98, 39],
    [113, 40],
    [121, 40],
    [131, 42],
  ],
  [
    [51, 43],
    [63, 44],
    [76, 43],
    [86, 43],
    [95, 44],
    [110, 44],
  ],
  [
    [65, 52],
    [67, 44],
    [66, 37],
    [65, 31],
  ],
  [
    [71, 51],
    [77, 45],
    [82, 37],
    [84, 31],
  ],
  [
    [95, 32],
    [94, 39],
    [97, 46],
    [98, 51],
  ],
  [
    [105, 34],
    [104, 39],
    [106, 47],
  ],
];
// The eastern curtain follows the later sheet; its two runs stop at the road.
const eastWall: readonly (readonly Point[])[] = [
  [
    [97, 30],
    [106, 31],
    [112, 34],
    [114, 38.55],
  ],
  [
    [114, 41.7],
    [113, 45.2],
    [111, 47.5],
    [107, 49.6],
    [104, 50.4],
  ],
];
const northWall: readonly (readonly Point[])[] = [
  [
    [56, 33],
    [62, 31.5],
    [68, 31],
    [70.7, 31],
  ],
  [
    [73.2, 31],
    [79, 30],
    [89, 30.3],
    [98, 31.5],
  ],
];

const interpolate = (a: Point, b: Point, t: number): Point => [
  THREE.MathUtils.lerp(a[0], b[0], t),
  THREE.MathUtils.lerp(a[1], b[1], t),
];
const origin = (point: Point) => point;
const length = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const rect = (x: number, z: number, w: number, d: number): Point[] => [
  [x - w / 2, z - d / 2],
  [x + w / 2, z - d / 2],
  [x + w / 2, z + d / 2],
  [x - w / 2, z + d / 2],
];

function strip(a: Point, b: Point, width: number): Point[] {
  const half = width / (2 * length(a, b));
  const nx = (b[1] - a[1]) * half,
    nz = (a[0] - b[0]) * half;
  return [
    [a[0] + nx, a[1] + nz],
    [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz],
    [a[0] - nx, a[1] - nz],
  ];
}

function segments(
  points: readonly Point[],
  step: number,
  append: (a: Point, b: Point, count: number) => void,
) {
  let count = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    const cells = Math.ceil(length(a, b) / step);
    for (let j = 0; j < cells; j++)
      append(interpolate(a, b, j / cells), interpolate(a, b, (j + 1) / cells), count++);
  }
}

function layer() {
  const positions: number[] = [],
    colors: number[] = [],
    architecture: number[] = [];
  function panel(
    outline: readonly Point[],
    heights: readonly number[],
    color: THREE.Color,
    finish: Finish,
    texture: (i: number) => Point = (i) => outline[i],
  ) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      positions.push(outline[i][0], heights[i], outline[i][1]);
      colors.push(color.r, color.g, color.b);
      architecture.push(...texture(i), finish, 1);
    }
  }
  // All strip and rectangle outlines wind clockwise when viewed from above.
  function top(outline: readonly Point[], heights: readonly number[], color: THREE.Color, finish: Finish) {
    panel(outline.toReversed(), heights.toReversed(), color, finish);
  }
  function block(
    outline: readonly Point[],
    lower: readonly number[],
    upper: readonly number[],
    color: THREE.Color,
    finish: Finish,
    cover = finish,
  ) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const width = length(outline[i], outline[j]);
      const y = Math.min(lower[i], lower[j]);
      const heights = [lower[i], upper[i], upper[j], lower[j]];
      panel([outline[i], outline[i], outline[j], outline[j]], heights, color, finish, (k) => [
        k < 2 ? 0 : width,
        heights[k] - y,
      ]);
    }
    top(outline, upper, color, cover);
  }
  function add(group: THREE.Group, name: string, shadow = true) {
    if (!positions.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('architecture', new THREE.Float32BufferAttribute(architecture, 4));
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93 });
    shadeArchitecture(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return { top, block, add };
}

const fade = THREE.MathUtils.smoothstep;

/** Shape the inner harbour and the headland while retaining the campaign shoreline around the city. */
export function coralHeight(x: number, z: number, rise: number, later: boolean) {
  if (rise <= 0) return rise;
  const inlet = Math.hypot(
    (x - (61 + 0.31 * (z - 53))) / (later ? 7.6 : 6.8),
    (z - 54.8) / (later ? 8.3 : 7.6),
  );
  const floor = (inlet - 0.88) * 2.18;
  const harbour = THREE.MathUtils.lerp(
    rise,
    Math.max(-4 * rise, Math.min(rise, floor)),
    1 - fade(inlet, 1.01, 1.22),
  );
  const headland = (1 - fade(Math.abs(x - 91), 7.15, 15.5)) * fade(z, 41, 46) * (1 - fade(z, 52.4, 57.3));
  const ridge =
    (1 - fade(Math.abs(x - 32), 12, 29)) * (1 - fade(Math.abs(z - 16 + 1.5 * Math.sin(x * 0.27)), 1.3, 7.2));
  const upland = headland * (later ? 2.75 : 4.6) + ridge * (later ? 2.6 : 1.65);
  return harbour + upland * fade(rise, 0.03, 0.95);
}

export function buildCoral(height: Height, house: Architecture, later: boolean): THREE.Group {
  const city = new THREE.Group();
  city.name = 'Coral city plan';
  const streets = layer(),
    waterfront = layer(),
    docks = layer(),
    walls = layer(),
    precinct = layer();
  // Follow the first shore south of each dry lot into the sheltered west bay.
  // The opposite shore stays outside the urban plan.
  const bank = (x: number) => {
    if (height(x, 42) < 0.24) return;
    for (let z = 42.25; z < 61; z += 0.25) if (height(x, z) < 0.06) return z;
  };
  const approaches = (later ? [48.5, 57.5, 68.5] : [55, 65]).flatMap((x) => {
    const shore = bank(x);
    if (shore === undefined || shore < 46) return [];
    const way: readonly Point[] = [
      [x + 0.27, 42.35],
      [x, shore - 2.45],
      [x, shore - 1.14],
    ];
    return [way];
  });
  const roads = [...(later ? lateRoads : earlyRoads), ...approaches];
  const curtain = later ? eastWall : northWall;
  const paint = later ? laterPaint : earlyPaint;
  const roadDistance = (x: number, z: number) =>
    Math.min(...roads.map((road) => waterLineDistance(road, x, z)));
  const wallDistance = (x: number, z: number) =>
    Math.min(...curtain.map((wall) => waterLineDistance(wall, x, z)));
  const ground = (outline: readonly Point[], offset = 0) => outline.map((p) => height(...p) + offset);
  function mound(part: ReturnType<typeof layer>, ring: Point[], floor: number, rise: number, tint = stone) {
    part.block(ring, ground(ring, floor), ground(ring, floor + rise), tint, surface.masonry);
  }
  for (const [i, road] of roads.entries()) {
    segments(road, 0.67, (a, b, j) => {
      const ring = strip(a, b, i === 0 ? 1.51 : 1.04);
      if (ground(ring).some((y) => y < 0.13)) return;
      const color = sand.clone().multiplyScalar(0.9 + 0.11 * Math.sin(i * 5.23 + j * 1.47) ** 2);
      const lift = later && i === 0 && a[0] > 107 ? 0.17 : 0.093 + i * 0.004;
      streets.top(ring, ground(ring, lift), color, surface.paving);
    });
  }
  for (const wall of curtain) {
    segments(wall, 1.29, (a, b, j) => {
      const width = later ? 0.86 : 0.58;
      const ring = strip(a, b, width);
      if (ground(ring).some((y) => y < 0.22)) return;
      const crest = later ? 2.3 : 1.88;
      mound(walls, ring, -0.16, crest + 0.16);
      mound(walls, strip(a, b, width + 0.19), crest - 0.1, 0.16, coping);
      if (j % 2 === 0)
        mound(
          walls,
          strip(interpolate(a, b, 0.15), interpolate(a, b, 0.87), width - 0.1),
          crest,
          later ? 0.45 : 0.31,
        );
    });
    for (const [x, z] of later ? wall : [wall[0], wall.at(-1)!]) {
      const ring = rect(x, z, later ? 1.85 : 1.61, later ? 1.67 : 1.51);
      if (ground(ring).some((y) => y < 0.25)) continue;
      const top = later ? 3.15 : 2.53;
      mound(walls, ring, -0.2, top + 0.2);
      mound(walls, rect(x, z, later ? 2.03 : 1.79, later ? 1.83 : 1.69), top - 0.03, 0.15, coping);
    }
  }

  function quay(landA: Point, landB: Point, waterA: Point, waterB: Point) {
    const ring = [landA, landB, waterB, waterA];
    const crest = ring.map(() => Math.max(0.29, height(...landA), height(...landB)) + 0.11);
    waterfront.block(ring, ground(ring, -0.36), crest, stone, surface.masonry, surface.paving);
    const lip = [interpolate(landA, waterA, 0.82), interpolate(landB, waterB, 0.82), waterB, waterA];
    waterfront.block(
      lip,
      crest,
      crest.map((y) => y + 0.13),
      coping,
      surface.masonry,
    );
  }
  const wharf = later ? [45, 74] : [51, 71];
  for (let x = wharf[0]; x < wharf[1]; x += 0.8) {
    if (x > 54.7 && x < 68.7) continue;
    const a = bank(x),
      b = bank(x + 0.8);
    if (a === undefined || b === undefined || Math.abs(a - b) > 1.35) continue;
    quay([x, a - 1.35], [x + 0.8, b - 1.35], [x, a + 0.14], [x + 0.8, b + 0.14]);
  }
  const harbourEdge = (angle: number) => {
    const point = (d: number): Point => [61 + d * Math.cos(angle), 52.5 + d * Math.sin(angle)];
    for (let d = 2; d < 10; d += 0.12) {
      if (height(...point(d)) >= 0.06) return { shore: point(d - 0.28), land: point(d + 1.03) };
    }
  };
  for (let angle = 3.02; angle < 6.83; angle += 0.115) {
    const a = harbourEdge(angle),
      b = harbourEdge(angle + 0.115);
    if (!a || !b || length(a.shore, b.shore) > 1.1) continue;
    quay(a.land, b.land, a.shore, b.shore);
  }

  function pier(start: Point, end: Point, width: number) {
    const extent = length(start, end);
    if (height(...end) > -0.12) return;
    const level = Math.max(0.33, height(...start)) + 0.19;
    segments([start, end], 0.29, (a, b, j) => {
      const color = timber.clone().multiplyScalar(0.87 + 0.15 * Math.sin(j * 1.61 + start[0]) ** 2);
      const plank = strip(a, interpolate(a, b, 0.97), width);
      docks.block(
        plank,
        plank.map(() => level - 0.11),
        plank.map(() => level),
        color,
        surface.timber,
      );
    });
    const border = strip(start, end, width - 0.16);
    for (const [a, b] of [
      [0, 1],
      [3, 2],
    ])
      for (const d of [1.08, extent - 0.25]) {
        const post = rect(...interpolate(border[a], border[b], d / extent), 0.14, 0.14);
        docks.block(
          post,
          ground(post, -0.27),
          post.map(() => level + 0.27),
          timber,
          surface.timber,
        );
      }
  }
  for (const x of later ? [48.5, 56.5, 62, 70.3] : [53.3, 61.8, 69.5]) {
    const z = bank(x);
    if (z === undefined) continue;
    pier([x, z - 0.69], [x + 0.22, z + (later && x === 62 ? 3.3 : 2.47)], later ? 1.31 : 1.13);
  }
  const quaySide = harbourEdge(6.22);
  if (quaySide) pier(quaySide.land, interpolate(quaySide.shore, [61, 52.5], 0.53), later ? 1.34 : 1.15);

  // Keep the lower quarter free of new roofs in the later illustration. The
  // low masonry marks the change without putting the plate's key on the map.
  const seat: Point = later ? [78.3, 48.75] : [89.5, 50.6];
  const lower: Point = [88.8, 49.4];
  const radius = (x: number, z: number, [a, b]: Point, w: number, d: number) =>
    Math.hypot((x - a) / w, (z - b) / d);
  const court = rect(...seat, 5.5, 3.5);
  if (ground(court).every((y) => y > 0.23)) {
    precinct.block(court, ground(court, -0.29), ground(court, 0.06), sand, surface.masonry, surface.paving);
    house(
      { x: seat[0], z: seat[1], width: 2.9, depth: 2.25 },
      later ? 'hip' : 'tower',
      origin,
      later ? 2.29 : 3.6,
      paint,
    );
    for (const dx of [-2.18, 2.18])
      house({ x: seat[0] + dx, z: seat[1] + 0.23, width: 1.23, depth: 1.95 }, 'hip', origin, 1.51, paint);
  }
  if (later) {
    for (const [i, [x, z, w, d, h]] of [
      [87.5, 47.6, 1.6, 0.49, 0.63],
      [89.8, 47.9, 1.31, 0.54, 0.35],
      [86.7, 49.1, 0.42, 1.71, 0.81],
      [89.6, 50.5, 2.35, 0.54, 0.34],
      [91.35, 48.9, 0.42, 1.93, 0.54],
      [88.65, 49.12, 0.7, 0.81, 0.29],
      [87.95, 50.36, 0.46, 0.36, 0.23],
      [90.02, 48.82, 0.34, 0.37, 0.17],
      [91.44, 50.25, 0.56, 0.45, 0.31],
      [87.12, 50.52, 0.63, 0.51, 0.25],
    ].entries()) {
      const ring = rect(x, z, w, d);
      if (ground(ring).every((y) => y > 0.22))
        mound(precinct, ring, -0.14, h + 0.14, found.clone().multiplyScalar(0.85 + 0.18 * Math.cos(i) ** 2));
    }
  }

  for (let column = 0; column < 25; column++)
    for (let row = 0; row < 10; row++) {
      const x = 50 + column * 2.45 + 0.52 * Math.sin(column * 4.13 + row * 6.91);
      const z = 30.7 + row * 2.54 + 0.44 * Math.sin(column * 6.81 - row * 3.29);
      if (
        radius(x, z, [80, 40], later ? 34 : 31, 14.3) >= 1.05 ||
        radius(x, z, seat, 4.2, 2.7) <= 1 ||
        (later && radius(x, z, lower, 5.55, 3.75) <= 1) ||
        roadDistance(x, z) < 1.68 ||
        wallDistance(x, z) < 1.26
      )
        continue;
      const width = 1.26 + 0.68 * Math.sin(column + row * 4.17) ** 2;
      const depth = 1.35 + 0.57 * Math.sin(column * 3.71 + row) ** 2;
      const angle = 0.24 * Math.sin(x * 0.12 + z * 0.17) + (z > 44 ? 0.22 : -0.04);
      const project = ([a, b]: Point): Point => [
        x + (a - x) * Math.cos(angle) - (b - z) * Math.sin(angle),
        z + (a - x) * Math.sin(angle) + (b - z) * Math.cos(angle),
      ];
      const levels = ground(rect(x, z, width + 0.62, depth + 0.62).map(project));
      if (Math.min(...levels) <= 0.25 || Math.max(...levels) - Math.min(...levels) > 0.76) continue;
      const roof = (column + row) % 4 === 0 ? 'hip' : 'gable';
      house({ x, z, width, depth }, roof, project, 0.85 + 0.75 * Math.sin(x * 4.39 + z * 2.31) ** 2, paint);
    }

  const forest = scatterVegetation({ left: 6, top: 18, right: 55, bottom: 45 }, 2263, {
    spacing: 1.81,
    density(x, z) {
      const canopy = radius(x, z, [29, 30.15], 23.1, 11.8) + 0.08 * Math.sin(x * 0.43 + z * 0.57);
      return 1 - THREE.MathUtils.smoothstep(canopy, 0.67, 1.01);
    },
    excludes: (x, z, size) =>
      height(x, z) < 0.34 || height(x, z + size) < 0.22 || roadDistance(x, z) < size + 1,
    elevation: height,
    height: (_x, _z, sample) => 1.25 + sample * 2.05,
    form: (_x, _z, sample) => Math.floor(sample * 5),
  });
  if (forest.length) {
    const canopy = buildVegetation(forest, [], height, true);
    canopy.object.name = 'Western forest';
    canopy.update(12, 0);
    city.add(canopy.object);
  }
  streets.add(city, 'Coral lanes', false);
  waterfront.add(city, 'Harbour masonry');
  docks.add(city, 'Harbour timber');
  walls.add(city, later ? 'Eastern curtain' : 'Northern curtain');
  precinct.add(city, later ? 'Lower quarter masonry' : 'High court');
  return city;
}
