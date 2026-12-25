import { ShapeUtils, Vector2 } from 'three';
import {
  fitFoundation,
  portal,
  shade,
  type Dye,
  type Masonry,
  type SiteArchitecture,
} from '../../assets/architecture/structure.ts';
import { turret } from '../../assets/architecture/turret.ts';
import type { SitePlan } from '../../engine/series/site-plan.ts';
import type { Point } from '../../engine/series/atlas-types.ts';

type Piece = SitePlan['pieces'][number];
type Path = SitePlan['paths'][number];
const stone = '#a5a59b',
  trim = '#c2bda9',
  slate = '#526771',
  oak = '#614b39',
  iron = '#242327';
const sides = [-1, 1];

// All dimensions are in the released site's local units. A range may
// meet a skew curtain, but its windows and roof share a single datum.
function range(
  { height, dry, add }: Masonry,
  x: number,
  z: number,
  w: number,
  d: number,
  yaw: number,
  bastion = false,
) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const at = (u: number, v: number): Point => [x + u * c + v * s, z - u * s + v * c];
  // A flanking bastion bears on the curtain and can descend into the
  // moat. Its centre, unlike the projecting corners, must stay on land.
  const bearing = bastion ? () => dry(x, z) : dry;
  const base = fitFoundation(
    [at(-w / 2, -d / 2), at(w / 2, -d / 2), at(w / 2, d / 2), at(-w / 2, d / 2)],
    height,
    bearing,
    'building',
  );
  if (!base) return;
  const f = base.floor,
    low = Math.min(...base.spans.map((span) => span.bottom)) - 0.4 - f;
  function put(
    shape: Parameters<Masonry['add']>[0],
    u: number,
    y: number,
    v: number,
    width: number,
    h: number,
    depth: number,
    tint: Dye,
    spin = 0,
    tilt = 0,
  ) {
    const [east, south] = at(u, v);
    add(shape, east, f + y, south, width, h, depth, tint, yaw + spin, tilt);
  }
  function stack(u: number, v: number, top: number, size: number) {
    put('block', u, top - 1.7, v, size, 3.4, size * 1.22, stone);
    put('block', u, top - 0.22, v, size + 0.22, 0.29, size * 1.22 + 0.22, trim);
    for (const k of sides)
      put('round', u, top + 0.14, v + k * 0.28 * size, 0.35 * size, 0.6, 0.35 * size, iron);
  }
  return { put, at, f, low, stack };
}

// Parapet on all four faces. The dark walk is visible inside the open
// towers, and runs around a recessed roof on the occupied storeys.
function watch(
  kit: Masonry,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  yaw: number,
  roof = 0,
  belfry = false,
) {
  const base = range(kit, x, z, w, d, yaw, true);
  if (!base) return;
  const { low, put } = base;
  put('block', 0, (low + h) / 2, 0, w, h - low, d, stone);
  put('block', 0, (low + 2) / 2, 0, w + 0.45, 2 - low, d + 0.45, shade(stone, 0.72));
  if (belfry) {
    put('block', 0, h - 3.65, 0, w + 0.65, 0.44, d + 0.65, trim);
    put('block', 0, h - 3.24, 0, w + 0.28, 0.44, d + 0.28, shade(stone, 0.73));
  }
  put('block', 0, h - 0.57, 0, w + 0.9, 0.65, d + 0.9, stone);
  put('block', 0, h - 0.21, 0, w + 1.05, 0.22, d + 1.05, trim);
  put('block', 0, h, 0, w + 0.34, 0.11, d + 0.34, shade(stone, 0.41));
  for (let i = 0; i < 4; i++) {
    const spin = (i * Math.PI) / 2,
      length = i % 2 ? d : w,
      reach = (i % 2 ? w : d) / 2;
    const face = (u: number, y: number, v: number, a: number, b: number, t: number, ink: Dye) =>
      put(
        'block',
        u * Math.cos(spin) + v * Math.sin(spin),
        y,
        v * Math.cos(spin) - u * Math.sin(spin),
        a,
        b,
        t,
        ink,
        spin,
      );
    const count = Math.round(length / 1.28) + 1;
    face(0, h + 0.09, reach + 0.19, length + 0.85, 0.55, 0.48, stone);
    for (let j = 0; j < count; j++) {
      const u = ((j - (count - 1) / 2) * (length + 0.38)) / (count - 1);
      face(u, h - 1.03, reach, 0.45, 0.65, 0.65, shade(stone, 0.91));
      if (j > 0) face(u, h + 0.65, reach + 0.19, 0.78, 0.68, 0.55, trim);
    }
    for (const k of [-1, 0, 1]) {
      const u = k * length * 0.24;
      face(u, h - 2.08, reach, belfry ? 0.86 : 0.37, 1.69, 0.13, iron);
      face(u, h - 2.94, reach, belfry ? 1.1 : 0.62, 0.18, 0.43, trim);
      if (!belfry || k !== 0) face(u, h * 0.49, reach, 0.24, 1.2, 0.13, iron);
    }
  }
  if (roof) {
    put('hip', 0, h + roof / 2, 0, w + 0.1, roof, d + 0.1, slate);
    put('block', 0, h + roof, 0, w * 0.23, 0.22, d * 0.23, shade(slate, 0.61));
  }
}

