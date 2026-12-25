import {
  portal,
  shade,
  type Dye,
  type Masonry,
  type SiteArchitecture,
} from '../../assets/architecture/structure.ts';
import { turret } from '../../assets/architecture/turret.ts';
import type { Point } from '../../engine/series/atlas-types.ts';
import type { SitePlan } from '../../engine/series/site-plan.ts';

type Piece = SitePlan['pieces'][number];
type Path = SitePlan['paths'][number];
const sides = [-1, 1],
  iron = '#252729',
  oak = '#594333',
  turn = Math.PI / 180;

// A local X axis along the ridge or span. Sills and galleries keep a single
// absolute elevation even on the very steep fall across the Eyrie.
function frame({ add }: Masonry, x: number, z: number, yaw: number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return (
    kind: Parameters<Masonry['add']>[0],
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
    tint: Dye,
    spin = 0,
    tilt = 0,
  ) => add(kind, x + u * c + v * s, y, z - u * s + v * c, w, h, d, tint, yaw + spin, tilt);
}

function run(kit: Masonry, [x, z]: Point, [endX, endZ]: Point) {
  const dx = endX - x,
    dz = endZ - z;
  return { put: frame(kit, x + dx / 2, z + dz / 2, -Math.atan2(dz, dx)), length: Math.hypot(dx, dz) };
}

// Bond adjoining runs into their corner towers. Keep the wall walk behind
// the parapet and return each buttress into the deeper earth below the walk.
function curtains(plan: SitePlan, kit: Masonry, arcade = false) {
  const stone = plan.colors.stone,
    cap = shade(stone, 1.24);
  return plan.paths.filter(([kind, points, w, h]) => {
    if (kind !== 'wall') return true;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        { put, length } = run(kit, a, b);
      const levels = [kit.height(...a), kit.height(...b), kit.height((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)];
      const y = Math.max(...levels) + h,
        foot = Math.min(...levels) - 1;
      const n = Math.ceil(length / (arcade ? 1.6 : 1.28));
      put('block', 0, (y + foot) / 2, 0, length + 0.34, y - foot, w, stone);
      put('block', 0, y - 0.61, 0, length + 0.32, 0.23, w + 0.32, shade(stone, 0.74));
      put('block', 0, y - 0.28, 0, length + 0.33, 0.35, w + 0.42, cap);
      put('block', 0, y - 0.04, 0, length + 0.28, 0.16, w + 0.23, shade(stone, 0.56));
      for (const sign of sides) {
        const edge = sign * (w * 0.5 - 0.06);
        put('block', 0, y + 0.15, edge, length + 0.32, 0.51, 0.39, stone);
        for (let j = 0; j < n; j++) {
          const u = length * ((j + 0.5) / n - 0.5);
          if (arcade) {
            put('vault', u, y + 1.84, edge, length / n + 0.012, 0.83, 0.31, stone);
            put('round', u - (length / n) * 0.5, y + 0.86, edge, 0.21, 1.5, 0.21, cap);
          } else {
            put('block', u, y + 0.69, edge, (length / n) * 0.58, 0.61, 0.5, cap);
            put('block', u, y - 0.9, edge, 0.36, 0.64, 0.79, stone);
            if (j % 3 === 1)
              put('block', u, (y + foot - 1) / 2, edge, 0.61, y - foot - 1, 0.93, shade(stone, 0.91));
          }
        }
      }
      if (arcade) {
        put('block', 0, y + 2.34, 0, length + 0.22, 0.22, w + 0.68, cap);
        put('hip', 0, y + 2.81, 0, length + 0.31, 0.81, w + 0.87, '#607689');
      }
    }
    return false;
  });
}

