import * as THREE from 'three';
import {
  architectureSurface as finish,
  shadeArchitecture,
} from '../../../assets/architecture/micro-surfaces.ts';
import { buildVegetation, type PlantInstance } from '../../../engine/renderer/vegetation.ts';
import type { Point } from '../../../engine/series/atlas-types.ts';
import { waterLineDistance } from '../../../engine/terrain/water.ts';
import type { buildLetheras } from './letheras-art.ts';

type Height = (x: number, z: number) => number;
type House = Parameters<typeof buildLetheras>[1];
type Town = 'aren' | 'saltoan';
type Finish = (typeof finish)[keyof typeof finish];
type Vertex = readonly [x: number, y: number, z: number];

const dry = 0.12;
const warmStone = 0xd0b085;
const lightStone = 0xe0c6a0;
const mortar = 0xa69a7a;
const coping = 0xbeb18e;
const timber = 0x685541;
const arenPaint = {
  walls: ['d4ba94', 'e2c9a1', 'cfab82', 'dfc8a8'],
  roofs: ['a87859', 'be986f', 'd0af82', '80675a'],
  stone: 'b5a082',
};
const saltoanPaint = {
  walls: ['b4a488', 'c6b79a', 'd2c0a0', 'a6927b'],
  roofs: ['7c5b49', '8e6952', '7f7661', '8d7b68'],
  stone: 'a79b7d',
};
const waytownPaint = {
  walls: ['a28f72', 'b7a485', 'bba990'],
  roofs: ['6e624f', '806853', '997c5e'],
  stone: 'a09172',
};
const northGateZ = 31.5;
const westGate: Point = [55, 35];
const eastGate: Point = [87.5, 39];

const smooth = THREE.MathUtils.smoothstep;
const mix = THREE.MathUtils.lerp;
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const between = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const sample = (x: number, z: number) =>
  THREE.MathUtils.euclideanModulo(Math.sin(x * 48.17 + z * 13.697) * 15124.27, 1);
const vertex = ([x, z]: Point, y: number): Vertex => [x, y, z];
const approachX = (z: number) => 55 + 0.145 * z;
const hills = [
  [70, 20, 4.7, 2.8],
  [78, 16, 4.9, 2.7],
  [85, 12, 4.5, 3.1],
  [93, 8, 5.3, 2.9],
  [101, 4, 4.4, 2.3],
  [75, 25.3, 6.0, 4.2],
] as const;

export function gateTownHeight(id: string, x: number, z: number, ground: number): number {
  if (id !== 'aren' || ground <= 0) return ground;
  const offset = Math.abs(x - approachX(z));
  const section = smooth(z, -3, 3) * (1 - smooth(z, northGateZ - 3, northGateZ + 1));
  const level = 3.25 - 2.25 * smooth(z, 1, 15);
  const road = (1 - smooth(offset, 1.72, 2.3)) * level;
  const ditch = Math.max(0, ground - 0.18) * (1 - smooth(Math.abs(offset - 2.65), 0.22, 0.65)) * 0.64;
  const banks = (1 - smooth(Math.abs(offset - 4.05), 0.37, 0.95)) * (level * 0.36 + 0.87);
  const hill = Math.max(
    ...hills.map(([a, b, base, rise]) => {
      const r = Math.hypot(x - a, (z - b) * 1.12) / base;
      return rise * Math.max(0, 1 - r) ** 1.22;
    }),
  );
  return ground + section * (road + banks - ditch) + hill;
}

function strip(a: Point, b: Point, width: number): Point[] {
  const half = width / (2 * distance(a, b));
  const dx = (b[1] - a[1]) * half,
    dz = (a[0] - b[0]) * half;
  return [
    [a[0] + dx, a[1] + dz],
    [b[0] + dx, b[1] + dz],
    [b[0] - dx, b[1] - dz],
    [a[0] - dx, a[1] - dz],
  ];
}

const rectangle = (x: number, z: number, width: number, depth: number) =>
  strip([x - width / 2, z], [x + width / 2, z], depth);

function sections(path: readonly Point[], step: number, draw: (a: Point, b: Point) => void) {
  for (let i = 1; i < path.length; i++) {
    const start = path[i - 1],
      end = path[i];
    const count = Math.ceil(distance(start, end) / step);
    for (let j = 0; j < count; j++)
      draw(between(start, end, j / count), between(start, end, (j + 1) / count));
  }
}