function greatKeep(kit: Masonry, [, x, z, w, d, h, turn = 0]: Piece) {
  const yaw = (-turn * Math.PI) / 180,
    base = range(kit, x, z, w, d, yaw);
  if (!base) return;
  const { put, at, low, f, stack } = base;
  const top = h + 2.35;
  put('block', 0, (low + top) / 2, 0, w, top - low, d, stone);
  put('block', 0, (low + 2.6) / 2, 0, w + 0.57, 2.6 - low, d + 0.57, shade(stone, 0.74));
  for (const y of [2.64, 9.5, top - 0.65, top]) {
    put('block', 0, y, 0, w + 0.54, 0.32, d + 0.54, trim);
  }
  // Recessed lancets in the upper room, paired slits on the lower storeys.
  for (const side of sides) {
    const v = d * 0.5 * side;
    for (let i = -2; i <= 2; i++) {
      const u = i * 1.92;
      for (const y of [4.35, 7.45, 11.76]) {
        const high = y > 10,
          rise = high ? 2.34 : 1.5;
        put('block', u, y, v, high ? 1.04 : 0.6, rise, 0.13, iron);
        put('block', u, y - rise * 0.5, v, high ? 1.41 : 0.85, 0.18, 0.44, trim);
        if (high) {
          put('vault', u, y + 1.03, v, 1.44, 0.83, 0.34, stone);
          put('block', u, y, v, 0.13, rise, 0.22, trim);
        }
      }
    }
    for (const i of [-1, 0, 1]) {
      for (const y of [4.35, 7.45, 11.76]) {
        put('block', w * 0.5 * side, y, i * 1.65, 0.15, 1.68, 0.58, iron);
        put('block', w * 0.5 * side, y - 0.86, i * 1.65, 0.38, 0.19, 0.86, trim);
      }
    }
    for (let i = -5; i <= 5; i++) {
      put('block', i * 1.13, top - 0.99, v, 0.36, 0.71, 0.66, shade(stone, 0.87));
      put('block', i * 1.13, top + 0.47, v, 0.73, 0.91, 0.53, stone);
    }
    stack(side * 4.25, -0.53, top + 5.4, 1.04);
  }
  put('gable', 0, top + 1.69, 0, w + 0.3, 3.72, d - 0.45, slate);
  put('joinery', 0, top + 3.57, 0, w + 0.46, 0.26, 0.31, shade(slate, 0.68));
  for (const side of sides) {
    // Solid gable ends underneath the ridge.
    put('block', side * (w * 0.5 - 0.1), top + 1.35, 0, 0.28, 2.7, 2.92, stone);
    for (let i = 0; i < 4; i++) {
      const y = top + 0.44 + i * 0.84;
      put('block', side * w * 0.5, y, 0, 0.54, 0.89, 9.31 - i * 2.3, stone);
    }
  }
  // The old square north wing and a pair of unlike stairs leave the
  // long southern facade readable from the approach through both gates.
  watch(kit, ...at(-5.17, -3.68), 6.55, 6.12, 21.37, yaw, 3.85);
  turret(kit, ...at(-w * 0.46, d * 0.45), 4.1, 17.3, stone, undefined);
  turret(kit, ...at(w * 0.46, d * 0.45), 3.46, 13.9, stone, slate, 0.6);
  const [u, v] = at(0, d / 2 + 1.1);
  const spring = portal(kit, u, v, yaw, 4.16, 2.64, 2.41, 1.79, stone);
  put('block', 0, spring - f + 0.17, d / 2 + 1.1, 4.5, 0.43, 3.12, trim);
  put('hip', 0, spring - f + 1.26, d / 2 + 1.1, 4.67, 1.86, 3.25, slate);
  put('joinery', 0, 1.62, d * 0.51, 2.24, 3.4, 0.4, oak);
}