// The paired keeps and watches at the Twins have square wall walks.
// At Pyke deeper pilasters tie the same construction into the stacks.
function stronghold(
  kit: Masonry,
  [kind, x, z, w, d, h, angle = 0, tint]: Piece,
  stone: Dye,
  roof: Dye,
  coastal = false,
) {
  const yaw = -angle * turn,
    put = frame(kit, x, z, yaw),
    keep = kind === 'keep';
  const wall = tint ?? stone,
    trim = shade(wall, 1.32),
    floor = kit.height(x, z),
    top = floor + h;
  const foot = coastal ? -0.4 : floor - 1.5;
  put('block', 0, (top + foot) / 2, 0, w, top - foot, d, wall);
  put('block', 0, (foot + floor + 1) / 2, 0, w + 0.42, floor + 1 - foot, d + 0.42, shade(wall, 0.75));
  put('block', 0, top - 0.6, 0, w + 0.61, 0.46, d + 0.61, wall);
  put('block', 0, top - 0.28, 0, w + 0.78, 0.21, d + 0.78, trim);
  put('block', 0, top - 0.15, 0, w + 0.32, 0.14, d + 0.32, shade(wall, 0.44));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      span = i % 2 ? d : w,
      reach = (i % 2 ? w : d) / 2;
    const face = frame(kit, x + Math.sin(a + yaw) * reach, z + Math.cos(a + yaw) * reach, a + yaw);
    const n = Math.round(span / 1.15);
    face('block', 0, top + 0.06, 0.11, span + 0.53, 0.48, 0.35, wall);
    for (let j = 0; j < n; j++) {
      const u = span * (j / n - 0.5);
      face('block', u, top + 0.57, 0.11, 0.66, 0.64, 0.52, trim);
      face('block', u, top - 1, 0, 0.3, 0.58, 0.67, shade(wall, 0.84));
    }
    for (const side of sides) {
      face(
        'block',
        side * (span / 2 - 0.41),
        (foot + top - 1) / 2,
        0,
        0.53,
        top - foot - 1,
        coastal ? 0.99 : 0.63,
        shade(wall, 0.9),
      );
    }
    if (keep && (coastal ? i % 2 === 1 : i % 2 === 0)) {
      face('block', 0, floor + 1.07, 0.04, 1.35, 2.37, 0.2, oak);
      face('vault', 0, floor + 2.02, 0.09, 1.87, 0.95, 0.42, trim);
      for (const side of sides) {
        face('block', side * 0.78, floor + 0.69, 0.08, 0.22, 1.84, 0.38, trim);
        face('block', 0, floor + 1 + side * 0.46, 0.16, 1.36, 0.1, 0.09, iron);
      }
    }
    const bays = span > 8 ? 5 : span > 4.7 ? 3 : 1;
    for (let j = 0; j < bays; j++) {
      const u = ((j - (bays - 1) / 2) * span * 0.71) / bays;
      for (const y of keep ? [top - 2.35, top - 4.82] : [top - 2.2]) {
        face('block', u, y, 0.01, keep ? 0.59 : 0.27, 1.18, 0.13, iron);
        face('block', u, y - 0.61, 0.04, keep ? 0.97 : 0.55, 0.17, 0.4, trim);
        if (keep) face('block', u, y, 0.04, 0.11, 1.23, 0.19, trim);
      }
    }
  }
  if (keep) {
    const rise = coastal ? 2.83 : 1.72;
    put('hip', 0, top + rise * 0.5 - 0.12, 0, w - 0.56, rise, d - 0.54, roof);
    put('block', 0, top + rise - 0.1, 0, w * 0.22, 0.2, d * 0.23, shade(roof, 0.74));
    for (const side of sides) {
      put('block', side * w * 0.31, top + 0.85, -d * 0.25, 0.67, 2.25, 0.82, wall);
      put('block', side * w * 0.31, top + 1.97, -d * 0.25, 0.88, 0.26, 1, trim);
    }
  }
}

function gate(kit: Masonry, x: number, z: number, yaw: number, w: number, d: number, stone: Dye, roof: Dye) {
  const put = frame(kit, x, z, yaw);
  const sill = portal(kit, x, z, yaw, w, d, 2.3, 1.65, stone);
  put('block', 0, sill + 1.32, 0, w, 2.66, d, stone);
  put('block', 0, sill + 0.12, 0, w + 0.29, 0.29, d + 0.47, shade(stone, 1.32));
  for (const sign of sides) {
    const face = (sign * d) / 2;
    put('vault', 0, sill - 0.83, face, w + 0.12, 1.7, 0.46, shade(stone, 1.16));
    for (const j of [-1, 0, 1]) {
      put('block', j * w * 0.24, sill + 1.41, face, 0.38, 1.12, 0.18, iron);
      put('block', j * w * 0.24, sill + 2.29, face, 0.52, 0.6, 0.83, shade(stone, 0.85));
    }
  }
  put('block', 0, sill + 2.71, 0, w + 0.67, 0.3, d + 0.74, shade(stone, 1.26));
  put('hip', 0, sill + 3.67, 0, w + 0.8, 1.73, d + 0.95, roof);
}

