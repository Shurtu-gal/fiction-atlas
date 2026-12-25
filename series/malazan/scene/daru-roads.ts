import { daruRoads } from '../daru-roads.ts';
import type { Point } from '../../../engine/series/atlas-types.ts';
import type { Facades } from '../../../assets/architecture/facades.ts';
import { daruRoadHeight as maitenRoadHeight } from './daru-crossing.ts';

type Elevation = (x: number, z: number) => number;
type Vertex = [number, number, number];
type Block = (
  batch: Facades,
  x: number,
  z: number,
  w: number,
  d: number,
  y: number,
  h: number,
  colour: number,
  angle: number,
) => void;
type Node = { at: Point; edges: Edge[] };
type Edge = { a: Node; b: Node; half: number };
type End = { at: Point; along: Point; half: number };

const widths: Record<keyof typeof daruRoads, number> = {
  'cutter-lake-road': 0.72,
  'gadrobi-road': 0.63,
  'maiten-approach': 0.68,
  'foss-road': 0.79,
  'ridge-road': 0.79,
  'raven-link': 0.61,
  'hinter-road': 0.72,
  'urs-link': 0.61,
  'jatems-worry-road': 0.62,
};
const cobble = 0xe8cca1,
  curb = 0xb39a73,
  stone = 0xc8ab83,
  cap = 0xe8d1aa;
const lift = 0.082,
  step = 0.26;
const [fossX, fossZ] = [46, 73],
  span = 2.12,
  deckHalf = 0.79;
const endsAtExistingPaving = new Set(['16,41', '24.93,46.95', '26,68', '67,71', '111,45']);
const toward = (a: Point, b: Point): Point => {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
};
const shift = ([x, z]: Point, [dx, dz]: Point, d: number): Point => [x + dx * d, z + dz * d];
const angle = ([x, z]: Point) => Math.atan2(z, x);
const other = (n: Node, e: Edge) => (e.a === n ? e.b : e.a);
const nodes = new Map<string, Node>(),
  edges: Edge[] = [];
for (const name of Object.keys(daruRoads) as (keyof typeof daruRoads)[]) {
  const path = daruRoads[name].map((at) => {
    const key = at.join(',');
    let node = nodes.get(key);
    if (!node) nodes.set(key, (node = { at, edges: [] }));
    return node;
  });
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i];
    if (a === b) continue;
    const shared = a.edges.find((e) => other(a, e) === b);
    if (shared) {
      shared.half = Math.max(shared.half, widths[name]);
      continue;
    }
    const edge = { a, b, half: widths[name] };
    a.edges.push(edge);
    b.edges.push(edge);
    edges.push(edge);
  }
}

function roadEnd(node: Node, edge: Edge): End {
  const at = node.at,
    to = other(node, edge).at,
    along = toward(at, to);
  const neighbors = node.edges.filter((e) => e !== edge);
  const half = node.edges.reduce((sum, e) => sum + e.half, 0) / node.edges.length;
  if (neighbors.length === 0) {
    if (at[0] === 16 && at[1] === 41) return { at, along: toward([19.07, 43.05], at), half };
    return { at, along, half: endsAtExistingPaving.has(at.join(',')) ? half : 0.13 };
  }
  if (neighbors.length === 1) {
    const [x, z] = toward(at, other(node, neighbors[0]).at);
    return { at, along: toward([x, z], along), half };
  }
  // Cut the incident ribbons back far enough to leave one surface at the fork.
  const gap = Math.min(
    ...neighbors.map((e) => {
      const [x, z] = toward(at, other(node, e).at);
      return Math.acos(Math.max(-1, Math.min(1, x * along[0] + z * along[1])));
    }),
  );
  const setback = Math.min(Math.hypot(to[0] - at[0], to[1] - at[1]) * 0.44, half / Math.tan(gap / 2) + 0.23);
  return { at: shift(at, along, setback), along, half: Math.min(half, setback * Math.tan(gap / 2) * 0.98) };
}

