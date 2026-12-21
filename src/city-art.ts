import * as THREE from 'three';
import type { Point, Terrain } from './atlas-types.ts';
import { citySites } from '../malazan/city-sites.ts';
import { sitePlan } from './site-plan.ts';
import { buildLetheras, buildCentralLetheras } from './letheras-art.ts';

type Vertex = readonly [x: number, y: number, z: number];
type Elevation = (x: number, z: number) => number;
type Rect = { x: number; z: number; width: number; depth: number };
type Roof = 'gable' | 'hip' | 'flat' | 'tower';
type Batch = { vertices: number[]; colors: number[] };
type Projection = (point: Point) => Point;

const replacementFootprints: Readonly<Record<string, readonly Point[]>> = {
  'malaz-city': [[81, 20]],
  pale: [[83, 26], [81, 29], [81, 44]],
  unta: [[22, 24], [40, 21], [91, 22]],
  genabaris: [[32, 39], [38, 48], [75, 26], [79, 47]],
};

export function hasIllustratedFootprint(id: string, terrain: Terrain) {
  return terrain.tone === 'building' && Boolean(replacementFootprints[id]?.some(([x, z]) =>
    x === terrain.shape[0]?.[0] && z === terrain.shape[0]?.[1]));
}

const palettes = [
  { walls: ['c8aa82', 'e0c5a0', 'b5a084'], roofs: ['96604f', 'ac7862', '586560', 'b49b70'], stone: 'a59b7e' },
  { walls: ['b4b29a', 'c9bd9e', 'd4be97'], roofs: ['486463', '61786a', '877455', '865c4d'], stone: 'a9a78d' },
  { walls: ['ceb192', 'ba9a77', 'd2bb93'], roofs: ['9c6b4a', 'a57f53', '79594e', '5f7067'], stone: 'baa387' },
  { walls: ['b2ab98', 'd6bc97', 'a69785'], roofs: ['63716c', '8a7d66', '895d50', '415e60'], stone: 'a19b87' },
];
const portRoofs = { walls: ['c7b496', 'd6c39e', 'ae987e'], roofs: ['536767', '466263', '72695a', '7a564c'], stone: 'a49a83' };
const harbourStreets = { walls: ['cdb793', 'c1ad94', 'dbbf96'], roofs: ['a3654d', '81736b', '65807a', '906254'], stone: 'a59b82' };

function randomFor(id: string) {
  let seed = 2166136261;
  for (const letter of id) seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619);
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}

function inside([x, z]: Point, ring: readonly Point[]) {
  let result = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) result = !result;
  }
  return result;
}

const cross = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const linear = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const local: Projection = (point) => point;

function overlaps(rect: readonly Point[], ring: readonly Point[]) {
  if (rect.some((point) => inside(point, ring)) || ring.some((point) => inside(point, rect))) return true;
  for (let i = 0; i < rect.length; i++) {
    const a = rect[i];
    const b = rect[(i + 1) % rect.length];
    for (let j = 0; j < ring.length; j++) {
      const c = ring[j];
      const d = ring[(j + 1) % ring.length];
      if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return true;
    }
  }
  return false;
}

function face(batch: Batch, color: THREE.Color, ...points: readonly Vertex[]) {
  for (let i = 1; i < points.length - 1; i++) {
    for (const vertex of [points[0], points[i], points[i + 1]]) {
      batch.vertices.push(...vertex);
      batch.colors.push(color.r, color.g, color.b);
    }
  }
}

function box(batch: Batch, lower: readonly Vertex[], upper: readonly Vertex[], tint: THREE.Color) {
  for (let i = 0; i < lower.length; i++) {
    const j = (i + 1) % lower.length;
    face(batch, tint.clone().multiplyScalar(i % 2 ? .92 : 1), lower[i], upper[i], upper[j], lower[j]);
  }
  face(batch, tint, ...[...upper].reverse());
}

function corners({ x, z, width, depth }: Rect, expand = 0): Point[] {
  const halfWidth = width / 2 + expand;
  const halfDepth = depth / 2 + expand;
  return [[x - halfWidth, z - halfDepth], [x + halfWidth, z - halfDepth],
    [x + halfWidth, z + halfDepth], [x - halfWidth, z + halfDepth]];
}

function strip(a: Point, b: Point, thickness: number): Point[] {
  const tangent = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = (b[1] - a[1]) * thickness / (2 * tangent);
  const nz = (a[0] - b[0]) * thickness / (2 * tangent);
  return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
}

function mesh(batch: Batch, name: string, shadow: boolean) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(batch.colors, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .89 });
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.castShadow = shadow;
  object.receiveShadow = true;
  return object;
}

