import {
  fitFoundation,
  shade,
  type Masonry,
  type SiteArchitecture,
  type Dye,
} from '../../assets/architecture/structure.ts';
import type { Point } from '../../engine/series/atlas-types.ts';
import type { SitePlan } from '../../engine/series/site-plan.ts';
import { waterLineDistance } from '../../engine/terrain/water.ts';

const log = '#885634',
  oak = '#5a3926',
  bark = '#473024',
  chaff = '#c19854',
  slate = '#868073';
const right = Math.PI / 2;

function frame(x: number, z: number, yaw: number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return (u: number, v: number): Point => [x + u * c + v * s, z - u * s + v * c];
}

// Hand-hewn walls meet in alternating long and short corners. The front
// plate carries a lean-to above an open timber deck facing the lane.
function cabin(
  kit: Masonry,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  yaw: number,
  tone: string,
  thatch: boolean,
  publicRoom = false,
) {
  const { add, height, dry } = kit;
  const point = frame(x, z, yaw),
    a = w / 2,
    b = d / 2;
  const bed = fitFoundation(
    [point(-a, -b), point(a, -b), point(a, b), point(-a, b)],
    height,
    dry,
    'building',
  );
  if (!bed) return;
  const foot = Math.min(...bed.spans.map((p) => p.bottom)) - 0.29;
  const floor = bed.floor + 0.27,
    wall = h * 0.59;
  function timber(
    u: number,
    v: number,
    y: number,
    w: number,
    h: number,
    d: number,
    col: Dye = oak,
    spin = 0,
    tilt = 0,
  ) {
    const [east, south] = point(u, v);
    add('joinery', east, floor + y, south, w, h, d, col, yaw + spin, tilt);
  }
  add('block', x, (foot + floor) / 2, z, w + 0.25, floor - foot, d + 0.25, slate, yaw);
  const rows = Math.ceil(wall / 0.244),
    thick = wall / rows;
  for (let i = 0; i < rows; i++) {
    const length = i % 2 ? 0.43 : 0.12,
      colour = shade(log, 0.79 + 0.32 * Math.sin(3 * i + x) ** 2);
    for (const side of [-1, 1]) {
      timber(0, b * side, (i + 0.5) * thick, w + length, thick * 0.95, 0.21, colour);
      timber(a * side, 0, (i + 0.5) * thick, 0.21, thick * 0.96, d + 0.55 - length, colour);
    }
  }
  timber(0, 0, wall / 2, w - 0.05, wall, d - 0.05, bark);
  const door = Math.min(w * 0.28, 1.35);
  timber(0, b + 0.12, wall * 0.39, door + 0.22, wall * 0.82, 0.15, '#b48352');
  timber(0, b + 0.18, wall * 0.37, door, wall * 0.74, 0.12, bark);
  for (const side of [-1, 1]) {
    for (const face of [-1, 1]) {
      timber(side * w * 0.32, face * (b + 0.14), wall * 0.57, w * 0.17, 0.81, 0.09, '#ae774a');
      timber(side * w * 0.32, face * (b + 0.17), wall * 0.57, w * 0.145, 0.68, 0.09, '#322a25');
    }
    timber(side * (a + 0.12), 0, wall * 0.6, 0.12, 0.74, 0.72, '#332928');
    timber(side * (a + 0.12), 0, wall, 0.22, 0.18, d + 0.45);
  }
  const eave = floor + wall - 0.08,
    rise = h - wall + 0.08;
  const pitch = Math.atan2(rise, b + 0.4);
  if (thatch) {
    // Short-hipped ends, a dense skirt of cut straw and a bound ridge.
    add('hip', x, eave + rise * 0.5, z, w + 0.86, rise, d + 0.81, tone, yaw);
    timber(0, 0, wall - 0.09, w + 0.88, 0.22, d + 0.83, shade(tone, 0.82));
    timber(0, 0, h + 0.02, w * 0.34, 0.22, (d + 0.81) * 0.25, shade(tone, 0.69));
    for (const end of [-1, 1]) {
      timber(w * 0.13 * end, 0, h + 0.13, 0.12, 0.12, (d + 0.81) * 0.27);
    }
  } else {
    add('gable', x, eave + rise / 2, z, w + 0.76, rise, d + 0.8, tone, yaw);
    timber(0, 0, h, w + 0.97, 0.14, 0.26, shade(tone, 1.49));
    for (const end of [-1, 1]) {
      // Close the loft with receding boards and expose the two rafters.
      for (let j = 0; j < 8; j++) {
        timber(
          end * a,
          0,
          wall - 0.08 + (rise * (j + 0.5)) / 8,
          0.14,
          rise / 8 + 0.02,
          (d + 0.7) * (1 - (j + 1) / 8) + 0.03,
          log,
        );
      }
      timber(end * (a + 0.095), 0, wall + 0.24 * rise, 0.16, 0.46 * rise, 0.53, bark);
      for (const side of [-1, 1]) {
        timber(
          end * (a + 0.23),
          side * (b + 0.4) * 0.5,
          wall - 0.08 + rise * 0.5,
          Math.hypot(rise, b + 0.4) + 0.35,
          0.16,
          0.16,
          oak,
          -right,
          -side * pitch,
        );
      }
    }
  }
  const [cx, cz] = point(w * 0.27, -d * 0.17);
  add('block', cx, floor + h * 0.51, cz, 0.51, h * 1.17, 0.55, slate, yaw);
  add('block', cx, floor + h * 1.095, cz, 0.64, 0.17, 0.68, '#55504b', yaw);
  const apron = publicRoom ? 1.39 : w < 4 ? 0.72 : 1.02,
    outer = b + apron;
  timber(0, b + apron / 2, 0.03, w + 0.07, 0.17, apron + 0.2, log);
  const high = wall * 0.96,
    low = wall * 0.8;
  for (const u of [-0.46, -0.18, 0.18, 0.46]) {
    const bottom = Math.min(-0.18, height(...point(u * w, outer)) - floor - 0.24);
    timber(u * w, outer, (low + bottom) / 2, 0.15, low - bottom, 0.15);
    if (Math.abs(u) < 0.3) continue;
    timber(u * w, b + apron / 2, 0.63, 0.09, 0.1, apron);
    timber(Math.sign(u) * w * 0.32, outer, 0.63, 0.28 * w, 0.1, 0.11);
  }
  timber(
    0,
    b + apron * 0.5,
    (high + low) / 2,
    apron + 0.49,
    0.17,
    w + 0.48,
    shade(tone, 0.75),
    -right,
    Math.atan2(low - high, apron),
  );
  for (let i = 0; i < 2; i++) {
    const v = outer + 0.22 + 0.27 * i;
    const bottom = Math.min(-0.43, height(...point(0, v)) - floor - 0.15);
    const top = 0.03 - 0.115 * i;
    timber(0, v, (bottom + top) / 2, door + 0.35, top - bottom, 0.32, log);
  }
}