// Stone hall with a clerestory, two hearths and an open smoke louvre.
function greatHall(kit: Masonry, [, x, z, w, d, h, turn = 0]: Piece) {
  const base = range(kit, x, z, w, d, (-turn * Math.PI) / 180);
  if (!base) return;
  const { put, low, stack } = base;
  const e = h + 0.65;
  put('block', 0, (low + e) / 2, 0, w, e - low, d, shade(stone, 1.06));
  put('block', 0, (low + 1) / 2, 0, w + 0.46, 1 - low, d + 0.46, shade(stone, 0.74));
  put('block', 0, e - 0.19, 0, w + 0.46, 0.42, d + 0.62, oak);
  put('gable', 0, e + 1.89, 0, w + 0.41, 4.09, d + 0.94, '#775041');
  put('joinery', 0, e + 3.96, 0, w + 0.75, 0.27, 0.31, oak);
  put('joinery', 0, e + 3.94, 0, 6.1, 1.61, 1.67, iron);
  put('gable', 0, e + 5.22, 0, 6.84, 1.27, 2.73, slate);
  for (const s of sides) {
    stack(s * 5.61, -0.61, e + 5.12, 1.01);
    for (let j = -3; j <= 3; j++) put('joinery', j * 0.94, e + 4.21, s * 0.85, 0.16, 0.91, 0.21, '#997057');
    const face = (s * w) / 2;
    for (let j = 0; j < 6; j++) {
      const depth = d + 0.31 - j * 1.18;
      put('block', face, e + 0.31 + j * 0.69, 0, 0.67, 0.71, depth, stone);
      put('block', face, e + 0.65 + j * 0.69, 0, 0.85, 0.12, depth + 0.15, trim);
    }
    put('block', face, e - 0.53, 0, 0.23, 2.58, 1.15, iron);
    put('joinery', face, 2, 0, 0.41, 4, 2.32, oak);
    for (const k of sides) {
      put('block', face, e - 0.86, k * 1.14, 0.29, 1.93, 0.63, iron);
      put('block', face, 2.66, k * 2.74, 0.93, 5.45, 0.68, stone);
    }
    for (let j = -3; j <= 3; j++) {
      const u = j * 2.19,
        v = d * 0.5 * s;
      put('block', u, 5.17, v, 1.01, 2.71, 0.24, iron);
      put('vault', u, 6.26, v, 1.48, 0.88, 0.49, trim);
      put('block', u, 3.79, v, 1.41, 0.21, 0.54, trim);
      put('block', u, 5.08, v, 0.1, 2.62, 0.37, trim);
      put('block', u, 2, v, 0.52, 1.02, 0.26, iron);
    }
    for (let j = -3.5; j <= 3.5; j++) {
      put('block', j * 2.19, 2.36, s * d * 0.5, 0.52, 5.83, 1.29, stone);
      put('block', j * 2.19, 5.42, s * d * 0.5, 0.63, 0.34, 1.37, trim);
      put('joinery', j * 2.19, e - 0.55, s * d * 0.5, 0.33, 0.97, 1.11, oak);
    }
  }
}

// The open C shape leaves a dry causeway between both gatehouses. Its
// inner edge follows the bends in the curtain instead of an ideal oval.
const moat: Point[] = [
  [70, 67.8],
  [52, 71.4],
  [31, 65.5],
  [22.6, 55],
  [21.6, 32],
  [34, 18.6],
  [67, 15.6],
  [87, 22],
  [94.4, 39],
  [91.4, 59],
  [82, 65.6],
  [81, 64.15],
  [89.45, 47.5],
  [89.5, 33.5],
  [81.4, 19.8],
  [53, 17.6],
  [40.7, 20.8],
  [27.6, 33],
  [25.6, 52],
  [35, 60.2],
  [58, 66.4],
  [69, 64.9],
];

