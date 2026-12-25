import * as THREE from 'three';
import { buildVegetation, plantSample, type PlantInstance } from '../renderer/vegetation.ts';
import type { Point } from '../series/atlas-types.ts';
import { paperNoise } from './chart-art.ts';

type Sample = (x: number, z: number) => number;
type Position = readonly [number, number, number];
type StoneOrTimber = 'blocks' | 'discs' | 'rings' | 'stones' | 'foliage' | 'pots' | 'bridge';
type Piece = { at: Position; size: Position; color: THREE.Color; yaw: number; roll: number };

export interface HillVillageRoads {
  /** South junction, midstream crossing, north landing approach, then any northward lane points. */
  bridge: readonly Point[];
  /** The through road on the south bank, in the same panel coordinates. */
  southRoad?: readonly Point[];
}

const { lerp, smoothstep } = THREE.MathUtils;
const moss = new THREE.Color('#668044');
const pasture = new THREE.Color('#a5ad55');
const meadow = new THREE.Color('#899e52');
const oak = new THREE.Color('#5c402c');
const shadow = new THREE.Color('#493a2d');
const brass = new THREE.Color('#deb263');
const fieldstone = new THREE.Color('#c1a885');
const windowGlass = new THREE.Color('#2d4640');
const terracotta = new THREE.Color('#a6583a');
const blossoms = ['#edd59a', '#cf783d', '#b7586e', '#ece4c8', '#776e9d'].map(
  (color) => new THREE.Color(color),
);
const tau = 2 * Math.PI;

const row = [
  {
    x: -9,
    z: -18,
    yaw: -0.16,
    size: 1.33,
    span: 5.3,
    rise: 3.4,
    sash: [-3.3, 2.47, 3.63],
    chimney: [1.8, -3.3, 1.23],
    door: '#77984d',
  },
  {
    x: -20,
    z: -8,
    yaw: -0.22,
    size: 0.99,
    span: 4.7,
    rise: 3.6,
    sash: [-2.4, 2.3],
    chimney: [1.7, -3.2, 0.88],
    door: '#b26042',
  },
  {
    x: -30,
    z: -2,
    yaw: 0.27,
    size: 0.86,
    span: 4.2,
    rise: 3.22,
    sash: [2.23],
    chimney: [-1.4, -3.9, 0.52],
    door: '#859156',
  },
  {
    x: -9,
    z: 0,
    yaw: 0.27,
    size: 0.88,
    span: 4.4,
    rise: 3.6,
    sash: [-2.5, 2.4],
    chimney: [1.2, -2.4, 0.75],
    door: '#5d9491',
  },
  {
    x: 7,
    z: -6,
    yaw: 0.06,
    size: 0.96,
    span: 4.6,
    rise: 3.35,
    sash: [-3.0, -2.15, 2.55],
    chimney: [-1.1, -3.8, 0.62],
    door: '#be9049',
  },
  {
    x: 19,
    z: -2,
    yaw: -0.19,
    size: 0.87,
    span: 4.15,
    rise: 3.12,
    sash: [-2.3],
    chimney: [1.35, -2.9, 0.51],
    door: '#899b67',
  },
] as const;

function knoll(x: number, z: number, rise: number, width: number, depth: number) {
  const d = (x / width) ** 2 + (z / depth) ** 2;
  return d < 1 ? rise * (1 - d) ** 2 : 0;
}

/** Local relief for the Hill and its two shoulders, centered on the village. */
export function hillVillageRise(dx: number, dz: number): number {
  return (
    knoll(dx + 8, dz + 22, 7.5, 41, 39) +
    knoll(dx - 23, dz + 11, 2.5, 30, 28) +
    knoll(dx + 30, dz + 2, 1.55, 23, 24)
  );
}

class PaintedSurface {
  private readonly positions: number[] = [];
  private readonly colors: number[] = [];
  private readonly indices: number[] = [];
  private readonly transparent: boolean;

  constructor(transparent = false) {
    this.transparent = transparent;
  }

  vertex(at: Position, color: THREE.Color, opacity = 1) {
    const index = this.positions.length / 3;
    this.positions.push(...at);
    this.colors.push(color.r, color.g, color.b);
    if (this.transparent) this.colors.push(opacity);
    return index;
  }

  face(a: number, b: number, c: number) {
    if (a >= 0 && b >= 0 && c >= 0) this.indices.push(a, b, c);
  }

  addTo(group: THREE.Group, name: string, order = 0) {
    if (!this.indices.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, this.transparent ? 4 : 3));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.97,
      transparent: this.transparent,
      depthWrite: !this.transparent,
      polygonOffset: this.transparent,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.renderOrder = order;
    mesh.receiveShadow = true;
    mesh.castShadow = !this.transparent;
    group.add(mesh);
  }
}

