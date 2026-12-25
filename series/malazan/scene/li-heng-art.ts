import * as THREE from 'three';
import {
  architectureSurface as surface,
  shadeArchitecture,
} from '../../../assets/architecture/micro-surfaces.ts';
import type { Point } from '../../../engine/series/atlas-types.ts';

type Height = (x: number, z: number) => number;
type Lot = { x: number; z: number; width: number; depth: number };
type Paint = { walls: string[]; roofs: string[]; stone: string };
type Architecture = (
  lot: Lot,
  roof: 'gable' | 'hip' | 'flat' | 'tower',
  project: (point: Point) => Point,
  height: number,
  palette: Paint,
) => void;
type Vertex = readonly [x: number, y: number, z: number];
type Finish = (typeof surface)[keyof typeof surface];

const center: Point = [60, 51];
const radius = [9.3, 22, 36];
const north = -Math.PI / 2;
const south = Math.PI / 2;
const dry = 0.12;
const stone = 0xa99572,
  course = 0xc9b58e,
  paving = 0xbca78b,
  timber = 0x765840;
const outerPaint = {
  walls: ['bc9b78', 'c8ad88', 'd8b696'],
  roofs: ['a26346', '8b573e', 'af7558', '806856'],
  stone: 'a29275',
};
const innerPaint = {
  walls: ['d3b798', 'd9c2a4', 'c6a986'],
  roofs: ['78554b', 'a26749', '987453', '696c59'],
  stone: 'b7a589',
};
const riverPaint = {
  walls: ['b59977', 'c3a989', 'd2b696'],
  roofs: ['74583e', '87634d', 'a8724d'],
  stone: 'a08e76',
};
const mix = (a: Point, b: Point, t: number): Point => [
  THREE.MathUtils.lerp(a[0], b[0], t),
  THREE.MathUtils.lerp(a[1], b[1], t),
];
const point = (r: number, angle: number): Point => [
  center[0] + r * Math.cos(angle),
  center[1] + 0.91 * r * Math.sin(angle),
];
const distance = ([x, z]: Point, [a, b]: Point) => Math.hypot(x - a, z - b);
const radial = ([x, z]: Point) => Math.hypot(x - center[0], (z - center[1]) / 0.91);
const level = ([x, z]: Point, y: number): Vertex => [x, y, z];
const random = (x: number, z: number) =>
  THREE.MathUtils.euclideanModulo(Math.sin(x * 26.711 + z * 8.287) * 5369.31, 1);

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

