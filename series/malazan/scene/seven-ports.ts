import * as THREE from 'three';
import {
  architectureSurface as surface,
  shadeArchitecture,
} from '../../../assets/architecture/micro-surfaces.ts';
import { buildVegetation, type PlantInstance } from '../../../engine/renderer/vegetation.ts';
import type { Point } from '../../../engine/series/atlas-types.ts';
import { waterLineDistance } from '../../../engine/terrain/water.ts';
import type { buildLetheras } from './letheras-art.ts';

type Port = 'hissar' | 'ehrlitan';
type Height = (x: number, z: number) => number;
type House = Parameters<typeof buildLetheras>[1];
type Finish = (typeof surface)[keyof typeof surface];
type Vertex = readonly [number, number, number];
type Layer = ReturnType<typeof layer>;

const hissarPaint = {
  walls: ['d0ae80', 'dfc098', 'c7a17b', 'd3b38a'],
  roofs: ['aa7156', '8b5944', 'b8885f', '94735a'],
  stone: 'b69572',
};
const ehrlitanPaint = {
  walls: ['e8dfc7', 'ded8c9', 'd1c7ae', 'f0e5d1'],
  roofs: ['ac9b84', 'c6bca7', 'b6937b', 'a69b8f'],
  stone: 'c3b6a0',
};
const tan = 0xc0a182,
  edge = 0x8d7258,
  ivory = 0xddd4bd,
  marble = 0xe5ddd1;
const hill: Point = [65, 45];
const dry = 0.15;
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mix = (a: Point, b: Point, t: number): Point => [
  THREE.MathUtils.lerp(a[0], b[0], t),
  THREE.MathUtils.lerp(a[1], b[1], t),
];
const point = ([x, z]: Point, y: number): Vertex => [x, y, z];
const seed = (x: number, z: number) =>
  THREE.MathUtils.euclideanModulo(Math.sin(x * 6.739 + z * 29.701) * 5812.317, 1);
const smooth = THREE.MathUtils.smoothstep;

const jenRadius = (x: number, z: number) =>
  Math.hypot((x - hill[0]) / 22, (z - hill[1]) / 15) +
  0.035 * Math.sin((x - 62) * 0.42 + 0.45 * Math.cos(z * 0.61));

export function portRise(id: string, x: number, z: number) {
  if (id === 'hissar') {
    const shoulder = Math.hypot((x - 55) / 28, (z - 27) / 20);
    const rise = Math.hypot((x - 48) / 39, (z - 44) / 28);
    return 4.05 * (1 - smooth(shoulder, 0.26, 1.04)) + 1.45 * (1 - smooth(rise, 0.22, 1.12));
  }
  if (id === 'ehrlitan') {
    const r = jenRadius(x, z);
    const mesa = 8.45 * (1 - smooth(r, 0.49, 1.28));
    const rim = 0.31 * Math.sin(x * 0.49 - z * 0.23) * Math.cos(z * 0.62) * (1 - smooth(r, 0.36, 1.09));
    const ridge = Math.hypot((x - 118) / 25, (z - 33 + 3 * Math.sin(x * 0.31)) / 9.5);
    return mesa + rim + (1 - smooth(ridge, 0.21, 1)) * (3.9 + 0.71 * Math.cos(x * 0.59));
  }
  return 0;
}

function strip(a: Point, b: Point, width: number): Point[] {
  const half = width / (2 * distance(a, b));
  const x = (b[1] - a[1]) * half,
    z = (a[0] - b[0]) * half;
  return [
    [a[0] + x, a[1] + z],
    [b[0] + x, b[1] + z],
    [b[0] - x, b[1] - z],
    [a[0] - x, a[1] - z],
  ];
}

function rect([x, z]: Point, width: number, depth: number): Point[] {
  return strip([x - width / 2, z], [x + width / 2, z], depth);
}

