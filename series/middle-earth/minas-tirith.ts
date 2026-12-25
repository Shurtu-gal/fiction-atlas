import { portal, shade, type Masonry, type SiteArchitecture } from '../../assets/architecture/structure.ts';
import { turret } from '../../assets/architecture/turret.ts';
import type { SitePlan } from '../../engine/series/site-plan.ts';
import type { Point } from '../../engine/series/atlas-types.ts';
import type { Vertex } from '../../assets/architecture/facades.ts';
import { waterLineDistance } from '../../engine/terrain/water.ts';
import { signedDistance } from '../../engine/terrain/geometry.ts';

const ivory = '#f5f0df',
  alabaster = '#e4ded1',
  shadow = '#46454b',
  lead = '#59697a';
const pi = Math.PI;

// The skyline, retaining walls and occupied land follow the released V.1
// sheet. Window spacing, buttresses and the smaller roofs are illustrative.
function crown(kit: Masonry, x: number, z: number, h: number) {
  const { add, height } = kit;
  const y = height(x, z),
    body = h * 1.08;
  const band = (base: number, w: number, rise: number, tint = ivory) =>
    add('block', x, y + base + rise / 2, z, w, rise, w, tint);
  band(-0.95, 4.5, 3.1, alabaster);
  band(1.5, 3.58, body - 1.5);
  for (const k of [2.1, body * 0.55, body - 0.9, body]) band(k, k === body ? 4.3 : 3.97, 0.28, alabaster);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const u = x + side * 1.68,
        v = z + end * 1.68;
      add('block', u, y + body * 0.48, v, 0.64, body + 0.7, 0.64, alabaster);
      add('round', u, y + body + 0.57, v, 0.72, 1.62, 0.72, ivory);
      add('peak', u, y + body + 2.19, v, 0.91, 1.97, 0.91, ivory);
    }
    for (const off of [-0.67, 0, 0.67]) {
      for (const top of [body * 0.42, body * 0.81]) {
        add('block', x + off, y + top, z + side * 1.79, 0.31, 2.28, 0.09, shadow);
        add('block', x + side * 1.79, y + top, z + off, 0.09, 2.28, 0.31, shadow);
      }
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4;
    add('round', x + 1.25 * Math.sin(a), y + body + 1.53, z + 1.25 * Math.cos(a), 0.32, 2.94, 0.32, ivory);
  }
  add('round', x, y + body + 3.04, z, 3.5, 0.4, 3.5, ivory);
  add('dome', x, y + body + 3.19, z, 3.26, 2.85, 3.26, ivory);
  add('peak', x, y + body + 5.17, z, 0.82, 2.66, 0.82, '#d9bc7b');
  add('round', x, y + body + 6.51, z, 0.094, 1.45, 0.094, ivory);
}