function layer() {
  const positions: number[] = [],
    colors: number[] = [],
    tags: number[] = [];
  const color = new THREE.Color();
  function face(points: readonly Vertex[], shade: number, texture: Finish, horizontal = false) {
    color.setHex(shade);
    const a = points[0];
    const b = points.find((p) => Math.hypot(p[0] - a[0], p[2] - a[2]) > 1e-5) ?? a;
    const width = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    for (let i = 1; i < points.length - 1; i++) {
      for (const point of [a, points[i], points[i + 1]]) {
        const [x, y, z] = point;
        positions.push(x, y, z);
        colors.push(color.r, color.g, color.b);
        const u = ((x - a[0]) * (b[0] - a[0]) + (z - a[2]) * (b[2] - a[2])) / width;
        tags.push(horizontal ? x : u, horizontal ? z : y, texture, 1);
      }
    }
  }
  function block(
    lower: readonly Vertex[],
    upper: readonly Vertex[],
    shade: number,
    texture: Finish,
    cap = texture,
  ) {
    for (let i = 0; i < lower.length; i++) {
      const j = (i + 1) % lower.length;
      face([lower[i], upper[i], upper[j], lower[j]], shade, texture);
    }
    face(upper.toReversed(), shade, cap, true);
  }
  function prism(outline: Point[], low: number, high: number, shade: number, texture: Finish, cap = texture) {
    block(
      outline.map((p) => vertex(p, low)),
      outline.map((p) => vertex(p, high)),
      shade,
      texture,
      cap,
    );
  }
  function add(group: THREE.Group, name: string, shadow = true) {
    if (!positions.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('architecture', new THREE.Float32BufferAttribute(tags, 4));
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 });
    shadeArchitecture(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return { add, block, face, prism };
}
type Layer = ReturnType<typeof layer>;

function arch(
  gate: Layer,
  local: (u: number, v: number) => Point,
  base: number,
  span: number,
  depth: number,
  spring: number,
  crown: number,
  stone: number,
  band: number,
) {
  const sill = (u: number) => base + spring + (crown - spring) * Math.sqrt(Math.max(0, 1 - (u / span) ** 2));
  function segment(
    a: number,
    b: number,
    front: number,
    back: number,
    floorA: number,
    floorB: number,
    roofA: number,
    roofB: number,
    tint: number,
  ) {
    const outline = [local(a, front), local(b, front), local(b, back), local(a, back)];
    const lower = [floorA, floorB, floorB, floorA].map((y, i) => vertex(outline[i], y));
    const upper = [roofA, roofB, roofB, roofA].map((y, i) => vertex(outline[i], y));
    gate.block(lower, upper, tint, finish.masonry);
    gate.face(lower, tint, finish.masonry);
  }
  const top = base + crown + 0.74;
  for (let n = 0; n < 24; n++) {
    const a = mix(-span, span, n / 24),
      b = mix(-span, span, (n + 1) / 24);
    const floorA = sill(a),
      floorB = sill(b);
    segment(a, b, -depth, depth, floorA + 0.23, floorB + 0.23, top, top, stone);
    segment(a, b, -depth - 0.1, depth + 0.1, floorA, floorB, floorA + 0.23, floorB + 0.23, band);
  }
  for (const side of [-1, 1]) {
    const edges = [span * side, (span + 0.82) * side].sort((a, b) => a - b);
    segment(edges[0], edges[1], -depth, depth, base - 1.3, base - 1.3, top, top, stone);
  }
}

export function buildGateTown(id: Town, height: Height, house: House): THREE.Group {
  const city = new THREE.Group();
  city.name = id === 'aren' ? 'Aren' : 'Saltoan';
  const roads = layer(),
    walls = layer(),
    gates = layer(),
    works = layer(),
    open = layer();
  const ground = (point: Point) => height(...point);
  const isDry = (points: readonly Point[]) => points.every((p) => ground(p) > dry);
  const reserved: { path: readonly Point[]; setback: number }[] = [];
  function pave(path: readonly Point[], width: number, shade: number, lift = 0.075) {
    reserved.push({ path, setback: width / 2 + 0.4 });
    sections(path, 0.48, (a, b) => {
      const plot = strip(a, b, width);
      if (isDry(plot))
        roads.face(
          plot.toReversed().map((p) => vertex(p, ground(p) + lift)),
          shade,
          finish.paving,
          true,
        );
    });
  }

  function rampart(
    path: readonly Point[],
    height: number,
    footWidth: number,
    crownWidth: number,
    stone: number,
    band: number,
    crenels: boolean,
  ) {
    sections(path, 0.76, (a, b) => {
      const foot = strip(a, b, footWidth),
        crown = strip(a, b, crownWidth);
      if (!isDry(foot)) return;
      const top = crown.map((p) => ground(p) + height);
      walls.block(
        foot.map((p) => vertex(p, ground(p) - 0.43)),
        crown.map((p, i) => vertex(p, top[i])),
        stone,
        finish.masonry,
        finish.paving,
      );
      const lip = strip(a, b, crownWidth + 0.19);
      walls.block(
        lip.map((p, i) => vertex(p, top[i] - 0.07)),
        lip.map((p, i) => vertex(p, top[i] + 0.12)),
        band,
        finish.masonry,
      );
      if (crenels && sample(a[0], a[1]) > 0.39) {
        const teeth = strip(between(a, b, 0.18), between(a, b, 0.83), crownWidth * 0.73);
        walls.block(
          teeth.map((p, i) => vertex(p, top[i] + 0.11)),
          teeth.map((p, i) => vertex(p, top[i] + 0.43)),
          band,
          finish.masonry,
        );
      }
    });
  }

  function housing(
    boundary: readonly Point[],
    step: number,
    palette: Parameters<House>[4],
    roof: (seed: number) => Parameters<House>[1],
    rise: number,
    rotation: number,
    irregularity = 0.7,
  ) {
    const xs = boundary.map((p) => p[0]),
      zs = boundary.map((p) => p[1]);
    const closed = [...boundary, boundary[0]];
    const inside = (x: number, z: number) => {
      let result = false;
      for (let i = 1; i < closed.length; i++) {
        const a = closed[i - 1],
          b = closed[i];
        if (a[1] > z !== b[1] > z && x < a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]))
          result = !result;
      }
      return result;
    };
    for (let a = Math.min(...xs); a < Math.max(...xs); a += step) {
      for (let b = Math.min(...zs); b < Math.max(...zs); b += step) {
        const x = a + sample(a, b) * irregularity,
          z = b + sample(b, a) * irregularity;
        const seed = sample(a + 0.2, b - 0.9);
        const width = step * (0.43 + seed * 0.18),
          depth = step * (0.49 + sample(a + 0.2, b) * 0.17);
        const setback = Math.hypot(width, depth) / 2 + 0.22;
        if (!inside(x, z) || waterLineDistance(closed, x, z) < setback) continue;
        if (reserved.some(({ path, setback: half }) => waterLineDistance(path, x, z) < half + setback))
          continue;
        const bearing = rotation + (sample(b + 1, a) - 0.5) * irregularity;
        const cosine = Math.cos(bearing),
          sine = Math.sin(bearing);
        const project = ([u, v]: Point): Point => [
          x + (u - x) * cosine - (v - z) * sine,
          z + (u - x) * sine + (v - z) * cosine,
        ];
        const probe = [-1, 0, 1].flatMap((i) =>
          [-1, 0, 1].map((j) => project([x + i * (width / 2 + 0.37), z + j * (depth / 2 + 0.37)])),
        );
        if (!isDry(probe)) continue;
        const levels = probe.map(ground);
        if (Math.max(...levels) - Math.min(...levels) > 0.55) continue;
        house({ x, z, width, depth }, roof(seed), project, rise + 0.58 * seed, palette);
      }
    }
  }

  function reedClumps(path: readonly Point[]) {
    const reeds = layer();
    sections(path, 0.65, (a, b) => {
      const [x, z] = between(a, b, sample(...a));
      const y = height(x, z);
      if (y < -0.1 || y > 0.6) return;
      for (let i = 0; i < 6; i++) {
        const slope = sample(x + i, z);
        const sway = (slope - 0.5) * 0.19;
        const h = 0.2 + 0.46 * sample(x, z + i);
        const [dx, dz] = [Math.cos(i) * 0.1, Math.sin(i) * 0.1];
        const vertices: Vertex[] = [
          [x - dx, y - 0.03, z - dz],
          [x + dx, y - 0.03, z + dz],
          [x + sway, y + h, z - sway],
        ];
        const shade = slope > 0.54 ? 0x9a9960 : 0x768247;
        reeds.face(vertices, shade, finish.plain);
        reeds.face(vertices.toReversed(), shade, finish.plain);
      }
    });
    reeds.add(city, 'Floodplain reeds', false);
  }

  if (id === 'aren') {
    const x = approachX(northGateZ);
    const courtZ = 39.2;
    const ring: Point[] = [
      [x - 1.86, northGateZ],
      [39, 32.5],
      [30.5, 41],
      [29, 55],
      [34, 66.5],
      [44, 75],
      [65, 78.5],
      [74, 76],
      [83, 70],
      [93, 60],
      [95, 47],
      [86, 36],
      [75, 32.1],
      [x + 1.86, northGateZ],
    ];
    const portGate: Point = [79, 72.66];
    rampart([...ring.slice(0, 8), [77.8, 73.5]], 2.62, 1.35, 0.83, warmStone, lightStone, true);
    rampart([[80.2, 71.85], ...ring.slice(8)], 2.62, 1.35, 0.83, warmStone, lightStone, true);
    const quayGate = layer();
    arch(
      quayGate,
      (u, v) => [portGate[0] + 0.83 * u + 0.56 * v, portGate[1] - 0.56 * u + 0.83 * v],
      ground(portGate),
      1.4,
      0.66,
      1.24,
      1.9,
      warmStone,
      lightStone,
    );
    quayGate.add(city, 'Aren harbour gate');

    const gateBase = height(x, northGateZ);
    arch(gates, (u, v) => [x + u, northGateZ + v], gateBase, 1.75, 0.84, 1.65, 2.68, warmStone, lightStone);
    for (const side of [-1, 1]) {
      const center = x + side * 3.12;
      const footprint = rectangle(center, northGateZ, 2.75, 3.05);
      const low = Math.min(...footprint.map(ground)) - 0.26;
      const high = gateBase + 4.5;
      if (!isDry(footprint)) continue;
      gates.prism(footprint, low, high, warmStone, finish.masonry);
      gates.prism(rectangle(center, northGateZ, 2.96, 3.19), high - 0.28, high, lightStone, finish.masonry);
      for (const z of [northGateZ - 1.42, northGateZ + 1.42]) {
        gates.prism(rectangle(center, z, 2.96, 0.31), high - 0.03, high + 0.46, warmStone, finish.masonry);
        for (const dx of [-1.22, 0, 1.22]) {
          gates.prism(
            rectangle(center + dx, z, 0.48, 0.36),
            high + 0.45,
            high + 0.79,
            lightStone,
            finish.masonry,
          );
        }
      }
    }

    const remoteZ = 3.6,
      remoteX = approachX(remoteZ);
    const roadArch = layer();
    const remoteBase = Math.min(height(remoteX - 1.9, remoteZ), height(remoteX + 1.9, remoteZ)) + 0.25;
    arch(
      roadArch,
      (u, v) => [remoteX + u, remoteZ + v],
      remoteBase,
      1.93,
      0.53,
      2.1,
      3.13,
      warmStone,
      lightStone,
    );
    roadArch.add(city, 'Balahn road arch');
    const approach: Point[] = [
      [29, -41],
      [37, -30],
      [42, -19],
      [approachX(-3), -3],
      [x, northGateZ],
      [x, courtZ],
      [60, 50],
      [62.5, 63],
      [64, 75],
    ];
    pave(approach, 3.23, 0xcab08d, 0.105);

    const concourse = rectangle(x, courtZ, 15.7, 9.3);
    for (let a = x - 7.85; a < x + 7.84; a += 0.7) {
      for (let b = courtZ - 4.65; b < courtZ + 4.64; b += 0.7) {
        const width = Math.min(0.7, x + 7.85 - a),
          depth = Math.min(0.7, courtZ + 4.65 - b);
        const tile = rectangle(a + width / 2, b + depth / 2, width, depth);
        if (!isDry(tile)) continue;
        const shade = sample(a, b) > 0.84 ? 0xc9a67f : 0xcdb28f;
        open.face(
          tile.toReversed().map((p) => vertex(p, ground(p) + 0.086)),
          shade,
          finish.paving,
          true,
        );
      }
    }
    reserved.push(
      { path: [...concourse, concourse[0]], setback: 2.55 },
      {
        path: [
          [x - 8, courtZ],
          [x + 8, courtZ],
        ],
        setback: 4.68,
      },
    );

    const trees: PlantInstance[] = [];
    for (let z = 6.4; z < 30; z += 2.12) {
      for (const side of [-1, 1]) {
        const x = approachX(z) + side * 4.06;
        const seed = sample(x, z);
        if (height(x, z) > dry)
          trees.push({
            x,
            z,
            y: height(x, z),
            height: 2.55 + seed * 0.62,
            bearing: seed * 6.28,
            shade: seed,
            form: 1,
          });
      }
    }
    const cedars = buildVegetation(trees, [], height);
    cedars.object.name = 'Cedars on the Aren Way banks';
    cedars.update(16, 0);
    city.add(cedars.object);

    const lanes: { path: Point[]; width: number }[] = [
      {
        path: [
          [35, 48],
          [44, 46],
          [53, 48],
          [62, 49.7],
          [72, 48],
          [83, 44],
          [93, 45],
        ],
        width: 1.83,
      },
      {
        path: [
          [34, 58],
          [45, 58],
          [55, 56.8],
          [64, 57],
          [74, 58],
          [85, 55],
          [92, 52],
        ],
        width: 1.42,
      },
      {
        path: [
          [38, 66],
          [47, 68],
          [58, 67.4],
          [65, 67.5],
          [74, 66],
          [81, 66],
        ],
        width: 1.25,
      },
      {
        path: [
          [42, 36],
          [45, 45],
          [47, 53],
          [46, 62],
          [48, 72],
        ],
        width: 1.18,
      },
      {
        path: [
          [49, 37],
          [51, 46],
          [52, 53],
          [52, 61],
          [55, 73],
        ],
        width: 0.91,
      },
      {
        path: [
          [70, 35],
          [71, 44],
          [70, 53],
          [71, 61],
          [68, 74],
        ],
        width: 1.28,
      },
      {
        path: [
          [80, 37],
          [80, 44],
          [78, 53],
          [80, 59],
          [75, 69],
        ],
        width: 0.94,
      },
      {
        path: [
          [87, 41],
          [89, 49],
          [84, 57],
          [85, 65],
        ],
        width: 1.02,
      },
      { path: [[75, 65.9], [77.8, 68.3], portGate, [80.7, 75], [82.2, 76.3]], width: 1.83 },
    ];
    for (const { path, width } of lanes) pave(path, width, 0xc9aa85);
    housing(
      ring,
      2.36,
      arenPaint,
      (seed) => (seed < 0.59 ? 'flat' : seed < 0.89 ? 'gable' : 'hip'),
      1.04,
      -0.08,
      0.69,
    );

    // Follow the coast drawn in the atlas. The quay runs along the shelf and
    // the shorter timber landings extend beyond the first waterline.
    const shore = (x: number) => {
      for (let z = 61; z < 105; z += 0.22) {
        if (height(x, z) < -0.035) return z;
      }
    };
    const quay: Point[] = [];
    for (let x = 72; x <= 92; x += 0.5) {
      const edge = shore(x);
      if (edge !== undefined) quay.push([x, edge - 0.66]);
    }
    sections(quay, 0.39, (a, b) => {
      const footprint = strip(a, b, 1.26);
      const y = Math.max(0.34, ground(a) + 0.08, ground(b) + 0.08);
      works.block(
        footprint.map((p) => vertex(p, ground(p) - 0.31)),
        footprint.map((p) => vertex(p, y)),
        warmStone,
        finish.masonry,
        finish.paving,
      );
    });
    for (const [x, length] of [
      [74.5, 4.5],
      [81, 5.7],
      [87, 4.0],
    ]) {
      const edge = shore(x);
      if (edge === undefined) continue;
      const z = edge - 0.63,
        deck = Math.max(0.39, height(x, z) + 0.14);
      pave(
        [
          [x - 3.8, z - 6.2],
          [x, z - 1.45],
        ],
        1.26,
        0xc9aa85,
      );
      sections(
        [
          [x, z],
          [x, z + length],
        ],
        0.31,
        (a, b) => {
          works.prism(
            strip(a, b, 1.8),
            deck - 0.15,
            deck,
            sample(...a) > 0.74 ? 0xa68161 : 0x947354,
            finish.timber,
          );
        },
      );
      for (const along of [0.41, length * 0.51, length - 0.16]) {
        for (const side of [-1, 1]) {
          const p: Point = [x + side * 0.76, z + along];
          works.prism(rectangle(...p, 0.2, 0.2), ground(p) - 0.22, deck + 0.21, timber, finish.timber);
        }
      }
    }

    open.add(city, 'North gate caravan concourse', false);
    gates.add(city, 'Twin towers at the north gates');
    walls.add(city, 'Aren curtain wall');
    works.add(city, 'Aren harbour quay and landings');
    roads.add(city, 'Raised Aren Way and streets', false);
    return city;
  }

  // The mapped western channel is the schematic canal reach. The principal
  // Catlin course stays in its own mapped floodplain south of the east road.
  const ring: Point[] = [
    [westGate[0], 33.21],
    [54.3, 26],
    [60, 19],
    [70, 17.5],
    [81, 22],
    [86.3, 30],
    [eastGate[0], 37.21],
    [eastGate[0], 40.79],
    [86, 48],
    [77.5, 49],
    [66.5, 47],
    [58, 44.2],
    [westGate[0], 36.79],
  ];
  const eastOpening = 6;
  rampart(ring.slice(0, eastOpening + 1), 1.88, 2.46, 1.28, mortar, coping, false);
  rampart(ring.slice(eastOpening + 1), 1.88, 2.46, 1.28, mortar, coping, false);
  for (const [x, z] of [westGate, eastGate]) {
    const base = height(x, z);
    arch(gates, (u, v) => [x - v, z + u], base, 1.62, 1.08, 1.15, 2.08, mortar, coping);
    for (const side of [-1, 1]) {
      const v = z + side * 1.58,
        sign = x === westGate[0] ? -0.75 : 0.75;
      gates.prism(rectangle(x + sign * 1.09, v, 1.8, 0.17), base + 0.05, base + 1.38, timber, finish.timber);
      const buttress = rectangle(x, z + side * 2.02, 2.44, 1.02);
      if (isDry(buttress))
        gates.prism(buttress, Math.min(...buttress.map(ground)) - 0.37, base + 2.06, mortar, finish.masonry);
    }
  }

  function canalBanks(z: number) {
    let wet = 40;
    while (wet < 53 && height(wet, z) > -0.12) wet += 0.23;
    if (wet >= 53) return;
    let west = wet,
      east = wet;
    while (west > 35 && height(west, z) < 0.25) west -= 0.2;
    while (east < 58 && height(east, z) < 0.25) east += 0.2;
    if (height(west, z) >= 0.25 && height(east, z) >= 0.25) return [west, east] as const;
  }
  const bridge = layer();
  const banks = canalBanks(westGate[1]);
  if (banks) {
    const [west, east] = banks;
    const start = west - 2.05,
      end = Math.max(westGate[0] - 1.09, east + 1.02);
    const low = height(start, westGate[1]) + 0.06,
      high = height(end, westGate[1]) + 0.06;
    const u = (x: number) => (x - start) / (end - start);
    const deck = (x: number) => mix(low, high, u(x)) + 1.27 * Math.sin(Math.PI * u(x)) ** 1.26;
    const midpoint = (west + east) / 2;
    const opening = (x: number) =>
      Math.min(
        deck(x) - 0.26,
        -0.59 + 2.2 * Math.sqrt(Math.max(0, 1 - ((x - midpoint) / ((east - west) * 0.53)) ** 2)),
      );
    const width = 4.72;
    sections(
      [
        [start, westGate[1]],
        [end, westGate[1]],
      ],
      0.34,
      (a, b) => {
        const plot = strip(a, b, width);
        const underside = plot.map((p) => vertex(p, opening(p[0])));
        const top = plot.map((p) => vertex(p, deck(p[0])));
        bridge.block(underside, top, sample(...a) > 0.62 ? 0xb4a78c : mortar, finish.masonry, finish.paving);
        bridge.face(underside, mortar, finish.masonry);
        for (const side of [-1, 1]) {
          const edge = westGate[1] + side * (width / 2 - 0.14);
          const rail = strip([a[0], edge], [b[0], edge], 0.36);
          bridge.block(
            rail.map((p) => vertex(p, deck(p[0]) - 0.05)),
            rail.map((p) => vertex(p, deck(p[0]) + 0.43)),
            coping,
            finish.masonry,
          );
        }
      },
    );
    pave(
      [
        [22, 35],
        [31, 34.7],
        [start, westGate[1]],
      ],
      2.68,
      0xbbaa8b,
    );
  }
  for (const side of [0, 1] as const) {
    const bank: Point[] = [];
    for (let z = 21; z < 47; z += 0.43) {
      const banks = canalBanks(z);
      if (!banks) continue;
      bank.push([banks[side] + (side ? -0.43 : 0.43), z]);
    }
    sections(bank, 0.42, (a, b) => {
      const footprint = strip(a, b, 0.48);
      works.block(
        footprint.map((p) => vertex(p, ground(p) - 0.44)),
        footprint.map((p) => vertex(p, Math.max(0.15, ground(p) + 0.14))),
        sample(...a) > 0.62 ? 0x9c9277 : mortar,
        finish.masonry,
      );
    });
  }

  pave(
    [
      westGate,
      [62, 34.6],
      [69.5, 35.9],
      [79, 36.5],
      eastGate,
      [94, 41.2],
      [102, 47.3],
      [112, 52.2],
      [124, 56.4],
    ],
    2.76,
    0xb8a688,
  );
  for (const [a, b, z] of [
    [56, 83, 26.3],
    [60, 84, 29.7],
    [61, 81, 40.4],
  ]) {
    pave(
      [
        [a, z],
        [(a + b) / 2, z + 0.42],
        [b, z + 1.32],
      ],
      1.01,
      0xb7a789,
    );
  }
  for (const x of [61.5, 67.2, 73.1, 80.1]) {
    pave(
      [
        [x - 1.3, 22],
        [x, 29],
        [x + 0.9, 36],
        [x + 1.6, 45.3],
      ],
      0.91,
      0xb3a184,
    );
  }
  housing(
    ring,
    1.76,
    saltoanPaint,
    (seed) => (seed < 0.17 ? 'flat' : seed < 0.68 ? 'gable' : 'hip'),
    0.91,
    0.15,
    0.39,
  );
  housing(
    [
      [89.7, 34],
      [97.9, 37.8],
      [104.8, 44.6],
      [105, 51],
      [98, 49.8],
      [90, 45.5],
    ],
    1.65,
    waytownPaint,
    (seed) => (seed < 0.22 ? 'flat' : 'gable'),
    0.6,
    0.49,
    0.62,
  );

  const dyke: Point[] = [],
    wetEdge: Point[] = [];
  for (let x = 94; x <= 123; x += 0.69) {
    for (let z = 52; z < 84; z += 0.28) {
      if (height(x, z) >= 0.02) continue;
      dyke.push([x, z - 5.9 + 0.53 * Math.sin(x * 0.87)]);
      wetEdge.push([x, z - 0.68]);
      break;
    }
  }
  const riverDyke = layer();
  sections(dyke, 0.47, (a, b) => {
    const base = strip(a, b, 1.0);
    const top = strip(a, b, 0.39);
    if (!isDry(base)) return;
    const tint = sample(...a) > 0.62 ? 0x989071 : 0xa49a7a;
    riverDyke.block(
      base.map((p) => vertex(p, ground(p) - 0.09)),
      top.map((p) => vertex(p, ground(p) + 0.26 + 0.13 * sample(...p))),
      tint,
      finish.masonry,
    );
  });
  reedClumps(wetEdge);
  reedClumps(wetEdge.map(([x, z]): Point => [x + 0.3, z - 0.43]));
  riverDyke.add(city, 'Catlin floodplain dyke');
  walls.add(city, 'Low battered walls of Saltoan');
  gates.add(city, 'Sunset and Sunrise gates');
  bridge.add(city, 'Korselan Canal stone causeway');
  works.add(city, 'Korselan Canal banks');
  roads.add(city, 'Saltoan streets and the river road', false);
  return city;
}