// White lanterns with open, vaulted top floors. Each gallery column bears
// on the corbel table below it. The roof is narrower than the lower shaft.
function lantern(kit: Masonry, [, x, z, w, , h]: Piece, stone: Dye) {
  const r = w * 0.36,
    y = kit.height(x, z),
    top = y + h - 2.35,
    trim = '#fff9e9',
    lead = '#526b83';
  const put = frame(kit, x, z, 0);
  const drum = (level: number, height: number, radius: number, color: Dye) =>
    put('round', 0, level, 0, 2 * radius, height, 2 * radius, color);
  drum((top + y - 2) / 2, top - y + 2, r, stone);
  drum(y + 2.17, 8.34, r * 1.2, shade(stone, 0.88));
  drum(y + 6.33, 0.37, r * 1.29, trim);
  drum(top - 0.72, 0.34, r * 1.13, shade(stone, 0.79));
  drum(top - 0.24, 0.55, r * 1.23, trim);
  drum(top + 0.04, 0.09, r * 1.1, shade(stone, 0.44));
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * Math.PI) / 6,
      s = Math.sin(a),
      c = Math.cos(a);
    const put = frame(kit, x + s * r * 0.96, z + c * r * 0.96, a);
    put('block', 0, top - 1.18, 0, 0.29, 0.95, 0.64, trim);
    if (i % 2 === 0) {
      put('block', 0, y + 2.4, r * 0.2, 0.36, 8.55, 0.5, trim);
      for (const v of [top - 2.95, top - 5.41]) {
        put('block', 0, v, 0, 0.43, 1.59, 0.13, '#37414f');
        put('vault', 0, v + 0.64, 0, 0.61, 0.48, 0.23, stone);
        put('block', 0, v - 0.82, 0, 0.63, 0.13, 0.31, trim);
      }
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const put = frame(kit, x + r * Math.sin(a), z + r * Math.cos(a), a);
    put('vault', 0, top + 2, 0, r * 0.844, 0.83, 0.32, stone);
    put('round', -r * 0.414, top + 0.85, 0, 0.22, 1.7, 0.22, trim);
    put('round', -r * 0.414, top + 1.52, 0, 0.32, 0.21, 0.32, trim);
  }
  drum(top + 2.51, 0.32, r * 1.26, trim);
  const rise = h * 0.254;
  put('peak', 0, top + 2.66 + rise * 0.5, 0, r * 2.16, rise, r * 2.16, lead);
  put('peak', 0, top + 2.66 + rise * 0.19, 0, r * 2.65, rise * 0.4, r * 2.65, '#718397');
  drum(top + rise + 2.87, 1.37, 0.067, '#b9914c');
  drum(top + rise + 3.4, 0.24, 0.14, '#e6ca90');
}

// Fractured slabs, keyed into the relief along their entire bottom edge.
function crag({ stone, height }: Masonry, [, x, z, w, d, h, angle = 0, tint]: Piece) {
  for (let i = 0; i < 7; i++) {
    const a = angle * turn + i * 2.4;
    const u = x + w * 0.27 * Math.sin(a),
      v = z + d * 0.28 * Math.cos(a),
      y = height(u, v);
    const rise = h * (0.47 - i * 0.051);
    const edge = (j: number, upper: boolean): [number, number, number] => {
      const t = a + (j * Math.PI) / 3,
        r = (upper ? 0.11 : 0.26) * (0.88 + 0.22 * Math.sin(3 * t + x));
      const s = u + w * (r * Math.sin(t) + (upper ? 0.04 : 0)),
        q = v + d * r * Math.cos(t);
      return [
        s,
        upper
          ? y + rise * (0.84 + 0.27 * Math.cos(t) + 0.15 * Math.sin(2 * t))
          : Math.min(height(s, q), y) - 1.2,
        q,
      ];
    };
    for (let j = 0; j < 6; j++) {
      const dye = tint ?? '#898789',
        lo = edge(j, false),
        hi = edge(j, true),
        next = edge(j + 1, true);
      stone.shadedPanel(
        shade(dye, 0.43).getHex(),
        shade(dye, 0.91).getHex(),
        lo,
        edge(j + 1, false),
        next,
        hi,
      );
      stone.panel(shade(dye, 0.84 + 0.07 * Math.sin(i + j)).getHex(), hi, next, [u, y + rise, v]);
    }
  }
}