// The local water table is above sea level. Cut the banks through the
// relief, then cap the channel below the lowest sill with dark still water.
function moatSurface(kit: Masonry, plan: SitePlan) {
  const y = kit.height(45, 60) - 2.1;
  if (y <= 0) return;
  // Extend underneath the parapets. The graded bed is narrower and
  // would leave a strip of the lower water visible at a grazing angle.
  const [outer, inner] = plan.paths.filter((path) => path[0] === 'wall' && path[3] > 5);
  const rim = [...outer[1], ...inner[1].toReversed()];
  for (const [a, b, c] of ShapeUtils.triangulateShape(
    rim.map(([x, z]) => new Vector2(x, z)),
    [],
  )) {
    kit.ground.panel(
      0x304b4e,
      [rim[a][0], y, rim[a][1]],
      [rim[c][0], y, rim[c][1]],
      [rim[b][0], y, rim[b][1]],
    );
  }
}

function curtain(kit: Masonry, [, line, w, h]: Path) {
  const { add, height } = kit;
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1],
      [ex, ez] = line[i],
      dx = ex - x,
      dz = ez - z;
    const length = Math.hypot(dx, dz),
      yaw = -Math.atan2(dz, dx);
    const count = Math.ceil(length / 1.51),
      span = length / count;
    const at = (u: number, v: number): Point => [
      x + (u * dx - v * dz) / length,
      z + (u * dz + v * dx) / length,
    ];
    for (let j = 0; j < count; j++) {
      const mid = (j + 0.5) * span;
      // Sample the landward edge of the footing so the coping stays level
      // as the lower masonry descends into the ditch.
      const level = height(...at(mid, h > 7 ? 2.1 : -2.1)),
        top = level + h;
      const bottom = -0.36;
      const block = (v: number, y: number, a: number, b: number, d: number, ink: Dye) => {
        const [u, t] = at(mid, v);
        add('block', u, y, t, a, b, d, ink, yaw);
      };
      block(0, (bottom + top) / 2, span + 0.12, top - bottom, w, shade(stone, 0.89 + 0.048 * ((j + i) % 3)));
      block(0, (bottom + level + 1.2) / 2, span + 0.16, level + 1.2 - bottom, w + 0.51, shade(stone, 0.65));
      block(0, level + 1.18, span + 0.21, 0.24, w + 0.61, stone);
      block(0, top - 0.52, span + 0.15, 0.28, w + 0.24, shade(stone, 0.59));
      block(0, top - 0.17, span + 0.19, 0.46, w + 0.57, stone);
      block(0, top + 0.08, span + 0.15, 0.1, w - 0.33, shade(stone, 0.57));
      block(-w / 2, top - 0.75, 0.54, 0.82, 0.6, stone);
      block(-w / 2, top + 0.24, span + 0.17, 0.51, 0.66, stone);
      block(-w / 2, top + 0.83, 0.89, 0.81, 0.69, trim);
      if (j % 3 === 1) block(-w / 2, top - 2.13, 0.19, 0.92, 0.11, iron);
    }
  }
}

function gate(kit: Masonry, x: number, z: number, yaw: number, width: number, depth: number) {
  const top = portal(kit, x, z, yaw, width, depth, 3.3, 2.4, stone);
  const base = range(kit, x, z, width, depth, yaw, true);
  if (!base) return;
  const { put, f } = base,
    y = top - f;
  put('block', 0, y + 1.46, 0, width, 2.95, depth, stone);
  put('block', 0, y - 0.04, 0, width, 0.29, depth + 0.56, trim);
  put('block', 0, y + 2.97, 0, width + 0.45, 0.45, depth + 0.66, trim);
  put('gable', 0, y + 3.93, 0, width + 0.54, 1.89, depth + 0.05, slate);
  for (const s of sides) {
    for (const k of [-1, 0, 1]) {
      put('block', k * 1.57, y + 1.41, (s * depth) / 2, 0.44, 1.36, 0.19, iron);
      put('block', k * 1.57, y + 0.69, (s * depth) / 2, 0.76, 0.19, 0.5, trim);
    }
    for (let j = -2.5; j <= 2.5; j++) {
      put('block', (j * width) / 6, y + 2.62, (s * depth) / 2, 0.39, 0.65, 0.61, stone);
      put('block', (j * width) / 6, y + 3.55, (s * depth) / 2, 0.81, 0.84, 0.72, stone);
    }
  }
  // Iron teeth of a raised portcullis follow the arch.
  for (let j = -6; j <= 6; j++) {
    const u = j * width * 0.055;
    put('joinery', u, y - 0.48 - 1.1 * (j / 6) ** 2, depth * 0.45, 0.12, 1.46, 0.14, iron);
  }
}