function batch() {
  const positions: number[] = [],
    colors: number[] = [],
    finishes: number[] = [];
  const tint = new THREE.Color();
  function face(color: number, finish: Finish, points: readonly Vertex[], horizontal = false) {
    const [a, b] = points;
    const length = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    tint.setHex(color);
    for (let i = 1; i + 1 < points.length; i++) {
      for (const [x, y, z] of [a, points[i], points[i + 1]]) {
        positions.push(x, y, z);
        colors.push(tint.r, tint.g, tint.b);
        const u = ((x - a[0]) * (b[0] - a[0]) + (z - a[2]) * (b[2] - a[2])) / length;
        finishes.push(horizontal ? x : u, horizontal ? z : y, finish, 1);
      }
    }
  }
  function block(
    outline: readonly Point[],
    bottom: readonly number[],
    top: readonly number[],
    color: number,
    finish: Finish,
    cap = finish,
  ) {
    const upper = outline.map((p, i) => level(p, top[i]));
    const lower = outline.map((p, i) => level(p, bottom[i]));
    for (let i = 0; i < outline.length; i++) {
      const j = (i + 1) % outline.length;
      face(color, finish, [lower[i], upper[i], upper[j], lower[j]]);
    }
    face(color, cap, upper.reverse(), true);
  }
  function draw(group: THREE.Group, name: string, casts = true) {
    if (!positions.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('architecture', new THREE.Float32BufferAttribute(finishes, 4));
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
    shadeArchitecture(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return { face, block, draw };
}

export function buildLiHeng(height: Height, house: Architecture): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Li Heng';
  const streets = batch(),
    walls = batch(),
    gates = batch(),
    riverWorks = batch(),
    wharves = batch(),
    court = batch();
  const occupied: { p: Point; clearance: number }[] = [];
  const ground = (p: Point) => height(...p);
  const dryLand = (outline: readonly Point[]) => outline.every((p) => ground(p) > dry);
  function solid(
    layer: ReturnType<typeof batch>,
    outline: Point[],
    low: number,
    high: number,
    color: number,
    finish: Finish,
  ) {
    layer.block(
      outline,
      outline.map(() => low),
      outline.map(() => high),
      color,
      finish,
    );
  }

  // The atlas supplies the water cut. Find its first buildable shelf on each
  // bank, independently of the printed channel's width and bend.
  function banks(x: number) {
    for (let offset = 0; offset <= 28; offset += 0.35) {
      for (const z of [center[1] - offset, center[1] + offset]) {
        if (height(x, z) >= -0.025) continue;
        let n = z,
          s = z;
        while (n > z - 14 && height(x, n) < 0.22) n -= 0.2;
        while (s < z + 14 && height(x, s) < 0.22) s += 0.2;
        if (height(x, n) >= 0.22 && height(x, s) >= 0.22) return [n, s] as const;
      }
    }
  }

  function pave(path: readonly Point[], width: number, tint = paving) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      const pieces = Math.ceil(distance(a, b) / 0.78);
      for (let j = 0; j < pieces; j++) {
        const p = mix(a, b, j / pieces),
          q = mix(a, b, (j + 1) / pieces);
        const outline = strip(p, q, width);
        if (!dryLand(outline)) continue;
        streets.face(
          tint,
          surface.paving,
          outline.reverse().map((v) => level(v, ground(v) + 0.065)),
          true,
        );
        occupied.push({ p: mix(p, q, 0.5), clearance: width / 2 + 0.12 });
      }
    }
  }

  const openings = [
    [north, south],
    [(-3 * Math.PI) / 4, -Math.PI / 4, Math.PI / 4, (3 * Math.PI) / 4],
    [north + 0.067, south],
  ];
  // The trade gates sit north of the outer wall's river entrances.
  const tradeGates: Point[] = [];
  for (const east of [-1, 1]) {
    for (let angle = 0.12; angle < 0.78; angle += 0.015) {
      const gate = east === 1 ? -angle : Math.PI + angle;
      const p = point(radius[2], gate);
      const bank = banks(p[0]);
      if (bank && p[1] < bank[0] - 2.1) {
        openings[2].push(gate);
        tradeGates.push(p);
        break;
      }
    }
  }

  for (const [index, r] of radius.entries()) {
    const steps = Math.ceil(r * 7.3),
      width = index === 2 ? 0.93 : 0.76;
    const wallHeight = [2.15, 2.48, 2.72][index];
    const cuts = openings[index].map((angle) => point(r, angle));
    const waterEdges: Point[] = [];
    for (let i = 0; i < steps; i++) {
      const a = point(r, (2 * Math.PI * i) / steps);
      const b = point(r, (2 * Math.PI * (i + 1)) / steps);
      const p = mix(a, b, 0.5);
      if (cuts.some((cut) => distance(cut, p) < 1.34)) continue;
      const outline = strip(a, b, width + 0.16);
      if (!dryLand(outline)) continue;
      const wallTop = outline.map((v) => ground(v) + wallHeight);
      walls.block(
        outline,
        outline.map((v) => ground(v) - 0.32),
        wallTop,
        stone,
        surface.masonry,
      );
      walls.block(
        outline,
        wallTop,
        wallTop.map((y) => y + 0.13),
        course,
        surface.masonry,
        surface.paving,
      );
      if (i % 2 === 0)
        walls.block(
          strip(a, b, width * 0.62),
          wallTop.map((y) => y + 0.12),
          wallTop.map((y) => y + 0.42),
          course,
          surface.masonry,
        );
      if (
        [point(r, (2 * Math.PI * (i - 1)) / steps), point(r, (2 * Math.PI * (i + 2)) / steps)].some(
          (v) => ground(v) <= dry,
        )
      )
        waterEdges.push(p);
    }
    for (const [i, cut] of cuts.entries()) {
      const angle = openings[index][i];
      const a = point(r, angle - 1.49 / r),
        b = point(r, angle + 1.49 / r);
      const span = distance(a, b),
        tx = (b[0] - a[0]) / span,
        tz = (b[1] - a[1]) / span;
      for (const side of [-1, 1]) {
        const p: Point = [cut[0] + tx * side * 1.61, cut[1] + tz * side * 1.61];
        const shape = strip([p[0] - tx * 0.64, p[1] - tz * 0.64], [p[0] + tx * 0.64, p[1] + tz * 0.64], 1.9);
        if (!dryLand(shape)) continue;
        solid(
          gates,
          shape,
          Math.min(...shape.map(ground)) - 0.2,
          ground(p) + wallHeight + 0.8,
          stone,
          surface.masonry,
        );
        const band = strip([p[0] - tx * 0.73, p[1] - tz * 0.73], [p[0] + tx * 0.73, p[1] + tz * 0.73], 2.05);
        solid(
          gates,
          band,
          ground(p) + wallHeight + 0.66,
          ground(p) + wallHeight + 0.87,
          course,
          surface.masonry,
        );
      }
      const lintel = strip(a, b, width + 0.12);
      if (dryLand(lintel)) {
        const deck = Math.max(...lintel.map(ground)) + wallHeight;
        solid(gates, lintel, deck - 0.38, deck + 0.2, course, surface.masonry);
      }
      pave([point(r - 4.4, angle), cut, point(r + 4.3, angle)], index === 2 ? 2.18 : 1.65);
      occupied.push({ p: cut, clearance: 2.38 });
    }
    for (const p of waterEdges) {
      const base = ground(p);
      const outline = strip([p[0] - 0.57, p[1]], [p[0] + 0.57, p[1]], 1.2);
      solid(
        riverWorks,
        outline,
        Math.min(...outline.map(ground)) - 0.22,
        base + wallHeight + 0.42,
        stone,
        surface.masonry,
      );
      solid(riverWorks, outline, base + wallHeight + 0.42, base + wallHeight + 0.58, course, surface.masonry);
    }
  }

  for (const x of [33, 45, 55, 65, 75, 88]) {
    const bank = banks(x);
    if (!bank) continue;
    const [n, s] = bank;
    const stations = [n - 0.75, s + 0.75];
    const ends = stations.map((z) => height(x, z));
    const deck = (t: number) =>
      THREE.MathUtils.lerp(ends[0], ends[1], t) + 0.13 + 0.91 * Math.sin(Math.PI * t);
    const arch = (t: number) =>
      Math.min(
        deck(t) - 0.21,
        -0.18 + (deck(0.5) - 0.02) * Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.38) ** 2)),
      );
    const sections = Math.ceil((s - n + 1.5) / 0.48);
    for (let j = 0; j < sections; j++) {
      const a = j / sections,
        b = (j + 1) / sections;
      const from: Point = [x, THREE.MathUtils.lerp(stations[0], stations[1], a)];
      const to: Point = [x, THREE.MathUtils.lerp(stations[0], stations[1], b)];
      const top = [deck(a), deck(b), deck(b), deck(a)];
      const bottom = [arch(a), arch(b), arch(b), arch(a)];
      const span = strip(from, to, 1.64);
      riverWorks.block(span, bottom, top, stone, surface.masonry, surface.paving);
      riverWorks.face(
        stone,
        surface.masonry,
        span.map((p, i) => level(p, bottom[i])),
      );
      for (const side of [-1, 1]) {
        const edge = x + side * 0.78;
        const railing = strip([edge, from[1]], [edge, to[1]], 0.18);
        riverWorks.block(
          railing,
          top,
          top.map((y) => y + 0.24),
          course,
          surface.masonry,
        );
      }
    }
    pave(
      [
        [x, n - 3.95],
        [x, n - 0.7],
      ],
      1.55,
    );
    pave(
      [
        [x, s + 0.7],
        [x, s + 3.95],
      ],
      1.55,
    );
  }

  for (const side of [-1, 1]) {
    const bankRoad: Point[] = [];
    for (let x = 10; x <= 111; x += 1.4) {
      const bank = banks(x);
      if (!bank) continue;
      let z = bank[side < 0 ? 0 : 1] + side * (side < 0 ? 3.8 : 3);
      if (side < 0) {
        for (const gate of tradeGates) {
          const blend = 1 - THREE.MathUtils.smoothstep(Math.abs(x - gate[0]), 0, 4.5);
          z = THREE.MathUtils.lerp(z, gate[1], blend);
        }
      }
      bankRoad.push([x, z]);
    }
    pave(
      bankRoad.filter((p) => side < 0 || radial(p) < radius[2] - 1),
      side < 0 ? 1.72 : 1.12,
      0xc2ad8f,
    );
  }

  for (const [x, side] of [
    [35.5, 1],
    [40, -1],
    [49, 1],
    [70.5, 1],
    [78, -1],
    [83, 1],
  ]) {
    const bank = banks(x);
    if (!bank) continue;
    const edge = bank[side < 0 ? 0 : 1];
    const start = edge + side * 1.24,
      end = edge - side * 2.15;
    const deck = Math.max(0.47, height(x, start) + 0.06);
    for (let j = 0; j < 11; j++) {
      const from = THREE.MathUtils.lerp(start, end, j / 11),
        to = THREE.MathUtils.lerp(start, end, (j + 1) / 11) + side * 0.024;
      solid(
        wharves,
        strip([x, from], [x, to], 2.8),
        deck - 0.15,
        deck,
        j % 3 ? 0x9c7453 : 0xb08663,
        surface.timber,
      );
    }
    for (const z of [start, (start + end) / 2, end]) {
      for (const offset of [-1.17, 1.17]) {
        const p = x + offset;
        solid(
          wharves,
          strip([p - 0.105, z], [p + 0.105, z], 0.21),
          height(p, z) - 0.19,
          deck + 0.12,
          timber,
          surface.timber,
        );
      }
    }
    occupied.push({ p: [x, start], clearance: 1.55 });
  }

  // Tangential lanes break at cross streets. Stagger the interior alignments
  // so the modeled wards read as irregular blocks within the printed rounds.
  for (const [r, width] of [
    [13.8, 1.12],
    [18.5, 0.87],
    [26.3, 1.12],
    [31, 0.86],
  ]) {
    const lane = Array.from({ length: 73 }, (_, i) => {
      const angle = (i * Math.PI) / 36;
      return point(r + 0.86 * Math.sin(angle * 7 + r), angle);
    });
    pave(lane, width);
  }
  for (let i = 0; i < 18; i++) {
    const angle = (i * Math.PI) / 9;
    pave([point(23.3, angle + 0.035), point(28.8, angle - 0.027), point(34.8, angle + 0.052)], 0.75);
    if (i % 2 === 0)
      pave([point(10.7, angle + 0.18), point(16.1, angle + 0.096), point(20.9, angle + 0.17)], 0.88);
  }

  const palaceBank = banks(60) ?? [center[1], center[1]];
  const landmarks: [string, Point, number, number, number][] = [
    ['Inner Palace', [59.1, palaceBank[0] - 3.3], 6.0, 3.95, 3.2],
    ['City Temple', [61.5, palaceBank[1] + 2.2], 3.75, 3.2, 2.6],
  ];
  for (const [name, p, width, depth, rise] of landmarks) {
    const [x, z] = p;
    const rectangle = (w: number, d: number) => strip([x - w / 2, z], [x + w / 2, z], d);
    const platform = rectangle(width + 0.65, depth + 0.65);
    if (!dryLand(platform)) continue;
    const layer = batch();
    const base = Math.max(...platform.map(ground)) + 0.24;
    solid(court, platform, Math.min(...platform.map(ground)) - 0.16, base, course, surface.paving);
    const footprint = rectangle(width, depth),
      eave = base + rise;
    solid(layer, footprint, base, eave - 0.11, 0xd5c3a6, surface.masonry);
    const cornice = rectangle(width + 0.22, depth + 0.24);
    solid(layer, cornice, eave - 0.14, eave, course, surface.masonry);
    const ridge: [Vertex, Vertex] = [
      [x - width * 0.29, eave + 0.84, z],
      [x + width * 0.29, eave + 0.84, z],
    ];
    const corners = cornice.map((v) => level(v, eave));
    layer.face(0x915836, surface.tile, [corners[1], corners[0], ...ridge]);
    layer.face(0x9c6949, surface.tile, [corners[3], corners[2], ridge[1], ridge[0]]);
    layer.face(0x88573b, surface.tile, [corners[0], corners[3], ridge[0]]);
    layer.face(0xa16f50, surface.tile, [corners[2], corners[1], ridge[1]]);
    if (name === 'City Temple') {
      const upper = rectangle(1.44, 1.42);
      solid(layer, upper, eave + 0.3, eave + 1.65, 0xbfa98f, surface.masonry);
      const tiles = rectangle(1.72, 1.7);
      const cap: Vertex = [x, eave + 2.24, z];
      for (let i = 0; i < tiles.length; i++) {
        layer.face(0x8b6244, surface.tile, [
          level(tiles[(i + 1) % tiles.length], eave + 1.65),
          level(tiles[i], eave + 1.65),
          cap,
        ]);
      }
    }
    layer.draw(group, name);
    occupied.push({ p, clearance: Math.hypot(width, depth) / 2 + 0.26 });
  }

  // A west-side caravan court and two open market courts break up the roofs.
  function openCourt(p: Point, width: number, depth: number, tint: number) {
    const [x, z] = p;
    const outline = strip([x - width / 2, z], [x + width / 2, z], depth);
    if (!dryLand(outline)) return;
    court.face(
      tint,
      surface.paving,
      outline.reverse().map((v) => level(v, ground(v) + 0.083)),
      true,
    );
    occupied.push({ p, clearance: Math.hypot(width, depth) / 2 });
  }
  openCourt([32.2, 39.6], 5.7, 4.2, 0xb39b78);
  openCourt([64.5, 35.2], 4.9, 3.4, 0xd0b896);
  openCourt([74.4, 74.4], 4.7, 3.3, 0xc4aa86);

  for (let x = 23; x < 98; x += 1.76) {
    for (let z = 17; z < 85; z += 1.78) {
      const p: Point = [x + random(x, z) * 0.78, z + random(z, x) * 0.67];
      const r = radial(p);
      const precinct = r < radius[0];
      if (r > radius[2] - 1.45 || radius.some((wall) => Math.abs(r - wall) < 1.36)) continue;
      const angle = Math.atan2((p[1] - center[1]) / 0.91, p[0] - center[0]);
      const rotation = angle + Math.PI / 2 + (random(x, z + 1) - 0.5) * 0.68;
      const size = random(x + 1, z);
      const width = 0.94 + size * 0.45,
        depth = 1.01 + size * 0.52;
      const setback = Math.hypot(width, depth) / 2 + 0.1;
      if (occupied.some((item) => distance(p, item.p) < setback + item.clearance)) continue;
      const cos = Math.cos(rotation),
        sin = Math.sin(rotation);
      const project = ([u, v]: Point): Point => [
        p[0] + (u - p[0]) * cos - (v - p[1]) * sin,
        p[1] + (u - p[0]) * sin + (v - p[1]) * cos,
      ];
      const outline: Point[] = [-1, 0, 1].flatMap((a) =>
        [-1, 0, 1].map((b) => project([p[0] + a * (width / 2 + 0.4), p[1] + b * (depth / 2 + 0.4)])),
      );
      if (!dryLand(outline)) continue;
      const paints = x < 38 ? riverPaint : r < radius[1] ? innerPaint : outerPaint;
      house(
        { x: p[0], z: p[1], width, depth },
        size > 0.56 ? 'gable' : 'hip',
        project,
        0.94 + size * 0.54 + (precinct ? 0.4 : 0),
        paints,
      );
      occupied.push({ p, clearance: setback - 0.18 });
    }
  }

  streets.draw(group, 'Grand Trader Road and round streets', false);
  walls.draw(group, 'Three rounds of Li Heng');
  gates.draw(group, 'Landward gates');
  riverWorks.draw(group, 'Idryn crossings and river gates');
  wharves.draw(group, 'Timber wharves');
  court.draw(group, 'Caravanserai and market courts', false);
  return group;
}