function layer() {
  const positions: number[] = [],
    colors: number[] = [],
    architecture: number[] = [];
  const color = new THREE.Color();
  function face(points: readonly Vertex[], tint: number, finish: Finish) {
    const [a, b, c] = points;
    const normal = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      .cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]))
      .normalize();
    const across = new THREE.Vector3(-normal.z, 0, normal.x);
    const horizontal = Math.abs(normal.y) > 0.7 || across.lengthSq() < 1e-5;
    across.normalize();
    const up = new THREE.Vector3().crossVectors(normal, across);
    if (up.y < 0) up.negate();
    color.setHex(tint);
    for (let i = 1; i < points.length - 1; i++) {
      for (const p of [a, points[i], points[i + 1]]) {
        positions.push(...p);
        colors.push(color.r, color.g, color.b);
        const axis = (v: THREE.Vector3) => v.x * p[0] + v.y * p[1] + v.z * p[2];
        architecture.push(horizontal ? p[0] : axis(across), horizontal ? p[2] : axis(up), finish, 1);
      }
    }
  }
  function top(outline: readonly Point[], levels: readonly number[], tint: number, finish: Finish) {
    face(outline.map((p, i) => point(p, levels[i])).reverse(), tint, finish);
  }
  function block(
    outline: readonly Point[],
    lower: readonly number[],
    upper: readonly number[],
    tint: number,
    finish: Finish,
    cap = finish,
  ) {
    const low = outline.map((p, i) => point(p, lower[i])),
      high = outline.map((p, i) => point(p, upper[i]));
    for (let i = 0; i < outline.length; i++) {
      const j = (i + 1) % outline.length;
      face([low[i], high[i], high[j], low[j]], tint, finish);
    }
    top(outline, upper, tint, cap);
  }
  function add(group: THREE.Group, name: string, castShadow = true) {
    if (!positions.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('architecture', new THREE.Float32BufferAttribute(architecture, 4));
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      side: THREE.DoubleSide,
    });
    shadeArchitecture(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return { face, top, block, add };
}