function sections(a: End, b: End): End[] {
  const length = Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]);
  const n = Math.ceil(length / step);
  const p = shift(a.at, a.along, length / 3),
    q = shift(b.at, b.along, length / 3);
  const list: End[] = [a];
  const samples = Array.from({ length: n - 1 }, (_, i) => (i + 1) / n);
  if (a.at[1] === fossZ && b.at[1] === fossZ && p[1] === fossZ && q[1] === fossZ) {
    for (const bank of [-span, span]) {
      const t = (fossX + bank - a.at[0]) / (b.at[0] - a.at[0]);
      if (t > 0 && t < 1 && !samples.some((s) => Math.abs(s - t) < 1e-6)) samples.push(t);
    }
    samples.sort((left, right) => left - right);
  }
  for (const t of samples) {
    const s = 1 - t;
    const coordinate = (j: 0 | 1) =>
      s ** 3 * a.at[j] + 3 * s * s * t * p[j] + 3 * s * t * t * q[j] + t ** 3 * b.at[j];
    const tangent = (j: 0 | 1) =>
      s * s * (p[j] - a.at[j]) + 2 * s * t * (q[j] - p[j]) + t * t * (b.at[j] - q[j]);
    const widthT = t * t * (3 - 2 * t);
    list.push({
      at: [coordinate(0), coordinate(1)],
      along: toward([0, 0], [tangent(0), tangent(1)]),
      half: a.half + (b.half - a.half) * widthT,
    });
  }
  return [...list, { at: b.at, along: [-b.along[0], -b.along[1]], half: b.half }];
}

const ribbons = edges.map((edge) => {
  const a = roadEnd(edge.a, edge),
    b = roadEnd(edge.b, edge);
  return sections(a, b);
});
const forks = [...nodes.values()]
  .filter((node) => node.edges.length >= 3)
  .map((node) => {
    const ends = node.edges
      .map((edge) => roadEnd(node, edge))
      .sort((a, b) => angle(a.along) - angle(b.along));
    const radius = Math.max(
      ...ends.map((end) => Math.hypot(end.at[0] - node.at[0], end.at[1] - node.at[1], end.half)),
    );
    return { at: node.at, ends, radius };
  });

function fossDeck(ground: Elevation, x: number, z: number) {
  const t = (x - fossX + span) / (2 * span);
  const entry = ground(fossX - span, z),
    exit = ground(fossX + span, z);
  return entry + (exit - entry) * t + lift + 0.43 * Math.sin(Math.PI * t) ** 2;
}

export function daruRoadHeight(ground: Elevation, x: number, z: number) {
  return Math.abs(x - fossX) <= span + 1e-8 && Math.abs(z - fossZ) <= deckHalf + 1e-8
    ? fossDeck(ground, x, z)
    : maitenRoadHeight(ground, x, z);
}

export function nearOuterRoad(x: number, z: number, margin: number) {
  if (forks.some(({ at, radius }) => Math.hypot(x - at[0], z - at[1]) <= radius + margin)) return true;
  for (const rows of ribbons) {
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1],
        b = rows[i],
        dx = b.at[0] - a.at[0],
        dz = b.at[1] - a.at[1];
      const t = Math.max(0, Math.min(1, ((x - a.at[0]) * dx + (z - a.at[1]) * dz) / (dx * dx + dz * dz)));
      if (Math.hypot(x - a.at[0] - dx * t, z - a.at[1] - dz * t) <= Math.max(a.half, b.half) + margin)
        return true;
    }
  }
  return false;
}