function croft(kit: Masonry, plan: SitePlan, [, x, z, w, d, , angle = 0]: SitePlan['pieces'][number]) {
  const { height, add, dry } = kit;
  const point = frame(x, z, (-angle * Math.PI) / 180);
  const lane = plan.paths.filter(([kind]) => kind === 'road');
  const clear = (u: number, v: number) =>
    dry(u, v) > 0.47 && !lane.some(([, line, width]) => waterLineDistance(line, u, v) < width * 0.5 + 0.22);
  const a = w * 0.5 + 0.21,
    b = d * 0.5 + 0.21;
  // The gate faces up-valley. Fit each short pair of rails to the grade
  // so the enclosure can stop short of the bank or main track.
  for (const side of [-1, 1])
    for (const end of [false, true]) {
      const half = end ? b : a;
      let last: Point | undefined;
      for (let i = 0; i <= 6; i++) {
        const t = half * (i / 3 - 1);
        const p = end ? point(a * side, t) : point(t, b * side);
        if (!clear(...p) || (!end && i === 3 && side === -1)) {
          last = undefined;
          continue;
        }
        const [u, v] = p,
          y = height(u, v);
        if (i < 6) add('joinery', u, y + 0.34, v, 0.115, 1.15, 0.115, oak, i * 0.25);
        if (last) {
          const [sx, sz] = last,
            sy = height(sx, sz),
            length = Math.hypot(u - sx, v - sz);
          for (const h of [0.32, 0.72])
            add(
              'joinery',
              (u + sx) / 2,
              (y + sy) / 2 + h,
              (v + sz) / 2,
              Math.hypot(length, y - sy) + 0.03,
              0.084,
              0.092,
              log,
              -Math.atan2(v - sz, u - sx),
              Math.atan2(y - sy, length),
            );
        }
        last = p;
      }
    }
  const sheaves = (x * 3 + z) % 5;
  for (let i = 0; i < sheaves; i++) {
    const [u, v] = point((x % 2 ? 1 : -1) * (a - 0.98 - 0.16 * (i % 2)), b - 0.93 - i * 1.31);
    if (!clear(u, v)) continue;
    const y = height(u, v),
      h = 1.21 + 0.15 * i;
    add('round', u, y + 0.2, v, 0.98, 0.67, 0.98, '#b4813f');
    add('peak', u, y + 0.46 + h * 0.5, v, 1.17, h, 1.17, chaff);
    add('round', u, y + h + 0.41, v, 0.062, 0.76, 0.062, oak);
  }
}