function gallery(kit: Masonry, [, points, w, rise]: Path) {
  const [[x, z], [ex, ez]] = points,
    dx = ex - x,
    dz = ez - z,
    length = Math.hypot(dx, dz);
  const yaw = -Math.atan2(dz, dx);
  const base = range(kit, (x + ex) / 2, (z + ez) / 2, length, w, yaw);
  if (!base) return;
  const { put } = base;
  const y = rise + 2.46;
  put('joinery', 0, y, 0, length, 0.36, w + 0.42, oak);
  put('gable', 0, y + 2.31, 0, length, 1.29, w + 0.98, slate);
  put('joinery', 0, y + 2.98, 0, length, 0.16, 0.19, oak);
  for (const side of sides) {
    const v = (side * w) / 2;
    put('joinery', 0, y + 0.44, v, length, 0.71, 0.22, oak);
    put('joinery', 0, y + 1.83, v, length, 0.23, 0.24, oak);
    for (let j = -3; j <= 3; j++) {
      put('joinery', j * 1.15, y + 0.85, v, 0.17, 1.91, 0.17, '#886448');
      put('joinery', j * 1.15, y + 1.24, v, 0.13, 1.41, 0.13, oak, 0, j % 2 ? 0.78 : -0.78);
    }
    put('joinery', side * 2.7, y - 1.1, v, 3.1, 0.27, 0.24, oak, 0, -side * 0.75);
  }
}

// The group house scatter is replaced by hand-fitted gables only if
// the roadside inn and its neighbouring plots have actually been released.
function timberRange(kit: Masonry, [, x, z, w, d, h, angle = 0]: Piece) {
  const base = range(kit, x, z, w, d, (-angle * Math.PI) / 180);
  if (!base) return;
  const { put, low, stack } = base;
  const e = h * 0.75,
    rise = e * 0.47,
    roof = ['#64554b', '#4c5252', '#675044', '#524a43'][Math.floor(x + z) % 4];
  put('block', 0, (0.62 + low) / 2, 0, w + 0.25, 0.62 - low, d + 0.25, shade(stone, 0.76));
  put('plaster', 0, e * 0.5, 0, w, e, d, '#b3a48b');
  put('gable', 0, e + rise * 0.5, 0, w + 0.62, rise, d + 0.66, roof);
  put('joinery', 0, e + rise, 0, w + 0.7, 0.14, 0.22, oak);
  stack(w * 0.31, -d * 0.16, e + rise + 0.69, 0.54);
  for (const side of sides) {
    put('joinery', w * 0.5 * side, e * 0.73, 0, 0.19, e * 1.41, 0.21, oak);
    put('joinery', w * 0.5 * side, e, 0, 0.19, 0.18, d, oak);
    put('joinery', 0, e * 0.93, side * d * 0.5, w, 0.23, 0.22, oak);
    put('joinery', 0, 0.98, side * d * 0.5, 0.84, 1.94, 0.21, oak);
    for (const s of sides) {
      put('block', s * w * 0.28, e * 0.6, side * d * 0.5, 0.49, 0.77, 0.19, iron);
      put('joinery', s * w * 0.48, e * 0.5, side * d * 0.5, 0.21, e, 0.24, oak);
      put('joinery', s * w * 0.2, e * 0.5, side * d * 0.5, 0.16, e, 0.2, oak);
    }
  }
  if (w >= 6) {
    put('gable', 0, 2.24, d * 0.5 + 0.51, 1.91, 0.68, 2.14, roof, Math.PI / 2);
    for (const s of sides) put('joinery', s * 0.84, 0.99, d * 0.5 + 1.39, 0.17, 2.12, 0.17, oak);
  }
}

