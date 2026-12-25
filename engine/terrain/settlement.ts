import { districts, type District } from '../../assets/architecture/vernacular.ts';
import type { Point, SettlementMark } from '../series/atlas-types.ts';
import type { Elevation } from '../series/scene.ts';
import type { SitePlan } from '../series/site-plan.ts';
import type { CoverField } from './cover.ts';
import { buildSite } from './built-site.ts';
import { streetTraces } from './frontage.ts';
import { waterLineDistance } from './water.ts';

type Setting = ReturnType<CoverField>;
type Piece = SitePlan['pieces'][number][0];
const tau = Math.PI * 2;

// Use only the printed mark, terrain and released approaches. No lookup by
// story, book or city name. A revealed plan takes precedence over this sketch.
export function sketchSettlement(
  id: string,
  center: Point,
  roof: string,
  dry: Elevation,
  height: Elevation,
  mark: SettlementMark = 'town',
  cover?: Setting,
  roads: readonly (readonly Point[])[] = [],
  vernacular?: District,
) {
  let seed = 17;
  for (const char of id) seed = (Math.imul(seed, 31) + char.charCodeAt(0)) | 0;
  const roll = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  const wood = cover?.kind === 'forest' && cover.weight > 0.3;
  const wet = cover?.kind === 'marsh' && cover.weight > 0.3;
  const exposed = cover?.kind === 'steppe' || cover?.kind === 'desert';
  const urban = mark === 'city' || mark === 'capital',
    fort = mark === 'castle';
  const small = mark === 'village' || (wood && !urban && !fort);
  const plan: SitePlan = {
    colors: {
      stone: fort ? '#b3a38a' : wood ? '#ba996f' : '#cab48c',
      wood: '#5c412b',
      green: '#587340',
      light: '#ddcc99',
      soil: '#a8885d',
      roof,
    },
    pieces: [],
    paths: [],
  };
  const style = vernacular && districts[vernacular];
  if (style)
    Object.assign(plan.colors, {
      stone: style.stone,
      light: style.light,
      wood: style.timber,
      roof: style.roofs[0],
    });
  const [cx, cz] = center;
  // Face dry land. A gradient at the marker can be flat on a headland or
  // discontinuous at a fork, so measure several transects on the same bank.
  const bearing = roll() * tau;
  let angle = bearing,
    best = -Infinity;
  const coast = dry(cx, cz) < 39;
  for (let j = 0; j < 32; j++) {
    const a = bearing + (tau * j) / 32,
      dx = Math.cos(a),
      dz = Math.sin(a);
    let score = 0;
    for (const r of [5, 10, 18]) {
      const x = cx + dx * r,
        z = cz + dz * r;
      score += Math.min(25, dry(x, z)) - 0.4 * Math.abs(height(x, z) - height(cx, cz));
      if (dry(x, z) < 0) break;
    }
    if (score > best) {
      best = score;
      angle = a;
    }
  }
  if (!coast) {
    // Favour a level frontage along a hillside. On a level plain the
    // bearing is still deterministic, without forcing a common grid.
    let cost = Infinity;
    for (let j = 0; j < 24; j++) {
      const a = bearing + (Math.PI * j) / 24,
        dx = Math.sin(a),
        dz = -Math.cos(a);
      let grade = 0;
      for (const r of [-21, -10, 10, 21])
        grade += Math.abs(height(cx + dx * r, cz + dz * r) - height(cx, cz));
      if (grade < cost) {
        cost = grade;
        angle = a;
      }
    }
  }
  const nx = Math.cos(angle),
    nz = Math.sin(angle);
  const off = Math.max(0, (fort ? 15 : 10) - dry(cx, cz));
  const phase = roll() * tau;
  const local = (u: number, v: number): Point => [cx + u * nz + (v + off) * nx, cz - u * nx + (v + off) * nz];
  const degree = ((angle - Math.PI * 0.5) * 180) / Math.PI;
  const wrap = (a: number) => (((a % 360) + 540) % 360) - 180;
  const connected = ([x, z]: Point) => {
    const n = Math.ceil(Math.hypot(cx - x, cz - z));
    for (let i = 1; i < n; i++) if (dry(cx + ((x - cx) * i) / n, cz + ((z - cz) * i) / n) < 0) return false;
    return true;
  };
  const clear = ([x, z]: Point, r: number) =>
    x > r && x < 120 - r && z > r && z < 90 - r && dry(x, z) > r + 0.2 && height(x, z) > 0.05;
  const lots: { x: number; z: number; r: number }[] = [];
  const lane = (points: Point[], width: number, kind: 'wall' | 'road' = 'road') => {
    let run: Point[] = [];
    const finish = () => {
      if (run.length > 1)
        plan.paths.push([
          kind,
          run,
          width,
          kind === 'wall' ? 4.1 : 0,
          kind === 'wall' ? '#ab997b' : '#b89a6b',
        ]);
      run = [];
    };
    for (const p of points) {
      if (clear(p, width * 0.65) && connected(p)) run.push(p);
      else finish();
    }
    finish();
  };
  const place = (type: Piece, p: Point, w: number, d: number, h: number, turn: number, primary = false) => {
    const [x, z] = p,
      tree = type === 'tree' || type === 'pine';
    const r = tree ? h * 0.245 : Math.hypot(w, d) * 0.56;
    if (!clear(p, tree ? h * 0.72 : r) || (!tree && !connected(p))) return false;
    if (
      !primary &&
      (lots.some((a) => (a.x - x) ** 2 + (a.z - z) ** 2 < (a.r + r) ** 2) ||
        plan.paths.some(([, line, breadth]) => waterLineDistance(line, x, z) < breadth * 0.55 + r))
    )
      return false;
    if (!tree) {
      const corners = [height(x - r, z), height(x + r, z), height(x, z - r), height(x, z + r)];
      if (Math.min(...corners) < 0.02 || (!primary && Math.max(...corners) - Math.min(...corners) > 3.3))
        return false;
    }
    // Use position for cosmetic variation so changing a finish cannot
    // disturb the roads, scatter, or the next building's footprint.
    const home = type === 'house' || type === 'rowhouse' || type === 'hall';
    if (style && home) {
      const choice = (Math.sin(x * 61 + z * 47) * 75643.293) % 1;
      const roofIndex = Math.floor(Math.abs(choice) * style.roofs.length);
      const flat = type !== 'hall' && Math.abs((Math.sin(x * 122 + z * 27) * 323.217) % 1) < style.flat;
      const kind = type === 'hall' ? type : flat ? 'rowhouse' : 'house';
      const rise = style.rise * (0.965 + choice * 0.13);
      plan.pieces.push([kind, x, z, w, d, h * rise, wrap(turn), style.roofs[roofIndex]]);
    } else plan.pieces.push([type, x, z, w, d, h, wrap(turn)]);
    lots.push({ x, z, r });
    return true;
  };
  // Keep every published bend and junction. End each stroke at the bank
  // unless a crossing has its own, separately supported local plan.
  const frontage = mark !== 'site' && mark !== 'tower' && !fort;
  if (frontage) for (const road of streetTraces(roads)) lane(road, urban ? 2.55 : 1.85);
  const streets = plan.paths.filter(([, line]) => waterLineDistance(line, cx, cz) < 17 && line.length >= 6);
  if (mark === 'tower') {
    // The printed symbol warrants a landmark. Its defensive plan is unknown.
    place('tower', local(0, 0), 6, 6, 9, degree, true);
  } else if (fort) {
    // Vary the enclosing curtain with the available dry footprint. The
    // approach crosses a real gap between two flanking towers.
    const steep = height(cx, cz) > 21;
    const half = (steep ? 7.2 : coast ? 11.8 : 13.2) + roll() * 2.3;
    const deep = (wood ? 10 : coast ? 8 : 12) + roll() * 2.1;
    const court = steep
      ? [
          [-2.4, -7],
          [-half, -5],
          [-half + 1, 6],
          [-1, deep],
          [half, 5],
          [half - 1, -4],
          [2.4, -7],
        ]
      : coast
        ? [
            [-2.4, -8],
            [-half, -6],
            [-half + 1, 4],
            [-half * 0.37, deep],
            [half * 0.78, deep - 2],
            [half, -5],
            [2.4, -8],
          ]
        : [
            [-2.4, -9],
            [-half, -9],
            [-half, 4],
            [2 - half, deep],
            [half - 2, deep],
            [half, -9],
            [2.4, -9],
          ];
    const walls: Point[] = [];
    for (let j = 0; j < court.length; j++) {
      const [u, v] = court[j];
      const p = local(u, v);
      if (j) {
        const [sx, sz] = court[j - 1];
        const n = Math.ceil(Math.hypot(u - sx, v - sz));
        for (let k = 1; k < n; k++) walls.push(local(sx + ((u - sx) * k) / n, sz + ((v - sz) * k) / n));
      }
      walls.push(p);
      if (j === 0 || j === 6) place('tower', p, 2.6, 2.6, 5.3, degree, true);
      else if (j !== 2 && (!steep || j !== 4))
        place('tower', p, 4, 4, (steep ? 7 : 5) + roll() * 4, degree, true);
    }
    lane(walls, 1.05, 'wall');
    if (vernacular === 'woodland')
      for (const wall of plan.paths) {
        if (wall[0] === 'wall') {
          wall[0] = 'palisade';
          wall[3] = 3.05;
          wall[4] = plan.colors.wood;
        }
      }
    const seat = steep ? 0 : coast ? -3 : 3;
    const keepHeight = steep
      ? 13
      : wood
        ? 7.2
        : vernacular === 'slate'
          ? 11.8
          : vernacular === 'sandstone'
            ? 7
            : 9;
    const keepWidth = steep ? 6 : coast ? 8 : 10;
    const seatForm = vernacular === 'woodland' ? 'hall' : 'keep';
    if (!place(seatForm, local(seat, 2.6), keepWidth, 6, keepHeight + roll() * 3, degree, true))
      place('keep', local(0, 2.6), 7, 5.5, keepHeight, degree, true);
    if (!steep) {
      const wing = coast ? 6 : -7;
      place('hall', local(wing, 0.3), 7, 4.5, 5.7, degree + 90, true);
    }
    lane(
      Array.from({ length: 38 }, (_, i) => local(Math.max(i - 12, 0) * 0.39, -1 - i)),
      1.9,
    );
    if (!steep && !wet) {
      for (const sign of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const u = sign * (half + 5 + roll() * 3);
          const v = i * 6 - 12 + roll() * 2;
          if (roll() > (wood ? 0.6 : 0.3))
            place('house', local(u, v), 4, 3.3, 3.6 + roll(), degree + sign * 82);
        }
    }
  } else if (streets.length) {
    // Face doors towards a smoothed tangent. A second road through the
    // same crossing already reserves its width before any lots are laid.
    for (const [, line] of streets) {
      for (const side of [-1, 1]) {
        const spacing = urban ? 6.1 : small ? 8.8 : 7.4;
        for (
          let i = 2 + Math.floor(roll() * 4);
          i < line.length - 1;
          i += Math.ceil(spacing + roll() * 1.5)
        ) {
          const [x, z] = line[i];
          if (Math.hypot(x - cx, z - cz) > (urban ? 41 : small ? 29 : 34)) continue;
          const a = line[Math.max(0, i - 3)],
            b = line[Math.min(i + 3, line.length - 1)];
          const t = Math.atan2(b[1] - a[1], b[0] - a[0]),
            dx = -Math.sin(t),
            dz = Math.cos(t);
          const offset = (small ? 5.1 : 5.6) + roll() * 1.8;
          const pt: Point = [x + side * offset * dx, z + side * offset * dz];
          const turn = (t * 180) / Math.PI + (side === 1 ? 180 : 0);
          const hall = Math.hypot(x - cx, z - cz) < 12 && roll() < 0.36;
          const w = hall ? 6.1 : 3.6 + roll() * 1.15,
            d = 3.3 + roll() * 0.8;
          const h = hall ? 5.7 : 3.4 + roll() * (urban ? 3.4 : 1.4);
          if (!place(hall ? 'hall' : urban && roll() < 0.5 ? 'rowhouse' : 'house', pt, w, d, h, turn))
            continue;
          const door = offset - d * 0.5;
          lane(
            [
              [x + side * dx * 0.85, z + side * dz * 0.85],
              [x + side * dx * door, z + side * dz * door],
            ],
            0.64,
          );
          if (urban)
            place(
              'house',
              [x + side * dx * (offset + 8), z + side * dz * (offset + 8)],
              w * 0.85,
              d,
              h * 0.84,
              turn + roll() * 9,
            );
        }
      }
    }
  } else if (mark !== 'site') {
    // A shoreline frontage follows the local bank tangent. On open land,
    // vary the arc and spacing, with a second street in denser centres.
    const length = small ? 29 : urban ? 43 : 36;
    const bend = coast ? 2 : small ? 6 : 4;
    const arc = (u: number) => bend * (Math.sin(u * 0.072 + phase) - Math.sin(phase));
    const road = (offset: number) =>
      Array.from({ length: 2 * length + 1 }, (_, k) => local(k - length, arc(k - length) + offset));
    lane(road(0), urban ? 3.2 : 2);
    if (urban) lane(road(14), 2.4);
    const cross = (roll() - 0.5) * 15;
    if (!small) {
      const spur = roll() > 0.5 ? 1 : -1;
      const sideStreet = Array.from({ length: 43 }, (_, i) => {
        const v = i - 13;
        return local(cross + spur * (0.28 * v + 0.004 * v * v), arc(cross) + v);
      });
      lane(sideStreet, urban ? 2.25 : 1.55);
      if (!coast && !urban && roll() > 0.45) {
        // Place offset rows along a spur. Reserve the primary road first.
        for (const i of [25, 33, 40])
          for (const sign of [-1, 1]) {
            const v = i - 13;
            place(
              'house',
              local(cross + spur * (0.28 * v + 0.004 * v * v) + sign * 5.9, arc(cross) + v),
              4.2,
              3.8,
              4 + roll(),
              degree + sign * 79,
            );
          }
      }
    }
    if (urban) {
      // A larger street frontage and one open apron set the scale of
      // a city. These are graphic conventions, never named civic buildings.
      const side = cross < 0 ? 1 : -1;
      const u = side * 14;
      place(
        'hall',
        local(u, arc(u) + 7),
        10.2,
        5.3,
        8.3,
        degree + (Math.atan(arc(u + 0.5) - arc(u - 0.5)) * 180) / Math.PI + 180,
      );
      if (mark === 'capital') {
        const out = side * -18;
        place('hall', local(out, arc(out) + 20), 8.6, 5, 7, degree + 173);
      }
    }
    const rows = urban ? [6.6, -5.4, 20.4, -12.8, 27] : small ? [-7, 7] : [6, -6, 14];
    for (const row of rows) {
      const spacing = small ? 10 : urban ? 5.55 : coast ? 6.65 : 7.8;
      const span = length - (Math.abs(row) > 10 ? 9 : 4);
      for (let u = -span + roll() * spacing; u < span; u += spacing) {
        if (roll() < (small ? 0.2 : urban ? 0.04 : 0.15)) continue;
        const v = arc(u) + row + (roll() - 0.5) * (small ? 4.8 : 1.7);
        const hall = Math.abs(u) < 12 && row > 0 && roll() > 0.48;
        const kind = hall ? 'hall' : urban && roll() > 0.66 ? 'rowhouse' : 'house';
        const width = (hall ? 6.7 : 3.2) + roll() * 1.6;
        const size = (small ? 3.1 : urban ? 4.3 : 3.6) + roll() * (urban ? 3.3 : 1.45);
        const yaw = degree + (Math.atan(arc(u + 0.5) - arc(u - 0.5)) * 180) / Math.PI + (row > 0 ? 180 : 0);
        const depth = 3.25 + roll(),
          turn = yaw + (roll() - 0.5) * (small ? 50 : 13);
        if (!place(kind, local(u, v), width, depth, hall ? size + 1.4 : size, turn)) continue;
        if (Math.abs(row) <= 7 || (urban && row > 14 && row < 23)) {
          const side = row < 0 ? -1 : 1,
            street = row > 14 ? 14 : 0;
          const path = [local(u, arc(u) + street + side * 0.85), local(u, v - depth * 0.49 * side)];
          if (
            path.every(([x, z]) => clear([x, z], 0.45)) &&
            !lots.slice(0, -1).some((a) => waterLineDistance(path, a.x, a.z) < a.r + 0.12)
          ) {
            lane(path, 0.64);
          }
        }
      }
    }
  }
  // Some printed anchors have no evidence of a surface settlement. Keep
  // those as natural sites. Never place a hypothetical village on a ruin.
  if (mark === 'site' && !wood) {
    const rocky = height(cx, cz) > 11;
    if (rocky)
      for (let i = -4; i < 5; i++) {
        const u = i * 5.8,
          v = Math.sin(0.15 * u + phase) * 7 + roll() * 3;
        const h = (1 - Math.abs(i) * 0.12) * (8 + roll() * 9);
        place('rock', local(u, v), 11, 8 + roll() * 8, h, degree + roll() * 28, true);
        place('rock', local(u - 1, v + 5), 7, 6, h * 0.61, degree + roll() * 17, true);
      }
  }
  // Anonymous productive plots are illustrative. Keep the broad footprint
  // off walls, paths, steep banks, open water, woodland and arid ground.
  if (
    frontage &&
    !wet &&
    !wood &&
    !exposed &&
    vernacular !== 'sandstone' &&
    vernacular !== 'brick' &&
    cover?.kind !== 'tundra'
  ) {
    let count = 0;
    const limit = urban ? 3 : small ? 7 : 6;
    for (let j = 0; j < 54 && count < limit; j++) {
      const u = (roll() - 0.5) * 76,
        v = (j % 2 ? 1 : -1) * (12 + roll() * 19);
      const [x, z] = local(u, v);
      const w = 6 + roll() * 6,
        d = 5 + roll() * 4,
        r = Math.hypot(w, d) * 0.56;
      const levels = [height(x + r, z), height(x - r, z), height(x, z + r), height(x, z - r)];
      if (Math.max(...levels) - Math.min(...levels) > 1.7) continue;
      const orchard = count % 4 === 0;
      if (!place(orchard ? 'orchard' : 'field', [x, z], w, d, 1, degree)) continue;
      plan.pieces.at(-1)![7] = orchard ? '#788446' : ['#ab9c4e', '#b8a656', '#869347'][count % 3];
      const verge = [
        local(u - w * 0.49, v - d * 0.5),
        local(u - w * 0.49, v + d * 0.5),
        local(u + w * 0.49, v + d * 0.5),
      ];
      plan.paths.push(['hedge', verge, 0.53, 0.76, '#596a30']);
      count++;
    }
  }
  const groves = wood ? 29 : wet ? 12 : exposed ? 4 : 9;
  for (let g = 0; g < groves; g++) {
    const x = 8 + roll() * 104,
      z = 7 + roll() * 76;
    for (let i = 0; i < (wood ? 24 : 9); i++) {
      const a = roll() * tau,
        r = roll() * 15;
      const size = wood ? 5 + roll() * 6 : wet ? 1.7 + roll() * 2.7 : 3 + roll() * 3;
      const pt: Point = [x + r * Math.cos(a), z + r * Math.sin(a)];
      if (wood && mark !== 'site' && Math.hypot(pt[0] - cx, pt[1] - cz) < 13) continue;
      place(roll() < (wood ? 0.48 : 0.19) ? 'pine' : 'tree', pt, size * 0.6, size * 0.6, size, roll() * 360);
    }
  }
  return plan;
}

export function buildSettlement(...args: Parameters<typeof sketchSettlement>) {
  const plan = sketchSettlement(...args);
  const district = args[8];
  const group = buildSite(plan, args[3], args[4], undefined, {
    scans:
      district === 'slate'
        ? { roof: 'roof-slate', wall: 'castle-stone' }
        : district === 'pasture' || district === 'woodland'
          ? { roof: 'thatch' }
          : district === 'highland'
            ? { roof: 'roof-slate', hip: 'thatch' }
            : args[5] === 'castle'
              ? { wall: 'castle-stone' }
              : undefined,
  });
  group.name = 'Illustrated settlement';
  return group;
}
