import type { Point } from '../../../engine/series/atlas-types.ts';
import type { Facades } from '../../../assets/architecture/facades.ts';
import {
  addArchSpandrels,
  buildStoneArch,
  standardStoneArch,
  type ArchProfile,
} from '../../../assets/architecture/stone-arch.ts';

type Elevation = (x: number, z: number) => number;
type Vertex = [number, number, number];
type Frame = (along: number, height: number, across: number) => Vertex;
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

const bridge: Point = [22, 45];
const gate: Point = [27, 48.5];
const bearing = Math.atan2(2, 3);
const ux = Math.cos(bearing),
  uz = Math.sin(bearing);
const end = 3.52,
  halfWidth = 0.96,
  pavingHeight = 0.082;
const cream = 0xffedc4,
  stone = 0xd7b68b,
  cobbles = 0xe8cca1;

function frame([x, z]: Point, angle: number): Frame {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return (u, y, v) => [x + u * c - v * s, y, z + u * s + v * c];
}
const span = frame(bridge, bearing);
const portal = frame(gate, Math.PI / 2);

function deckProfile(ground: Elevation) {
  const [x, z] = bridge;
  const west = ground(x - end * ux, z - end * uz),
    east = ground(x + end * ux, z + end * uz);
  return (u: number) => {
    const t = (u + end) / (2 * end);
    return west + (east - west) * t + pavingHeight + 0.69 * Math.sin(Math.PI * t) ** 2;
  };
}

// For routes on the paved streets, including the raised span over the river.
export function daruRoadHeight(ground: Elevation, x: number, z: number) {
  const dx = x - bridge[0],
    dz = z - bridge[1],
    u = dx * ux + dz * uz,
    v = dz * ux - dx * uz;
  return Math.abs(u) <= end && Math.abs(v) <= halfWidth
    ? deckProfile(ground)(u)
    : ground(x, z) + pavingHeight;
}

function arch(
  batch: Facades,
  at: Frame,
  bearing: number,
  profile: ArchProfile,
  spring: number,
  top: (u: number) => number,
) {
  addArchSpandrels(batch, profile, at, spring, top, stone);
  batch.addDetail((redraw) => buildStoneArch({ profile, position: at(0, spring, 0), bearing, redraw }));
}

export const gateTowers: readonly Point[] = [
  [27, 46.38],
  [27, 50.62],
];