// Bedding planes run diagonally down the entire spur. Slice them at the
// lintels so that each tunnel cuts into the same outcrop. Each pair gives
// a trace at the crest and the depth of a ridge or split in that face.
const beds = [
  [55, 0.35],
  [56.9, 0.94],
  [57.32, 0.38],
  [58.8, 1.16],
  [59.65, 0.87],
  [60.2, 0.03],
  [60.43, 0.44],
  [61.65, 1.28],
  [62.03, 0.95],
  [62.82, 0.2],
  [63.07, 0.66],
  [63.9, 0.26],
  [64.4, 0.13],
  [65.7, 1.06],
  [66.22, 0.94],
  [66.6, 1.34],
  [67.53, 0.3],
  [67.84, 0.87],
  [68.57, 1.53],
  [69.14, 1.14],
  [69.4, 1.37],
  [70.1, 0.34],
  [70.38, 0.1],
  [71.26, 0.93],
  [72.81, 1.27],
  [73.16, 1.11],
  [73.46, 0.54],
  [73.72, 0.92],
  [74.2, 0.17],
  [74.51, 0.95],
  [75.88, 0.64],
  [76.39, 0.08],
  [78, 0.35],
];
function outcrop({ ground }: Masonry, top: number, cuts: Point[]) {
  const atX = (a: Vertex, b: Vertex, x: number): Vertex => [
    x,
    a[1],
    a[2] + ((b[2] - a[2]) * (x - a[0])) / (b[0] - a[0]),
  ];
  for (const side of [-1, 1]) {
    function row(west: number, y: number): Vertex[] {
      const drop = top - y,
        nose = 77.56 + 0.024 * drop + 0.14 * Math.sin(drop * 1.67);
      // Rake softens towards the base. Keep stations aligned across
      // the crest and tunnel roofs, weather each face separately.
      const rake = drop * (0.71 - 0.012 * drop);
      const ridge = beds.map(([crest, rib], i): Vertex => {
        const split = 0.26 * Math.sin(crest * 1.75 + drop * 0.73);
        const x = Math.min(nose, crest + rake + split);
        const taper = Math.min(1, (nose - x) / 1.88);
        const core = 1.03 + (76.2 - x) * 0.069 + drop * 0.045;
        const ledge =
          0.21 * Math.sin(drop * 1.21 + i * 0.48 + side) + 0.14 * Math.sin(i * 2.13 + side * drop);
        const flank = core + (rib + ledge) * Math.min(1, 0.24 + drop * 0.52);
        return [x, y, 45 + side * taper * flank];
      });
      const j = ridge.findIndex((p) => p[0] >= west);
      return ridge.fill(atX(ridge[j - 1], ridge[j], west), 0, j);
    }
    const centre = ([x, y]: Vertex): Vertex => [x, y, 45];
    const panel = (tint: number, ...face: Vertex[]) =>
      ground.panel(tint, ...(side > 0 ? face : face.reverse()));
    const cap = (a: Vertex, b: Vertex, above = false) => {
      const face = b[2] === 45 ? [a, b, centre(a)] : [a, b, centre(b), centre(a)];
      if (above) panel(0xbfb5a4, ...face);
      else panel(0x776c60, ...face.reverse());
    };
    let ceiling = top;
    for (const [i, [west, floor]] of cuts.entries()) {
      const east = cuts[i + 1]?.[0] ?? Infinity;
      const n = Math.ceil((ceiling - floor) / 1.5);
      let upper = row(west, ceiling);
      for (let k = 1; k <= n; k++) {
        const lower = row(west, ceiling + ((floor - ceiling) * k) / n);
        const a = upper[0],
          b = lower[0];
        panel(0x887d72, b, a, centre(a), centre(b));
        for (let j = 1; j < beds.length; j++) {
          const l = upper[j - 1],
            r = upper[j],
            u = lower[j - 1],
            v = lower[j];
          const tint = [0xb8ac97, 0xc6baa5, 0xa69d92, 0xd3c8b3, 0xb4ab9f, 0xb2a691][j % 6];
          if (l[0] < r[0]) {
            panel(tint, r, l, u);
            if (ceiling === top && k === 1) cap(l, r, true);
          }
          if (u[0] < v[0]) {
            // Split the sill at the next abutment. This keeps a common
            // edge above and below the joint even on the narrowest seam.
            if (k === n && u[0] < east && east < v[0]) {
              const seam = atX(u, v, east);
              panel(tint, u, seam, r);
              panel(tint, seam, v, r);
              cap(u, seam);
            } else {
              panel(tint, u, v, r);
              if (k === n && v[0] <= east) cap(u, v);
            }
          }
        }
        upper = lower;
      }
      ceiling = floor;
    }
  }
}

function spur(kit: Masonry) {
  const { add, height, stone } = kit;
  const top = height(52, 45) + 0.7;
  const slots = [
    [56.45, 59.08],
    [59.08, 62.1],
    [62.1, 66.3],
    [66.3, 71.6],
    [71.6, 76.2],
  ];
  const cuts: Point[] = [];
  for (const [i, [west, east]] of slots.entries()) {
    const x = (west + east) / 2,
      w = east - west;
    const arch = i === 0 ? top - 0.65 : portal(kit, x, 45, 0, w, 5.56 - 0.21 * i, 1.68, 1.46, '#cfc3ad');
    cuts.push([west, arch]);
  }
  cuts.push([76.2, height(77.9, 45) - 0.68]);
  outcrop(kit, top, cuts);

  // A single tapered paved walk above the fissures, ending at the point.
  for (const side of [-1, 1]) {
    const rim = (x: number, y: number): Vertex => [x, top + y, 45 + side * (0.79 + (76.2 - x) * 0.079)];
    const a = rim(56.45, 0),
      b = rim(76.2, 0),
      nose: Vertex = [77.56, top, 45];
    stone.panel(0xede5d4, [a[0], top + 0.2, 45], rim(a[0], 0.2), rim(b[0], 0.2), [b[0], top + 0.2, 45]);
    stone.panel(0xede5d4, rim(b[0], 0.2), [b[0], top + 0.2, 45], [nose[0], top + 0.2, 45]);
    for (const [start, end] of [
      [a, b],
      [b, nose],
    ]) {
      const dx = end[0] - start[0],
        dz = end[2] - start[2],
        length = Math.hypot(dx, dz);
      const x = (start[0] + end[0]) / 2,
        z = (start[2] + end[2]) / 2,
        yaw = -Math.atan2(dz, dx);
      add('block', x, top + 0.39, z, length + 0.12, 1.22, 0.33, alabaster, yaw);
      add('block', x, top + 1.05, z, length + 0.14, 0.18, 0.48, ivory, yaw);
      add('block', x, top + 0.05, z, length + 0.14, 0.24, 0.52, ivory, yaw);
    }
  }
  // The short paved cut between the two road endpoints in each tunnel.
  return [
    [74.3, 42.5, 74.5, 47.5],
    [69, 42.3, 69, 47.5],
    [64, 42.7, 64.3, 47.1],
    [60.3, 43, 60.7, 47.6],
  ].map(([x, z, u, v]): SitePlan['paths'][number] => [
    'road',
    [
      [x, z],
      [u, v],
    ],
    1.45,
    0,
    '#cfc6b1',
  ]);
}