export const eyrie: SiteArchitecture = {
  build(plan, kit) {
    for (const p of plan.pieces) {
      if (p[0] === 'tower') lantern(kit, p, plan.colors.stone);
      if (p[0] === 'rock') crag(kit, p);
    }
    return {
      ...plan,
      pieces: plan.pieces.filter((p) => p[0] !== 'tower' && p[0] !== 'rock'),
      paths: curtains(plan, kit, true),
    };
  },
};

export const twins: SiteArchitecture = {
  build(plan, kit) {
    const { stone, roof } = plan.colors;
    for (const p of plan.pieces) stronghold(kit, p, stone, roof);
    // The inner gates face one another across the river. The outer gates
    // are set on the road centreline, clear of the two flanking watches.
    for (const [x, z] of [
      [51.07, 59.91],
      [76.93, 28.09],
    ])
      gate(kit, x, z, -39.09 * turn, 5.47, 3.24, stone, roof);
    for (const [x, z] of [
      [40.42, 73.03],
      [87.58, 14.97],
    ])
      gate(kit, x, z, -39.09 * turn, 3.86, 2.53, stone, roof);
    for (const [kind, [a, b], w, h, tint] of plan.paths) {
      if (kind !== 'tower-bridge') continue;
      // Retain the single unsupported span and its through passage. Add
      // the projecting arch rings and a recessed roof to the Water Tower.
      const { put } = run(kit, a, b),
        y = (kit.height(...a) + kit.height(...b)) / 2 + 0.12 + h;
      const width = 1.54 * w;
      for (const sign of sides) {
        put(
          'vault',
          (sign * width) / 2,
          y + 0.63 * w,
          0,
          w * 0.63,
          w * 0.31,
          0.64,
          tint ?? stone,
          Math.PI / 2,
        );
        for (let j = -2; j <= 2; j++) {
          put('block', j * 1.39, y + 1.64 * w, (sign * width) / 2, 0.43, 0.76, 0.97, shade(stone, 1.26));
        }
      }
      put('hip', 0, y + 2.09 * w, 0, width * 0.79, 0.44 * w, width * 0.79, roof);
    }
    return { ...plan, pieces: [], paths: curtains(plan, kit) };
  },
};

// A three-sided upper storey above the inner curtain, with the narrow
// end pointing downriver. Only the later release has the Water Gate.
function triangle(kit: Masonry, points: Point[], wall: Dye, roof: Dye) {
  const corners = points.slice(0, 3),
    eaves = Math.max(...corners.map((p) => kit.height(...p))) + 9.84;
  const peak: [number, number, number] = [39.65, eaves + 3.71, 62.8];
  const floor = Math.min(...corners.map((p) => kit.height(...p))) - 1;
  for (let i = 0; i < 3; i++) {
    const a = corners[i],
      b = corners[(i + 1) % 3],
      { put, length } = run(kit, a, b);
    put('block', 0, (floor + eaves) / 2, 0, length, eaves - floor, 1.74, wall);
    put('block', 0, eaves - 0.25, 0, length, 0.48, 2.12, shade(wall, 1.28));
    for (let j = 1; j < length / 1.64 - 1; j++) {
      const u = j * 1.64 - length * 0.5;
      put('block', u, eaves - 1.65, -0.89, 0.76, 1.78, 0.13, iron);
      put('vault', u, eaves - 1.01, -0.95, 1.04, 0.68, 0.26, wall);
      put('block', u, eaves - 2.56, -0.86, 1.12, 0.21, 0.52, shade(wall, 1.32));
      put('block', u, eaves - 1.65, -0.98, 0.1, 1.72, 0.16, shade(wall, 1.32));
    }
    // Project the three eaves by the same factor so all ridge seams close.
    const edge = ([x, z]: Point): [number, number, number] => [
      peak[0] + (x - peak[0]) * 1.36,
      eaves - 0.09,
      peak[2] + (z - peak[2]) * 1.36,
    ];
    kit.stone.panel(shade(roof, 1 + i * 0.08).getHex(), edge(b), edge(a), peak);
  }
  turret(kit, ...corners[2], 2.92, 10.83, wall, roof, 0.86);
}

