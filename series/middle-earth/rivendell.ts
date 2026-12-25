import {
  fitFoundation,
  shade,
  type Masonry,
  type SiteArchitecture,
} from '../../assets/architecture/structure.ts';
import type { Point } from '../../engine/series/atlas-types.ts';
import type { SitePlan } from '../../engine/series/site-plan.ts';

const ivory = '#f1e4bb',
  ashlar = '#bfb89f',
  cedar = '#764633',
  brass = '#deb665',
  slate = '#4f7775';
const right = Math.PI / 2;

// Broad, upswept gables. Set out each rafter in the end plane of the
// roof. The bargeboards project past both eaves and meet above the ridge.
function roof(
  { add, stone }: Masonry,
  x: number,
  z: number,
  y: number,
  length: number,
  span: number,
  rise: number,
  yaw: number,
  colour: string,
) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const point = (u: number, v: number): Point => [x + u * c + v * s, z - u * s + v * c];
  const half = length / 2;
  const profile = [
    [0, rise],
    [0.224 * span, 0.326 * rise],
    [0.384 * span, 0.08 * rise],
    [0.5 * span, 0],
  ];
  add('joinery', x, y + rise + 0.02, z, length + 0.6, 0.16, 0.22, brass, yaw);
  for (const sign of [-1, 1]) {
    const [eaveX, eaveZ] = point(0, (sign * span) / 2);
    add('joinery', eaveX, y - 0.023, eaveZ, length + 0.27, 0.2, 0.17, brass, yaw);
    for (const end of [-1, 1]) {
      const [tx, tz] = point(end * half, (sign * span) / 2);
      add('peak', tx, y + 0.18, tz, 0.18, 0.62, 0.18, brass);
    }
    const [a, b] = point(half * sign, 0);
    add('peak', a, y + rise + 0.37, b, 0.25, 1.02, 0.25, brass);
    if (rise > 3) {
      // A sunburst at both ends, framed by the returning eave.
      const [east, south] = point((half - 0.54) * sign, 0);
      add('round', east, y + rise * 0.32, south, 1.84, 0.13, 1.84, brass, yaw, right);
      add('round', east, y + rise * 0.32, south, 1.64, 0.16, 1.64, '#254849', yaw, right);
      for (let i = 0; i < 6; i++) {
        add(
          'joinery',
          east,
          y + rise * 0.32,
          south,
          1.58,
          0.072,
          0.24,
          brass,
          yaw - right,
          (i * Math.PI) / 6,
        );
      }
      add('joinery', east, y + 0.12, south, 0.27, 0.24, span * 0.85, cedar, yaw);
    }
    for (let i = 1; i < profile.length; i++) {
      const [v0, h0] = profile[i - 1],
        [v1, h1] = profile[i];
      const v = (sign * (v0 + v1)) / 2,
        h = y + (h0 + h1) / 2;
      const run = v1 - v0,
        drop = h0 - h1,
        angle = -sign * Math.atan2(drop, run),
        width = Math.hypot(run, drop);
      const [u, w] = point(0, v);
      add(
        'shingle',
        u,
        h,
        w,
        width + 0.09,
        0.18,
        length,
        shade(colour, 1.05 - i * 0.043),
        yaw - right,
        angle,
      );
      for (const end of [-1, 1]) {
        const [a, b] = point(end * half, v);
        add('joinery', a, h, b, width + 0.1, 0.26, 0.19, brass, yaw - right, angle);
        // A continuous tympanum set back into the shadow of each verge.
        const face = (v: number, h: number): [number, number, number] => {
          const [east, south] = point(end * (half - 0.59), sign * v);
          return [east, y + h, south];
        };
        stone.panel(0xb87d51, face(v0, -0.09), face(v1, -0.09), face(v1, h1), face(v0, h0));
      }
    }
  }
}

// Two shallow circular arcs meet at the crown. Build only the carved band,
// with daylight below and above it until it meets the deck or entablature.
function arch(
  kit: Masonry,
  a: Point,
  b: Point,
  spring: number,
  rise: number,
  thickness: number,
  ink: number,
) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    run = Math.hypot(dx, dz);
  const point = (i: number, edge: number, side: number): [number, number, number] => {
    const t = i / 10,
      leg = 2 * Math.min(t, 1 - t);
    const y = spring + rise * (Math.sqrt(1 - (1 - leg * 0.75) ** 2) / Math.sqrt(0.9375));
    const offset = (0.095 * side) / run;
    return [a[0] + dx * t - dz * offset, y + edge * thickness, a[1] + dz * t + dx * offset];
  };
  for (let i = 0; i < 10; i++) {
    for (const side of [-1, 1]) {
      kit.stone.panel(
        ink,
        point(i, 0, side),
        point(i + 1, 0, side),
        point(i + 1, 1, side),
        point(i, 1, side),
      );
    }
    kit.stone.panel(ink, point(i, 0, -1), point(i + 1, 0, -1), point(i + 1, 0, 1), point(i, 0, 1));
  }
}