// Orient each roof to its curtain. Reject the narrow parts of the ring,
// the road to each gate, the tomb shoulder and the rock dividing the wards.
function wards(kit: Masonry, plan: SitePlan) {
  const { add, height } = kit;
  const roads = plan.paths.filter(([k]) => k === 'road' || k === 'steps');
  const streets = plan.paths.filter(([k]) => k === 'wall').slice(0, 6);
  let seed = 917;
  const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const lots: Point[] = [];
  for (const [i, [, path, breadth]] of streets.entries()) {
    const ring = plan.terraces![i][0];
    for (let edge = 1; edge < path.length; edge++) {
      const [ax, az] = path[edge - 1],
        [bx, bz] = path[edge];
      const angle = Math.atan2(bz - az, bx - ax),
        c = Math.cos(angle),
        s = Math.sin(angle);
      const length = Math.hypot(bx - ax, bz - az),
        n = Math.max(1, Math.floor(length / 2.3));
      const sign = Math.sign((45 - az) * c - (51 - ax) * s);
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n,
          offset = sign * (breadth / 2 + 1.35);
        const x = ax + t * (bx - ax) - s * offset,
          z = az + t * (bz - az) + c * offset;
        if (
          x < 37 ||
          Math.abs(z - 45) < 3.65 ||
          signedDistance(ring, x, z) > -0.77 ||
          lots.some(([u, v]) => (u - x) ** 2 + (v - z) ** 2 < 3.85) ||
          roads.some(([, line, w]) => waterLineDistance(line, x, z) < 0.88 + w * 0.5)
        )
          continue;
        const w = Math.min(3.15, (length / n) * 0.89),
          d = 1.38 + 0.53 * roll();
        const y = height(x, z),
          h = 1.84 + roll() * 1.79,
          roof = 0.55 + roll() * 0.84;
        const tint = shade(lead, 0.78 + roll() * 0.69);
        const low =
          Math.min(y, height(x + s * d * 0.5, z - c * d * 0.5), height(x - s * d * 0.5, z + c * d * 0.5)) -
          0.3;
        add(
          'block',
          x,
          (y + h + low) / 2,
          z,
          w,
          y + h - low,
          d,
          shade(alabaster, 0.79 + roll() * 0.38),
          -angle,
        );
        if (roll() < 0.18)
          add('dome', x, y + h, z, w * 0.97, roof * 1.92, d * 1.04, shade('#8f8374', 0.88 + roll() * 0.64));
        else add('hip', x, y + h + roof / 2, z, w + 0.22, roof, d + 0.22, tint, -angle);
        if (w > 2.4)
          add(
            'block',
            x + w * c * 0.31,
            y + h + roof * 0.45,
            z + w * s * 0.31,
            0.35,
            roof * 1.64,
            0.38,
            ivory,
            -angle,
          );
        for (const u of [-0.26, 0.26]) {
          const v = -sign * d * 0.504;
          add(
            'block',
            x + c * w * u - s * v,
            y + h * 0.67,
            z + s * w * u + c * v,
            0.31,
            0.62,
            0.085,
            shadow,
            -angle,
          );
        }
        lots.push([x, z]);
      }
    }
  }
}

