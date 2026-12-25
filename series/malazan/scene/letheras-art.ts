import * as THREE from 'three';
import { buildVegetation, type PlantInstance } from '../../../engine/renderer/vegetation.ts';
import {
  architectureSurface as surface,
  shadeArchitecture,
} from '../../../assets/architecture/micro-surfaces.ts';
import type { Point } from '../../../engine/series/atlas-types.ts';
import {
  avenue,
  bankDistance,
  corridors,
  docks as landings,
  lake,
  line,
  markets,
  quarry,
  river,
  yards,
} from '../letheras-plan.ts';

type Height = (x: number, z: number) => number;
type Vertex = readonly [x: number, y: number, z: number];
type Lot = { x: number; z: number; width: number; depth: number };
type Paint = { walls: string[]; roofs: string[]; stone: string };
type Finish = (typeof surface)[keyof typeof surface];
type Architecture = (
  lot: Lot,
  roof: 'gable' | 'hip' | 'flat' | 'tower',
  project: (point: Point) => Point,
  height: number,
  palette: Paint,
) => void;

const lightStone = new THREE.Color(0xc3b69b);
const darkStone = new THREE.Color(0xa99880);
const paving = new THREE.Color(0xbaa98c);
const coping = new THREE.Color(0xd2bf9f);
const wards = {
  walls: ['d6bb94', 'beae8e', 'ddc899'],
  roofs: ['896044', 'ab784d', '63766d', '57675f'],
  stone: 'baab8d',
};
const docks = {
  walls: ['c9b28a', 'd9c09a', 'ab9a7e'],
  roofs: ['526e63', '576663', '92704d', '876353'],
  stone: 'b1a68d',
};
const southernWards = {
  walls: ['d3ba94', 'c2ad8b', 'd9c39e'],
  roofs: ['9b6849', 'aa7858', '8d674e', '69766b'],
  stone: 'b4a588',
};
const center = (x: number) => 60.48 - 0.154 * x + 0.56 * Math.cos(x * 0.085);
const streetXs = [13, 25, 39, 52, 65, 80, 93, 107];
const tiers = [5.5, 12.2, 19.6, 27.1, 34.3];

const linear = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const vertex = ([x, z]: Point, y: number): Vertex => [x, y, z];
const ward = ([x, offset]: Point): Point => [
  x + 0.49 * Math.sin(offset * 0.18 + x * 0.041),
  center(x) + offset + 0.9 * Math.sin(x * 0.097 + offset * 0.046),
];

function strip(a: Point, b: Point, width: number): Point[] {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = ((b[1] - a[1]) * width) / (2 * length),
    nz = ((a[0] - b[0]) * width) / (2 * length);
  return [
    [a[0] + nx, a[1] + nz],
    [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz],
    [a[0] - nx, a[1] - nz],
  ];
}