function railing({ add }: Masonry, a: Point, b: Point, low: number, high = low) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    dy = high - low,
    run = Math.hypot(dx, dz);
  const yaw = -Math.atan2(dz, dx),
    pitch = Math.atan2(dy, run);
  for (const h of [0.21, 0.84]) {
    add(
      'joinery',
      a[0] + dx / 2,
      low + dy / 2 + h,
      a[1] + dz / 2,
      Math.hypot(run, dy) + 0.04,
      0.09,
      0.114,
      cedar,
      yaw,
      pitch,
    );
  }
  const n = Math.ceil(run / 0.46);
  for (let i = 0; i < n; i++) {
    const t = i / n;
    add(
      'round',
      a[0] + dx * t,
      low + dy * t + 0.48,
      a[1] + dz * t,
      0.112,
      0.78,
      0.112,
      i ? '#c7a777' : ivory,
    );
  }
}

// A gallery may stand on the ground, or span a drop down to the river.
// Take each foot down separately so there is daylight under the deck.
function arcade(
  kit: Masonry,
  x: number,
  z: number,
  y: number,
  n: number,
  bay: number,
  yaw: number,
  balcony?: { side: number; entry?: number },
) {
  const { add, height } = kit;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const point = (u: number, v: number): Point => [x + u * c + v * s, z - u * s + v * c];
  const length = bay * n;
  add('block', x, y - 0.17, z, length + 0.32, 0.34, 2.57, ivory, yaw);
  for (const side of [-1, 1]) {
    for (let i = 0; i <= n; i++) {
      const a = i * bay - length / 2;
      const [u, v] = point(a, side * 1.03);
      const bottom = Math.min(y - 1, height(u, v) - 0.67);
      add('round', u, (bottom + y) / 2, v, 0.55, y - bottom, 0.55, ashlar);
      add('round', u, y + 1.38, v, 0.24, 2.86, 0.24, ivory);
      for (const h of [0.14, 2.49]) add('round', u, y + h, v, 0.34, 0.31, 0.34, brass);
      if (i === n) continue;
      const [bx, bz] = point(a + bay / 2, side * 1.03);
      const next = point(a + bay, side * 1.03);
      arch(kit, [u, v], next, y + 2.29, 0.7, 0.17, 0xceaa76);
      add('joinery', bx, y + 3.15, bz, bay, 0.19, 0.36, cedar, yaw);
      if (y - height(bx, bz) > 1.3) arch(kit, [u, v], next, y - 1.25, 0.89, 0.24, 0xbcb39a);
      if (side === balcony?.side && i !== balcony.entry) railing(kit, [u, v], next, y);
    }
  }
}

function lantern({ add, height }: Masonry, x: number, z: number, y: number, r: number) {
  const foot = height(x, z) - 0.98;
  add('round', x, (y + foot) / 2, z, 1.72 * r, y - foot, 1.72 * r, ashlar);
  for (const h of [0, 2.54]) {
    add('round', x, y + h, z, 2.27 * r, 0.36, 2.27 * r, ivory);
    add('round', x, y + h + 0.13, z, 2.35 * r, 0.1, 2.35 * r, brass);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    add('round', x + 0.9 * r * Math.cos(a), y + 1.26, z + 0.9 * r * Math.sin(a), 0.21, 2.5, 0.21, cedar);
  }
  add('round', x, y + 2.81, z, 3.03 * r, 0.16, 3.03 * r, brass);
  add('peak', x, y + 4.06, z, 3.09 * r, 2.5, 3.09 * r, slate);
  add('round', x, y + 4.5, z, 1.34 * r, 0.26, 1.34 * r, cedar);
  add('round', x, y + 4.68, z, 1.54 * r, 0.15, 1.54 * r, brass);
  add('peak', x, y + 6.42, z, 1.65 * r, 3.5, 1.65 * r, '#69918a');
  add('peak', x, y + 8.24, z, 0.24, 1.66, 0.24, brass);
}