export const carvahall: SiteArchitecture = {
  build(plan, kit) {
    if (!plan.pieces.some(([k]) => k === 'hall')) return plan;
    const pieces: SitePlan['pieces'] = [];
    // Move the slate shoulder a little down-valley to clear the old road.
    for (const p of plan.pieces) {
      if (p[0] === 'rock' && p[1] === 33) pieces.push(['rock', 33, 15.6, 6.3, 4, 2.74, -11]);
      else if (p[0] === 'field' && p[1] === 38) pieces.push(['field', 40, 69, 6, 7, 0.16, 15, p[7]]);
      else if (p[0] !== 'hall' && p[0] !== 'house') pieces.push(p);
    }
    for (const p of pieces) if (p[0] === 'field') croft(kit, plan, p);
    for (const p of plan.pieces) {
      const [k, x, z, w, d, h, angle = 0, tone] = p;
      if (k === 'hall') {
        // Two long houses turn their porches toward the main road. The
        // western shingle roof faces the broad thatched one across it.
        const east = x > 61;
        cabin(
          kit,
          x,
          z,
          d + 0.68,
          w * 0.61,
          h * 1.42,
          east ? -1.31 : 1.45,
          east ? '#c49957' : tone!,
          east,
          true,
        );
      }
      if (k === 'house') {
        // The two southern plots have barely two units of clearance
        // before the branch lane. Wrap their porches around the west.
        const turn = z >= 54 ? -1.33 : (-angle * Math.PI) / 180;
        cabin(
          kit,
          x,
          z,
          z >= 54 ? 3.5 : w * 0.92,
          d * 0.82,
          h * 1.21,
          turn,
          x === 55 ? '#ae8344' : tone!,
          x === 55,
        );
      }
    }
    // Replace the seeded east-side cluster with four homes around a
    // common yard. Short paths leave the descent and the lane intact.
    for (const [x, z, yaw] of [
      [72, 36.6, 0.17],
      [77, 37.3, -0.23],
      [82, 39.65, -1.22],
      [74.4, 43.5, 1.51],
    ]) {
      cabin(kit, x, z, 3.22, 2.38, 2.87, yaw, x > 75 ? '#836347' : '#c59b58', x < 75);
    }
    const paths: SitePlan['paths'] = [
      ...plan.paths,
      [
        'road',
        [
          [61, 40],
          [66, 38],
          [72, 40],
          [78, 40.7],
          [81, 43],
        ],
        1.32,
        0,
        '#aa9068',
      ],
      [
        'road',
        [
          [61, 48],
          [56, 49],
          [54, 48],
          [51, 47],
        ],
        1,
        0,
        '#ae956b',
      ],
    ];
    // Windbreaks between holdings and a few saplings close to the Anora.
    for (const [x, z, h] of [
      [53, 36, 4.5],
      [52, 34, 3.4],
      [50, 48, 4.6],
      [49, 50, 3],
      [56, 61, 3.6],
      [60, 30, 4.4],
      [70, 31, 5],
      [71.7, 32, 3],
      [80, 34, 3],
      [83, 38, 5.6],
      [83, 44, 4],
      [78, 51, 3.3],
      [76, 58, 4.2],
      [84, 57, 5.1],
      [87, 62, 4],
      [47, 67, 4],
      [47, 69, 3],
      [43, 72, 4],
    ]) {
      if (kit.dry(x, z) > 0.7) pieces.push([h > 4 ? 'pine' : 'tree', x, z, h * 0.57, h * 0.57, h]);
    }
    const groups = plan.groups?.filter(([kind]) => kind !== 'house');
    return { ...plan, pieces, groups, paths };
  },
};