export function buildHillVillage(
  center: Point,
  dry: Sample,
  height: Sample,
  roads?: HillVillageRoads,
): THREE.Group {
  const village = new THREE.Group();
  village.name = 'Hill village';
  const [cx, cz] = center;
  const at = (x: number, z: number): Point => [cx + x, cz + z];
  const sample = (i: number, channel: number) => plantSample(i, 0, 503, channel);
  const wellDrained = ([x, z]: Point, clearance = 0.1) => dry(x, z) > clearance;
  const landY = ([x, z]: Point) => height(x, z);
  const earth = new PaintedSurface(true);
  const paths = new PaintedSurface(true);
  const banks = new PaintedSurface();
  const fronts = new PaintedSurface();
  const pieces: Record<StoneOrTimber, Piece[]> = {
    blocks: [],
    discs: [],
    rings: [],
    stones: [],
    foliage: [],
    pots: [],
    bridge: [],
  };
  const place = (kind: StoneOrTimber, pos: Position, size: Position, color: THREE.Color, yaw = 0, roll = 0) =>
    pieces[kind].push({ at: pos, size, color, yaw, roll });

  function flowers([x, z]: Point, count: number, seed: number, reach: number, lift = 0) {
    if (!wellDrained([x, z], reach + 0.27)) return;
    for (let k = 0; k < count; k++) {
      const i = seed + k,
        theta = tau * sample(i, 1),
        radius = reach * Math.sqrt(sample(i, 2));
      const a = x + Math.cos(theta) * radius,
        b = z + Math.sin(theta) * radius;
      const y = height(a, b) + lift,
        h = 0.18 + 0.42 * sample(i, 3);
      const hue = blossoms[Math.floor(sample(i, 4) * blossoms.length)];
      place('foliage', [a, y + h * 0.49, b], [0.19, h * 0.56, 0.15], moss, theta);
      place('foliage', [a, y + h, b], [0.13, 0.11, 0.12], hue, theta);
    }
  }

  // Keep the field below the doors open. The surrounding grass wash breaks
  // up the chart's paper color with irregular, low-contrast patches.
  const turf = new THREE.Color();
  const wash = Array.from({ length: 103 }, (_, j) =>
    Array.from({ length: 151 }, (_, i) => {
      const a = (i - 75) * 0.67,
        b = (j - 60) * 0.67;
      const [x, z] = at(a, b);
      const shore = dry(x, z);
      if (shore <= 0.28) return -1;
      const fleck = paperNoise(a * 1.2, b * 1.2);
      const stain = paperNoise(a * 0.19, b * 0.19);
      const fold = paperNoise(a * 0.085 + 14, b * 0.086 + 11);
      const falloff = 1 - smoothstep(Math.hypot(a / 49, b / 35), 0.54, 1.04);
      if (falloff <= 0) return -1;
      const clearing = 1 - smoothstep(Math.hypot((a + 4) / 16, (b - 14) / 9), 0.43, 1.1);
      const gold = smoothstep(fold + stain * 0.8, -0.26, 0.29);
      turf
        .copy(moss)
        .lerp(meadow, 0.59 + fold * 0.78)
        .lerp(pasture, 0.17 + 0.43 * gold + clearing * 0.36);
      turf.multiplyScalar(1.09 + 0.19 * fleck + 0.21 * stain);
      const edge = smoothstep(shore, 0.85, 3.4);
      return earth.vertex(
        [x, height(x, z) + lerp(0.018, 0.064, edge), z],
        turf,
        falloff * edge * (0.79 + 0.19 * stain),
      );
    }),
  );
  for (let j = 1; j < wash.length; j++)
    for (let i = 1; i < wash[j].length; i++) {
      const a = wash[j - 1][i - 1],
        b = wash[j - 1][i],
        c = wash[j][i - 1],
        d = wash[j][i];
      earth.face(a, c, b);
      earth.face(c, d, b);
    }

  const dust = new THREE.Color('#d1b079');
  const clay = new THREE.Color('#a88957');
  const pathInk = new THREE.Color();
  function track(points: readonly Point[], breadth: number, lift: number, softEnds = true) {
    const curve = new THREE.SplineCurve(points.map(([x, z]) => new THREE.Vector2(x, z)));
    const stations = Math.ceil(curve.getLength() / 0.54);
    const offsets = [-1, -0.72, -0.28, 0.25, 0.66, 1];
    const segments = Array.from({ length: stations + 1 }, (_, i) => {
      const t = i / stations;
      const p = curve.getPointAt(t),
        direction = curve.getTangentAt(t);
      const ripple = paperNoise(p.x * 0.71, p.y * 0.71);
      const fade = softEnds ? smoothstep(t, 0, 0.12) * (1 - smoothstep(t, 0.94, 1)) : 1;
      return offsets.map((offset) => {
        const side = offset * breadth * (1 + 0.22 * ripple);
        const [x, z] = at(p.x + side * direction.y, p.y - side * direction.x);
        if (!wellDrained([x, z], 0.36)) return -1;
        const edge = smoothstep(Math.abs(offset), 0.33, 1);
        pathInk.copy(dust).lerp(clay, 0.16 + 0.48 * edge + 0.38 * ripple + 0.18 * Math.sin(offset * 10) ** 2);
        return paths.vertex([x, height(x, z) + lift, z], pathInk, fade * (1 - edge));
      });
    });
    for (let i = 1; i <= stations; i++)
      for (let j = 1; j < offsets.length; j++) {
        const a = segments[i - 1][j - 1],
          b = segments[i - 1][j];
        const c = segments[i][j - 1],
          d = segments[i][j];
        paths.face(a, c, b);
        paths.face(c, d, b);
      }
  }
  track(
    [
      [-53, 12],
      [-37, 9],
      [-25, 5],
      [-14, 4],
      [0, 3],
      [13, 7],
      [28, 9],
      [46, 16],
    ],
    1.87,
    0.107,
  );
  track(
    [
      [-22, 5],
      [-24, 0],
      [-22, -5],
      [-17, -9],
      [-13, -12],
      [-8, -15],
    ],
    1.22,
    0.118,
  );
  track(
    [
      [12, 7],
      [19, 5],
      [26, 1],
      [29, -5],
      [33, -12],
    ],
    0.84,
    0.118,
  );

  const relative = ([x, z]: Point): Point => [x - cx, z - cz];
  function buildBridge(points: readonly Point[]) {
    if (points.length < 3) return false;
    const [south, crossing, north, ...ascent] = points;
    if (wellDrained(crossing, -0.02)) return false;
    const width = 2.22;
    const bankRun = (approach: Point) => {
      const length = Math.hypot(approach[0] - crossing[0], approach[1] - crossing[1]);
      return { length, dx: (approach[0] - crossing[0]) / length, dz: (approach[1] - crossing[1]) / length };
    };
    const southRun = bankRun(south),
      northRun = bankRun(north);
    const landing = ({ dx, dz, length }: ReturnType<typeof bankRun>) => {
      for (let i = 0.55; i <= length + 0.01; i += 0.18) {
        const x = crossing[0] + dx * i,
          z = crossing[1] + dz * i;
        if ([-0.96, 0, 0.96].every((edge) => wellDrained([x + dz * edge, z - dx * edge], 0.59))) return i;
      }
      return 0;
    };
    const southLength = landing(southRun),
      northLength = landing(northRun);
    if (!southLength || !northLength) return false;
    const acrossX = (southRun.dz - northRun.dz) * 0.5;
    const acrossZ = (northRun.dx - southRun.dx) * 0.5;
    const deckAt = (station: number, side = 0): Point => {
      const { dx, dz } = station < 0 ? southRun : northRun;
      return [
        crossing[0] + dx * Math.abs(station) + acrossX * side,
        crossing[1] + dz * Math.abs(station) + acrossZ * side,
      ];
    };
    const total = southLength + northLength;
    const southEnd = deckAt(-southLength),
      northEnd = deckAt(northLength);
    const southY = landY(southEnd),
      northY = landY(northEnd);
    const deckY = (station: number) => {
      const t = (station + southLength) / total;
      return lerp(southY, northY, t) + 0.18 + Math.sin(Math.PI * t) * 0.52;
    };
    const planks = Math.ceil(total / 0.38),
      interval = total / planks;
    const weathered = new THREE.Color('#a38056');
    const handrail = new THREE.Color('#765439');
    const iron = new THREE.Color('#554c3e');
    const timber = (
      station: number,
      side: number,
      rise: number,
      length: number,
      tall: number,
      span: number,
      color: THREE.Color,
    ) => {
      const [x, z] = deckAt(station, side);
      const yaw = Math.atan2(-acrossZ, acrossX);
      place('bridge', [x, deckY(station) + rise, z], [span, tall, length], color, yaw);
    };
    for (let i = 0; i < planks; i++) {
      const station = -southLength + (i + 0.5) * interval;
      const tone = sample(i + 2210, 0);
      timber(
        station,
        0,
        -0.07,
        interval - 0.022,
        0.19,
        width + 0.14 * tone,
        weathered.clone().multiplyScalar(0.75 + 0.42 * tone),
      );
      for (const side of [-1, 1]) timber(station, side * 0.84, 0.038, 0.054, 0.025, 0.06, iron);
    }
    function beam(from: number, to: number, side: number, lift: number, thick: number, color: THREE.Color) {
      const [ax, az] = deckAt(from, side),
        [bx, bz] = deckAt(to, side);
      const ay = deckY(from),
        by = deckY(to);
      const dx = bx - ax,
        dz = bz - az,
        dy = by - ay;
      place(
        'bridge',
        [(ax + bx) * 0.5, (ay + by) * 0.5 + lift, (az + bz) * 0.5],
        [Math.hypot(dx, dz, dy) + 0.13, thick, thick],
        color,
        Math.atan2(-dz, dx),
        Math.atan2(dy, Math.hypot(dx, dz)),
      );
    }
    const bays = Math.ceil(total / 1.55);
    for (const side of [-1, 1]) {
      const offset = side * 0.96;
      for (let i = 0; i <= bays; i++) {
        const station = -southLength + 0.13 + ((total - 0.26) * i) / bays;
        const next = station + (total - 0.26) / bays;
        timber(station, offset, 0.29, 0.21, 1.16, 0.22, oak);
        timber(station, offset, 0.88, 0.25, 0.1, 0.26, weathered);
        if (i < bays) {
          beam(station, next, offset, 0.71, 0.13, handrail);
          beam(station, next, offset * 0.9, -0.19, 0.29, oak);
        }
      }
      for (const station of [-southLength + 0.22, northLength - 0.22]) {
        const [x, z] = deckAt(station, offset * 0.84);
        const base = height(x, z) - 0.18;
        const support = Math.max(0.35, deckY(station) - base);
        place('bridge', [x, base + support * 0.5, z], [0.35, support, 0.42], oak);
      }
    }
    track([relative(south), relative(southEnd)], 1.07, 0.121, false);
    const localAscent = [northEnd, north, ...ascent].map(relative);
    const last = localAscent[localAscent.length - 1];
    if (!ascent.length) localAscent.push([-3, 13], [-5, 8], [-8, 4]);
    else if (last[1] > 6) localAscent.push([-6, 4.1]);
    track(localAscent, 1.07, 0.121, false);
    return true;
  }
  if (!roads || !buildBridge(roads.bridge))
    track(
      [
        [-4, 4],
        [2, 7],
        [10, 9],
        [15, 13],
        [17, 19],
      ],
      0.59,
      0.118,
    );
  if (roads?.southRoad && roads.southRoad.length > 1) {
    track(roads.southRoad.map(relative), 1.23, 0.111, false);
  }

  for (const [i, house] of row.entries()) {
    const { x, z, yaw, size, door, sash, chimney } = house;
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    const local = (a: number, b: number): Point => at(x + a * cos + b * sin, z - a * sin + b * cos);
    const half = size * house.span,
      depth = size * (5.67 + sample(i, 2) * 1.24);
    const panelY = landY(local(0, 0.7)) - 0.13;
    const crest = size * house.rise;
    const arcade = (u: number) => panelY + crest * Math.pow(Math.max(0, 1 - u ** 2), 0.61 + i * 0.03);
    const shoulderBlend = (u: number) => smoothstep(Math.abs(u), 0.73, 1);
    // Sample the whole occupied bank, including the downslope porch.
    const footprint = [-1, -0.5, 0, 0.5, 1].flatMap((u) =>
      [-depth, -depth * 0.5, 0, 1.65].map((v) => local(half * u, v)),
    );
    if (!footprint.every((point) => wellDrained(point, 0.71))) continue;

    function item(
      kind: StoneOrTimber,
      a: number,
      b: number,
      h: number,
      sx: number,
      sy: number,
      sz: number,
      color: THREE.Color,
      roll = 0,
    ) {
      const [px, pz] = local(a, b);
      place(kind, [px, h, pz], [sx, sy, sz], color, yaw, roll);
    }

    const wings = 20,
      ribs = 10;
    const roof = Array.from({ length: ribs + 1 }, (_, j) =>
      Array.from({ length: wings + 1 }, (_, k) => {
        const v = j / ribs,
          u = (2 * k) / wings - 1;
        const [px, pz] = local(u * half * (1 + Math.sin(Math.PI * v) * 0.09), 0.03 - depth * v);
        const ground = height(px, pz);
        const crown = arcade(u) + Math.sin(Math.PI * v) * size * 0.65 * (1 - u ** 2);
        const blend = lerp(smoothstep(v, 0.12, 1), 1, shoulderBlend(u));
        const y = lerp(crown, ground - 0.13, blend);
        const shade = paperNoise(k * 0.22 + i * 8, j * 0.33) + 0.28 * paperNoise(k * 0.69, j * 0.67 + 17);
        turf
          .copy(moss)
          .lerp(meadow, 0.54 + 0.53 * shade)
          .lerp(pasture, 0.14 + v * 0.24)
          .multiplyScalar(1.02 + shade * 0.35);
        return banks.vertex([px, y, pz], turf);
      }),
    );
    for (let j = 1; j <= ribs; j++)
      for (let k = 1; k <= wings; k++) {
        const a = roof[j - 1][k - 1],
          b = roof[j - 1][k],
          c = roof[j][k - 1],
          d = roof[j][k];
        banks.face(a, b, c);
        banks.face(c, b, d);
      }
    const face = Array.from({ length: wings + 1 }, (_, k) => {
      const u = (2 * k) / wings - 1;
      const [px, pz] = local(u * half, 0.027);
      const ground = height(px, pz);
      const low = Math.min(panelY - size * 0.6, ground - 0.24);
      const top = lerp(arcade(u), ground - 0.13, shoulderBlend(u));
      return [-0.012, 0.24, 0.54, 0.81, 1].map((level, band) => {
        const shade = paperNoise(k * 0.57, i * 7 + band * 0.65) * 0.31;
        const pigment = fieldstone.clone().multiplyScalar(0.68 + level * 0.2 + shade);
        return fronts.vertex([px, lerp(low, top, level), pz], pigment);
      });
    });
    for (let k = 1; k <= wings; k++)
      for (let j = 1; j < face[k].length; j++) {
        fronts.face(face[k - 1][j - 1], face[k][j - 1], face[k - 1][j]);
        fronts.face(face[k - 1][j], face[k][j - 1], face[k][j]);
      }

    const doorX = -0.24 * size,
      r = 1.08 * size,
      doorY = panelY + r + size * 0.17;
    const paint = new THREE.Color(door);
    item('discs', doorX, 0.12, doorY, r * 1.13, r * 1.13, 0.24, shadow);
    item('discs', doorX, 0.28, doorY, r, r, 0.12, paint);
    item('rings', doorX, 0.32, doorY, r * 1.02, r * 1.02, size, oak);
    for (let j = -2; j <= 2; j++) {
      const offset = j * 0.32;
      const length = Math.sqrt(0.95 - offset ** 2) * r;
      item(
        'blocks',
        doorX + offset * r,
        0.35,
        doorY,
        0.027 * size,
        length * 2,
        0.018,
        paint.clone().multiplyScalar(0.64),
      );
    }
    item('discs', doorX, 0.4, doorY + 0.035, 0.105 * size, 0.105 * size, 0.14, brass);
    for (const level of [-0.49, 0.49]) {
      item('blocks', doorX - r * 0.63, 0.38, doorY + r * level, r * 0.38, 0.068 * size, 0.055, oak);
    }
    for (let j = 0; j < 13; j++) {
      const angle = (j * tau) / 13;
      item(
        'blocks',
        doorX + Math.cos(angle) * r * 1.17,
        0.13,
        doorY + Math.sin(angle) * r * 1.17,
        0.29 * size,
        0.53 * size,
        0.3,
        fieldstone.clone().multiplyScalar(0.64 + sample(i * 13 + j, 1) * 0.37),
        angle,
      );
    }

    for (const [j, position] of sash.entries()) {
      const windowX = size * position;
      const windowY = panelY + size * (1.49 + 0.25 * sample(i * 3 + j, 4));
      const pane = size * (0.4 + 0.14 * sample(i * 3 + j, 5));
      item('discs', windowX, 0.19, windowY, pane, pane, 0.14, windowGlass);
      item('rings', windowX, 0.23, windowY, pane, pane, 0.63 * size, oak);
      item('blocks', windowX, 0.29, windowY, pane * 1.72, 0.078 * size, 0.065, fieldstone);
      item('blocks', windowX, 0.29, windowY, 0.078 * size, pane * 1.72, 0.065, fieldstone);
      item('blocks', windowX, 0.26, windowY - pane * 1.13, pane * 2.6, 0.14 * size, 0.49, fieldstone);
      item('blocks', windowX, 0.26, windowY - pane * 1.49, pane * 2.1, 0.23 * size, 0.38, oak);
      for (let j = -2; j <= 2; j++) {
        const blossom = sample(j + 3 + i * 5, 3) > 0.48 ? '#d9a15c' : '#a55450';
        item(
          'foliage',
          windowX + j * 0.19 * size,
          0.38,
          windowY - pane * 1.25,
          0.145 * size,
          0.12 * size,
          0.14 * size,
          new THREE.Color(blossom),
        );
      }
    }

    // Low ashlar, a worn step and a chimney rising through the turf.
    for (let j = -6; j <= 6; j++) {
      if (Math.abs(j) < 3) continue;
      const a = j * 0.64 * size;
      const base = landY(local(a, 0.16));
      item(
        'stones',
        a,
        0.22,
        base + 0.17,
        size * 0.44,
        size * 0.33,
        0.29,
        fieldstone.clone().multiplyScalar(0.7 + 0.38 * sample(i * 13 + j, 2)),
      );
    }
    for (const step of i === 0 ? [0.57, 1.19, 1.9, 2.57] : [0.62, 1.24]) {
      const y = landY(local(doorX, step));
      if (wellDrained(local(doorX, step), 1.25)) {
        item(
          'stones',
          doorX + (step > 1.5 ? step * 0.04 : 0),
          step,
          y + 0.1,
          r * (1.16 - 0.1 * step),
          0.15,
          0.49,
          fieldstone,
        );
      }
    }
    const chimneyX = chimney[0] * size,
      chimneyZ = chimney[1] * size;
    const chimneyY = Math.max(landY(local(chimneyX, chimneyZ)), arcade(chimneyX / half)) + size * chimney[2];
    const brick = new THREE.Color(i % 2 ? '#9b7157' : '#9a8270');
    const stack = size * (0.64 + 0.12 * sample(i, 5));
    item('blocks', chimneyX, chimneyZ, chimneyY - 0.71 * size, stack, 2.15 * size, stack, brick);
    for (const level of [-0.28, -0.06, 0.2, 0.37]) {
      item(
        'blocks',
        chimneyX,
        chimneyZ,
        chimneyY + level * size,
        stack * 1.06,
        0.052 * size,
        stack * 1.06,
        fieldstone,
      );
    }
    item(
      'blocks',
      chimneyX,
      chimneyZ,
      chimneyY + size * 0.46,
      stack * 1.28,
      0.17 * size,
      stack * 1.28,
      brick,
    );
    for (const offset of i === 0 || i === 3 ? [-0.23, 0.23] : [0]) {
      item(
        'pots',
        chimneyX + offset * size,
        chimneyZ,
        chimneyY + size * 0.67,
        0.17 * size,
        0.35 * size,
        0.17 * size,
        terracotta,
      );
    }

    const front = local(doorX, 0.31);
    const doorstep: Point = [front[0] - cx, front[1] - cz];
    const roadside: readonly Point[] = [
      [-8, -15],
      [-22, -5],
      [-29, 7],
      [-8, 4],
      [6, 5],
      [21, 4],
    ];
    const [pathX, pathZ] = roadside[i];
    const turn: Point = [lerp(x, pathX, 0.66) + sin, lerp(z, pathZ, 0.56)];
    track([doorstep, turn, roadside[i]], 0.67 * size, 0.13, false);

    // Plantings stay to the sides of each doorway, around the private path.
    for (const side of [-1, 1]) {
      const planterX = doorX + side * 1.67 * size;
      const pot = local(planterX, 1.07);
      if (!wellDrained(pot, 0.56)) continue;
      item('pots', planterX, 1.07, landY(pot) + 0.22, 0.28 * size, 0.49, 0.28 * size, terracotta);
      flowers(pot, 6, 340 + i * 32 + side * 6, 0.29 * size, 0.36);
      for (let j = 0; j < 4; j++) {
        flowers(
          local(side * size * (2.48 + j * 0.49), 0.63 + 0.29 * j),
          5,
          600 + i * 80 + side * 31 + j * 6,
          0.39 * size,
        );
      }
    }
    if (i === 0 || i === 3) {
      const benchX = -2.94 * size,
        benchZ = 1.12,
        benchY = landY(local(benchX, benchZ));
      if (wellDrained(local(benchX, benchZ), 0.97)) {
        item('blocks', benchX, benchZ, benchY + 0.44, 1.75 * size, 0.14, 0.49, oak);
        item('blocks', benchX, benchZ - 0.2, benchY + 0.7, 1.72 * size, 0.37, 0.12, oak);
        for (const leg of [-0.61, 0.61]) {
          item('blocks', benchX + leg * size, benchZ, benchY + 0.19, 0.14, 0.44, 0.32, oak);
        }
      }
    }
  }

  // A broken hedge and post-and-rail fences border the meadow on the lane
  // side, leaving the lower field and approaches open.
  function hedge(a: Point, b: Point, seed: number) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.91);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        jitter = sample(seed + i, 0) - 0.5;
      const [x, z] = at(lerp(a[0], b[0], t), lerp(a[1], b[1], t) + jitter * 0.69);
      if (!wellDrained([x, z], 1.01)) continue;
      const y = height(x, z);
      const tone = moss
        .clone()
        .lerp(pasture, sample(seed + i, 1) * 0.4)
        .multiplyScalar(0.61 + sample(seed + i, 2) * 0.27);
      place('foliage', [x, y + 0.39, z], [0.72, 0.48 + 0.32 * sample(seed + i, 3), 0.68], tone, jitter * 3);
    }
  }
  hedge([-41, 5], [-30, 3], 50);
  hedge([-23, 8], [-12, 8], 68);
  hedge([13, 14], [12, 22], 90);
  hedge([25, 11], [38, 16], 106);
  hedge([23, -13], [35, -17], 132);

  function stoneWall(points: readonly Point[], seed: number) {
    const curve = new THREE.SplineCurve(points.map(([x, z]) => new THREE.Vector2(x, z)));
    const count = Math.ceil(curve.getLength() / 0.61);
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        p = curve.getPointAt(t),
        dir = curve.getTangentAt(t);
      const [x, z] = at(p.x, p.y),
        y = height(x, z);
      if (!wellDrained([x, z], 0.76)) continue;
      for (const j of [0, 1]) {
        const drift = j * 0.17;
        const stain = 0.68 + 0.33 * sample(seed + i, 2 + j);
        const stone = fieldstone
          .clone()
          .lerp(moss, sample(seed + i, 0) * 0.28)
          .multiplyScalar(stain);
        place(
          'stones',
          [x + drift * dir.x, y + 0.15 + j * 0.31, z + drift * dir.y],
          [0.46 - j * 0.05, 0.26, 0.32 - j * 0.07],
          stone,
          Math.atan2(-dir.y, dir.x),
        );
      }
      if (sample(seed + i, 5) > 0.76) flowers([x, z], 3, seed + i + 400, 0.32, 0.42);
    }
  }
  stoneWall(
    [
      [-18, -14.1],
      [-16.7, -11.9],
      [-14.7, -10.7],
      [-12.2, -10.8],
    ],
    1340,
  );
  stoneWall(
    [
      [-7.1, -11.8],
      [-2.6, -11.1],
      [0, -12.2],
      [1.2, -15.4],
    ],
    1370,
  );
  stoneWall(
    [
      [-36.2, 0.7],
      [-35.9, 3.7],
      [-34.1, 5.1],
      [-32.8, 5.5],
    ],
    1400,
  );
  stoneWall(
    [
      [13, -2.2],
      [13.4, 1.3],
      [16, 3.6],
    ],
    1430,
  );
  stoneWall(
    [
      [27.9, 3.6],
      [30.7, 1],
      [31.4, -2.8],
    ],
    1460,
  );

  // Rows of kitchen vegetables along the higher plots give the open field
  // space while distinguishing the smaller door-yards at a glance.
  function kitchenGarden(x: number, z: number, bearing: number, seed: number, columns: number) {
    const darkSoil = new THREE.Color('#766345');
    const lettuce = new THREE.Color('#a5ae68');
    const kale = new THREE.Color('#557751');
    const a = Math.cos(bearing),
      b = Math.sin(bearing);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < columns; i++) {
        const u = i * 1.06,
          v = j * 0.89,
          n = j * columns + i + seed;
        const [px, pz] = at(x + u * a + v * b, z - u * b + v * a);
        if (!wellDrained([px, pz], 0.87)) continue;
        const y = height(px, pz),
          leaves = lettuce.clone().lerp(kale, sample(n, 1) * 0.73);
        place('stones', [px, y + 0.025, pz], [0.69, 0.16, 0.49], darkSoil, bearing);
        place('foliage', [px, y + 0.2, pz], [0.31, 0.19, 0.29], leaves, tau * sample(n, 2));
        if (j % 2 === 1) {
          place('foliage', [px + 0.13, y + 0.33, pz - 0.07], [0.15, 0.15, 0.16], leaves, tau * sample(n, 3));
        }
      }
  }
  kitchenGarden(2, -14.9, -0.19, 1540, 5);
  kitchenGarden(-39.8, -0.8, 0.44, 1580, 4);
  kitchenGarden(21.3, -8.4, -0.38, 1620, 4);

  function fence(a: Point, b: Point, count: number) {
    const posts = Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const p = at(lerp(a[0], b[0], t), lerp(a[1], b[1], t));
      return { p, y: landY(p), dry: wellDrained(p, 0.64) };
    });
    for (const [
      i,
      {
        p: [x, z],
        y,
        dry: safe,
      },
    ] of posts.entries()) {
      if (!safe) continue;
      place('blocks', [x, y + 0.55, z], [0.16, 1.26, 0.17], oak);
      const next = posts[i + 1];
      if (!next?.dry) continue;
      const dx = next.p[0] - x,
        dz = next.p[1] - z,
        dy = next.y - y;
      const yaw = Math.atan2(-dz, dx),
        span = Math.hypot(dx, dy, dz);
      const check: Point = [x + dx * 0.5, z + dz * 0.5];
      if (!wellDrained(check, 0.42)) continue;
      for (const lift of [0.42, 0.86]) {
        place(
          'blocks',
          [check[0], y + dy * 0.5 + lift, check[1]],
          [span, 0.11, 0.09],
          oak,
          yaw,
          Math.atan2(dy, Math.hypot(dx, dz)),
        );
      }
    }
  }
  fence([-11, 7], [-3, 7], 5);
  fence([1.1, 8], [9, 10], 5);
  fence([-37, 13], [-28, 11.5], 5);
  fence([18, 11], [24, 13], 4);

  const trees: PlantInstance[] = [];
  function plant(a: number, b: number, size: number, form = 0) {
    const [x, z] = at(a, b);
    if (!wellDrained([x, z], size * 0.41)) return;
    const i = trees.length;
    trees.push({
      x,
      z,
      y: height(x, z),
      height: size,
      bearing: tau * sample(i, 3),
      form,
      shade: sample(i, 2),
    });
  }
  plant(7, 14, 8.5);
  plant(-20, -22, 7);
  plant(-17, -25, 6.3);
  plant(-27, -23, 5.5);
  plant(-38, -11, 6.6);
  plant(-41, -8, 4.5);
  plant(-33, -10, 5.8);
  plant(-46, 2, 6, 2);
  plant(-35, 15.5, 5.2, 2);
  plant(-32, 18.5, 3.8);
  plant(4, -28, 6.2);
  plant(7, -28.7, 4.8);
  plant(12, -27, 7.1);
  plant(19, -24, 5.7);
  plant(35, -6, 5.4);
  plant(22.6, 2.2, 4.7);
  plant(41, 7, 6.2, 2);
  plant(-25, 20, 4.7, 2);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++) {
      const k = i + 5 * j;
      const a = 18 + i * 4 + sample(k, 0) * 1.2,
        b = -22 + j * 4.1 + sample(k, 1);
      const size = 3.7 + sample(k, 2) * 1.4;
      plant(a, b, size, 2);
      const [x, z] = at(a, b);
      if (!wellDrained([x, z], size * 0.6)) continue;
      for (let n = 0; n < 5; n++) {
        const direction = sample(k * 5 + n, 4) * tau;
        const reach = size * (0.16 + sample(k * 5 + n, 3) * 0.065);
        const hue = n % 2 ? '#c6a965' : '#c38248';
        place(
          'foliage',
          [
            x + Math.cos(direction) * reach,
            height(x, z) + size * (0.68 + 0.03 * n),
            z + Math.sin(direction) * reach,
          ],
          [0.115, 0.1, 0.115],
          new THREE.Color(hue),
          direction,
        );
      }
    }

  const grass: PlantInstance[] = [];
  for (let i = 0; i < 980; i++) {
    const a = (sample(i, 0) - 0.5) * 88,
      b = (sample(i, 1) - 0.5) * 57 - 4;
    const [x, z] = at(a, b);
    const tuft = paperNoise(a * 0.2, b * 0.2) + 0.44 * paperNoise(a * 0.53, b * 0.55);
    const field = Math.hypot((a + 4) / 18, (b - 14) / 8) < 0.8;
    const lane = 4 + Math.max(0, Math.abs(a) - 10) * 0.17;
    if (tuft < (field ? 0.33 : -0.08) || Math.abs(b - lane) < 2.45 || !wellDrained([x, z], 0.56)) continue;
    grass.push({
      x,
      z,
      y: height(x, z),
      height: 0.31 + 0.55 * sample(i, 2),
      bearing: tau * sample(i, 3),
      form: 0,
      shade: sample(i, 4),
    });
  }
  for (const [i, [a, b]] of [
    [-37, 14],
    [-33, 10.5],
    [-22, 9.1],
    [-16, 8.2],
    [-11, 9.2],
    [3, 11],
    [10, 12.5],
    [17, 13.3],
    [25.5, 13.6],
    [30.6, 15],
    [39.6, 18],
    [-22, 19.4],
    [13, 18.7],
  ].entries()) {
    flowers(at(a, b), 14, 1800 + i * 17, 1.28);
  }

  earth.addTo(village, 'Meadow wash', 1);
  paths.addTo(village, 'Rising lanes', 2);
  banks.addTo(village, 'Turf banks');
  fronts.addTo(village, 'Bank-set stone fronts');
  const material = new THREE.MeshStandardMaterial({ roughness: 0.91 });
  const matrix = new THREE.Object3D();
  const shapes: [StoneOrTimber, string, () => THREE.BufferGeometry][] = [
    ['blocks', 'Timber and masonry', () => new THREE.BoxGeometry()],
    ['discs', 'Round doors and windows', () => new THREE.CylinderGeometry(1, 1, 1, 28).rotateX(Math.PI / 2)],
    ['rings', 'Turned timber frames', () => new THREE.TorusGeometry(1, 0.082, 7, 32)],
    ['stones', 'Threshold stones', () => new THREE.DodecahedronGeometry(1)],
    ['foliage', 'Hedges and window boxes', () => new THREE.IcosahedronGeometry(1, 1)],
    ['pots', 'Terracotta pots', () => new THREE.CylinderGeometry(1, 0.69, 1, 12)],
    ['bridge', 'Timber footbridge', () => new THREE.BoxGeometry()],
  ];
  for (const [key, name, geometry] of shapes) {
    const batch = pieces[key];
    if (!batch.length) continue;
    const mesh = new THREE.InstancedMesh(geometry(), material, batch.length);
    for (const [i, piece] of batch.entries()) {
      matrix.position.set(...piece.at);
      matrix.rotation.set(0, piece.yaw, piece.roll, 'YXZ');
      matrix.scale.set(...piece.size);
      matrix.updateMatrix();
      mesh.setMatrixAt(i, matrix.matrix);
      mesh.setColorAt(i, piece.color);
    }
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    village.add(mesh);
  }
  if (trees.length || grass.length) {
    const vegetation = buildVegetation(trees, grass, height);
    vegetation.update(12, 3);
    vegetation.object.name = 'Orchard and meadow plants';
    for (const grove of vegetation.object.children)
      for (const mesh of grove.children) {
        if (!(mesh instanceof THREE.InstancedMesh) || grove.name !== 'Rooted trees') continue;
        mesh.castShadow = true;
        const positions = mesh.geometry.getAttribute('position');
        for (let i = 0; i < positions.count; i++) {
          const y = positions.getY(i);
          const spread = 1 + 0.64 * smoothstep(y, 0.47, 0.74);
          positions.setXYZ(i, positions.getX(i) * spread, y, positions.getZ(i) * spread);
        }
        mesh.geometry.computeVertexNormals();
        mesh.geometry.computeBoundingSphere();
        mesh.computeBoundingSphere();
      }
    village.add(vegetation.object);
  }
  return village;
}