function hall(
  kit: Masonry,
  x: number,
  z: number,
  length: number,
  span: number,
  h: number,
  yaw: number,
  colour: string,
) {
  const { add, height, dry } = kit;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const point = (u: number, v: number): Point => [x + u * c + v * s, z - u * s + v * c];
  const a = length / 2,
    b = span / 2;
  const bed = fitFoundation(
    [point(-a, -b), point(a, -b), point(a, b), point(-a, b)],
    height,
    dry,
    'building',
  );
  if (!bed) return;
  const y = bed.floor + 0.31,
    foot = Math.min(...bed.spans.map((p) => p.bottom)) - 0.64;
  add('block', x, (foot + y) / 2, z, length, y - foot, span, ashlar, yaw);
  add('block', x, y + h / 2, z, length, h, span, ivory, yaw);
  for (const top of [y, y + h - 0.22])
    add('block', x, top, z, length + 0.44, 0.33, span + 0.44, '#d3bb87', yaw);
  for (const side of [-1, 1]) {
    for (const end of [false, true]) {
      const half = end ? b : a,
        n = end ? 3 : Math.round(length / 2);
      for (let i = 0; i < n; i++) {
        const t = half * ((2 * i + 1) / n - 1);
        const [u, v] = end ? point(side * (a + 0.034), t) : point(t, side * (b + 0.034));
        const turn = end ? yaw + right : yaw;
        add('joinery', u, y + 0.5 * h, v, 0.94, h * 0.63, 0.14, cedar, turn);
        add('joinery', u, y + 0.5 * h, v, 0.69, h * 0.58, 0.165, '#304344', turn);
        add('joinery', u, y + 0.5 * h, v, 0.075, h * 0.58, 0.19, brass, turn);
        add('vault', u, y + 0.76 * h, v, 1.09, 0.81, 0.27, ivory, turn);
      }
    }
  }
  roof(kit, x, z, y + h, length + 1.18, span + 1.87, 0.79 * span, yaw, colour);
  return y;
}

function gardenWalk(kit: Masonry, x: number, z: number, floor: number) {
  const { add, height, stone } = kit;
  // Follow the top of the riverbank from the gallery into the gardens.
  const line: Point[] = [
    [x + 3.3, z],
    [x + 4.65, z + 0.12],
    [x + 5.94, z - 0.19],
    [x + 7.23, z - 0.83],
    [x + 8.32, z - 1.8],
    [x + 9.1, z - 3.05],
    [x + 9.56, z - 4.4],
  ];
  const landing = height(...line[line.length - 1]) + 0.16;
  const deck = line.map(([x, z], i) => {
    const [a, b] = line[Math.max(i - 1, 0)],
      [c, d] = line[Math.min(i + 1, line.length - 1)];
    const run = Math.hypot(c - a, d - b),
      offset = 0.83 / run;
    const y =
      i === 0 ? floor : Math.max(height(x, z) + 0.16, floor + ((landing - floor) * i) / (line.length - 1));
    const outer: Point = [x - (d - b) * offset, z + (c - a) * offset];
    const inner: Point = [x + (d - b) * offset, z - (c - a) * offset];
    return { outer, inner, y };
  });
  for (let i = 0; i < deck.length; i++) {
    const { outer, inner, y } = deck[i];
    for (const [x, z] of [outer, inner]) {
      const foot = Math.min(y - 0.19, height(x, z) - 0.35);
      add('round', x, (foot + y) / 2, z, 0.39, y - foot, 0.39, ashlar);
    }
    const next = deck[i + 1];
    if (!next) break;
    const top = ([x, z]: Point, y: number): [number, number, number] => [x, y, z];
    stone.panel(0xe7d6ac, top(inner, y), top(outer, y), top(next.outer, next.y), top(next.inner, next.y));
    for (const edge of ['outer', 'inner'] as const) {
      stone.panel(
        0xbfb194,
        top(deck[i][edge], y - 0.24),
        top(next[edge], next.y - 0.24),
        top(next[edge], next.y),
        top(deck[i][edge], y),
      );
    }
    railing(kit, outer, next.outer, y, next.y);
  }
}

function garden(kit: Masonry, pieces: SitePlan['pieces']) {
  // Low flowering borders leave the roofs and the bend of the walk visible.
  const { add, height } = kit;
  for (const [x, z, w, h] of [
    [72, 44.5, 2.5, 0.62],
    [77, 45.6, 4, 0.78],
    [82, 39, 4, 0.69],
    [85, 43, 2, 0.73],
    [74, 39, 3, 0.75],
  ]) {
    for (let i = 0; i < 19; i++) {
      const u = x + 0.5 * w * Math.cos(i * 2.4) * Math.sqrt(i / 19),
        v = z + 0.52 * Math.sin(i * 2.4) + (u - x) * 0.17;
      const y = height(u, v);
      add('crown', u, y + h * 0.24, v, 0.95, h, 0.86, shade('#708646', 0.62 + i / 30), i);
      add('crown', u, y + h * 0.68, v, 0.29, 0.23, 0.34, i % 4 ? '#eacf94' : '#bf8d93', i);
    }
  }
  for (const [x, z, h] of [
    [46, 41, 6],
    [50, 46, 4],
    [43, 35, 7],
    [68, 31, 7],
    [71, 30, 6],
    [79, 34, 4],
    [87, 42, 5],
    [89, 40, 7],
    [70, 46, 3],
    [80, 45, 3.6],
    [48, 29, 5],
    [53, 28, 5],
    [64, 24, 5],
  ]) {
    pieces.push(['tree', x, z, h * 0.6, h * 0.6, h]);
  }
}