function drawFossBridge(masonry: Facades, ground: Elevation, block: Block) {
  const opening = 1.02,
    spring = -0.11,
    rise = Math.min(0.82, fossDeck(ground, fossX, fossZ) - spring - 0.2);
  const wall = deckHalf - 0.025;
  const deck = (u: number, v: number) => fossDeck(ground, fossX + u, fossZ + v);
  const point = (u: number, y: number, v: number): Vertex => [fossX + u, y, fossZ + v];
  const arch: Point[] = Array.from({ length: 17 }, (_, i) => {
    const a = (Math.PI * i) / 16;
    return [-opening * Math.cos(a), spring + rise * Math.sin(a)];
  });
  for (let i = 1; i < arch.length; i++) {
    const [u, a] = arch[i - 1],
      [v, b] = arch[i];
    masonry.panel(0x866b53, point(u, a, -wall), point(v, b, -wall), point(v, b, wall), point(u, a, wall));
    for (const side of [-1, 1]) {
      const w = side * wall,
        f = side * (wall + 0.006);
      masonry.panel(stone, point(u, a, w), point(v, b, w), point(v, deck(v, w), w), point(u, deck(u, w), w));
      const trim = 0.105;
      masonry.panel(
        i === 8 || i === 9 ? 0xe8c094 : cap,
        point(u, a, f),
        point(v, b, f),
        point(v * (1 + trim / opening), b + ((b - spring) * trim) / rise, f),
        point(u * (1 + trim / opening), a + ((a - spring) * trim) / rise, f),
      );
    }
  }
  for (const side of [-1, 1]) {
    const inner = side * 0.59,
      outer = side * deckHalf;
    const w = side * wall;
    for (const bank of [-1, 1]) {
      const u = bank * opening,
        v = bank * span;
      masonry.panel(
        stone,
        point(u, -1, w),
        point(v, -1, w),
        point(v, deck(v, w), w),
        point(u, deck(u, w), w),
      );
      masonry.panel(
        stone,
        point(v, deck(v, inner), inner),
        point(v, deck(v, outer), outer),
        point(v, deck(v, outer) + 0.28, outer),
        point(v, deck(v, inner) + 0.28, inner),
      );
    }
    for (let i = 0; i < 16; i++) {
      const u = span * (i / 8 - 1),
        v = span * ((i + 1) / 8 - 1);
      const top = (s: number, d: number) => deck(s, d) + 0.28;
      for (const edge of [inner, outer])
        masonry.panel(
          stone,
          point(u, deck(u, edge), edge),
          point(v, deck(v, edge), edge),
          point(v, top(v, edge), edge),
          point(u, top(u, edge), edge),
        );
      masonry.panel(
        cap,
        point(u, top(u, inner), inner),
        point(u, top(u, outer), outer),
        point(v, top(v, outer), outer),
        point(v, top(v, inner), inner),
      );
    }
    for (const u of [-span + 0.12, span - 0.12]) {
      const across = side * 0.69;
      block(masonry, fossX + u, fossZ + across, 0.25, 0.28, deck(u, across) + 0.06, 0.31, stone, 0);
      block(masonry, fossX + u, fossZ + across, 0.29, 0.32, deck(u, across) + 0.37, 0.06, cap, 0);
    }
  }
  for (const side of [-1, 1]) {
    const u = side * opening,
      v = side * span;
    masonry.panel(
      stone,
      point(u, -1, -wall),
      point(u, -1, wall),
      point(u, spring, wall),
      point(u, spring, -wall),
    );
    masonry.panel(
      stone,
      point(v, -1, -wall),
      point(v, -1, wall),
      point(v, deck(v, wall), wall),
      point(v, deck(v, -wall), -wall),
    );
  }
}

export function drawOuterRoads(masonry: Facades, paving: Facades, ground: Elevation, block: Block) {
  const onGrade = ([x, z]: Point): Vertex => [x, daruRoadHeight(ground, x, z), z];
  const cross = (row: End, d: number): Point => shift(row.at, [-row.along[1], row.along[0]], d);
  const offsets = (half: number) => [
    -half,
    -half + Math.min(0.095, half * 0.22),
    0,
    half - Math.min(0.095, half * 0.22),
    half,
  ];
  const rowVertices = (row: End) => offsets(row.half).map((d) => onGrade(cross(row, d)));

  drawFossBridge(masonry, ground, block);
  for (const rows of ribbons) {
    let a = rowVertices(rows[0]);
    for (let i = 1; i < rows.length; i++) {
      const b = rowVertices(rows[i]);
      for (let j = 0; j < 4; j++) {
        const edging = j === 0 || j === 3;
        paving.panel(edging ? curb : cobble, a[j], a[j + 1], b[j + 1], b[j]);
      }
      for (const j of [0, 4]) {
        const [x, y, z] = a[j],
          [w, v, k] = b[j];
        paving.panel(curb, [x, y - 0.15, z], [w, v - 0.15, k], b[j], a[j]);
      }
      a = b;
    }
  }
  for (const { at, ends } of forks) {
    const rim = ends.flatMap((end) => rowVertices(end));
    const centre = onGrade(at);
    for (let i = 0; i < rim.length; i++) paving.panel(cobble, centre, rim[(i + 1) % rim.length], rim[i]);
  }
}