function batch() {
  const positions: number[] = [],
    colors: number[] = [],
    architecture: number[] = [];
  function face(tint: THREE.Color, finish: Finish, points: readonly Vertex[]) {
    const origin = new THREE.Vector3(...points[0]);
    const first = new THREE.Vector3(...points[1]).sub(origin);
    const second = new THREE.Vector3(...points[2]).sub(origin);
    const normal = new THREE.Vector3().crossVectors(first, second).normalize();
    const usePlan = finish === surface.paving && Math.abs(normal.y) > 0.65;
    const tangent = new THREE.Vector3(-normal.z, 0, normal.x);
    if (!tangent.lengthSq()) tangent.set(1, 0, 0);
    if (finish === surface.timber) {
      // Follow the long axis of planks, beams and posts, including end grain.
      tangent.copy(first);
      const edge = new THREE.Vector3();
      for (let i = 1; i < points.length; i++) {
        edge.set(...points[(i + 1) % points.length]).sub(new THREE.Vector3(...points[i]));
        if (edge.lengthSq() > tangent.lengthSq()) tangent.copy(edge);
      }
      const component = [tangent.x, tangent.y, tangent.z].reduce((a, b) =>
        Math.abs(a) > Math.abs(b) ? a : b,
      );
      if (component < 0) tangent.negate();
    }
    tangent.normalize();
    const cross = new THREE.Vector3().crossVectors(normal, tangent);
    if (cross.y < 0) cross.negate();
    const samples = points.map((p) => {
      if (usePlan) return [p[0], p[2], finish, 1];
      const point = new THREE.Vector3(...p);
      if (finish === surface.timber || finish === surface.plain) point.sub(origin);
      return [point.dot(tangent), point.dot(cross), finish, 1];
    });
    for (let i = 1; i < points.length - 1; i++) {
      for (const index of [0, i, i + 1]) {
        positions.push(...points[index]);
        colors.push(tint.r, tint.g, tint.b);
        architecture.push(...samples[index]);
      }
    }
  }
  function block(
    ring: readonly Point[],
    lower: readonly number[],
    upper: readonly number[],
    tint: THREE.Color,
    side: Finish,
    cap: Finish = side,
  ) {
    const bottom = ring.map((p, i) => vertex(p, lower[i]));
    const top = ring.map((p, i) => vertex(p, upper[i]));
    const positiveWinding =
      ring.reduce((sum, [x, z], i) => {
        const [nextX, nextZ] = ring[(i + 1) % ring.length];
        return sum + x * nextZ - z * nextX;
      }, 0) > 0;
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length;
      const panel = [bottom[i], top[i], top[j], bottom[j]];
      face(tint, side, positiveWinding ? panel : panel.reverse());
    }
    face(tint, cap, positiveWinding ? top.reverse() : top);
  }
  function mesh(name: string, shadow: boolean) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('architecture', new THREE.Float32BufferAttribute(architecture, 4));
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
    shadeArchitecture(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    return mesh;
  }
  return { face, block, mesh };
}

type Batch = ReturnType<typeof batch>;

function masonryCrossing(
  layer: Batch,
  a: Point,
  b: Point,
  width: number,
  start: number,
  end: number,
  rise: number,
) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const count = Math.max(10, Math.ceil(length / 0.45));
  const deck = (t: number) => start * (1 - t) + end * t + 0.09 + rise * Math.sin(Math.PI * t);
  const opening = (t: number) => {
    const sweep = Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.4) ** 2));
    return Math.min(deck(t) - 0.24, -0.24 + (deck(0.5) + 0.06) * sweep);
  };
  const edgeWidth = width > 1.5 ? 0.23 : 0.12;
  const railHeight = width > 1.5 ? 0.26 : 0.19;
  for (let i = 0; i < count; i++) {
    const t = i / count,
      u = (i + 1) / count;
    const tile = strip(linear(a, b, t), linear(a, b, u), width);
    const top = [deck(t), deck(u), deck(u), deck(t)];
    const bottom = [opening(t), opening(u), opening(u), opening(t)];
    const course = bottom.map((y) => y + 0.16);
    const trim = i % 3 ? lightStone : coping;
    layer.face(paving, surface.paving, tile.map((p, j) => vertex(p, top[j])).reverse());
    layer.face(
      darkStone,
      surface.masonry,
      tile.map((p, j) => vertex(p, bottom[j])),
    );
    for (const [from, to] of [
      [0, 1],
      [2, 3],
    ]) {
      const panel = (lower: number[], upper: number[]) => [
        vertex(tile[from], lower[from]),
        vertex(tile[from], upper[from]),
        vertex(tile[to], upper[to]),
        vertex(tile[to], lower[to]),
      ];
      layer.face(trim, surface.masonry, panel(bottom, course));
      layer.face(darkStone, surface.masonry, panel(course, top));
      const rail = strip(tile[from], tile[to], edgeWidth);
      const grade = [top[from], top[to], top[to], top[from]];
      const crown = grade.map((y) => y + railHeight + (i === 0 || i === count - 1 ? 0.1 : 0));
      layer.block(rail, grade, crown, lightStone, surface.masonry);
      layer.block(
        strip(tile[from], tile[to], edgeWidth + 0.04),
        crown,
        crown.map((y) => y + 0.045),
        coping,
        surface.masonry,
        surface.paving,
      );
    }
  }
}