export function buildCityArt(id: string, height: Elevation, reserved: readonly Terrain[], closePlan = false): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Illustrative city';
  const random = randomFor(id);
  const palette = palettes[Math.floor(random() * palettes.length)];
  const style = random();
  const orientation = (random() - .5) * .64;
  const phase = random() * Math.PI * 2;
  const scale = .94 + random() * .15;
  const stone = new THREE.Color('#' + palette.stone);
  const shadow = new THREE.Color(0x464743);
  const leaves = new THREE.Color(0x557055);
  const masonry = new THREE.Color(id === 'pale' ? 0xc1b89e : 0xc0b59c);
  const ashlar = new THREE.Color(0xd4c9af);
  const buildings: Batch = { vertices: [], colors: [] };
  const paving: Batch = { vertices: [], colors: [] };
  const quay: Batch = { vertices: [], colors: [] };
  const craft: Batch = { vertices: [], colors: [] };
  const dryLand = reserved.some(({ tone }) => tone === 'water') ? reserved.filter(({ tone }) => tone === 'land') : [];
  const portSite = id === 'genabaris' ? dryLand[0]?.shape : undefined;
  // The permanent streets and supply yards use a schematic layout. Keep them
  // stable while the separate chapter road overlay comes and goes.
  const exclusions = reserved.filter(({ tone, height }) => (tone === 'building' && height) || (tone === 'road' && !portSite) || tone === 'river');
  const paleFootprint = id === 'pale' ? reserved.find((terrain) => terrain.shape[0][0] === 83 && hasIllustratedFootprint(id, terrain))?.shape : undefined;
  const dense = id === 'malaz-city';
  const site = citySites[id];
  const northBank = ['capustan','saltoan','kurzan','ubaryd'].includes(id);
  const plan = site && !reserved.length && !northBank ? sitePlan(site,height,style,phase) : undefined;
  const blockWidth = dense ? 8.25 : 11;
  const blockDepth = dense ? 7.4 : 8.9;

  const cos = Math.cos(orientation);
  const sin = Math.sin(orientation);
  const toSite = ([u, v]: Point): Point => {
    if (plan) return plan.warp([u,v]);
    const x = u + (1.44 + style * 1.8) * Math.sin(v / 9 + phase) + .51 * Math.sin(u / 8 + v / 5);
    const z = v + (1.12 + (1 - style) * 1.9) * Math.sin(u / 12 - phase);
    const centerZ = dense ? 48 : northBank ? 32 : 45;
    return [(dense ? 43 : 60) + scale * (x * cos - z * sin), centerZ + scale * (x * sin + z * cos)];
  };
  const vertex = (at: Point, y: number): Vertex => [at[0], y, at[1]];
  const ground = (at: Point) => height(...at);

  function available(rect: Rect, margin = .37, project = toSite, interior?: readonly Point[], authored = false) {
    const footprint = corners(rect, margin).map(project);
    const probes = [...footprint, project([rect.x, rect.z])];
    // The campaign plate pins the city to the north bank. A dry footprint
    // south of the meander is on the wrong side even if no wall touches water.
    if (northBank) {
      for (const [x, z] of probes) {
        for (let north = z; north >= 4; north -= .8) if (height(x, north) <= 0) return false;
      }
    }
    if (dryLand.length && probes.some((point) => !dryLand.some((land) => inside(point, land.shape)))) return false;
    if (interior && footprint.some((point) => !inside(point, interior))) return false;
    if (exclusions.some((item) => (!authored || !hasIllustratedFootprint(id, item)) && overlaps(footprint, item.shape))) return false;
    const levels = probes.map(ground);
    return Math.min(...levels) > .10 && Math.max(...levels) - Math.min(...levels) < Math.hypot(rect.width, rect.depth) * .24 + .22;
  }

  function pavement(rect: Rect, tint: THREE.Color, lift: number, project: Projection) {
    const polygon = corners(rect).map(project);
    const verts = polygon.map((point) => vertex(point, ground(point) + lift));
    const middle = project([rect.x, rect.z]);
    const center = vertex(middle, ground(middle) + lift);
    for (let i = 0; i < verts.length; i++) face(paving, tint, verts[(i + 1) % 4], verts[i], center);
  }

  function pavedArea(rect: Rect, tint: THREE.Color, lift = .084, project = toSite, interior?: readonly Point[]) {
    if (!available(rect, .12, project, interior, Boolean(interior))) return;
    const pigment = randomFor(id + ':paving:' + rect.x + ',' + rect.z);
    const columns = Math.ceil(rect.width / 1.35);
    const rows = Math.ceil(rect.depth / 1.35);
    const width = rect.width / columns;
    const depth = rect.depth / rows;
    for (let z = 0; z < rows; z++) {
      for (let x = 0; x < columns; x++) {
        const color = tint.clone().multiplyScalar(.94 + .10 * pigment());
        pavement({ x: rect.x + (x + .5 - columns / 2) * width,
          z: rect.z + (z + .5 - rows / 2) * depth, width, depth }, color, lift, project);
      }
    }
  }

  function lanes() {
    const lane = stone.clone().multiplyScalar(.91);
    const plaza = stone.clone().multiplyScalar(1.15);
    const streets = (dense ? [-3, -2, -1, 0, 1, 2, 3] : [-2, -1, 0, 1, 2]).map((value) => value * blockWidth);
    const alleys = (dense ? [-2.5, -1.5, -.5, .5, 1.5, 2.5] : [-1.5, -.5, .5, 1.5]).map((value) => value * blockDepth);
    for (let z = dense ? -22 : -17; z <= (dense ? 22 : 17); z += 1.38) {
      for (const x of streets) {
        if (Math.hypot(x / 31, z / 24) > 1.08) continue;
        pavedArea({ x, z, width: x === 0 ? 1.84 : 1.03, depth: 1.38 }, lane, .045);
      }
    }
    for (let x = -30; x <= 30; x += 1.38) {
      for (const z of alleys) {
        if (Math.hypot(x / 31, z / 21) > 1.08) continue;
        pavedArea({ x, z, width: 1.38, depth: Math.abs(z) < 5 ? 1.38 : .95 }, lane, .061);
      }
    }
    for (const x of [0, style < .5 ? blockWidth : -blockWidth]) {
      pavedArea({ x, z: x === 0 ? 0 : blockDepth, width: x === 0 ? 6.7 : 4.1, depth: x === 0 ? 6.4 : 4.2 }, plaza);
      if (x === 0) {
        plantedCourt(-2.4, -2.17);
        plantedCourt(2.4, 2.17);
      }
    }
  }

  function plantedCourt(x: number, z: number) {
    const rect = { x, z, width: 1.21, depth: 1.21 };
    if (!available(rect, .12)) return;
    const pavingEdge = corners(rect).map(toSite);
    const center = toSite([x, z]);
    const base = ground(center) + .23;
    box(buildings, pavingEdge.map((point) => vertex(point, ground(point))),
      pavingEdge.map((point) => vertex(point, base)), stone.clone().multiplyScalar(.86));
    const trunk = corners({ x, z, width: .18, depth: .18 }).map(toSite);
    box(buildings, trunk.map((point) => vertex(point, base)),
      trunk.map((point) => vertex(point, base + .84)), shadow);
    const canopy = corners({ x: x - .14, z, width: 1.36, depth: 1.33 }).map(toSite);
    const crown = vertex(toSite([x - .20, z + .16]), base + 1.67);
    const skirt = canopy.map((point) => vertex(point, base + .92));
    for (let i = 0; i < 4; i++) {
      const tint = leaves.clone().multiplyScalar(.82 + i * .11);
      face(buildings, tint, skirt[i], crown, skirt[(i + 1) % 4]);
    }
  }

  function opening(a: Point, b: Point, low: number, high: number, center: number, width: number) {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const side = Math.hypot(dx, dz);
    const at = (along: number, y: number): Vertex => [a[0] + dx * along + dz * .018 / side,
      y, a[1] + dz * along - dx * .018 / side];
    const start = center - width / 2;
    const end = center + width / 2;
    face(buildings, shadow, at(start, low), at(start, high), at(end, high), at(end, low));
  }

  function house(rect: Rect, roof: Roof, project = toSite, interior?: readonly Point[], wallHeight?: number, paints = palette) {
    if (!available(rect, .37, project, interior, Boolean(interior))) return;
    const variation = randomFor(id + ':house:' + rect.x + ',' + rect.z);
    const site = corners(rect).map(project);
    const levels = site.map(ground);
    const base = Math.max(...levels);
    const central = 1 - Math.min(1, Math.hypot(rect.x / 33, rect.z / 23));
    const top = base + (wallHeight ?? (roof === 'tower' ? 2.65 + variation() * 1.35 : .91 + central * .46 + variation() * .55));
    const wall = new THREE.Color('#' + paints.walls[Math.floor(variation() * paints.walls.length)]);
    const cap = new THREE.Color('#' + paints.roofs[Math.floor(variation() * paints.roofs.length)]);
    wall.multiplyScalar(.93 + variation() * .12);
    box(buildings, site.map((point, i) => vertex(point, levels[i] - .39)), site.map((point) => vertex(point, top)), wall);
    const facing = rect.z < 0 ? 2 : 0;
    const next = (facing + 1) % 4;
    const doorBase = (levels[facing] + levels[next]) / 2;
    opening(site[facing], site[next], doorBase + .06, Math.min(top - .19, doorBase + .69), .50, .19);
    for (const offset of [.23, .76]) {
      opening(site[facing], site[next], top - .47, top - .20, offset, .13);
    }
    if (roof === 'tower') {
      for (let i = 0; i < 4; i++) opening(site[i], site[(i + 1) % 4], top - 1.09, top - .51, .5, .19);
    }

    const eaves = corners(rect, .12).map(project);
    const [a, b, c, d] = eaves.map((point) => vertex(point, top + .024));
    const muted = cap.clone().multiplyScalar(.80);
    const dark = cap.clone().multiplyScalar(.61);
    if (roof === 'flat') {
      face(buildings, cap, a, d, c, b);
      const rim: Vertex[] = eaves.map((point) => vertex(point, top + .15));
      const inset = corners({ ...rect, width: rect.width - .24, depth: rect.depth - .24 }).map(project);
      const trim = inset.map((point) => vertex(point, top + .15));
      for (let i = 0; i < 4; i++) {
        const next = (i + 1) % 4;
        face(buildings, wall.clone().multiplyScalar(.82), rim[i], trim[i], trim[next], rim[next]);
      }
    } else if (roof === 'tower') {
      const peak = vertex(project([rect.x, rect.z]), top + 1.08 + variation() * .59);
      face(buildings, cap, a, peak, b);
      face(buildings, muted, b, peak, c);
      face(buildings, dark, c, peak, d);
      face(buildings, muted, d, peak, a);
    } else {
      const ridgeX = (rect.width / 2 + .12) * (roof === 'hip' ? .55 : 1);
      const ridgeY = top + Math.min(1.28, .34 + rect.depth * .27);
      const left = vertex(project([rect.x - ridgeX, rect.z]), ridgeY);
      const right = vertex(project([rect.x + ridgeX, rect.z]), ridgeY);
      face(buildings, cap, a, left, right, b);
      face(buildings, muted, left, d, c, right);
      face(buildings, roof === 'hip' ? dark : wall, a, d, left);
      face(buildings, roof === 'hip' ? muted : wall, b, right, c);
      if (variation() > .73) {
        const chimneySite = corners({ x: rect.x - rect.width * .19, z: rect.z, width: .27, depth: .27 }).map(project);
        box(buildings, chimneySite.map((point) => vertex(point, ridgeY - .22)),
          chimneySite.map((point) => vertex(point, ridgeY + .33)), wall.clone().multiplyScalar(.83));
      }
    }
  }

  function levelStone(shape: readonly Point[], low: number, high: number, tint: THREE.Color) {
    box(buildings, shape.map((point) => vertex(point, low)), shape.map((point) => vertex(point, high)), tint);
  }

  function masonryStrip(a: Point, b: Point, width: number, high: number) {
    const shape = strip(a, b, width);
    const levels = shape.map(ground);
    box(buildings, shape.map((point, i) => vertex(point, levels[i] - .45)),
      shape.map((point, i) => vertex(point, levels[i] + high)), masonry);
    const trim = strip(a, b, width + .20);
    box(buildings, trim.map((point) => vertex(point, ground(point) + high - .21)),
      trim.map((point) => vertex(point, ground(point) + high)), ashlar);
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let at = .37; at + .48 < length; at += 1.19) {
      const merlon = strip(linear(a, b, at / length), linear(a, b, (at + .48) / length), width * .91);
      box(buildings, merlon.map((point) => vertex(point, ground(point) + high - .06)),
        merlon.map((point) => vertex(point, ground(point) + high + .46)), ashlar);
    }
  }

  function stoneTower([x, z]: Point, width: number, depth: number, heightOfTower: number) {
    const shape = corners({ x, z, width, depth });
    const levels = shape.map(ground);
    const top = Math.max(...levels) + heightOfTower;
    box(buildings, shape.map((point, i) => vertex(point, levels[i] - .51)), shape.map((point) => vertex(point, top)), masonry);
    const cornice = corners({ x, z, width: width + .23, depth: depth + .23 });
    levelStone(cornice, top - .23, top + .06, ashlar);
    const crown = new THREE.Color(0x766f64);
    levelStone(corners({ x, z, width: width * .85, depth: depth * .85 }), top + .055, top + .105, crown);
    for (let i = 0; i < 4; i++) {
      const a = shape[i];
      const b = shape[(i + 1) % 4];
      const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (const along of [.12, .50, .88]) {
        const [mx, mz] = linear(a, b, along);
        levelStone(corners({ x: mx, z: mz, width: .43, depth: .43 }), top, top + .57, ashlar);
      }
      opening(a, b, top - 1.61, top - .91, .5, .24 / span);
      if (heightOfTower > 3.5) opening(a, b, top - 2.64, top - 2.06, .5, .22 / span);
    }
  }

  function stoneCircuit(ring: readonly Point[], heightOfWall: number, gate = false) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      if (!gate || a[0] !== 83 || b[0] !== 83) {
        masonryStrip(a, b, .91, heightOfWall);
        continue;
      }
      // The existing entrance span stays open at the west wall.
      const south: Point = [83, 44];
      const north: Point = [83, 40];
      masonryStrip(a, south, .91, heightOfWall);
      masonryStrip(north, b, .91, heightOfWall);
      const sill = Math.max(ground(north), ground(south));
      levelStone(strip(south, north, 1.32), sill + 1.52, sill + 2.18, masonry);
      levelStone(strip(south, north, 1.47), sill + 2.15, sill + 2.34, ashlar);
      stoneTower(south, 2.12, 2.22, 2.75);
      stoneTower(north, 2.12, 2.22, 2.75);
    }
  }

  function keep(footprint: readonly Point[]) {
    stoneCircuit(footprint, 1.91);
    for (const corner of [[83.4, 21.9], [86.2, 17.2], [93.7, 17.4], [90.3, 23.3]] as const) {
      stoneTower(corner, 1.61, 1.74, 3.82);
    }
    stoneTower([88.7, 20.2], 3.96, 2.72, 5.13);
    const entry = corners({ x: 85.2, z: 20.6, width: 1.65, depth: 2.8 });
    const top = Math.max(...entry.map(ground)) + .89;
    box(buildings, entry.map((point) => vertex(point, ground(point) - .30)), entry.map((point) => vertex(point, top)), masonry);
  }

  function walledTown(footprint: readonly Point[]) {
    stoneCircuit(footprint, 2.11, true);
    for (const [index, point] of footprint.entries()) {
      if (index % 2 === 0) stoneTower(point, 1.66, 1.66, 3.08);
    }
    const lane = stone.clone().multiplyScalar(1.06);
    for (let z = 27; z < 57; z += 1.28) {
      pavedArea({ x: 98, z, width: 1.64, depth: 1.28 }, lane, .052, local, footprint);
    }
    for (let x = 84; x < 111; x += 1.28) {
      pavedArea({ x, z: 42, width: 1.28, depth: 1.7 }, lane, .067, local, footprint);
    }
    pavedArea({ x: 98, z: 42, width: 5.5, depth: 4.7 }, lane.clone().multiplyScalar(1.08), .087, local, footprint);
    for (let z = 25.8; z < 58; z += 3.7) {
      for (let x = 85.2; x < 111; x += 2.81) {
        if (Math.abs(z - 42) < 2.04 || Math.abs(x - 98) < 1.93) continue;
        const variation = randomFor(id + ':lane:' + x + ',' + z);
        const top = variation() > .81 ? 'tower' : variation() > .47 ? 'hip' : 'gable';
        house({ x: x + (variation() - .5) * .58, z: z + (variation() - .5) * .72,
          width: 1.64 + variation() * .57, depth: 1.64 + variation() * .59 }, top, local, footprint);
      }
    }
  }

  function palace(footprint: readonly Point[], start: Point) {
    if (start[0] === 40) {
      stoneTower([43.35, 25.2], 3.25, 3.26, 3.3);
      house({ x: 45.72, z: 26.70, width: 1.38, depth: 2.02 }, 'hip', local, footprint, 1.72);
      return;
    }
    const inner = start[0] === 22 ? { x: 29.15, z: 28.8, width: 9.1, depth: 6.6 } : { x: 98.8, z: 28.6, width: 13.0, depth: 8.6 };
    const { x, z, width, depth } = inner;
    const outline = corners(inner);
    const court = stone.clone().multiplyScalar(1.16);
    pavedArea({ x, z, width: width - .9, depth: depth - .9 }, court, .081, local, footprint);
    for (const i of [0, 1, 3]) masonryStrip(outline[i], outline[(i + 1) % 4], .59, 1.12);
    house({ x, z: z - depth * .18, width: width * .50, depth: depth * .38 }, 'hip', local, footprint, 2.28);
    for (const wing of [-1, 1]) {
      const tx = x + wing * width * .36;
      house({ x: tx, z: z + depth * .16, width: width * .18, depth: depth * .47 }, 'gable', local, footprint, 1.63);
      stoneTower([tx, z - depth * .34], 1.20, 1.27, 2.31);
    }
  }

  function port(fabric: readonly Point[]) {
    const timber = new THREE.Color(0xad8864);
    const piles = new THREE.Color(0x665343);
    const hardstand = new THREE.Color(0xb8a78a);
    const cobble = new THREE.Color(0xb1a18a);
    const dockstone = new THREE.Color(0xa5947b);
    const wharfEdge = (z: number) => {
      // The chart shows water on the west. Sample the actual rendered coast
      // as well as the source polygon, so the quay follows the visible bank.
      for (let x = 38; x < 78; x += .25) {
        if (inside([x, z], fabric) && height(x, z) > .07 && height(x + .85, z) > .10) return x;
      }
      return 61;
    };
    const wharfLevel = (z: number) => Math.max(.24, height(wharfEdge(z) + 1.45, z) + .085);
    const deckBox = (batch: Batch, shape: readonly Point[], low: number, top: number, color: THREE.Color) =>
      box(batch, shape.map((point) => vertex(point, low)), shape.map((point) => vertex(point, top)), color);

    for (let z = 24; z < 69; z += .95) {
      const top = z + .95;
      const x = wharfEdge(z);
      const next = wharfEdge(top);
      const shape: Point[] = [[x - .85, z], [x + 2.78, z], [next + 2.78, top], [next - .85, top]];
      box(quay, shape.map((point) => vertex(point, Math.min(-.32, ground(point) - .10))),
        shape.map((point) => vertex(point, wharfLevel(point[1]))), dockstone.clone().multiplyScalar(.96 + .08 * Math.sin(z * 1.79) ** 2));
    }

    for (const [west, z] of [[32.35, 40.50], [38.20, 49.15], [39.70, 29.15]] as const) {
      const bank = wharfEdge(z);
      const landward = bank + 1.72;
      const top = wharfLevel(z) + .055;
      const width = z === 40.50 ? 3.05 : 2.80;
      if (landward <= west + 2) continue;
      deckBox(quay, strip([west,z], [landward,z], width), top - .24, top - .042, piles);
      const plankCount = Math.ceil((landward - west) / .58);
      for (let i = 0; i < plankCount; i++) {
        const a = west + (landward - west) * i / plankCount;
        const b = west + (landward - west) * (i + 1) / plankCount;
        const plank = strip([a,z], [b,z], width);
        const color = timber.clone().multiplyScalar(.85 + .24 * Math.sin(i * 1.79 + z) ** 2);
        face(quay, color, ...plank.toReversed().map((point) => vertex(point, top)));
      }
      for (let x = west + .14; x < landward; x += 2.55) {
        for (const side of [-1, 1]) {
          const base = z + side * (width / 2 - .15);
          const post = corners({ x, z: base, width: .32, depth: .30 });
          deckBox(quay, post, Math.min(-.68, height(x, base) - .23), top + .32, piles);
          deckBox(quay, corners({ x, z: base, width: .38, depth: .36 }), top + .26, top + .37, timber);
        }
      }
      const end = strip([west + .03,z - width * .63], [west + .03,z + width * .63], 1.15);
      deckBox(quay, end, top - .36, top + .012, timber);
    }

    function street(path: readonly Point[], width: number, lift: number) {
      for (let j = 1; j < path.length; j++) {
        const a = path[j - 1];
        const b = path[j];
        const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .8);
        for (let i = 0; i < steps; i++) {
          const tile = strip(linear(a, b, i / steps), linear(a, b, (i + 1) / steps), width);
          if (tile.some((point) => ground(point) < .09 || !inside(point, fabric))) continue;
          const shade = cobble.clone().multiplyScalar(.94 + .10 * Math.sin(j + i * .87) ** 2);
          face(paving, shade, ...tile.toReversed().map((point) => vertex(point, ground(point) + lift)));
        }
      }
    }

    const portLane = ([x, z]: Point): Point => [x + 1.48 * Math.sin(z * .151) + .045 * (z - 44),
      z + 1.09 * Math.sin(x * .122 + .2) + .061 * (x - 82)];
    const shoreRoad = Array.from({ length: 45 }, (_, index): Point => [wharfEdge(index + 24) + 2.46, index + 24]);
    street(shoreRoad, 1.65, .11);
    const streets = [24.5, 32.8, 42.3, 51.2, 59.7, 67.9];
    const lanes = [57.5, 68.1, 78.7, 89.4, 100.0, 111.0];
    for (const [index, z] of streets.entries()) {
      const west = wharfEdge(z) + 2.45;
      street([[west, z], ...lanes.filter((x) => x > west + 1).map((x) => portLane([x,z]))], index === 2 ? 2.25 : 1.22, .081);
    }
    for (const x of lanes) street(streets.map((z) => portLane([x,z])), x === 89.4 ? 1.83 : 1.09, .058);
    pavedArea({ x: 64.4, z: 44.4, width: 7.1, depth: 7.4 }, hardstand, .115, local, fabric);
    pavedArea({ x: 93.4, z: 49.4, width: 6.3, depth: 5.6 }, hardstand, .107, local, fabric);

    for (const z of [26.4, 33.8, 37.0, 53.7, 58.1, 64.5]) {
      const x = wharfEdge(z) + 7.25;
      house({ x, z, width: 5.8, depth: 2.75 }, 'gable', local, fabric, 1.75, portRoofs);
      house({ x: x + 6.40, z: z - .25, width: 5.05, depth: 2.55 }, 'hip', local, fabric, 1.56, portRoofs);
    }

    for (let row = 0; row < streets.length - 1; row++) {
      for (let col = 0; col < lanes.length - 1; col++) {
        const wx = lanes[col];
        const sz = streets[row];
        for (let lot = 0; lot < 3; lot++) {
          for (const side of [0, 1]) {
            const seed = randomFor(id + ':port:' + row + ',' + col + ',' + lot + ',' + side);
            const x = wx + 2.1 + lot * 3.16 + (seed() - .5) * .30;
            const z = sz + 2.02 + side * 3.83 + (seed() - .5) * .34;
            if (x < wharfEdge(z) + 16.6 || (x >= 90.4 && x <= 96.8 && z > 46.2 && z < 52.4)) continue;
            const roof = seed();
            house({ x, z, width: 2.3 + seed() * .52, depth: 1.64 + seed() * .66 },
              roof > .96 ? 'tower' : roof > .71 ? 'hip' : roof > .14 ? 'gable' : 'flat', portLane, fabric,
              roof > .96 ? 3.13 : 1.12 + seed() * .82, x > 80 ? harbourStreets : portRoofs);
          }
        }
      }
    }

    // Short outer lanes continue to the houses behind the shore stores. Their
    // staggered edges frame the denser blocks without enclosing the port.
    for (const [x, z, angle, length] of [[54.8,22.3,.12,18], [54.2,68.1,.47,18], [82.0,68.6,.17,13]]) {
      const align = ([u,v]: Point): Point => [x + u * Math.cos(angle) - v * Math.sin(angle),
        z + u * Math.sin(angle) + v * Math.cos(angle)];
      const end = align([length,0]);
      street([align([0,0]), align([length * .60,0]), end], 1.08, .066);
      const edge = z < 40 ? -1 : 1;
      for (let i = 0; i < Math.floor(length / 2.77); i++) {
        const seed = randomFor(id + ':edge:' + x + ',' + i);
        house({ x: 1.5 + i * 2.78, z: edge * (1.83 + seed() * .31), width: 1.92 + seed() * .36, depth: 1.78 + seed() * .53 },
          i % 3 === 1 ? 'hip' : 'gable', align, fabric, .95 + seed() * .44, harbourStreets);
      }
    }

    for (let i = 0; i < 17; i++) {
      const seed = randomFor('port-yard-' + i);
      const z = 41.70 + seed() * 5.4;
      const x = wharfEdge(z) + 3.62 + seed() * 8.22;
      const size = .30 + seed() * .59;
      if (height(x, z) < .13 || i % 6 === 0) continue;
      const footprint = corners({ x, z, width: size, depth: size * .88 });
      const y = ground([x,z]) + .12;
      const color = i % 3 ? timber : hardstand;
      levelStone(footprint, y - .12, y + size * .60, color);
      if (i % 4 === 0) levelStone(corners({ x: x + .04, z, width: size * .63, depth: size * .73 }), y + size * .61, y + size * 1.04, color);
    }

    function boat(x: number, z: number, length: number, beam: number, heading: number, rigged: boolean) {
      const place = ([along, athwart]: Point): Point => [x + along * Math.cos(heading) - athwart * Math.sin(heading),
        z + along * Math.sin(heading) + athwart * Math.cos(heading)];
      const stations = [[-.50,-.03],[-.28,-.43],[.17,-.50],[.41,-.34],[.5,0],[.41,.34],[.17,.50],[-.28,.43]] as const;
      const ring = stations.map(([a,b]) => place([a * length, b * beam]));
      if (ring.some((point) => ground(point) > -.17 || inside(point, fabric))) return;
      const rail = .42 + length * .031;
      const keel = stations.map(([a,b]) => place([a * length * .83, b * beam * .65]));
      const hull = new THREE.Color(rigged ? 0x755446 : 0x7b5b46);
      box(craft, keel.map((point) => vertex(point,-.16)), ring.map((point) => vertex(point,rail)), hull);
      const inner = stations.map(([a,b]) => place([a * length * .87, b * beam * .78]));
      face(craft, timber, ...inner.toReversed().map((point) => vertex(point, rail + .02)));
      for (const offset of (rigged ? [-.19, .20] : [0])) {
        const mast = corners({ x: offset * length, z: 0, width: .14, depth: .15 }).map(place);
        if (rigged) deckBox(craft, mast, rail, rail + length * .52, piles);
        const bench = corners({ x: offset * length, z: 0, width: .37, depth: beam * .60 }).map(place);
        deckBox(craft, bench, rail + .014, rail + .17, piles);
      }
      if (rigged) {
        const cabin = corners({ x: length * .25, z: 0, width: length * .19, depth: beam * .57 }).map(place);
        deckBox(craft, cabin, rail, rail + .54, timber);
      }
    }
    boat(40.2, 36.4, 9.6, 3.3, -.065, true);
    boat(44.9, 53.3, 10.4, 3.25, -.14, true);
    boat(35.3, 43.9, 4.65, 1.55, .25, false);
    boat(36.4, 26.05, 5.1, 1.7, -.62, false);

    // Small clusters break up the outer edge of the illustrative street grid.
    // These carry no destination, route or narrative label.
    const planting: Batch = { vertices: [], colors: [] };
    const green = randomFor('harbour-gardens');
    for (const [cx,cz,size] of [[59,14,9],[80,17,7],[96,14,13],[118,32,9],[121,55,14],
      [107,76,15],[80,78,7],[56,82,5],[39,88,8],[131,88,19],[132,11,17]]) {
      for (let n=0;n<size*2;n++) {
        const x = cx + (green()-.5)*size*1.8, z = cz + (green()-.5)*size;
        const root = height(x,z);
        if (root < .22 || (x < 114 && z > 20 && z < 73) || (x < 76 && z > 67 && z < 78)) continue;
        const r = .48 + green()*.59, tall = r * (2.18 + green() * 1.05);
        const tint = new THREE.Color(green() < .34 ? 0x77924e : 0x3f7456).multiplyScalar(.77 + green()*.52);
        const ring = Array.from({length:6}, (_,i):Vertex => {
          const a = Math.PI * i/3;
          return [x+Math.cos(a)*r,root+tall*(.19+green()*.07),z+Math.sin(a)*r];
        });
        const top:Vertex = [x+.14,root+tall,z+.07];
        for (let i=0;i<6;i++) {
          const next = ring[(i+1)%6];
          face(planting, tint, ring[i], top, next);
          face(planting, tint, next, [x,root-.15,z], ring[i]);
        }
      }
    }
    group.add(mesh(planting, 'Harbour gardens', true));
  }

  function neighborhoods() {
    lanes();
    const rowCount = dense ? 3 : 2;
    const columnCount = dense ? 4 : 3;
    for (let row = -rowCount; row <= rowCount; row++) {
      for (let column = -columnCount; column < columnCount; column++) {
        const x = (column + .5) * blockWidth;
        const z = row * blockDepth;
        if (Math.hypot(x / 32, z / 24) > 1.10) continue;
        const courtyard = random() < (site === 'inland' ? .58 : .32);
        if (courtyard) {
          pavedArea({ x, z, width: 2.9, depth: 2.15 }, stone.clone().multiplyScalar(1.04));
          if (random() < .69) plantedCourt(x + .82, z - .24);
        }
        for (const side of [-1, 1]) {
          for (let parcel = -1; parcel <= 1; parcel++) {
            const tx = x + parcel * (dense ? 2.36 : 3.07) + (random() - .5) * .39;
            const tz = z + side * (courtyard ? 2.48 : 1.99) + (random() - .5) * .32;
            if (Math.hypot(tx / 34, tz / 23) > 1.07 || random() < .065) continue;
            if (Math.abs(tx) < 4.35 && Math.abs(tz) < 4.45) continue;
            if (Math.abs(tx - (style < .5 ? blockWidth : -blockWidth)) < 2.95 && Math.abs(tz - blockDepth) < 3.1) continue;
            const kind = random();
            const flat = site === 'inland' ? .55 : site === 'coast' || site === 'island' ? .10 : .23 + style * .31;
            const roof = kind > .962 ? 'tower' : kind < flat ? 'flat' : kind > .79 ? 'hip' : 'gable';
            const width = dense ? 1.56 + random() * .55 : 1.87 + random() * .82;
            house({ x: tx, z: tz, width, depth: 1.48 + random() * .95 }, roof);
          }
        }
      }
    }
  }

  function shoreLandings() {
    if (plan?.shore === undefined || site === 'river' || plan.shore > 25) return;
    const project = plan.project;
    const timber = new THREE.Color(0x9c805b);
    for (const x of [-13, 0, 14]) {
      let edge = 12;
      while (edge > -28 && ground(project(x,edge)) > .03) edge -= .34;
      if (edge <= -28 || edge > 4) continue;
      const end = edge - (x === 0 ? 6.2 : 4.2);
      const width = x === 0 ? 1.76 : 1.29;
      const start = edge + 1.25;
      if (ground(project(x,start)) <= .11 || ground(project(x,start)) > .97) continue;
      const path = (d:number) => [project(x-width/2,d),project(x+width/2,d)];
      if ([end, (end+edge)/2,edge-.45].some(d => path(d).some(pt => ground(pt) >= .03))) continue;
      const corners = [...path(end), ...path(start).reverse()];
      const deck = Math.max(.33, ground(project(x,start))+.055);
      box(quay,corners.map(p => vertex(p,-.31)),corners.map(p => vertex(p,deck)),timber);
      for (const z of [end+.16, edge-1.4, start-.34]) {
        for (const p of path(z)) {
          const post = [0,1,2,3].map(i => [p[0]+(i===0||i===3?-.13:.13),p[1]+(i<2?-.13:.13)] as Point);
          box(quay,post.map(s => vertex(s,-.15)),post.map(s => vertex(s,deck+.31)),shadow);
        }
      }
    }
  }

  function harbourDistrict() {
    // The printed city sheet gives both channels and the intervening strip.
    // Span lengths fit the exaggerated bank widths of the local drawing.
    const stonework:Batch={vertices:[],colors:[]};
    function slab(shape:Point[],lo:number,hi:number,tint:THREE.Color) {
      box(stonework,shape.map(p=>vertex(p,lo)),shape.map(p=>vertex(p,hi)),tint);
    }
    const bridge=(x:number,z0:number,z1:number)=>{
      const base=Math.max(.42,height(x,z0),height(x,z1))+.13;
      const deck=(t:number)=>base+.61*Math.sin(t*Math.PI);
      for(let i=0;i<12;i++){
        const z=z0+(z1-z0)*(i+.5)/12;
        const length=(z1-z0)/12+.025;
        const y=deck((i+.5)/12);
        slab(corners({x,z,width:1.52,depth:length}),y-.35,y,ashlar);
        for(const dx of [-.7,.7]) slab(corners({x:x+dx,z,width:.17,depth:length}),y-.23,y+.23,masonry);
        if(i===3 || i===8) slab(corners({x,z,width:1.72,depth:.46}),-1.8,y-.28,masonry);
      }
    };
    bridge(60,50.75,57.45);
    bridge(75.9,35.65,42.6);
    bridge(77.1,50.3,57.8);
    const plank=new THREE.Color('#a17b51');
    for(const z of [42,44.2,46.4,48.6]){
      const reach=z===46.4 ? 8.3 : 5.35;
      slab(corners({x:81+reach*.5,z,width:reach,depth:1.12}),.22,.48,plank);
      for(let i=0;i<reach;i+=1.34) for(const side of [-1,1]) {
        slab(corners({x:81.65+i,z:z+side*.44,width:.16,depth:.16}),-1.7,.76,shadow);
      }
    }
    const promenade=corners({x:80.62,z:45.4,width:2.14,depth:9.35});
    slab(promenade,-.47,.49,masonry);
    for(let i=0;i<17;i++) {
      const x=62+(i%6)*.88,z=49.5+Math.floor(i/6)*.8-.24*(i%6);
      const y=height(x,z);
      if (y<=.055) continue;
      const crown=.4+.1*Math.cos(i);
      slab(corners({x,z,width:.16,depth:.16}),y-.18,y+.54,plank);
      const ring=corners({x,z,width:crown*1.9,depth:crown*1.9});
      const top=vertex([x,z],y+1.1+crown*.47);
      for(let j=0;j<4;j++) face(stonework,leaves,vertex(ring[j],y+.46),top,vertex(ring[(j+1)%4],y+.46));
    }
    const ridge=[15,27,39,51,63,75,83].map(x=>[x,73.42-.00165*(x-41)**2] as Point);
    for(let i=1;i<ridge.length;i++){
      const part=strip(ridge[i-1],ridge[i],.82);
      const floor=part.map(p=>vertex(p,ground(p)-.42));
      box(stonework,floor,part.map(p=>vertex(p,ground(p)+1.23)),masonry);
    }
    group.add(mesh(stonework,'River crossings, central quays and southern wall',true));
  }
  if (paleFootprint) walledTown(paleFootprint);
  else if (portSite) port(portSite);
  else {
    const riverCity = id === 'letheras' && (closePlan ? buildCentralLetheras : buildLetheras)(height,
      (lot, roof, project, wallHeight, paints) => house(lot, roof, project, undefined, wallHeight, paints));
    if (riverCity) group.add(riverCity);
    else {
      neighborhoods();
      shoreLandings();
      if (dense && closePlan) harbourDistrict();
    }
  }
  for (const terrain of reserved.filter((item) => hasIllustratedFootprint(id, item))) {
    if (id === 'malaz-city') keep(terrain.shape);
    if (id === 'unta') palace(terrain.shape, terrain.shape[0]);
  }

  if (paving.vertices.length) group.add(mesh(paving, portSite ? 'Port streets' : 'Lanes and courts', false));
  if (buildings.vertices.length) group.add(mesh(buildings, 'Walls and rooflines', true));
  if (quay.vertices.length) group.add(mesh(quay, 'Harbour quays', true));
  if (craft.vertices.length) group.add(mesh(craft, 'Moored craft', true));
  return group;
}