function wheel(kit: Masonry, x: number, z: number, w: number) {
  // Horizontal axle normal to the upstream wall. Two iron rims straddle
  // radial oak paddles. The bottom blades dip below the edge of the bank.
  const put = frame(kit, x, z, 0.26),
    y = kit.height(x, z) + 2.47,
    offset = -w * 0.5 - 0.82;
  put('joinery', 0, y, offset + 1.15, 0.57, 0.57, 4.08, oak);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12,
      c = Math.cos(a),
      s = Math.sin(a);
    for (const sign of sides) {
      put(
        'joinery',
        2.91 * c,
        y + 2.91 * s,
        offset + sign * 0.53,
        0.79,
        0.21,
        0.18,
        iron,
        0,
        a + Math.PI / 2,
      );
    }
    put('joinery', 2.9 * c, y + 2.9 * s, offset, 0.5, 0.17, 1.13, shade(oak, 1.32), 0, a);
    if (i % 3 === 0) put('joinery', 1.4 * c, y + 1.4 * s, offset, 2.91, 0.19, 0.64, oak, 0, a);
  }
}

export const riverrun: SiteArchitecture = {
  build(plan, kit) {
    const { stone } = plan.colors,
      roof = '#405463';
    const detailed = plan.paths.some(([kind]) => kind === 'arch');
    const inner = plan.paths.find(([kind, , , h]) => kind === 'wall' && h === 7.6);
    for (const p of plan.pieces) {
      const [kind, x, z, w, , h, , tint] = p;
      if (kind === 'tower') {
        const innerTower = x === 35.1 || x === 48.5;
        const mill = x === 38;
        turret(
          kit,
          x,
          z,
          w,
          innerTower && detailed ? h + 3 : h + 1.25,
          tint ?? stone,
          innerTower || mill || x === 26.5 ? roof : undefined,
          mill ? 0.89 : 0.77,
        );
        if (mill) wheel(kit, x, z, w);
      }
      if (kind === 'hall') {
        if (w > 7) {
          if (detailed && inner) triangle(kit, inner[1], stone, roof);
          else stronghold(kit, ['keep', x, z, w, p[4], h + 2, p[6]], stone, roof);
        } else {
          // The lower hall sits over the southern wall walk.
          const put = frame(kit, x, z, -(p[6] ?? 0) * turn),
            y = kit.height(x, z) + 7.4;
          put('block', 0, y - 4.45, 0, w, 8.9, p[4], stone);
          put('hip', 0, y + 0.89, 0, w + 0.78, 1.83, p[4] + 0.86, roof);
          for (const j of [-2, -1, 0, 1, 2]) {
            put('block', j, y - 1.26, p[4] / 2, 0.44, 1.44, 0.19, iron);
            put('block', j, y - 2.04, p[4] / 2, 0.82, 0.23, 0.47, shade(stone, 1.32));
          }
        }
      }
    }
    gate(kit, 25.9, 66.45, Math.PI / 2, 4.13, 3.72, stone, roof);
    // The inlet must stay navigable under the upper walk. Keep the
    // released arch and water stair below the parapet of the gatehouse.
    for (const [kind, [a, b], w, h] of plan.paths) {
      if (kind !== 'arch') continue;
      const { put, length } = run(kit, a, b),
        top = Math.max(kit.height(...a), kit.height(...b)) + h + 2.61;
      put('vault', 0, top - 1, 0, length * 0.78, 2, w * 0.76, stone);
      put('block', 0, top + 0.29, 0, length, 0.68, w * 0.82, shade(stone, 1.18));
      for (const j of [-3, -2, -1, 0, 1, 2, 3]) {
        put('block', j * 1.18, top + 1, -w * 0.36, 0.72, 0.88, 0.71, stone);
      }
    }
    const paths = curtains(detailed ? { ...plan, paths: plan.paths.filter((p) => p !== inner) } : plan, kit);
    if (detailed)
      paths.push([
        'stream',
        [
          [33, 42],
          [34, 45.7],
          [35, 47.6],
          [37.1, 47.1],
          [42, 45.85],
          [47.3, 44],
        ],
        2.12,
        0,
        '#487c92',
      ]);
    return { ...plan, pieces: [], paths };
  },
};