export const minasTirith: SiteArchitecture = {
  finishes: { ground: 'rock-face' },
  grade(plan) {
    // Leave the six rims, field grades and river surveyed. Recede the
    // two foothills along the burial road so the rear walls have a saddle
    // to meet, then replace the three proxy mounds with a pierced spur.
    const hills = plan.hills
      ?.filter(([x, z]) => !(z === 45 && x >= 59 && x <= 72))
      .map((hill): NonNullable<SitePlan['hills']>[number] => {
        if (hill[0] === 11) return [9, 44, 30, 29, 29, 9];
        if (hill[0] === 18) return [15, 33, 20, 16, 12, -19];
        return hill;
      });
    return { ...plan, hills };
  },
  build(plan, kit) {
    const { height, add } = kit;
    const pieces: SitePlan['pieces'] = [];
    for (const p of plan.pieces) {
      const [kind, x, z, w, , h] = p;
      if (kind === 'spire') crown(kit, x, z, h);
      else if (kind === 'tower') turret(kit, x, z, w, h + 0.86, x > 80 ? '#737375' : ivory, undefined);
      else if (kind !== 'rowhouse' && kind !== 'rock') pieces.push(p);
    }
    const tunnels = spur(kit);
    wards(kit, plan);
    // A slender colonnade borders the court. The arches open onto the
    // walk and throw real shadows across the upper level.
    for (const side of [-1, 1]) {
      const z = 45 + side * 1.65;
      const f = height(51.5, z);
      for (let j = 0; j < 5; j++) {
        const x = 49.37 + j * 0.99;
        add('vault', x, f + 1.44, z, 1, 0.65, 0.43, ivory);
        add('round', x - 0.48, f + 0.27, z, 0.22, 1.87, 0.24, alabaster);
      }
      add('round', 53.82, f + 0.27, z, 0.22, 1.87, 0.24, alabaster);
      add('block', 51.33, f + 1.82, z, 5.19, 0.16, 0.68, ivory);
    }
    const walls = plan.paths.filter(([k]) => k === 'wall');
    for (const [i, [, line, , h]] of walls.slice(0, 7).entries()) {
      const a = line[0],
        b = line.at(-1)!;
      const x = (a[0] + b[0]) / 2,
        z = (a[1] + b[1]) / 2;
      const yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      const tint = i === 0 ? '#777471' : ivory;
      const f = portal(
        kit,
        x,
        z,
        yaw,
        Math.hypot(a[0] - b[0], a[1] - b[1]) + 0.32,
        i ? 1.18 : 2.5,
        i ? 1.83 : 2.48,
        i ? 1.15 : 1.73,
        tint,
      );
      add('block', x, f + 0.17, z, i ? 3.8 : 5.1, 0.38, i ? 1.44 : 2.8, tint, yaw);
      for (const [j, [u, v]] of line.entries()) {
        if (i > 0 && Math.abs(v - 45) < 2.2) continue;
        if (u < 35 || (i === 0 && (u > 81 || v === 45))) continue;
        const gate = j === 0 || j === line.length - 1;
        if (i > 0 && !gate && (j + i) % 3 !== 0) continue;
        turret(
          kit,
          u,
          v,
          i ? (gate ? 1.62 : 1.28) : 2.05,
          h + (gate ? 1.38 : 0.34),
          tint,
          gate ? lead : undefined,
          0.65,
        );
      }
    }
    // Mark the fountain inside the seventh gate.
    const f = height(52, 45);
    add('round', 52, f + 0.59, 45, 0.24, 1.1, 0.24, ivory);
    add('dome', 52, f + 1.05, 45, 1.18, 0.42, 1.18, ivory);
    // Return the sixth curtain into the west abutment. The original
    // corner occupied the opening at the centre of the upper cross street.
    const paths: SitePlan['paths'] = [];
    for (const run of plan.paths) {
      if (run === walls[7]) continue;
      if (run === walls[5]) {
        paths.push(['wall', run[1].map(([x, z]) => [z === 45 ? 59 : x, z]), run[2], run[3]]);
        continue;
      }
      // Terminate the lower curtains at the flanks of the burial road.
      // Carrying them right over the saddle cuts through the two tombs.
      const ring = walls.indexOf(run);
      if (ring >= 0 && ring < 4) {
        const [, line, w, h, dye] = run;
        const [x, z] = [
          [30.1, 41.3],
          [31.9, 41.4],
          [35.4, 42.3],
          [37.2, 42.6],
        ][ring];
        const cut = line.findIndex(([u, v]) => u < 40 && v >= 41 && v < 49);
        if (cut < 1) throw new Error('Missing western wall return');
        const entry = line[cut - 1][1] < 45 ? z : 90 - z;
        paths.push(
          ['wall', [...line.slice(0, cut), [x, entry]], w, h, dye],
          ['wall', [[x, 90 - entry], ...line.slice(cut + 1)], w, h, dye],
        );
        continue;
      }
      paths.push(run);
    }
    return {
      ...plan,
      pieces,
      groups: plan.groups?.filter(([k]) => k === 'tree' || k === 'pine'),
      paths: [...paths, ...tunnels],
    };
  },
};
