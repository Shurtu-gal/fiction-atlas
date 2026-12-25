import type { Point } from './atlas-types.ts';

// All coordinates are on a 120 × 90 local sheet with north at the top.
// Recipes are carried by reading snapshots. The engine contains no place IDs.
export const designs = [
  'house',
  'rowhouse',
  'hall',
  'inn',
  'keep',
  'tower',
  'spire',
  'dome',
  'ruin',
  'statue',
  'tree',
  'pine',
  'orchard',
  'field',
  'pool',
  'rock',
  'mill',
  'watch-oak',
  'glimmer',
] as const;
export const lines = [
  'road',
  'wall',
  'hedge',
  'dyke',
  'palisade',
  'bridge',
  'arch',
  'tower-bridge',
  'gallery',
  'rope',
  'pier',
  'steps',
  'stream',
  'fall',
] as const;
export type PaletteKeys = 'stone' | 'roof' | 'wood' | 'light' | 'green' | 'soil';
export interface SitePlan {
  colors: Record<PaletteKeys, string>;
  // Elliptical relief [x,z, east-west radius, north-south radius, rise, optional rotation in degrees].
  // Negative heights carve a valley. Rise decays to zero at the edge.
  hills?: [number, number, number, number, number, number?][];
  // Each terrace adds rise from its outline inward. A projecting ledge has
  // two surfaces at the same coordinate, unlike an ordinary heightfield.
  terraces?: [Point[], number][];
  shelves?: [Point[], number, number, Pick<SitePlan, 'pieces' | 'paths'>?][];
  // Water polygons define local inlets only. Land polygons are raised islets
  // [shore polygon, height]. The surrounding chart takes over at the margins.
  water?: Point[][];
  islands?: [Point[], number][];
  // [kind,x,z,width,depth,height, optional rotation clockwise in degrees, optional hex color]
  // A glimmer has elevation above the ground and the size of the light in plan.
  // Center of each feature is its ground anchor. Front faces south.
  pieces: [(typeof designs)[number], number, number, number, number, number, number?, string?][];
  // [kind,points,width,height, optional hex color]. Roads use height 0.
  // The rise of a tower-bridge is measured from the chord to the deck at midspan.
  // Break walls at gates. Each bridge is one straight deck between two points.
  paths: [(typeof lines)[number], Point[], number, number, string?][];
  // Seeded area infill [kind,polygon,rough count,typical height,optional hex color].
  // Insets reserve major roads, walls, water, and landmark footprints.
  groups?: ['house' | 'rowhouse' | 'tree' | 'pine', Point[], number, number, string?][];
}

function range(n: unknown, min: number, max: number): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;
}
function color(c: unknown) {
  return typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
}
function point(x: number, z: number) {
  return range(x, 0, 120) && range(z, 0, 90);
}
function trace(points: Point[], minimum: number) {
  return (
    Array.isArray(points) &&
    points.length >= minimum &&
    points.length <= 80 &&
    points.every((p) => Array.isArray(p) && p.length === 2 && point(p[0], p[1]))
  );
}
function list<T>(items: T[] | undefined, limit: number, valid: (row: T) => boolean) {
  return (
    items === undefined ||
    (Array.isArray(items) && items.length <= limit && items.every((row) => Array.isArray(row) && valid(row)))
  );
}

// Validate the transport format too. A bad snapshot must never drive an
// unbounded geometry allocation, including many short paths in one sheet.
export function validSitePlan(plan: SitePlan | undefined): plan is SitePlan {
  if (!plan?.colors || !Array.isArray(plan.pieces) || !Array.isArray(plan.paths)) return false;
  const c = plan.colors;
  let runs = 0,
    scatter = 0;
  return (
    [c.green, c.stone, c.soil, c.light, c.wood, c.roof].every(color) &&
    list(
      plan.hills,
      64,
      ([x, z, w, d, h, r = 0]) =>
        point(x, z) && range(w, 0.1, 160) && range(d, 0.1, 160) && range(h, -40, 50) && range(r, -360, 360),
    ) &&
    list(plan.terraces, 12, ([p, h]) => trace(p, 3) && range(h, 0.1, 24)) &&
    list(plan.shelves, 3, ([p, floor, thickness, deck]) => {
      if (!trace(p, 3) || !range(floor, 0.1, 55) || !range(thickness, 0.1, 30)) return false;
      if (deck === undefined) return true;
      if (
        !Array.isArray(deck?.pieces) ||
        !Array.isArray(deck?.paths) ||
        deck.pieces.length > 24 ||
        deck.paths.length > 12
      )
        return false;
      return (
        validSitePlan({ colors: c, pieces: deck.pieces, paths: deck.paths }) &&
        deck.pieces.every(([k]) => k === 'tower' || k === 'keep') &&
        deck.paths.every(([k]) => k === 'wall')
      );
    }) &&
    list(plan.water, 20, (p) => trace(p, 3)) &&
    list(plan.islands, 32, ([p, h]) => trace(p, 3) && range(h, 0.1, 32)) &&
    list(
      plan.pieces,
      180,
      ([kind, x, z, w, d, h, r = 0, tint]) =>
        designs.includes(kind) &&
        point(x, z) &&
        range(w, 0.1, 100) &&
        range(d, 0.1, 90) &&
        range(h, 0.01, 75) &&
        range(r, -360, 360) &&
        (tint === undefined || color(tint)),
    ) &&
    list(plan.paths, 72, ([kind, p, w, h, tint]) => {
      if (
        !lines.includes(kind) ||
        !trace(p, 2) ||
        !range(w, 0.1, 25) ||
        !range(h, 0, 40) ||
        (tint !== undefined && !color(tint)) ||
        (['bridge', 'arch', 'tower-bridge', 'gallery', 'rope', 'pier'].includes(kind) && p.length !== 2)
      )
        return false;
      for (let i = 1; i < p.length; i++) {
        const length = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
        if (length < 0.01 || (runs += Math.ceil(length)) > 2400) return false;
      }
      return true;
    }) &&
    list(
      plan.groups,
      40,
      ([kind, p, n, h, tint]) =>
        ['house', 'rowhouse', 'tree', 'pine'].includes(kind) &&
        trace(p, 3) &&
        Number.isSafeInteger(n) &&
        range(n, 1, 260) &&
        (scatter += n) <= 500 &&
        range(h, 0.1, 35) &&
        (tint === undefined || color(tint)),
    )
  );
}