function crossing(kit: Masonry, [kind, [a, b], width, h]: Path, stone: Dye) {
  const { put, length } = run(kit, a, b),
    y0 = kit.height(...a),
    y1 = kit.height(...b);
  if (kind === 'bridge') {
    // A compression arch beneath the sloping deck, with short abutments
    // on the stacks. The skew follows the chord, not sea level.
    const angle = Math.atan2(y1 - y0, length),
      mid = (y0 + y1) * 0.5;
    const rise = Math.min(y0, y1) * 0.42;
    put('vault', 0, mid - rise / 2 - 0.37, 0, length, rise, width * 0.96, shade(stone, 0.79), 0, angle);
    const deck = (t: number) => y0 + (y1 - y0) * t + 0.12 + Math.sin(Math.PI * t) * h * 0.36;
    const n = Math.ceil(length / 0.65);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        u = length * (t - 0.5),
        y = deck(t);
      const dy = deck((i + 1) / n) - deck(i / n),
        tilt = Math.atan2(dy, length / n);
      const span = Math.hypot(dy, length / n) + 0.036,
        depth = 0.56 + Math.sin(Math.PI * t) * h * 0.36;
      put('block', u, y - depth / 2, 0, span, depth, width, stone, 0, tilt);
      for (const sign of sides) {
        put('block', u, y + 0.25, sign * width * 0.46, span, 0.65, 0.24, shade(stone, 1.17), 0, tilt);
        put('block', u, y + 0.63, sign * width * 0.46, span, 0.16, 0.33, shade(stone, 1.41), 0, tilt);
      }
    }
    for (const s of sides) {
      const y = s < 0 ? y0 : y1;
      put('block', s * length * 0.455, (y - 0.52) / 2, 0, length * 0.15, y + 0.29, width, stone);
    }
  } else {
    const sag = Math.min(0.6, length * 0.05);
    for (const sign of sides) {
      const offset = sign * width * 0.46;
      for (const side of sides) {
        const y = side < 0 ? y0 : y1;
        put('joinery', (side * length) / 2, y + 0.79, offset, 0.21, 2.8, 0.21, oak);
      }
      // Sagging rails high above the foot ropes, with paired hangers.
      const cable = (t: number) => y0 + (y1 - y0) * t + 2.13 - Math.sin(t * Math.PI) * (sag + 0.51);
      for (let j = 0; j < 10; j++) {
        const t = j * 0.1,
          u = length * (t - 0.5),
          y = cable(t),
          delta = cable(t + 0.1) - y;
        put(
          'joinery',
          u + 0.05 * length,
          y + delta * 0.5,
          offset,
          Math.hypot(0.1 * length, delta) + 0.02,
          0.12,
          0.12,
          oak,
          0,
          Math.atan2(delta, 0.1 * length),
        );
        const drop = 2.08 - 0.51 * Math.sin(t * Math.PI);
        put('joinery', u, y - drop * 0.5, offset, 0.076, drop, 0.08, oak);
      }
    }
  }
}

export const pyke: SiteArchitecture = {
  build(plan, kit) {
    const { stone, roof } = plan.colors;
    const pieces = plan.pieces.filter((p) => {
      const [kind, x, z, w, , h, , tint] = p;
      if (kind === 'tower') {
        if (x === 64) stronghold(kit, ['tower', x, z, 4.31, 3.84, h + 1.5, 6], stone, roof, true);
        else {
          const outer = x > 105;
          turret(kit, x, z, w, outer ? h : h + 1.31, tint ?? stone, undefined);
          if (outer) {
            const y = kit.height(x, z),
              put = frame(kit, x, z, 0);
            put('round', 0, y * 0.5 + 0.7, 0, w * 1.14, y + 2, w * 1.14, shade(stone, 0.72));
            put('round', 0, y + 1.88, 0, w * 1.17, 0.37, w * 1.17, shade(stone, 1.31));
            for (let i = 0; i < 8; i++) {
              const a = (i * Math.PI) / 4,
                r = w * 0.51;
              put('block', Math.sin(a) * r, y * 0.5 + 2.16, Math.cos(a) * r, 0.47, y + 5, 0.76, stone, a);
            }
          }
        }
      } else if (kind === 'keep' || kind === 'hall') {
        stronghold(kit, ['keep', x, z, w, p[4], h, p[6], tint], stone, roof, true);
      } else return true;
      return false;
    });
    gate(kit, 64.75, 46, Math.PI / 2, 2.56, 2.77, stone, roof);
    for (const path of plan.paths) if (path[0] === 'bridge' || path[0] === 'rope') crossing(kit, path, stone);
    // The built-in bridge carries timber piles straight down to the sea.
    // Only the ropes and landing need that deck generator here.
    return { ...plan, pieces, paths: curtains(plan, kit).filter((p) => p[0] !== 'bridge') };
  },
};