export function buildLetheras(height: Height, house: Architecture) {
  // Regional view. Sample the coarser bank, before the city canals resolve.
  function channel(point: (offset: number) => Point) {
    let middle = 0;
    if (height(...point(0)) >= -0.05) {
      for (let offset = 0.25; offset < 5; offset += 0.25) {
        if (height(...point(-offset)) < -0.05) {
          middle = -offset;
          break;
        }
        if (height(...point(offset)) < -0.05) {
          middle = offset;
          break;
        }
      }
    }
    if (height(...point(middle)) >= -0.05) return;
    let from = middle,
      to = middle;
    while (from > -12 && height(...point(from)) < 0.2) from -= 0.25;
    while (to < 12 && height(...point(to)) < 0.2) to += 0.25;
    return [from, to] as const;
  }
  const samples = new Map<number, ReturnType<typeof channel>>();
  function banks(x: number) {
    if (!samples.has(x))
      samples.set(
        x,
        channel((offset) => [x, center(x) + offset]),
      );
    return samples.get(x);
  }
  if (!banks(41) || !banks(86)) return;

  const streets = batch(),
    stonework = batch(),
    bridges = batch();
  function lane(points: readonly Point[], width: number, lift: number) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      const count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.84);
      for (let step = 0; step < count; step++) {
        const tile = strip(linear(a, b, step / count), linear(a, b, (step + 1) / count), width);
        if (tile.some((p) => height(...p) < 0.12)) continue;
        const tint = paving.clone().multiplyScalar(0.95 + 0.08 * Math.sin(i * 3.17 + step) ** 2);
        streets.face(
          tint,
          surface.paving,
          tile.toReversed().map((p) => vertex(p, height(...p) + lift)),
        );
      }
    }
  }

  for (const side of [-1, 1]) {
    function edge(x: number) {
      const sample = banks(x)?.[side < 0 ? 0 : 1];
      if (sample !== undefined && Math.abs(sample) < 10) return center(x) + sample + side * 0.27;
    }
    for (let x = 13; x < 107; x += 0.94) {
      const a = edge(x),
        b = edge(x + 0.94);
      if (a === undefined || b === undefined || Math.abs(b - a) > 2.85) continue;
      const start = side < 0 ? a - 1.85 : a - 0.6;
      const end = side < 0 ? a + 0.6 : a + 1.85;
      const ring: Point[] = [
        [x, start],
        [x + 0.94, start + b - a],
        [x + 0.94, end + b - a],
        [x, end],
      ];
      const from = height(x, a + side * 1.2),
        to = height(x + 0.94, b + side * 1.2);
      const top = [from, to, to, from].map((h) => Math.max(0.26, h + 0.05));
      const course = top.map((y) => y - 0.065);
      stonework.block(
        ring,
        ring.map((p) => Math.min(-0.26, height(...p) - 0.09)),
        course,
        lightStone.clone().multiplyScalar(0.92 + 0.09 * Math.sin(x * 1.87) ** 2),
        surface.masonry,
      );
      stonework.block(ring, course, top, coping, surface.masonry, surface.paving);
      lane(
        [
          [x, a + side * 2.22],
          [x + 0.94, b + side * 2.22],
        ],
        1.7,
        0.09,
      );
    }
  }

  function bridge(a: Point, b: Point, width: number) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (
      length < 3 ||
      length > 12 ||
      height(...a) < 0.12 ||
      height(...b) < 0.12 ||
      height(...linear(a, b, 0.5)) >= -0.1
    )
      return;
    masonryCrossing(bridges, a, b, width, height(...a), height(...b), 0.86);
  }
  for (const x of [39, 80, 93]) {
    const cut = banks(x);
    if (!cut) continue;
    const a: Point = [x, center(x) + cut[0] - 0.77],
      b: Point = [x, center(x) + cut[1] + 0.77];
    bridge(a, b, x === 80 ? 2.25 : 1.81);
    lane([a, ward([x, -12.2])], 1.7, 0.095);
    lane([b, ward([x, 12.2])], 1.7, 0.095);
  }

  for (const side of [-1, 1]) {
    for (const offset of tiers) {
      const path = streetXs.map((x) => ward([x, offset * side]));
      lane(path, offset === 12.2 ? 1.62 : 1.02, 0.071);
      if (side > 0 || offset < 12.2 || offset > 27.1) continue;
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i];
        if (height(...a) < 0.24 || height(...b) < 0.24 || height(...linear(a, b, 0.5)) >= -0.12) continue;
        const along = (value: number) => linear(a, b, 0.5 + value / (b[0] - a[0]));
        const cut = channel(along);
        if (cut) bridge(along(cut[0] - 0.55), along(cut[1] + 0.55), 1.45);
      }
    }
    for (const x of streetXs)
      lane(
        tiers.map((offset) => ward([x, offset * side])),
        x === 80 ? 1.62 : 1.08,
        0.054,
      );
    for (let col = 1; col < streetXs.length; col++) {
      const start = streetXs[col - 1],
        end = streetXs[col];
      const count = Math.floor((end - start - 1.55) / 2.64);
      for (let row = 1; row < tiers.length; row++) {
        for (let i = 0; i < count; i++) {
          for (const edge of [0, 1]) {
            const grain =
              Math.sin(side * 73 + col * 19.91 + row * 52.55 + i * 27.14 + edge * 9.13) * 2773.714;
            const variation = grain - Math.floor(grain);
            const x = start + ((i + 0.5) / count) * (end - start) + (variation - 0.5) * 0.39;
            const z = (tiers[row - 1] + (edge === 0 ? 1.92 : 5.25) + (variation - 0.5) * 0.43) * side;
            const spread = Math.hypot((x - 61) / 61, z / (side < 0 ? 42 : 35));
            if (spread > 1.06 || (spread > 0.73 && variation < 0.15)) continue;
            if (x > 84 && x < 88.5 && Math.abs(z) > 12 && Math.abs(z) < 20) continue;
            house(
              { x, z, width: 2.04 + variation * 0.55, depth: 1.87 + variation * 0.6 },
              variation > 0.97 ? 'tower' : variation > 0.66 ? 'hip' : variation > 0.11 ? 'gable' : 'flat',
              ward,
              variation > 0.97 ? 3.06 : 1.07 + variation * 0.75,
              Math.abs(z) < 13 ? docks : side < 0 ? wards : southernWards,
            );
          }
        }
      }
    }
  }

  for (const side of [-1, 1]) {
    for (let dx = -1.6; dx < 1.6; dx += 0.8) {
      for (let dz = 13.7; dz < 18.5; dz += 0.8) {
        const path: Point[] = [
          [86 + dx, dz * side],
          [86 + dx, (dz + 0.8) * side],
        ];
        lane(path.map(ward), 0.81, 0.065);
      }
    }
    lane([ward([86, 12.2 * side]), ward([86, 19.6 * side])], 1.12, 0.074);
  }

  for (const x of [18, 22.5, 28, 34.2, 44, 49, 74.5, 86, 98]) {
    const edges = banks(x);
    if (!edges || edges[0] < -9) continue;
    const z = center(x) + edges[0] - 3.17;
    house({ x, z, width: 3.75, depth: 2.23 }, 'hip', (p) => p, 1.54, docks);
  }
  const group = new THREE.Group();
  group.name = 'Letheras river quarters';
  group.add(
    streets.mesh('Letheras streets', false),
    stonework.mesh('Letheras quays', true),
    bridges.mesh('River crossings', true),
  );
  return group;
}