export function drawCrossing(masonry: Facades, paving: Facades, ground: Elevation, block: Block) {
  const y = ground(...gate) + pavingHeight;
  const lintel = y + 2.32;
  arch(masonry, portal, Math.PI / 2, { radius: 1.05, rise: 0.9, halfDepth: 0.62 }, y + 1.08, () => lintel);
  const gateBlock = (u: number, w: number, d: number, base: number, h: number, tint: number) => {
    const [x, , z] = portal(u, base, 0);
    block(masonry, x, z, w, d, base, h, tint, Math.PI / 2);
  };
  for (const sign of [-1, 1]) {
    gateBlock(sign * 1.34, 0.58, 1.24, y - 0.66, 2.98, stone);
    gateBlock(sign * 1.145, 0.19, 1.31, y - 0.32, 1.4, cream);
    gateBlock(sign * 1.23, 0.46, 1.42, y + 0.98, 0.1, cream);
  }
  gateBlock(0, 3.12, 1.47, lintel - 0.02, 0.18, cream);
  for (let j = -2; j <= 2; j++) gateBlock(j * 0.55, 0.3, 1.16, lintel + 0.16, 0.33, stone);

  // Keep the waterway open beneath the Second Tier and southern walls.
  const innerBearing = Math.atan2(4, 11),
    wallBearing = Math.atan2(1, 15);
  const inner = frame([46, 52 + (6 * 4) / 11], innerBearing);
  arch(masonry, inner, innerBearing, { radius: 0.95, rise: 0.6, halfDepth: 0.38 }, 0.08, () =>
    Math.max(0.94, (ground(43.9, 54) + ground(48.1, 54)) * 0.5),
  );
  const underWall = frame([46, 68.4], wallBearing);
  arch(masonry, underWall, wallBearing, { radius: 0.95, rise: 0.84, halfDepth: 0.39 }, 0.11, () => 1.55);

  const deck = deckProfile(ground);
  const opening = standardStoneArch.radius;
  arch(masonry, span, bearing, standardStoneArch, 0.08, (u) => deck(u) - 0.12);
  const intervals = 24;
  for (let i = 0; i < intervals; i++) {
    const u = end * ((2 * i) / intervals - 1),
      v = end * ((2 * (i + 1)) / intervals - 1);
    const a = deck(u),
      b = deck(v);
    paving.panel(
      cobbles,
      span(u, a, -halfWidth),
      span(v, b, -halfWidth),
      span(v, b, halfWidth),
      span(u, a, halfWidth),
    );
    for (const side of [-1, 1]) {
      const outer = side * halfWidth,
        inner = side * 0.77,
        wall = side * (halfWidth - 0.02);
      // Sink both abutments through the bank, keeping the waterway open.
      if (Math.abs(v) > opening || Math.abs(u) > opening) {
        const p = Math.sign(u) * Math.max(opening, Math.abs(u)),
          q = Math.sign(v) * Math.max(opening, Math.abs(v));
        masonry.panel(
          stone,
          span(p, -1, wall),
          span(q, -1, wall),
          span(q, deck(q) - 0.12, wall),
          span(p, deck(p) - 0.12, wall),
        );
      }
      masonry.panel(
        cream,
        span(u, a - 0.15, outer),
        span(v, b - 0.15, outer),
        span(v, b, outer),
        span(u, a, outer),
      );
      for (const edge of [inner, outer]) {
        masonry.panel(
          stone,
          span(u, a, edge),
          span(v, b, edge),
          span(v, b + 0.24, edge),
          span(u, a + 0.24, edge),
        );
      }
      masonry.panel(
        cream,
        span(u, a + 0.24, inner),
        span(v, b + 0.24, inner),
        span(v, b + 0.24, outer),
        span(u, a + 0.24, outer),
      );
      if (i % 4 === 0 || i === intervals - 1) {
        const last = i === intervals - 1;
        const [x, , z] = span(last ? v : u, 0, side * 0.865);
        const base = (last ? b : a) - 0.15;
        block(masonry, x, z, 0.26, 0.26, base, 0.52, stone, bearing);
        block(masonry, x, z, 0.31, 0.31, base + 0.52, 0.07, cream, bearing);
      }
    }
  }
  for (const side of [-1, 1]) {
    const u = side * opening,
      w = halfWidth - 0.02;
    masonry.panel(0xaf8d68, span(u, -1, -w), span(u, -1, w), span(u, 0.08, w), span(u, 0.08, -w));
    const v = side * end;
    masonry.panel(stone, span(v, -1, -w), span(v, -1, w), span(v, deck(v), w), span(v, deck(v), -w));
  }

  // The city approach crosses Gadrobi Road and enters the west wall.
  for (const side of [-1, 1]) {
    const u = side * end,
      [x, , z] = span(u, 0, 0);
    const path: Point[] =
      side < 0
        ? [
            [x, z],
            [16, 41],
          ]
        : [[x, z], [25.29, 47.65], [25.7, 48.27], gate, [29, 48]];
    let left = span(u, deck(u), -0.77),
      right = span(u, deck(u), 0.77);
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [c, d] = path[i],
        [e, f] = path[i + 1] ?? path[i];
      const n = Math.ceil(Math.hypot(c - a, d - b) / 0.45);
      const angle = Math.atan2(f - b, e - a);
      const startLeft = left,
        startRight = right;
      for (let j = 1; j <= n; j++) {
        const point = ([px, , pz]: Vertex, w: number): Vertex => {
          const x = px + ((c - w * side * Math.sin(angle) - px) * j) / n;
          const z = pz + ((d + w * side * Math.cos(angle) - pz) * j) / n;
          return [x, ground(x, z) + pavingHeight, z];
        };
        const nextLeft = point(startLeft, -0.68),
          nextRight = point(startRight, 0.68);
        paving.panel(cobbles, left, nextLeft, nextRight, right);
        left = nextLeft;
        right = nextRight;
      }
    }
  }
}