export const rivendell: SiteArchitecture = {
  build(plan, kit) {
    // I.12 releases a ravine only. Every additional silhouette belongs
    // to the later house and garden, including their planting.
    const main = plan.pieces.find(([kind]) => kind === 'hall');
    if (!main) return plan;
    const [, x, z] = main;
    const floor = hall(kit, x, z, 11, 5.7, 5.08, right, '#427473');
    if (floor === undefined) return plan;
    const { add, height } = kit;
    const pieces = plan.pieces.filter(([k]) => !['hall', 'house', 'field'].includes(k));
    for (const [, u, v, , , , , tone] of plan.pieces.filter(([k]) => k === 'house')) {
      if (v < 30) {
        const high = hall(kit, u, v - 1, 8.8, 5.5, 3.89, 0, tone ?? slate);
        if (high !== undefined) {
          arcade(kit, u, v + 2.82, high, 4, 1.74, 0, { side: 1 });
          roof(kit, u, v + 2.82, high + 3.17, 7.8, 3.45, 1.63, 0, '#69928a');
          lantern(kit, u - 2.5, v + 1.45, high + 5.3, 1.29);
        }
      } else if (v < 42) {
        hall(kit, u, v, 6.4, 5.4, 4.05, 0, tone ?? slate);
        arcade(kit, 56, 36, floor, 2, 1.88, 0);
        roof(kit, 56, 36, floor + 3.17, 4.55, 3.59, 1.88, 0, slate);
      } else {
        const y = height(u, v) + 1.28;
        arcade(kit, u, v, y, 3, 2.21, 0, { side: 1 });
        roof(kit, u, v, y + 3.16, 8, 3.77, 2.45, 0, tone ?? slate);
        gardenWalk(kit, u, v, y);
      }
    }
    // The east porch opens onto the stair at the head of the garden.
    arcade(kit, 65, 38, floor, 5, 2.1, right, { side: 1, entry: 1 });
    roof(kit, 65, 38, floor + 3.16, 11.85, 3.92, 1.87, right, '#55847d');
    arcade(kit, 61, 44.69, floor, 3, 1.97, 0, { side: 1 });
    roof(kit, 61, 44.69, floor + 3.16, 7.42, 3.57, 2.04, 0, slate);
    lantern(kit, 60.65, 33.13, floor + 8.49, 1.6);
    // A flight back to the road and a second flight from the porch.
    for (const [start, end, v] of [
      [58.15, 54, 42],
      [66.2, 71, 40],
    ]) {
      const low = height(end, v) + 0.12;
      const n = 14,
        step = (end - start) / n;
      for (let i = 0; i < n; i++) {
        const u = start + (i + 0.5) * step,
          top = floor + ((low - floor) * i) / n;
        const bottom = Math.min(top - 0.4, height(u, v) - 0.39);
        add('block', u, (bottom + top) / 2, v, Math.abs(step) + 0.02, top - bottom, 1.58, ivory);
      }
    }
    // Deep risers on the old garden steps prevent daylight between
    // treads on the steep section. Keep the exact bends of the plan.
    for (const [kind, line, width, , tone] of plan.paths) {
      if (kind !== 'steps') continue;
      for (let i = 1; i < line.length; i++) {
        const [u, v] = line[i - 1],
          [a, b] = line[i],
          dx = a - u,
          dz = b - v;
        const run = Math.hypot(dx, dz),
          n = Math.ceil(run / 0.36);
        for (let j = 0; j < n; j++) {
          const t = (j + 0.5) / n,
            x = u + t * dx,
            z = v + t * dz;
          add(
            'block',
            x,
            height(x, z) - 0.92,
            z,
            run / n + 0.02,
            2.24,
            width,
            tone ?? ashlar,
            -Math.atan2(dz, dx),
          );
        }
      }
    }
    garden(kit, pieces);
    return { ...plan, pieces, paths: plan.paths.filter(([k]) => k !== 'steps') };
  },
};