function heartTree({ add, height }: Masonry, [, x, z, w, , h]: Piece) {
  const y = height(x, z),
    bone = '#d3c7b6';
  add('round', x, y + h * 0.205, z, 1.16, h * 0.49, 1.24, bone);
  for (let j = 0; j < 7; j++) {
    const a = j * 2.4,
      r = 1.32 + Math.sin(a) * 0.42;
    add(
      'round',
      x + Math.cos(a) * r * 0.5,
      y + 0.64,
      z + Math.sin(a) * r * 0.5,
      0.43,
      Math.hypot(r, 1.92),
      0.43,
      bone,
      -a,
      Math.atan2(r, 1.92),
    );
  }
  for (let j = 0; j < 12; j++) {
    const a = j * 2.4,
      r = w * (0.19 + 0.31 * Math.sin(j * 3.8) ** 2),
      k = h * (0.48 + (0.39 * (j % 5)) / 4);
    const dx = Math.cos(a),
      dz = Math.sin(a),
      rise = k - h * 0.29;
    add(
      'round',
      x + (dx * r) / 2,
      y + k - rise * 0.5,
      z + (dz * r) / 2,
      0.46,
      Math.hypot(r, rise) + 0.2,
      0.42,
      bone,
      -a,
      -Math.atan2(r, rise),
    );
    for (let i = 0; i < 4; i++) {
      const b = a + i * 1.82;
      add(
        'round',
        x + r * dx + Math.cos(b) * 0.73,
        y + k + 0.28,
        z + r * dz + Math.sin(b) * 0.73,
        0.17,
        1.81,
        0.17,
        bone,
        -b,
        -1.17,
      );
    }
    for (let i = 0; i < 32; i++) {
      const b = i * 2.4 + j,
        arm = Math.sqrt(i) * 0.39,
        scale = 0.76 + 0.43 * Math.sin(b);
      add(
        'foliage',
        x + r * dx + arm * Math.cos(b),
        y + k + 1.25 - arm * 0.56,
        z + r * dz + arm * Math.sin(b),
        scale * 1.46,
        scale * 0.92,
        scale * 1.29,
        shade(i % 3 ? '#792636' : '#af4437', 0.54 + (i % 5) * 0.23),
        b,
      );
    }
  }
}