// The close view uses the same authored centre lines as the terrain cut.
// Blocks are illustrative. Their axes follow the canals and the river bend.
export function buildCentralLetheras(height: Height, house: Architecture) {
  const group = new THREE.Group();
  group.name = 'Central Letheras';
  const stone = batch(),
    roads = batch(),
    footbridges = batch(),
    platforms = batch(),
    cloth = batch();
  const timber = new THREE.Color(0x855335),
    boards = new THREE.Color(0xbf8756);
  const canvas = [0xab4428, 0x427a7e, 0xe8bf74, 0xa65835, 0xf4dcaa].map((c) => new THREE.Color(c));
  const square = (x: number, z: number, w: number, d: number): Point[] => [
    [x - w / 2, z - d / 2],
    [x + w / 2, z - d / 2],
    [x + w / 2, z + d / 2],
    [x - w / 2, z + d / 2],
  ];
  function solid(
    layer: Batch,
    shape: Point[],
    bottom: number,
    top: number,
    color: THREE.Color,
    side: Finish,
    cap = side,
  ) {
    layer.block(
      shape,
      shape.map(() => bottom),
      shape.map(() => top),
      color,
      side,
      cap,
    );
  }
  const rand = (a: number, b: number) => {
    const seed = Math.sin(19.371 * a + 64.5 * b) * 12413.137;
    return seed - Math.floor(seed);
  };
  function bankWalk(path: readonly Point[], radius: number) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        length = Math.hypot(dx, dz);
      const n = Math.ceil(length / 0.98);
      for (const side of [-1, 1]) {
        const at = (t: number, offset: number): Point => [
          a[0] + dx * t - (side * offset * dz) / length,
          a[1] + dz * t + (side * offset * dx) / length,
        ];
        for (let j = 0; j < n; j++) {
          const mid = at((j + 0.5) / n, radius + 0.2);
          if (mid[0] < 10 || mid[0] > 109 || mid[1] > 71 || height(...mid) < 0.03) continue;
          const points = [
            at(j / n, radius - 0.04),
            at((j + 1) / n, radius - 0.04),
            at((j + 1) / n, radius + 0.6),
            at(j / n, radius + 0.6),
          ];
          if (points.some((p) => bankDistance(...p) < -0.13)) continue;
          const cap = points.map((p) => Math.max(0.26, height(...p) + 0.045));
          const ledge = cap.map((y) => y - 0.065);
          stone.block(
            points,
            points.map(() => -0.2),
            ledge,
            j % 4 ? lightStone : darkStone,
            surface.masonry,
          );
          stone.block(points, ledge, cap, coping, surface.masonry, surface.paving);
        }
      }
    }
  }
  for (const { points, radius } of corridors) bankWalk(points, radius);

  const lanes = [
    line([710, 470], [676, 392], [666, 368], [667, 340]),
    line([574, 445], [604, 425], [626, 410], [650, 397], [680, 376], [701, 362], [728, 332]),
    line([641, 437], [681, 403], [697, 389], [720, 371]),
    line([665, 360], [697, 389], [718, 405]),
    avenue,
    quarry,
    line([295, 75], [317, 122], [411, 220], [445, 273], [530, 320], [577, 447], [547, 494]),
    line([151, 275], [251, 286], [281, 317], [257, 420], [233, 543], [241, 617]),
    line([392, 68], [474, 178], [548, 219], [562, 290], [568, 366], [617, 455]),
    line(
      [153, 430],
      [263, 451],
      [365, 477],
      [433, 444],
      [546, 413],
      [608, 380],
      [658, 343],
      [717, 309],
      [795, 277],
    ),
    line([108, 479], [174, 500], [273, 514], [349, 509]),
    line([439, 520], [456, 496], [540, 466], [579, 456], [641, 398], [703, 348]),
    line([742, 391], [838, 449], [880, 512], [909, 580]),
    line([811, 324], [736, 439], [687, 500], [674, 536]),
    line([329, 660], [436, 553], [457, 546], [500, 558], [592, 546], [685, 568], [772, 604], [835, 619]),
    line([391, 573], [447, 639], [515, 662], [649, 672], [793, 624]),
    line([436, 701], [497, 657], [564, 602], [569, 548]),
    line([630, 718], [646, 631], [653, 563]),
    line([209, 561], [311, 550], [336, 535]),
    line([490, 219], [534, 268], [642, 245], [684, 223], [698, 205], [744, 109]),
    line([221, 305], [315, 345], [413, 378], [484, 342], [563, 305], [609, 299]),
  ];
  // Mark reserved street space before fitting the roofs.
  const occupied = new Set<number>();
  const key = (x: number, z: number) => Math.round(x * 2) + Math.round(z * 2) * 512;
  function occupy([x, z]: Point, r: number) {
    for (let i = -Math.ceil(r * 2); i <= Math.ceil(r * 2); i++)
      for (let j = -Math.ceil(r * 2); j <= Math.ceil(r * 2); j++)
        if (i * i + j * j <= 4 * r * r) occupied.add(key(x + i / 2, z + j / 2));
  }
  function pave(path: Point[], width: number) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.74);
      for (let j = 0; j < n; j++) {
        const p = linear(a, b, j / n),
          q = linear(a, b, (j + 1) / n);
        occupy(p, width * 0.5 + 1.0);
        const tile = strip(p, q, width);
        if (tile.some((v) => height(...v) < 0.1)) continue;
        roads.face(
          paving,
          surface.paving,
          tile.toReversed().map((v) => vertex(v, height(...v) + 0.055)),
        );
      }
    }
  }
  for (const lane of lanes) pave(lane, lane === avenue || lane === quarry ? 1.16 : 0.74);
  // Crossings sit on the drawn canal grid. The arches and paving are schematic.
  for (const [a, b] of [
    line([187, 294], [233, 317]),
    line([268, 392], [250, 455]),
    line([402, 201], [426, 264]),
    line([540, 177], [553, 248]),
    line([625, 181], [636, 247]),
    line([405, 279], [489, 304]),
    line([367, 407], [426, 421]),
    line([462, 328], [481, 389]),
    line([676, 392], [706, 459]),
    line([744, 276], [823, 268]),
    line([676, 460], [658, 539]),
    line([744, 488], [722, 550]),
    line([381, 479], [409, 534]),
    line([362, 448], [413, 489]),
    line([804, 462], [783, 537]),
  ]) {
    const intervals = 32;
    let start = -1,
      end = 0;
    for (let i = 0; i <= intervals; i++) {
      if (height(...linear(a, b, i / intervals)) < 0.08) {
        if (start < 0) start = i;
        end = i;
      }
    }
    if (start < 4 || end > intervals - 4) continue;
    const from = linear(a, b, (start - 4) / intervals),
      to = linear(a, b, (end + 4) / intervals);
    masonryCrossing(footbridges, from, to, 0.92, height(...from), height(...to), 0.52);
    for (let j = 0; j <= 9; j++) occupy(linear(from, to, j / 9), 1.35);
  }
  // The two groups of commercial piers and the western shipyard follow the
  // north bank. The deck furniture and slip profiles are illustrative.
  const northMark = (x: number) => {
    for (let i = 1; i < river.length; i++) {
      const a = river[i - 1],
        b = river[i];
      if (a[0] <= x && b[0] > x) return linear(a, b, (x - a[0]) / (b[0] - a[0]))[1] - 1.84;
    }
    return 0;
  };
  function berth(x: number, width: number, length: number, slip: boolean) {
    const edge = northMark(x),
      slope = (northMark(x + 0.15) - northMark(x - 0.15)) / 0.3;
    const unit = Math.hypot(1, slope);
    const at = (across: number, along: number): Point => [
      x + (across - slope * along) / unit,
      edge + (slope * across + along) / unit,
    ];
    const deck = (distance: number) => (slip ? 0.25 - distance * 0.17 : 0.45);
    occupy(at(0, -1.2), width / 2 + 1.2);
    const count = Math.ceil(length / 0.23);
    for (let j = 0; j < count; j++) {
      const from = length * (j / count - 0.52),
        to = from + length / count - 0.012;
      const board = [at(-width / 2, from), at(width / 2, from), at(width / 2, to), at(-width / 2, to)];
      const top = [deck(from), deck(from), deck(to), deck(to)];
      platforms.block(
        board,
        top.map((y) => y - 0.1),
        top,
        j % 5 ? boards : timber,
        surface.timber,
      );
    }
    for (const side of [-1, 1]) {
      const offset = side * width * (slip ? 0.29 : 0.39);
      const from = -length * 0.49,
        to = length * 0.47;
      const beam = strip(at(offset, from), at(offset, to), slip ? 0.14 : 0.13);
      const top = [deck(from), deck(to), deck(to), deck(from)].map((y) => y + (slip ? 0.055 : -0.1));
      platforms.block(
        beam,
        top.map((y) => y - 0.13),
        top,
        timber,
        surface.timber,
      );
      for (const s of [-0.45, 0.02, 0.43]) {
        const along = length * s,
          [px, pz] = at(offset, along);
        solid(
          platforms,
          square(px, pz, 0.15, 0.15),
          -0.48,
          deck(along) + (slip ? 0.07 : 0.19),
          timber,
          surface.timber,
        );
      }
    }
  }
  for (let i = 0; i < 3; i++) berth(linear(yards[0], yards.at(-1)!, (i + 0.18) / 2.36)[0], 1.62, 3.65, true);
  for (const [k, path] of landings.entries()) {
    const start = path[0][0],
      end = path.at(-1)![0];
    for (let i = 0; i < 5; i++)
      berth(start + ((end - start) * i) / 4, k === 0 ? 0.81 : 0.95, 2.56 + 0.21 * ((i + 2 * k) % 3), false);
  }
  for (const [k, [x, z]] of markets.entries()) {
    for (let i = -2; i <= 2; i++)
      for (const j of [-1, 1]) {
        const px = x + i * 1.42,
          pz = z + j * 1.21 + 0.2 * i,
          site = square(px, pz, 1.24, 1.12);
        if (site.some((p) => height(...p) < 0.22)) continue;
        const y = height(px, pz);
        occupy([px, pz], 1.85);
        solid(
          roads,
          square(px, pz, 1.42, 1.49),
          y - 0.12,
          y + 0.046,
          lightStone,
          surface.masonry,
          surface.paving,
        );
        const counter = k === 0 ? 0.59 : 0.52;
        solid(cloth, square(px, pz, 1.06, 0.62), y + 0.05, y + counter, timber, surface.timber);
        solid(cloth, square(px, pz, 1.16, 0.72), y + counter, y + counter + 0.08, boards, surface.timber);
        for (const dx of [-0.52, 0.52])
          for (const dz of [-0.5, 0.5])
            solid(cloth, square(px + dx, pz + dz, 0.09, 0.09), y, y + 1.04, timber, surface.timber);
        const pigment = canvas[(i + 2 + 2 * k + (j > 0 ? 1 : 0)) % canvas.length];
        const ridge = y + (k === 0 ? 1.29 : 1.2),
          eave = y + 0.96;
        for (let panel = 0; panel < 5; panel++) {
          const x0 = px - 0.68 + panel * 0.272,
            x1 = x0 + 0.272;
          const tint = panel % 2 === 0 ? pigment : canvas[k === 0 ? 4 : 2];
          for (const side of [-1, 1]) {
            const z0 = pz + side * 0.62,
              z1 = pz + side * 0.34;
            const outer: Vertex[] = [
              [x0, eave, z0],
              [x1, eave, z0],
              [x1, eave + 0.16, z1],
              [x0, eave + 0.16, z1],
            ];
            const inner: Vertex[] = [outer[3], outer[2], [x1, ridge, pz], [x0, ridge, pz]];
            const hem: Vertex[] = [
              [x1, eave, z0],
              [x0, eave, z0],
              [x0, eave - 0.13, z0],
              [x1, eave - 0.13, z0],
            ];
            cloth.face(tint, surface.plain, side > 0 ? outer : outer.reverse());
            cloth.face(tint, surface.plain, side > 0 ? inner : inner.reverse());
            cloth.face(tint, surface.plain, side > 0 ? hem : hem.reverse());
          }
        }
      }
  }
  // Different lot axes on the two banks keep the development parallel to
  // each street. Reserve space around the markets and the lake.
  const areas: [Point[], number, Paint][] = [
    [line([148, 193], [277, 78], [735, 82], [788, 194], [332, 237]), -0.13, wards],
    [line([101, 560], [252, 257], [484, 231], [357, 497], [313, 594], [129, 620]), 0.27, docks],
    [line([352, 506], [506, 212], [771, 208], [795, 290], [681, 413], [566, 505], [441, 488]), -0.33, wards],
    [line([619, 513], [792, 340], [888, 453], [966, 485], [983, 551], [840, 574], [726, 552]), 0.37, docks],
    [line([297, 653], [440, 547], [606, 545], [792, 615], [831, 710], [473, 722]), 0.12, southernWards],
  ];
  function inside([x, z]: Point, boundary: Point[]) {
    let result = false;
    for (let i = 0, j = boundary.length - 1; i < boundary.length; j = i++) {
      const [a, b] = boundary[i],
        [c, d] = boundary[j];
      if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) result = !result;
    }
    return result;
  }
  for (const [area, angle, paint] of areas) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const project = ([a, b]: Point): Point => [c * a - s * b, s * a + c * b];
    for (let row = -22; row <= 52; row++)
      for (let col = -18; col <= 57; col++) {
        const n = rand(col, row),
          m = rand(row + 213, col - 8);
        const a = col * 2.32 + 0.52 * Math.floor(col / 4) + n * 0.21;
        const b = row * 2.3 + 0.66 * Math.floor(row / 3) + m * 0.26;
        const [x, z] = project([a, b]);
        if (
          !inside([x, z], area) ||
          occupied.has(key(x, z)) ||
          height(x, z) < 0.39 ||
          Math.hypot(x - lake[0], z - lake[1]) < 3.8
        )
          continue;
        const roof = n > 0.955 ? 'tower' : n > 0.52 ? 'hip' : n > 0.09 ? 'gable' : 'flat';
        house(
          { x: a, z: b, width: 1.64 + n * 0.41, depth: 1.54 + m * 0.45 },
          roof,
          project,
          roof === 'tower' ? 2.47 + m * 0.93 : 0.97 + m * 0.64 + (n > 0.66 ? 0.65 : 0),
          paint,
        );
        occupy([x, z], 1.98);
      }
  }
  const trees: PlantInstance[] = [];
  // Group trees on the lake walk and on the less built-up fringes.
  for (let i = 0; i < 520; i++) {
    const angle = i * 2.39996;
    const r = i < 28 ? 3.3 + rand(i, 4) * 0.49 : 1;
    const x = i < 28 ? lake[0] + r * Math.sin(angle) : 9 + 100 * rand(i, 23);
    const z = i < 28 ? lake[1] + r * Math.cos(angle) : 5 + 72 * rand(i, 34);
    if (occupied.has(key(x, z)) || height(x, z) < 0.52 || (i >= 28 && z > 20 && z < 62 && rand(i, 6) > 0.28))
      continue;
    const y = height(x, z),
      size = 0.43 + rand(i, 9) * 0.52;
    trees.push({
      x,
      y,
      z,
      height: size * 2.93,
      bearing: angle,
      form: i % 6 === 1 ? 1 : i % 3 === 0 ? 2 : 0,
      shade: rand(i, 39),
    });
    occupy([x, z], 0.94);
  }
  const grove = buildVegetation(trees, [], height);
  grove.object.name = 'Lake walk and groves';
  grove.update(16, 0);
  group.add(
    roads.mesh('Letheras streets', false),
    stone.mesh('Stone embankments', true),
    footbridges.mesh('Canal bridges', true),
    platforms.mesh('Timber piers', true),
    cloth.mesh('Market awnings', true),
    grove.object,
  );
  return group;
}