export function buildSevenPort(id: Port, height: Height, house: House): THREE.Group {
  const city = new THREE.Group();
  city.name = id === 'hissar' ? 'Hissar city plan' : 'Ehrlitan city plan';
  const roads = layer(),
    drains = layer(),
    civic = layer(),
    waterfront = layer(),
    piers = layer(),
    plots = layer(),
    shades = layer();
  const rampEdges = layer();
  const trees: PlantInstance[] = [];
  const lanes: { path: readonly Point[]; width: number }[] = [];
  const exclusions: { p: Point; w: number; d: number }[] = [];
  const ground = (p: Point) => height(...p);
  const above = (outline: readonly Point[], offset: number) => outline.map((p) => ground(p) + offset);
  const dryLand = (outline: readonly Point[]) => outline.every((p) => ground(p) > dry);
  const occupy = (p: Point, w: number, d: number) => exclusions.push({ p, w, d });
  function solid(
    part: Layer,
    outline: Point[],
    lo: number,
    hi: number,
    tint: number,
    tag: Finish = surface.masonry,
  ) {
    part.block(
      outline,
      outline.map(() => lo),
      outline.map(() => hi),
      tint,
      tag,
    );
  }
  function curb(part: Layer, outline: Point[], lo: number, hi: number, tint: number) {
    if (dryLand(outline))
      part.block(outline, above(outline, lo), above(outline, hi), tint, surface.masonry, surface.paving);
  }
  function pave(
    part: Layer,
    path: readonly Point[],
    width: number,
    tint: number,
    finish: Finish = surface.paving,
    offset = 0.065,
  ) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      const steps = Math.ceil(distance(a, b) / 0.72);
      for (let j = 0; j < steps; j++) {
        const outline = strip(mix(a, b, j / steps), mix(a, b, (j + 1) / steps), width);
        if (dryLand(outline)) part.top(outline, above(outline, offset), tint, finish);
      }
    }
  }
  function street(path: readonly Point[], width: number, tint: number, finish: Finish = surface.paving) {
    pave(roads, path, width, tint, finish);
    lanes.push({ path, width });
  }
  function tree(x: number, z: number, size: number) {
    const y = height(x, z);
    if (y > dry)
      trees.push({
        x,
        y,
        z,
        height: size,
        bearing: seed(x, z) * Math.PI * 2,
        form: 2,
        shade: 0.62 + seed(z, x) * 0.32,
      });
  }

  // Trace the same first connected bank used by the enlarged atlas coast.
  const east = id === 'hissar' ? 1 : -1;
  const shoreStart = id === 'hissar' ? 70 : 38;
  function bank(z: number) {
    if (height(shoreStart, z) < 0.24) return;
    for (let step = 0.25; step <= (id === 'hissar' ? 45 : 33); step += 0.25) {
      const x = shoreStart + east * step;
      if (height(x, z) < 0.075) return x;
    }
  }
  const shoreRoad: Point[] = [];
  for (let z = 28; z <= 61; z += 0.75) {
    const x = bank(z);
    if (x !== undefined) shoreRoad.push([x - east * 2.45, z]);
  }
  street(shoreRoad, 1.55, id === 'hissar' ? 0xbc9d77 : 0xc9bba2);
  for (const z of id === 'hissar' ? [36, 45, 55] : [34, 46, 55]) {
    const x = bank(z);
    if (x === undefined) continue;
    // At a slanted shore the central bank sample can leave the corner
    // of the stone apron seaward. Slide it onto the same dry shelf.
    let margin = 1.32;
    while (margin < 3.4 && !dryLand(rect([x - east * margin, z], 1.65, 3.12))) margin += 0.18;
    const quay: Point = [x - east * margin, z];
    const apron = rect(quay, 1.65, 3.12);
    const deck = Math.max(0.43, ground(quay) + 0.13);
    if (!dryLand(apron)) continue;
    waterfront.block(
      apron,
      above(apron, -0.14),
      apron.map(() => deck),
      id === 'hissar' ? tan : ivory,
      surface.masonry,
      surface.paving,
    );
    occupy(quay, 4, 3.8);
    const start = quay[0] + east * 0.55,
      end = x + east * (2.95 + seed(z, x));
    for (let j = 0; j < 12; j++) {
      const a = THREE.MathUtils.lerp(start, end, j / 12),
        b = THREE.MathUtils.lerp(start, end, (j + 1) / 12) - east * 0.012;
      solid(
        piers,
        rect([(a + b) / 2, z], Math.abs(b - a), 1.58),
        deck - 0.12,
        deck + 0.015,
        j % 3 ? 0x987352 : 0xb18c65,
        surface.timber,
      );
    }
    for (const a of [start, (start + end) / 2, end]) {
      for (const side of [-0.67, 0.67]) {
        const p: Point = [a, z + side];
        solid(piers, rect(p, 0.17, 0.17), ground(p) - 0.16, deck + 0.19, 0x79563b, surface.timber);
      }
    }
  }

  if (id === 'hissar') {
    const main: Point[] = [
      [28, 47],
      [75, 47],
    ];
    const coastal = bank(47);
    if (coastal !== undefined) main.push([coastal - 2.5, 47]);
    street(main, 2.28, 0xd7bc93);
    street(
      [
        [13, 49.1],
        [19, 48.3],
        [28, 47],
      ],
      0.82,
      0xb99b72,
      surface.plain,
    );
    for (const side of [-1, 1]) {
      pave(
        drains,
        [
          [28, 47 + side * 0.94],
          [73, 47 + side * 0.94],
        ],
        0.13,
        0x977b5d,
        surface.paving,
        0.073,
      );
      for (let x = 33; x < 67; x += 3.15) tree(x, 47 + side * 1.65, 2.05 + seed(x, side) * 0.69);
      for (let x = 15; x < 30; x += 1.4)
        tree(x, 48.1 + side * (2.1 + seed(x, side) * 2.5), 0.38 + seed(side, x) * 0.34);
    }
    for (const path of [
      [
        [43, 31],
        [52, 34],
        [62, 36],
        [75, 39],
      ],
      [
        [52, 34],
        [52, 38],
        [53, 46],
      ],
      [
        [62, 36],
        [61, 41],
        [62, 47],
      ],
      [
        [71, 38],
        [70, 43],
        [70, 60],
      ],
      [
        [32, 37],
        [42, 39],
        [49, 41],
        [58, 42],
        [68, 42],
      ],
      [
        [32, 53],
        [46, 54],
        [58, 55],
        [73, 57],
        [78, 53],
      ],
      [
        [47, 53],
        [47, 61],
      ],
      [
        [58, 47],
        [57, 63],
      ],
      [
        [33, 59],
        [44, 61],
        [58, 63],
        [67, 63],
        [76, 58],
      ],
    ] satisfies Point[][])
      street(path, 1.03, 0xbea27e);
    pave(
      drains,
      [
        [43, 31.42],
        [52, 34.42],
        [62, 36.42],
        [75, 39.42],
      ],
      0.14,
      edge,
      surface.paving,
      0.077,
    );

    const palace: Point = [54, 25.5];
    const enclosure = rect(palace, 13.5, 8.5);
    const yard = Math.max(...above(enclosure, 0)) + 0.13;
    civic.block(
      enclosure,
      above(enclosure, -0.15),
      enclosure.map(() => yard),
      0xb49672,
      surface.masonry,
      surface.paving,
    );
    for (const [a, b] of [
      [
        [47.25, 21.25],
        [60.75, 21.25],
      ],
      [
        [47.25, 21.25],
        [47.25, 29.75],
      ],
      [
        [60.75, 21.25],
        [60.75, 29.75],
      ],
      [
        [47.25, 29.75],
        [53.0, 29.75],
      ],
      [
        [55.15, 29.75],
        [60.75, 29.75],
      ],
    ] satisfies [Point, Point][]) {
      solid(civic, strip(a, b, 0.48), yard - 0.1, yard + 1.17, 0xc6a782);
      solid(civic, strip(a, b, 0.62), yard + 1.15, yard + 1.3, 0xd9bc92);
    }
    for (const [p, w, d, h] of [
      [palace, 7.6, 4.25, 2.36],
      [[48.3, 22.3], 1.55, 1.55, 2.5],
      [[59.7, 22.3], 1.55, 1.55, 2.45],
    ] as const) {
      solid(civic, rect(p, w, d), yard, yard + h, 0xd6b68b, surface.plaster);
      solid(civic, rect(p, w + 0.25, d + 0.23), yard + h - 0.17, yard + h + 0.12, 0xc6a47f);
    }
    street(
      [
        [54, 30],
        [54, 32],
        [52, 34],
      ],
      1.21,
      0xcdb08b,
    );
    occupy(palace, 14.4, 9.4);

    for (const p of [
      [37, 42],
      [44, 42.6],
      [37, 51.3],
      [44, 51.9],
      [51, 51.1],
    ] satisfies Point[]) {
      const garden = rect(p, 5.65, 3.35);
      if (!dryLand(garden)) continue;
      plots.top(garden, above(garden, 0.068), 0x918861, surface.plain);
      for (let i = 0; i < garden.length; i++)
        curb(plots, strip(garden[i], garden[(i + 1) % 4], 0.14), 0.035, 0.26, 0xc0a477);
      tree(p[0] - 1.21, p[1] + 0.37, 2.1);
      tree(p[0] + 1.51, p[1] - 0.62, 2.4);
      house(
        { x: p[0] + 0.33, z: p[1] - 0.67, width: 1.88, depth: 0.96 },
        'flat',
        (p) => p,
        0.91,
        hissarPaint,
      );
      occupy(p, 6, 3.8);
    }

    const canvas = [0x9f5e48, 0xba8353, 0x6f837d, 0xbba786];
    for (let i = 0; i < 13; i++) {
      const x = 54.5 + i * 1.62,
        z = 34.5 + (x - 54.5) * 0.24;
      const p: Point = [x, z];
      if (!dryLand(rect(p, 1.38, 1.28))) continue;
      house({ x, z: z - 0.45, width: 1.4, depth: 1.3 }, 'flat', (p) => p, 1.37, hissarPaint);
      const rear = height(x, z) + 1.2,
        front = rear - 0.26,
        near = z + 0.16,
        far = z + 1.39;
      for (let band = 0; band < 5; band++) {
        const left = x - 0.72 + band * 0.288,
          right = left + 0.288;
        const tint = band % 2 === 0 ? canvas[i % canvas.length] : 0xd2ba96;
        shades.face(
          [
            [left, rear, near],
            [left, front, far],
            [right, front, far],
            [right, rear, near],
          ],
          tint,
          surface.plain,
        );
        shades.face(
          [
            [left, front, far],
            [left, front - 0.14, far],
            [right, front - 0.14, far],
            [right, front, far],
          ],
          tint,
          surface.plain,
        );
      }
      for (const xPost of [x - 0.68, x + 0.68]) {
        solid(shades, rect([xPost, far], 0.065, 0.065), height(xPost, far), front, 0x6f4d36, surface.timber);
      }
      occupy(p, 1.72, 2.82);
    }
  } else {
    const rampPaths: readonly (readonly Point[])[] = [
      [
        [28, 48],
        [39, 48],
        [44, 42],
        [49, 38],
        [56, 38],
        [60, 42],
        [64, 44],
      ],
      [
        [31, 55],
        [43, 56],
        [52, 53],
        [56, 48],
        [59, 46],
        [64, 45],
      ],
      [
        [63, 44],
        [71, 43],
        [78, 46],
        [87, 46],
        [96, 46],
      ],
    ];
    for (const path of rampPaths) street(path, 1.82, 0xd7c9ad);
    for (const path of rampPaths.slice(0, 2)) {
      for (let i = 2; i < path.length - 1; i++) {
        const a = path[i - 1],
          b = path[i],
          length = distance(a, b);
        const start: Point = [a[0] + (0.99 * (a[1] - b[1])) / length, a[1] + (0.99 * (b[0] - a[0])) / length];
        const end: Point = [b[0] + start[0] - a[0], b[1] + start[1] - a[1]];
        const steps = Math.ceil(length / 0.76);
        for (let j = 0; j < steps; j++) {
          const outline = strip(mix(start, end, j / steps), mix(start, end, (j + 1) / steps), 0.23);
          curb(rampEdges, outline, -0.16, 0.39, ivory);
        }
      }
    }
    const approach: Point[] = [
      [96, 46],
      [103, 46.25],
      [115, 48.6],
      [125, 50.2],
    ];
    street(approach, 1.46, 0xbb896b, surface.plain);
    for (const path of [
      [
        [27, 34],
        [35, 36],
        [43, 36],
        [51, 33],
        [62, 30],
        [73, 32],
        [83, 36],
        [91, 43],
      ],
      [
        [31, 43],
        [35, 40],
        [39, 38],
        [44, 36],
      ],
      [
        [41, 48],
        [41, 41],
        [44, 34],
      ],
      [
        [29, 53],
        [36, 52],
        [42, 51],
        [48, 48],
      ],
      [
        [34, 59],
        [42, 62],
        [53, 61],
        [63, 59],
        [74, 59],
        [84, 55],
        [91, 49],
      ],
      [
        [49, 50],
        [50, 57],
        [51, 64],
      ],
      [
        [74, 49],
        [75, 54],
        [76, 61],
      ],
      [
        [83, 47],
        [83, 54],
        [86, 59],
      ],
    ] satisfies Point[][])
      street(path, 1.03, 0xbfb098);

    for (const [x, z, h] of [
      [62.6, 40.6, 2.43],
      [68.1, 41.8, 1.38],
      [67.8, 48.1, 1.95],
      [63, 49.9, 0.86],
    ]) {
      const p: Point = [x, z];
      const foot = rect(p, 2.1, 2.1);
      const base = Math.max(...above(foot, 0)) + 0.08;
      civic.block(
        foot,
        above(foot, -0.13),
        foot.map(() => base + 0.21),
        ivory,
        surface.masonry,
        surface.paving,
      );
      // Open wall fragments preserve the uneven tower and dome bases.
      const radius = 0.86;
      const radial = (angle: number, r: number): Point => [x + r * Math.cos(angle), z + r * Math.sin(angle)];
      for (let i = 0; i < 12; i++) {
        if ((i + Math.floor(x)) % 7 < 2) continue;
        const a = (i * Math.PI) / 6,
          b = ((i + 1) * Math.PI) / 6;
        const section = [
          radial(a, radius),
          radial(b, radius),
          radial(b, radius - 0.24),
          radial(a, radius - 0.24),
        ];
        const top = base + 0.22 + h * (0.48 + 0.52 * seed(x, i));
        solid(civic, section, base + 0.2, top, marble);
        if (i % 3 === 0) solid(civic, section, top, top + 0.14, 0xd0c5ae);
      }
      occupy(p, 2.72, 2.72);
    }
    for (const p of [
      [60.2, 46.9],
      [69.7, 44.7],
      [65.9, 40.8],
    ] satisfies Point[]) {
      const floor = rect(p, 2.45, 1.49);
      plots.top(floor, above(floor, 0.087), 0xc6b99e, surface.paving);
      occupy(p, 2.59, 1.72);
    }

    const gate: Point = [91.8, 46];
    for (const side of [-1, 1]) {
      const p: Point = [gate[0], gate[1] + side * 1.69];
      const footprint = rect(p, 1.53, 1.43);
      curb(civic, footprint, -0.22, 2.42, ivory);
      curb(civic, rect(p, 1.66, 1.57), 2.38, 2.66, marble);
      curb(
        civic,
        strip([p[0], p[1] + side * 0.65], [p[0] - 0.79, p[1] + side * 4.29], 0.54),
        -0.21,
        1.36,
        0xc4b69e,
      );
    }
    const arch = rect(gate, 1.36, 2.46);
    curb(civic, arch, 1.71, 2.37, ivory);
    occupy(gate, 3.5, 11.8);
  }

  const hissar = id === 'hissar';
  const center: Point = hissar ? [55, 46] : [53, 48];
  const limit = hissar ? [29, 74, 31, 65] : [24, 91, 28, 65];
  for (let x = limit[0]; x < limit[1]; x += 1.93) {
    for (let z = limit[2]; z < limit[3]; z += 1.89) {
      const p: Point = [x + 0.74 * seed(x, z), z + 0.68 * seed(z, x)];
      const r = Math.hypot(
        (p[0] - center[0]) / (hissar ? 26.8 : 39.5),
        (p[1] - center[1]) / (hissar ? 19.4 : 21.2),
      );
      const roll = seed(x + 4, z + 2);
      if (r > 1.02 + 0.11 * roll || (!hissar && jenRadius(...p) < 0.51)) continue;
      const setback = 0.79 + roll * 0.19;
      if (lanes.some(({ path, width }) => waterLineDistance(path, ...p) < setback + width / 2)) continue;
      if (
        exclusions.some(
          ({ p: q, w, d }) =>
            Math.abs(p[0] - q[0]) < w / 2 + setback && Math.abs(p[1] - q[1]) < d / 2 + setback,
        )
      )
        continue;
      const width = 1.04 + roll * 0.53,
        depth = 0.98 + seed(x, z + 7) * 0.54;
      const angle = (seed(x + 7, z) - 0.5) * (hissar ? 0.42 : 0.91);
      const cos = Math.cos(angle),
        sin = Math.sin(angle);
      const project = ([u, v]: Point): Point => [
        p[0] + (u - p[0]) * cos - (v - p[1]) * sin,
        p[1] + (u - p[0]) * sin + (v - p[1]) * cos,
      ];
      const foot = rect(p, width + 0.76, depth + 0.76).map(project);
      if (!dryLand([...foot, p])) continue;
      const levels = foot.map(ground);
      if (Math.max(...levels) - Math.min(...levels) > 1.3) continue;
      house(
        { x: p[0], z: p[1], width, depth },
        roll > 0.9 ? 'hip' : 'flat',
        project,
        0.82 + roll * 0.86,
        hissar ? hissarPaint : ehrlitanPaint,
      );
    }
  }
  roads.add(city, hissar ? 'Dryjhna Colonnade and streets' : 'Jen’rahb ramps and streets', false);
  rampEdges.add(city, 'Rising ramp parapets');
  drains.add(city, 'Cobbled street gutters', false);
  civic.add(city, hissar ? 'Palace wall and court' : 'Jen’rahb precinct and eastern gate');
  waterfront.add(city, 'Stone quays');
  piers.add(city, 'Timber landings');
  plots.add(city, hissar ? 'Estate gardens' : 'Summit paving');
  shades.add(city, 'Market awnings');
  if (trees.length) {
    const grove = buildVegetation(trees, [], height);
    grove.object.name = 'Colonnade and garden trees';
    grove.update(12, 0);
    city.add(grove.object);
  }
  return city;
}