export const winterfell: SiteArchitecture = {
  grade: (plan) => ({ ...plan, water: [...(plan.water ?? []), moat] }),
  build(plan, kit) {
    const { add, height } = kit;
    const pieces: Piece[] = [];
    for (const piece of plan.pieces) {
      const [kind, x, z, w, d, h] = piece;
      if (kind === 'keep') greatKeep(kit, piece);
      else if (kind === 'tree' && piece[7]) heartTree(kit, piece);
      else if (kind === 'tower') {
        const outer = z >= 69 && x >= 70,
          inner = z >= 60 && z < 69 && x >= 70;
        if (x === 72 && z === 26) watch(kit, x, z, 5.34, 5.41, 19.62, -0.07, 3.56, true);
        else if (inner) watch(kit, x, z, 5.85, 5.58, h + 2.25, 0.1, 3.5);
        else if (x === 33 || x === 89 || x === 36 || x === 87)
          watch(
            kit,
            x,
            z,
            w * 0.88,
            d * 0.83,
            h + 1.53,
            x === 33 ? 0.15 : x === 36 ? -0.27 : x === 89 ? -0.33 : 0,
            x === 36 ? 2.85 : 0,
          );
        else
          turret(
            kit,
            x,
            z,
            w * 0.92,
            h + (outer ? 1.71 : 1.14),
            shade(stone, 0.91 + (x % 4) * 0.041),
            outer || x === 19 || x === 80 ? slate : undefined,
            outer ? 0.67 : 0.63,
          );
      } else if (kind === 'ruin') {
        const y = height(x, z);
        add('round', x, y + h * 0.21, z, w, h * 0.5, w, shade(stone, 0.72));
        add('round', x, y + h * 0.46, z, w * 0.91, 0.22, w * 0.91, shade(stone, 0.32));
        for (let i = 0; i < 18; i++) {
          const a = (i * Math.PI) / 9,
            r = w * 0.418,
            t = h * (0.73 - 0.25 * Math.cos(a) + 0.13 * Math.cos(5 * a));
          add(
            'block',
            x + r * Math.sin(a),
            y + t * 0.5,
            z + r * Math.cos(a),
            1.32,
            t,
            1.29,
            shade(stone, 0.68 + 0.06 * (i % 4)),
            a,
          );
        }
      } else if (kind === 'house' && x === 81 && z === 34) {
        turret(kit, x, z, w * 1.09, 11.47, stone, slate, 0.77);
      } else if (kind === 'hall' && w > 10) greatHall(kit, piece);
      else if (kind === 'house' || kind === 'inn' || kind === 'hall') timberRange(kit, piece);
      else pieces.push(piece);
    }
    gate(kit, 76.5, 69.6, 0.08, 8, 4.8);
    gate(kit, 75, 61.5, 0.1, 6.3, 4);
    moatSurface(kit, plan);
    const paths: Path[] = [];
    for (const path of plan.paths) {
      if (path[0] === 'wall' && path[3] > 5) curtain(kit, path);
      else if (path[0] === 'gallery') gallery(kit, path);
      else if (path[0] === 'road') paths.push(['road', path[1], path[2], path[3], '#ab9675']);
      else paths.push(path);
    }
    paths.push(
      [
        'road',
        [
          [72, 49],
          [66, 46],
          [56, 45],
          [52, 46],
          [48, 44],
        ],
        1.45,
        0,
        '#a19072',
      ],
      [
        'road',
        [
          [57, 45],
          [55, 40],
          [56, 34],
          [60, 30],
        ],
        1.11,
        0,
        '#a19072',
      ],
    );

    const ranges = [
      [46, 28, 5.24, 4.56, 5.76, -15],
      [82, 51, 6.9, 3.4, 5.4, -67],
      [50.86, 54, 5.21, 3.3, 4.82, 1],
      [36.9, 30.4, 7, 3.6, 5.22, -42],
      [64, 59, 4.6, 3.1, 4.6, -4],
      [59, 59.2, 4.63, 3.21, 4.11, 2],
      [76.58, 37.62, 5.8, 3.08, 4.24, 12],
      [50.7, 24.64, 7.65, 3.58, 4.25, -12],
    ];
    if (plan.pieces.some((p) => p[0] === 'inn'))
      ranges.push(
        [60.97, 77.26, 3.85, 3.17, 3.75, -9],
        [65.74, 76.02, 4.41, 3.16, 4.28, -14],
        [74.42, 81.59, 4.16, 3.77, 4.35, -25],
        [81.91, 82.37, 3.38, 3.4, 3.71, 23],
        [95.23, 81.68, 5.62, 3.82, 3.96, 18],
        [99.74, 76.59, 4.36, 3.54, 4.38, -31],
        [102.47, 71.62, 4.27, 3.21, 4.57, -46],
        [94.29, 86.31, 3.93, 3.37, 3.61, -8],
        [100.51, 85.11, 4.3, 3.76, 4.02, -26],
      );
    for (const [x, z, w, d, h, a] of ranges) timberRange(kit, ['house', x, z, w, d, h, a]);
    for (const [x, z] of [
      [31.8, 42],
      [32.7, 49],
      [46, 38],
      [41, 48],
      [49, 46],
      [36, 39],
      [50, 39],
      [37, 47],
      [36, 44],
      [39, 46],
      [43, 46],
      [47, 49],
      [33, 38],
      [47, 36],
      [50, 43],
      [40, 36],
      [43, 37],
    ]) {
      pieces.push(['pine', x, z, 3.4, 3.4, 6.8 + 2 * Math.cos(x)]);
    }
    const groups = plan.groups
      ?.filter((g) => g[0] !== 'house')
      .map((g): NonNullable<SitePlan['groups']>[number] => (g[0] === 'tree' ? [g[0], g[1], g[2], g[3]] : g));
    return { ...plan, pieces, paths, groups };
  },
};
