import { buildVegetation,type PlantInstance } from '../../../engine/renderer/vegetation.ts';
import { architectureSurface as surface, shadeArchitecture } from '../../../assets/architecture/micro-surfaces.ts';
import * as planOfCapustan from '../capustan-plan.ts';
import { signedDistance } from '../../../engine/terrain/geometry.ts';
import { waterLineDistance } from '../../../engine/terrain/water.ts';
import * as THREE from 'three';
import type { Point, Terrain } from '../../../engine/series/atlas-types.ts';
import { rampartWay, spans, walks } from '../malaz-streets.ts';
import { citySites } from '../city-sites.ts';
import { sitePlan } from '../../../engine/terrain/site-plan.ts';
import { buildGateTown } from './gate-towns.ts';
import { buildSevenPort } from './seven-ports.ts';
import { buildKharkanas } from './kharkanas-art.ts';
import { buildLiHeng } from './li-heng-art.ts';
import { buildCoral } from './coral-art.ts';
import { buildLetheras, buildCentralLetheras } from './letheras-art.ts';

type Vertex = readonly [x: number, y: number, z: number];
type Elevation = (x: number, z: number) => number;
type Rect = { x: number; z: number; width: number; depth: number };
type Roof = 'gable' | 'hip' | 'flat' | 'tower';
type Batch = { vertices: number[]; colors: number[]; architecture?: number[] };
type Surface = typeof surface[keyof typeof surface];
type SurfaceSample = readonly [u: number, v: number, material: Surface, coverage: number];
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
const capustanPaints = { walls: ['e1c7a2', 'd3b089', 'ceb198', 'dfd2b2'], roofs: ['ac674b', '955446', '936658', '72786f', 'b87d57'], stone: 'b5a284' };
const malazTimber = { walls: ['d6bda4', 'bf9d7b', 'ddc59b','ad9987'], roofs: ['704638','465860','566568','8c5641','a46942'] };
const portRoofs = { walls: ['c7b496', 'd6c39e', 'ae987e'], roofs: ['536767', '466263', '72695a', '7a564c'], stone: 'a49a83' };
const harbourStreets = { walls: ['cdb793', 'c1ad94', 'dbbf96'], roofs: ['a3654d', '81736b', '65807a', '906254'], stone: 'a59b82' };

type HouseStyle = Pick<(typeof palettes)[number], 'walls' | 'roofs'> & {
  pitch?: number;
  wallScale?: number;
  parapet?: number;
};
type SettlementStyle = HouseStyle & { flatShare: number; hipShare: number };

// Use broad forms and colours that survive the regional view. The parcels,
// shore landings and water exclusions are independent of these choices.
const settlementStyles: Record<(typeof citySites)[string] | 'arid', SettlementStyle> = {
  ridge: { flatShare: .03, hipShare: .08, pitch: 1.53,
    walls: ['aea797', 'bab39f', 'c3baa8'], roofs: ['524f51', '595559', '6b6460'] },
  river: { flatShare: .07, hipShare: .78, pitch: .74,
    walls: ['c6aa89', 'd4bb9d', 'bfa48a'], roofs: ['a76a52', '996048', 'b07559'] },
  coast: { flatShare: .05, hipShare: .11, pitch: 1.07,
    walls: ['d8c4a3', 'bfaa91', 'cbbcaa'], roofs: ['45656b', '557174', '647578'] },
  island: { flatShare: .17, hipShare: .63, pitch: 1.03, wallScale: .90,
    walls: ['d2c4ad', 'd8cbb0', 'c2b69d'], roofs: ['626465', '706b68', '665c57'] },
  lake: { flatShare: .26, hipShare: .51, pitch: .88,
    walls: ['c9ba9b', 'd8c7aa', 'bfb195'], roofs: ['69725e', '746f55', '808064'] },
  inland: { flatShare: .32, hipShare: .22, pitch: .92,
    walls: ['bbaa94', 'c6b393', 'cdbda4'], roofs: ['8c6757', '84745d', '836e58'] },
  arid: { flatShare: .92, hipShare: .05, pitch: .58, wallScale: .82, parapet: .28,
    walls: ['d6ba96', 'ddc4a3', 'c6a985'], roofs: ['c4a17a', 'b99874', 'cbaa80'] },
};
const capitalApproach: Point[] = [[60,39],[57,34],[58,27],[64,23],[73,22],[84,26],[91,30]];
const capitalFountains: Point[] = [[32,41],[42,39],[75,24],[98,43]];
const citiesWithPlans = new Set(['capustan', 'darujhistan', 'genabaris', 'letheras', 'malaz-city', 'pale', 'unta']);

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

function polygon(batch: Batch, color: THREE.Color, vertices: readonly Vertex[], samples?: readonly SurfaceSample[]) {
  for (let i = 1; i < vertices.length - 1; i++) {
    for (const index of [0, i, i + 1]) {
      batch.vertices.push(...vertices[index]);
      batch.colors.push(color.r, color.g, color.b);
      batch.architecture?.push(...(samples?.[index] ?? [0, 0, surface.plain, 1]));
    }
  }
}

function face(batch: Batch, color: THREE.Color, ...vertices: readonly Vertex[]) {
  polygon(batch, color, vertices);
}

function panel(batch: Batch, color: THREE.Color, finish: Surface, vertices: readonly Vertex[], grain?: readonly [Vertex, Vertex]) {
  if (!batch.architecture) {
    polygon(batch, color, vertices);
    return;
  }
  const [a, b] = grain ?? [vertices[0], vertices[vertices.length - 1]];
  const dx = b[0] - a[0], dz = b[2] - a[2];
  const length = Math.hypot(dx, dz) || 1;
  const samples = vertices.map(([x, y, z]): SurfaceSample => {
    const u = ((x - a[0]) * dx + (z - a[2]) * dz) / length;
    const across = ((z - a[2]) * dx - (x - a[0]) * dz) / length;
    const v = finish === surface.tile ? Math.hypot(across, y - a[1])
      : finish === surface.timber ? across + y - a[1] : y - a[1];
    return [u, v, finish, 1];
  });
  polygon(batch, color, vertices, samples);
}

function box(batch: Batch, lower: readonly Vertex[], upper: readonly Vertex[], tint: THREE.Color, finish: Surface = surface.plain) {
  for (let i = 0; i < lower.length; i++) {
    const j = (i + 1) % lower.length;
    panel(batch, tint.clone().multiplyScalar(i % 2 ? .92 : 1), finish, [lower[i], upper[i], upper[j], lower[j]]);
  }
  const lid=[...upper].reverse();
  polygon(batch,tint,lid,lid.map(([x,,z])=>[x,z,finish,1]));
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

function mesh(batch: Batch, name: string, shadow: boolean, blend = false) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(batch.colors, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .89 });
  if (batch.architecture) {
    geometry.setAttribute('architecture', new THREE.Float32BufferAttribute(batch.architecture, 4));
    shadeArchitecture(material);
  }
  if (blend) {
    material.transparent = true;
    material.depthWrite = false;
  }
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.castShadow = shadow;
  object.receiveShadow = true;
  return object;
}

export function buildCityArt(id: string, height: Elevation, reserved: readonly Terrain[], closePlan = false, edition?:string): THREE.Group {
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
  const gardens:PlantInstance[]=[];
  const masonry = new THREE.Color(id === 'pale' ? 0xc1b89e : id === 'capustan' ? 0xb8a589 : 0xc0b59c);
  const ashlar = new THREE.Color(id === 'capustan' ? 0xd2c0a0 : 0xd4c9af);
  const dryLand = reserved.some(({ tone }) => tone === 'water') ? reserved.filter(({ tone }) => tone === 'land') : [];
  const portSite = id === 'genabaris' ? dryLand[0]?.shape : undefined;
  const illustrated = Boolean(portSite || closePlan);
  const newBatch = (): Batch => ({ vertices: [], colors: [], architecture: illustrated ? [] : undefined });
  const buildings = newBatch();
  const paving = newBatch();
  const quay = newBatch();
  const craft = newBatch();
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
    // At canal junctions a point of water can split a facade between
    // two dry corners. Check the actual wall and the overhang along it.
    if (id === 'letheras' && closePlan) {
      const rim = corners(rect,.13).map(project);
      for (const [i,p] of rim.entries()) {
        for (const t of [0,.25,.5,.75]) probes.push(linear(p,rim[(i+1)%4],t));
      }
    }
    // The campaign plate pins the city to the north bank. A dry footprint
    // south of the meander is on the wrong side even if no wall touches water.
    if (northBank) {
      for (const [x, z] of probes) {
        for (let north = z; north >= 4; north -= .8) if (height(x, north) <= 0) return false;
      }
    }
    // Preserve the open southern edge of the estate district even when the
    // current volume has no street overlay. Otherwise houses fill the walk.
    if (id==='unta' && closePlan && probes.some(([x,z])=>
      x>=28 && x<101 && z>Math.min(65, 86-.43*x) - (x>89 ? .9*(x-89) : 0))) return false;
    if (dense && closePlan && walks.some(path=>probes.some(p=>waterLineDistance(path,...p)<.81))) return false;
    if (dryLand.length && probes.some((point) => !dryLand.some((land) => inside(point, land.shape)))) return false;
    if (interior && footprint.some((point) => !inside(point, interior))) return false;
    if (exclusions.some((item) => (!authored || !hasIllustratedFootprint(id, item)) && overlaps(footprint, item.shape))) return false;
    const levels = probes.map(ground);
    return Math.min(...levels) > .10 && Math.max(...levels) - Math.min(...levels) < Math.hypot(rect.width, rect.depth) * .24 + .22;
  }

  function pavement(rect: Rect, tint: THREE.Color, lift: number, project: Projection) {
    const outline = corners(rect).map(project);
    const verts = outline.map((point) => vertex(point, ground(point) + lift));
    const middle = project([rect.x, rect.z]);
    const center = vertex(middle, ground(middle) + lift);
    for (let i = 0; i < verts.length; i++) {
      const triangle = [verts[(i + 1) % 4], verts[i], center];
      polygon(paving, tint, triangle, triangle.map(([x, , z]) => [x, z, surface.paving, 1]));
    }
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

  function groundedRoad(path: readonly Point[], width: number, lift: number, tint: THREE.Color,
    isDry: (point: Point) => boolean, fadeEnds: readonly [start: number, end: number]) {
    const centers: Point[] = [path[0]];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .56));
      for (let step = 1; step <= steps; step++) centers.push(linear(a, b, step / steps));
    }
    const stations = centers.map((center, i) => {
      const a = centers[Math.max(0, i - 1)], b = centers[Math.min(centers.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const half = width * (.46 + .044 * Math.sin(center[0] * .68 + center[1] * .38));
      const factor = half / (Math.hypot(dx, dz) || 1);
      const points: Point[] = [1, .61, -.61, -1].map((at) =>
        [center[0] + dz * factor * at, center[1] - dx * factor * at]);
      return { dry: points.every(isDry), points };
    });
    const runLength = stations.length - 1;
    const taper = (i: number) => {
      const from = fadeEnds[0] ? 1 - i / fadeEnds[0] : 0;
      const to = fadeEnds[1] ? 1 - (runLength - i) / fadeEnds[1] : 0;
      const end = 1 - Math.max(0, from, to);
      const bank = (i > 0 && !stations[i - 1].dry) || (i < runLength && !stations[i + 1].dry) ? .16 : 1;
      return end * bank;
    };
    for (let i = 1; i <= runLength; i++) {
      const a = stations[i - 1], b = stations[i];
      if (!a.dry || !b.dry) continue;
      const shade = tint.clone().multiplyScalar(.93 + Math.sin(i * .48) ** 2 * .13);
      const ca = taper(i - 1), cb = taper(i);
      const coverages = [[ca, cb, 0, 0], [ca, cb, cb, ca], [0, 0, cb, ca]];
      for (const [side, coverage] of coverages.entries()) {
        const points = [a.points[side + 1], b.points[side + 1], b.points[side], a.points[side]];
        polygon(paving, shade, points.map((point) => vertex(point, ground(point) + lift)),
          points.map(([x, z], index) => [x, z, surface.paving, coverage[index]]));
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
      pavingEdge.map((point) => vertex(point, base)), stone.clone().multiplyScalar(.86),surface.masonry);
    if(closePlan) {
      const angle=x*9.3+z*4.07;
      gardens.push({x:center[0],z:center[1],y:base,height:1.81+.44*Math.sin(angle),shade:.5+.46*Math.cos(angle),bearing:angle,form:x>6?1:0});
      return;
    }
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

  function opening(a: Point, b: Point, low: number, high: number, center: number, width: number, tint = shadow, projection = .018, target = buildings) {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const side = Math.hypot(dx, dz);
    const at = (along: number, y: number): Vertex => [a[0] + dx * along + dz * projection / side,
      y, a[1] + dz * along - dx * projection / side];
    const start = center - width / 2;
    const end = center + width / 2;
    face(target, tint, at(start, low), at(start, high), at(end, high), at(end, low));
  }

  function house(rect: Rect, roof: Roof, project = toSite, interior?: readonly Point[], wallHeight?: number,
    paints: HouseStyle = palette) {
    if (!available(rect, .37, project, interior, Boolean(interior))) return;
    const variation = randomFor(id + ':house:' + rect.x + ',' + rect.z);
    const site = corners(rect).map(project);
    const levels = site.map(ground);
    const base = Math.max(...levels);
    const central = 1 - Math.min(1, Math.hypot(rect.x / 33, rect.z / 23));
    const malaz = dense && closePlan;
    const lether = id === 'letheras' && closePlan;
    const waterfront = malaz || lether;
    const form = waterfront ? variation() : 0;
    // The islands use narrow warehouses with the gable to the street.
    // Leave the same lots clear around the bridges, even on the longer plots.
    if (malaz) {
      paints = malazTimber;
      if (roof === 'flat') roof = 'gable';
    }
    const top = base + (wallHeight ?? (roof === 'tower' ? 2.65 + variation() * 1.35
      : (.91 + central * .46 + variation() * .55) * (paints.wallScale ?? 1)))
      + (malaz && form < .44 && roof !== 'tower' ? .67 : 0);
    const wall = new THREE.Color('#' + paints.walls[Math.floor(variation() * paints.walls.length)]);
    const cap = new THREE.Color('#' + paints.roofs[Math.floor(variation() * paints.roofs.length)]);
    wall.multiplyScalar(.93 + variation() * .12);
    box(buildings, site.map((point, i) => vertex(point, levels[i] - .39)), site.map((point) => vertex(point, top)), wall, surface.plaster);
    let facing = rect.z < 0 ? 2 : 0;
    if (malaz) facing = rect.z > Math.round(rect.z / blockDepth) * blockDepth ? 2 : 0;
    if (lether) facing = project([rect.x,rect.z])[1] < 51 ? 2 : 0;
    if (illustrated && id === 'capustan') {
      const distances = site.map((point, index) => {
        const [x, z] = linear(point, site[(index + 1) % 4], .5);
        return Math.min(...planOfCapustan.roads.map((path) => waterLineDistance(path, x, z)));
      });
      facing = distances.indexOf(Math.min(...distances));
    }
    const next = (facing + 1) % 4;
    const doorBase = (levels[facing] + levels[next]) / 2;
    const doorTop = Math.min(top - .19, doorBase + (paints === portRoofs ? .91 : .69));
    if (illustrated) {
      const foot = corners(rect, .044).map(project);
      box(buildings, foot.map((point) => vertex(point, ground(point) - .22)),
        foot.map((point) => vertex(point, ground(point) + .18)), wall.clone().lerp(stone, .62).multiplyScalar(.73), surface.masonry);
      const threshold = wall.clone().lerp(ashlar, .42);
      opening(site[facing], site[next], doorBase + .06, doorTop + .053, .50, .24, threshold, .055);
      opening(site[facing], site[next], doorBase + .055, doorTop, .50, .19, shadow, .064);
      const shutters = new THREE.Color(id === 'capustan' ? 0x647064 : lether ? 0x37766d : malaz ? 0x724c36 : 0x576960);
      const beam = new THREE.Color(malaz ? 0x5f4131 : 0x915f3f);
      for (const side of [facing, (facing + 1) % 4, (facing + 2) % 4, (facing + 3) % 4]) {
        const a = site[side];
        const b = site[(side + 1) % 4];
        if (waterfront) {
          const high = top - base >= 1.55;
          const lintel = top - .24;
          const sill = Math.max(base + .25, lintel - .42);
          const band = malaz ? beam : threshold;
          opening(a,b,top-.17,top-.06,.5,1,band,.029);
          if (high) opening(a,b,top-.84,top-.735,.5,1,band,.043);
          if (malaz || (lether && high)) for (const post of [.054,.946]) {
            const y = ground(linear(a,b,post));
            opening(a,b,y+.11,top-.09,post,.069,band,.05);
          }
          const bays = side%2 ? [.50] : [.245,.755];
          for (const t of bays) {
            opening(a,b,sill,lintel,t,.246,shutters,.021);
            opening(a,b,sill,lintel,t,.126,shadow,.029);
            opening(a,b,sill-.061,sill,t,.272,threshold,.047);
            if (high) opening(a,b,base+.30,base+.62,t,.137,shadow,.027);
          }
          continue;
        }
        for (const offset of (side === facing || side%2===0 ? [.22, .77] : [.48])) {
          opening(a, b, top - .451, top - .217, offset, .168, shutters, .021);
          opening(a, b, top - .426, top - .222, offset, .067, shadow, .026);
          opening(a, b, top - .48, top - .423, offset, .19, threshold, .039);
        }
      }
      if (paints === portRoofs && rect.width > 4.) {
        const beam = new THREE.Color(0x715843);
        for (const side of [0, 2]) {
          const a = site[side];
          const b = site[(side + 1) % 4];
          opening(a, b, top - .14, top - .01, .5, .99, beam, .043);
          for (const offset of [.06, .36, .64, .94]) {
            opening(a, b, top - 1.42, top - .08, offset, .026, beam, .044);
          }
        }
      }
    } else {
      opening(site[facing], site[next], doorBase + .06, doorTop, .50, .19);
      for (const offset of [.23, .76]) opening(site[facing], site[next], top - .47, top - .20, offset, .13);
    }
    if (roof === 'tower') {
      for (let i = 0; i < 4; i++) opening(site[i], site[(i + 1) % 4], top - 1.09, top - .51, .5, .19);
    }

    const parapet = roof === 'flat' ? lether ? .23 : paints.parapet : undefined;
    const overhang = parapet ? 0 : waterfront ? .126 : illustrated ? Math.min(.19, rect.width * .105) : .12;
    const eaves = corners(rect, overhang).map(project);
    if (illustrated && roof !== 'flat') {
      const fascia = cap.clone().multiplyScalar(.62);
      box(buildings, eaves.map((point) => vertex(point, top - .066)), eaves.map((point) => vertex(point, top + .024)), fascia,surface.timber);
    }
    const [a, b, c, d] = eaves.map((point) => vertex(point, top + .024));
    const muted = cap.clone().multiplyScalar(.80);
    const dark = cap.clone().multiplyScalar(.61);
    if (roof === 'flat') {
      const flatTop = [a,d,c,b];
      polygon(buildings,cap,flatTop,flatTop.map(([x,,z])=>[x,z,surface.plaster,1]));
      const rimHeight = top + (parapet ?? .15);
      const rim: Vertex[] = eaves.map((point) => vertex(point, rimHeight));
      const inset = corners({ ...rect, width: rect.width - .24, depth: rect.depth - .24 }).map(project);
      const trim = inset.map((point) => vertex(point, rimHeight));
      const trimColor = wall.clone().multiplyScalar(.82);
      for (let i = 0; i < 4; i++) {
        const next = (i + 1) % 4;
        face(buildings, trimColor, rim[i], trim[i], trim[next], rim[next]);
        if (parapet) {
          face(buildings, wall, vertex(eaves[i], top), rim[i], rim[next], vertex(eaves[next], top));
          face(buildings, trimColor, vertex(inset[next], top + .024), trim[next], trim[i], vertex(inset[i], top + .024));
        }
      }
    } else if (roof === 'tower') {
      const peak = vertex(project([rect.x, rect.z]), top + 1.08 + variation() * .59);
      panel(buildings, cap, surface.tile, [a, peak, b]);
      panel(buildings, muted, surface.tile, [b, peak, c]);
      panel(buildings, dark, surface.tile, [c, peak, d]);
      panel(buildings, muted, surface.tile, [d, peak, a]);
    } else if (malaz && roof === 'gable' && form < .66) {
      // On the broadest frontage two parallel roofs meet at a valley.
      const bays = form < .24 && rect.width > 1.78 ? 2 : 1;
      const low = top + .024;
      const high = low + (rect.width + overhang*2) / bays * (.52 + form*.16);
      const beam = new THREE.Color(0x613f30);
      for (let i=0;i<bays;i++) {
        const north = (u:number) => linear(eaves[0],eaves[1],(i+u)/bays);
        const south = (u:number) => linear(eaves[3],eaves[2],(i+u)/bays);
        const peak = vertex(north(.5),high), far = vertex(south(.5),high);
        const left = vertex(north(0),low), right = vertex(north(1),low);
        const backLeft = vertex(south(0),low), backRight = vertex(south(1),low);
        panel(buildings,cap,surface.tile,[left,backLeft,far,peak],[left,backLeft]);
        panel(buildings,muted,surface.tile,[backRight,right,peak,far],[backRight,right]);
        for(const edge of [north,south]) {
          const u = edge === north ? 0 : 1, v = 1-u;
          const apex = vertex(edge(.5),high);
          panel(buildings,wall,surface.plaster,[vertex(edge(u),low),apex,vertex(edge(v),low)],[vertex(edge(u),low),vertex(edge(v),low)]);
          opening(edge(u),edge(v),low+.04,low+(high-low)*.49,.5,.17,shadow,.024);
          for(const t of [u,v]) {
            const end = vertex(edge(t),low);
            const [l,r] = t===u ? [end,apex] : [apex,end];
            const dx=r[0]-l[0], dz=r[2]-l[2], scale=.018/Math.hypot(dx,dz);
            const trim = (p:Vertex,dy:number):Vertex => [p[0]+dz*scale,p[1]+dy,p[2]-dx*scale];
            panel(buildings,beam,surface.timber,[trim(l,-.098),trim(l,.018),trim(r,.018),trim(r,-.098)]);
          }
        }
      }
    } else if (lether && (roof==='hip' || form<.25)) {
      // Shallow two-stage tile roofs over a timber clerestory. All tiers
      // follow the street angle and fit inside the original eave line.
      const tier = (width:number,depth:number) => corners({...rect,width:rect.width*width,depth:rect.depth*depth}).map(project);
      const slope = (foot:Point[], crown:Point[], bottom:number, high:number) => {
        for (const [i,p] of foot.entries()) {
          const j=(i+1)%4;
          panel(buildings,i%2 ? muted : cap,surface.tile,
            [vertex(p,bottom),vertex(crown[i],high),vertex(crown[j],high),vertex(foot[j],bottom)]);
        }
      };
      const transverse = form>.68 || form<.17;
      const ledge = transverse ? tier(.53,.76) : tier(.73,.54);
      const step = top + .31;
      slope(eaves,ledge,top+.024,step);
      const raised = form<.58;
      const crown = raised ? step+.33 : step;
      if (raised) {
        const timber = new THREE.Color(0x814f30);
        box(buildings,ledge.map(p=>vertex(p,step)),ledge.map(p=>vertex(p,crown)),timber,surface.timber);
        for(const i of [0,2]) for(const t of [.2,.5,.8])
          opening(ledge[i],ledge[i+1],step+.035,crown-.04,t,.21,shadow);
      }
      const crest = transverse ? tier(.09,.43) : tier(.48,.09);
      const upper = transverse ? tier(.71,.88) : tier(.86,.72);
      const peak = crown+.31+form*.23;
      slope(raised ? upper : ledge,crest,crown,peak);
      const ridge = crest.toReversed().map(p=>vertex(p,peak));
      polygon(buildings,cap.clone().lerp(ashlar,.33),ridge,ridge.map(([x,,z])=>[x,z,surface.masonry,1]));
    } else {
      const ridgeX = (rect.width / 2 + overhang) * (roof === 'hip' ? .55 : 1);
      const ridgeY = top + Math.min(1.28, .34 + rect.depth * .27) * (paints.pitch ?? 1);
      const left = vertex(project([rect.x - ridgeX, rect.z]), ridgeY);
      const right = vertex(project([rect.x + ridgeX, rect.z]), ridgeY);
      panel(buildings, cap, surface.tile, [a, left, right, b]);
      panel(buildings, muted, surface.tile, [left, d, c, right], [d, c]);
      panel(buildings, roof === 'hip' ? dark : wall, roof === 'hip' ? surface.tile : surface.plaster, [a, d, left], [a, d]);
      panel(buildings, roof === 'hip' ? muted : wall, roof === 'hip' ? surface.tile : surface.plaster, [b, right, c], [b, c]);
      if (illustrated) {
        const ridge = strip([left[0], left[2]], [right[0], right[2]], .12);
        const raised = [left[0], ridgeY + .073, left[2]] as const;
        const far = [right[0], ridgeY + .073, right[2]] as const;
        face(buildings, cap.clone().multiplyScalar(1.17), vertex(ridge[0], ridgeY - .006), raised, far, vertex(ridge[1], ridgeY - .006));
        face(buildings, cap.clone().multiplyScalar(.91), vertex(ridge[2], ridgeY - .006), far, raised, vertex(ridge[3], ridgeY - .006));
      }
      if (variation() > .73) {
        const chimneySite = corners({ x: rect.x - rect.width * .19, z: rect.z, width: .27, depth: .27 }).map(project);
        box(buildings, chimneySite.map((point) => vertex(point, ridgeY - .22)),
          chimneySite.map((point) => vertex(point, ridgeY + .33)), wall.clone().multiplyScalar(.83), surface.masonry);
        if (illustrated) {
          const capSite = corners({ x: rect.x - rect.width * .19, z: rect.z, width: .34, depth: .34 }).map(project);
          levelStone(capSite, ridgeY + .29, ridgeY + .39, wall.clone().multiplyScalar(.70));
          levelStone(chimneySite, ridgeY + .38, ridgeY + .399, shadow);
        }
      }
    }
  }

  function levelStone(shape: readonly Point[], low: number, high: number, tint: THREE.Color, finish: Surface = surface.masonry) {
    box(buildings, shape.map((point) => vertex(point, low)), shape.map((point) => vertex(point, high)), tint, finish);
  }

  function masonryStrip(a: Point, b: Point, width: number, high: number) {
    const shape = strip(a, b, width);
    const levels = shape.map(ground);
    box(buildings, shape.map((point, i) => vertex(point, levels[i] - .45)),
      shape.map((point, i) => vertex(point, levels[i] + high)), masonry, surface.masonry);
    if (illustrated) {
      const footing = strip(a, b, width + .16);
      if (footing.every((point) => ground(point) > .05)) {
        box(buildings, footing.map((point) => vertex(point, ground(point) - .28)),
          footing.map((point) => vertex(point, ground(point) + .26)), masonry.clone().multiplyScalar(.84), surface.masonry);
      }
    }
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
    box(buildings, shape.map((point, i) => vertex(point, levels[i] - .51)), shape.map((point) => vertex(point, top)), masonry,surface.masonry);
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
    const wallHeight = 1.46;
    const batteredStone = new THREE.Color(0x807461);
    const coping = new THREE.Color(0xc4b396);
    const slate = new THREE.Color(0x39464b);
    function curtain(a: Point, b: Point) {
      const foot = strip(a, b, 1.79), shoulder = strip(a, b, .97);
      box(buildings, foot.map(p => vertex(p, ground(p) - .46)),
        shoulder.map(p => vertex(p, ground(p) + .48)), batteredStone, surface.masonry);
      masonryStrip(a, b, .91, wallHeight);
    }
    for (const [index, a] of footprint.entries()) {
      const b = footprint[(index + 1) % footprint.length];
      if (index !== 4) {
        curtain(a, b);
        continue;
      }
      // The approach reaches the southern curtain. Leave daylight under its arch.
      const gateA = linear(a, b, .61), gateB = linear(a, b, .84);
      masonryStrip(a, gateA, .91, wallHeight);
      masonryStrip(gateB, b, .91, wallHeight);
      const sill = Math.max(ground(gateA), ground(gateB));
      const lintel = sill + 2.24;
      for (let i = 0; i < 10; i++) {
        const rise = (t: number) => sill + .87 + .64 * Math.sin(Math.PI * t) ** .7;
        const from = i / 10, to = (i + 1) / 10;
        const opening = strip(linear(gateA, gateB, from), linear(gateA, gateB, to), 1.02);
        const arch = opening.map((point, j) => vertex(point, rise(j === 0 || j === 3 ? from : to)));
        const edge = arch.map(([x, y, z]): Vertex => [x, y + .20, z]);
        const voussoir = coping.clone().multiplyScalar(.86 + (i % 3) * .07);
        panel(buildings, voussoir, surface.masonry, [arch[0], edge[0], edge[1], arch[1]]);
        panel(buildings, voussoir, surface.masonry, [arch[2], edge[2], edge[3], arch[3]]);
        panel(buildings, batteredStone, surface.masonry, arch, [arch[0], arch[1]]);
        box(buildings, edge, opening.map((point) => vertex(point, lintel)), masonry, surface.masonry);
      }
      levelStone(strip(gateA, gateB, 1.18), lintel - .09, lintel + .10, coping, surface.masonry);
      for (const post of [gateA, gateB]) {
        const [x, z] = post;
        const jamb = corners({ x, z, width: .33, depth: 1.24 });
        levelStone(jamb, sill - .42, sill + 1.06, coping, surface.masonry);
      }
      const gate = linear(gateA, gateB, .5);
      const parapet = strip(gateA, gateB, .96);
      levelStone(parapet, lintel + .04, lintel + .34, masonry);
      for (const t of [.14, .50, .86]) {
        const [x, z] = linear(gateA, gateB, t);
        levelStone(corners({ x, z, width: .26, depth: .43 }), lintel + .31, lintel + .65, coping);
      }
      const [x, z] = gate;
      // The foot of the arch remains open between the guard turrets.
      for (const side of [-1, 1]) stoneTower([x + side * 1.40, z - .25], 1.01, 1.46, 2.46 + (side + 1) * .15);
    }

    // From the bay, the tall landward watch rises behind a wide, dark hall.
    stoneTower([84.8, 19.55], 2.04, 2.18, 6.37);
    stoneTower([90.65, 22.9], 1.42, 1.54, 2.54);
    const [x, z] = [93.1, 18.6];
    const drum = (radius: number): Point[] => Array.from({ length: 16 }, (_, i) =>
      [x + radius * Math.cos(i * Math.PI / 8), z + radius * Math.sin(i * Math.PI / 8)]);
    const base = drum(1.48), shoulder = drum(1.20), cornice = drum(1.32);
    const top = Math.max(...base.map(ground)) + 3.49;
    const plinth = base.map((point) => vertex(point, ground(point) - .44));
    const shoulderLevel = shoulder.map((point) => vertex(point, top - 2.67));
    box(buildings, plinth, shoulderLevel, batteredStone, surface.masonry);
    box(buildings, shoulderLevel, shoulder.map((point) => vertex(point, top)), masonry, surface.masonry);
    levelStone(cornice, top - .23, top + .05, coping, surface.masonry);
    levelStone(drum(1.04), top + .045, top + .077, shadow);
    for (let i = 0; i < cornice.length; i += 2) {
      const next = (i + 1) % cornice.length;
      const merlon = strip(cornice[i], cornice[next], .24);
      levelStone(merlon, top, top + .44, coping, surface.masonry);
      opening(shoulder[i], shoulder[next], top - 1.44, top - .77, .49, .26);
    }

    const hall = { x: 88.85, z: 19.1, width: 5.45, depth: 2.83 };
    const masonryBase = Math.max(...corners(hall).map(ground));
    const footing = corners(hall, .20);
    const eaves = masonryBase + 2.67;
    box(buildings, footing.map((point) => vertex(point, ground(point) - .32)),
      footing.map((point) => vertex(point, masonryBase + .47)), batteredStone, surface.masonry);
    const hallWalls = corners(hall);
    levelStone(hallWalls, masonryBase + .41, eaves, masonry);
    levelStone(corners(hall, .10), eaves - .18, eaves + .07, coping);
    const [a, b, c, d] = corners(hall, .16).map(p => vertex(p, eaves + .055));
    const west: Vertex = [a[0], eaves + 1.44, hall.z];
    const east: Vertex = [b[0], west[1], hall.z];
    panel(buildings, slate, surface.tile, [a, west, east, b], [a, b]);
    panel(buildings, slate.clone().multiplyScalar(1.22), surface.tile, [west, d, c, east], [d, c]);
    panel(buildings, masonry, surface.masonry, [a, d, west], [a, d]);
    panel(buildings, masonry, surface.masonry, [b, east, c], [b, c]);
    levelStone(strip([west[0], hall.z], [east[0], hall.z], .12), west[1] - .04, west[1] + .08, slate);
    for (const t of [.18, .39, .61, .82]) {
      for (const side of [0, 2]) opening(hallWalls[side], hallWalls[side + 1], eaves - 1.3, eaves - .45, t, .052);
    }
    for (const offset of [-1.57, 0, 1.57]) {
      const buttress = corners({ x: hall.x + offset, z: hall.z + 1.42, width: .37, depth: .85 });
      const cap = corners({ x: hall.x + offset, z: hall.z + 1.43, width: .26, depth: .46 });
      box(buildings, buttress.map((point) => vertex(point, ground(point) - .21)),
        cap.map((point) => vertex(point, eaves - .38)), batteredStone, surface.masonry);
    }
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

  function capitalGardens() {
    // The chapter supplies the order of the landmarks, but no bearings.
    // Fit the promenade to the gap between the two existing estate groups.
    const floor = (x:number,z:number)=>ground([x,z])>.1;
    const approach = capitalApproach;
    groundedRoad(approach,2.03,.075,ashlar,p=>floor(...p),[1,1]);
    const civic=newBatch();
    function roof(x:number,z:number,r:number,tall:boolean,paint:number){
      const n=tall?8:16;
      const circle=(radius:number):Point[]=>Array.from({length:n},(_,i)=>{
        const angle=i*2*Math.PI/n;
        return [x+radius*Math.cos(angle),z+radius*Math.sin(angle)];
      });
      const foot=circle(r);
      if(foot.some(p=>!floor(...p)))return;
      const eave=Math.max(...foot.map(ground))+(tall?4.5:3.3);
      const drum=circle(r*.90);
      box(civic,foot.map(p=>vertex(p,ground(p)-.25)),foot.map(p=>vertex(p,eave-.97)),ashlar,surface.masonry);
      box(civic,drum.map(p=>vertex(p,eave-1)),drum.map(p=>vertex(p,eave)),new THREE.Color(0xe6cc98),surface.plaster);
      for(const y of [eave-.98,eave-.1])box(civic,foot.map(p=>vertex(p,y)),foot.map(p=>vertex(p,y+.17)),masonry,surface.masonry);
      for(let i=0;i<n;i+=tall?1:2) opening(drum[i],drum[(i+1)%n],eave-.81,eave-.23,.5,.31,shadow,.018,civic);
      const contour=tall?[[1,0],[.51,1.32],[.12,3.1]]:[[1,0],[.98,.36],[.84,.82],[.63,1.19],[.33,1.46],[.09,1.55]];
      const tint=new THREE.Color(paint);
      for(let j=1;j<contour.length;j++){
        const a=circle(contour[j-1][0]*r),b=circle(contour[j][0]*r);
        const y=eave+contour[j-1][1],cap=eave+contour[j][1];
        for(let i=0;i<n;i++){
          const k=(i+1)%n;
          panel(civic,tint.clone().multiplyScalar(i%2?.93:1.08),surface.tile,
            [vertex(a[i],y),vertex(b[i],cap),vertex(b[k],cap),vertex(a[k],y)]);
        }
      }
      const finial=circle(r*.096),peak=eave+contour.at(-1)![1];
      box(civic,finial.map(p=>vertex(p,peak-.08)),finial.map(p=>vertex(p,peak+.54)),new THREE.Color(0xd3a347));
    }
    // The later view adds the painted skyline beyond the walls, keeping
    // ordinary houses, courtyards and the road in their earlier positions.
    if(edition==='skyline'){
      roof(52,22,1.05,true,0x327276);
      roof(63,18,2.13,false,0x539b8e);
      roof(70,17,1.21,true,0xcd692b);
      roof(82,19,1.7,false,0x994731);
      roof(90,20,.91,true,0x267975);
    }
    for(const [x,z] of capitalFountains){
      if(!floor(x,z))continue;
      const y=height(x,z);
      const bowl=(r:number)=>Array.from({length:12},(_,j):Point=>[x+r*Math.cos(Math.PI*j/6),z+r*Math.sin(Math.PI*j/6)]);
      box(civic,bowl(1.24).map(p=>vertex(p,ground(p)-.22)),bowl(1.24).map(p=>vertex(p,y+.28)),ashlar,surface.masonry);
      face(civic,new THREE.Color(0x44959d),...bowl(1.04).reverse().map(p=>vertex(p,y+.31)));
      box(civic,bowl(.23).map(p=>vertex(p,y+.31)),bowl(.16).map(p=>vertex(p,y+1.04)),ashlar,surface.masonry);
      for(let j=0;j<12;j++){
        const angle=j*Math.PI/6,px=x+3.1*Math.cos(angle),pz=z+2.4*Math.sin(angle);
        if(!floor(px,pz)||waterLineDistance(approach,px,pz)<1.4) continue;
        gardens.push({x:px,y:height(px,pz),z:pz,height:1.64+.54*Math.cos(j*2.4),bearing:angle,form:j%4===1?0:1,shade:(j*.69)%1});
      }
    }
    group.add(mesh(civic,'Estate fountains and skyline',true));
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
    const deckBox = (batch: Batch, shape: readonly Point[], low: number, top: number, color: THREE.Color, finish: Surface = surface.timber) =>
      box(batch, shape.map((point) => vertex(point, low)), shape.map((point) => vertex(point, top)), color, finish);
    function brace(batch: Batch, a: Point, b: Point, low: number, high: number, width: number, tint: THREE.Color) {
      const beam = strip(a, b, width);
      const slope = [low, high, high, low];
      box(batch, beam.map((point, index) => vertex(point, slope[index] - width * .62)),
        beam.map((point, index) => vertex(point, slope[index] + width * .38)), tint, surface.timber);
    }

    for (let z = 24; z < 69; z += .95) {
      const top = z + .95;
      const x = wharfEdge(z);
      const next = wharfEdge(top);
      const shape: Point[] = [[x - .85, z], [x + 2.78, z], [next + 2.78, top], [next - .85, top]];
      box(quay, shape.map((point) => vertex(point, Math.min(-.32, ground(point) - .10))),
        shape.map((point) => vertex(point, wharfLevel(point[1]))), dockstone.clone().multiplyScalar(.96 + .08 * Math.sin(z * 1.79) ** 2), surface.masonry);
      const lip: Point[] = [[x - .98, z], [x - .30, z], [next - .30, top], [next - .98, top]];
      box(quay, lip.map((point) => vertex(point, wharfLevel(point[1]) - .12)),
        lip.map((point) => vertex(point, wharfLevel(point[1]) + .039)), dockstone.clone().multiplyScalar(1.14));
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
        const deck = plank.toReversed().map((point) => vertex(point, top));
        panel(quay, color, surface.timber, deck, [deck[0], deck[3]]);
      }
      for (let x = west + .14; x < landward; x += 2.55) {
        for (const side of [-1, 1]) {
          const base = z + side * (width / 2 - .15);
          const post = corners({ x, z: base, width: .32, depth: .30 });
          deckBox(quay, post, Math.min(-.68, height(x, base) - .23), top + .32, piles);
          deckBox(quay, corners({ x, z: base, width: .38, depth: .36 }), top + .26, top + .37, timber);
          if (x + 2.27 < landward) brace(quay, [x + .12, base], [x + 2.26, base], top - .84, top - .10, .15, piles);
        }
      }
      for (const side of [-1, 1]) {
        const edge = z + side * (width / 2 - .064);
        deckBox(quay, strip([west, edge], [landward, edge], .135), top - .26, top + .021, piles);
      }
      const end = strip([west + .03,z - width * .63], [west + .03,z + width * .63], 1.15);
      deckBox(quay, end, top - .36, top + .012, timber);
      for (const side of [-1, 1]) {
        const at = [west + .30, z + side * width * .45];
        deckBox(quay, corners({ x: at[0], z: at[1], width: .17, depth: .17 }), top + .012, top + .35, piles);
        deckBox(quay, corners({ x: at[0], z: at[1], width: .28, depth: .23 }), top + .28, top + .39, piles);
      }
    }

    function street(path: readonly Point[], width: number, lift: number) {
      groundedRoad(path, width + .22, lift, cobble, (point) => ground(point) > .09 && inside(point, fabric), [0, 3]);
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
      levelStone(footprint, y - .12, y + size * .60, color, surface.timber);
      const lid = corners({ x, z, width: size + .045, depth: size * .88 + .045 });
      levelStone(lid, y + size * .53, y + size * .62, piles);
      if (i % 4 === 0) levelStone(corners({ x: x + .04, z, width: size * .63, depth: size * .73 }), y + size * .59, y + size * 1.04, color, surface.timber);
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
      const inner = stations.map(([a,b]) => place([a * length * .91, b * beam * .86]));
      const floor = rail - .21;
      for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length;
        const [a, b, c, d] = [vertex(keel[i], -.16), vertex(keel[j], -.16), vertex(ring[j], rail), vertex(ring[i], rail)];
        const bandY = -.16 + (rail + .16) * .81;
        const port = vertex(linear(keel[i], ring[i], .81), bandY);
        const stern = vertex(linear(keel[j], ring[j], .81), bandY);
        panel(craft, hull, surface.timber, [a, port, stern, b]);
        panel(craft, piles, surface.timber, [port, d, c, stern]);
        face(craft, timber, d, vertex(inner[i], rail + .015), vertex(inner[j], rail + .015), c);
        face(craft, piles, vertex(inner[i], rail + .015), vertex(inner[i], floor), vertex(inner[j], floor), vertex(inner[j], rail + .015));
      }
      const deck = inner.toReversed().map((point) => vertex(point, floor));
      panel(craft, timber, surface.timber, deck, [vertex(place([0, 0]), floor), vertex(place([1, 0]), floor)]);
      for (const offset of (rigged ? [-.19, .20] : [0])) {
        const mast = corners({ x: offset * length, z: 0, width: .14, depth: .15 }).map(place);
        if (rigged) {
          const top = rail + length * (offset < 0 ? .50 : .42);
          deckBox(craft, mast, floor, top, piles);
          const yard = offset < 0 ? .29 : .22;
          const a = place([length * (offset - yard), -.11]);
          const b = place([length * (offset + yard), -.11]);
          brace(craft, a, b, top - .60, top - .46, .13, piles);
          brace(craft, linear(a, b, .13), linear(a, b, .85), top - .64, top - .58, .20, new THREE.Color(0xb9a083));
        }
        const bench = corners({ x: offset * length, z: 0, width: .37, depth: beam * .60 }).map(place);
        deckBox(craft, bench, floor + .014, rail + .07, piles);
      }
      if (rigged) {
        const cabin = corners({ x: length * .25, z: 0, width: length * .19, depth: beam * .57 }).map(place);
        deckBox(craft, cabin, floor, rail + .52, timber);
      }
    }
    boat(40.2, 36.4, 9.6, 3.3, -.065, true);
    boat(44.9, 53.3, 10.4, 3.25, -.14, true);
    boat(35.3, 43.9, 4.65, 1.55, .25, false);
    boat(36.4, 26.05, 5.1, 1.7, -.62, false);

    // Small clusters break up the outer edge of the illustrative street grid.
    // These carry no destination, route or narrative label.
    const planting: PlantInstance[] = [];
    const green = randomFor('harbour-gardens');
    for (const [cx,cz,size] of [[59,14,9],[80,17,7],[96,14,13],[118,32,9],[121,55,14],
      [107,76,15],[80,78,7],[56,82,5],[39,88,8],[131,88,19],[132,11,17]]) {
      for (let n=0;n<size*2;n++) {
        const x = cx + (green()-.5)*size*1.8, z = cz + (green()-.5)*size;
        const root = height(x,z);
        if (root < .22 || (x < 114 && z > 20 && z < 73) || (x < 76 && z > 67 && z < 78)) continue;
        const h=1.65+green()*2.25;
        if(Math.min(height(x-.39*h,z),height(x+.39*h,z),height(x,z+.39*h),height(x,z-.39*h))<.10) continue;
        planting.push({x,y:root,z,height:h,bearing:green()*Math.PI*2,
          form:root<.58 ? 2 : green()<.23 ? 1:0,shade:green()});
      }
    }
    const grove=buildVegetation(planting,[],height);
    grove.object.name='Harbour gardens';
    grove.update(16,0);
    group.add(grove.object);
  }

  function capustan() {
    const { circuit, gates, roads, insideTowers, drums, arch, cemeteries } = planOfCapustan;
    const pavingTint = new THREE.Color(0xc3a986);
    const brick = new THREE.Color(0x9e6449);
    const distance = (a: Point,b: Point) => Math.hypot(a[0]-b[0],a[1]-b[1]);
    const dry = (a:Point) => ground(a)>.05;
    const ring = (at:Point,r:number,n=16):Point[] => Array.from({length:n},(_,i)=>{
      const angle=i*Math.PI*2/n;
      return [at[0]+r*Math.cos(angle),at[1]+r*Math.sin(angle)];
    });
    // A thick rampart with round flanking bastions and four through passages.
    function drum(at:Point,r:number,h:number,bastion:boolean) {
      const base=ring(at,r);
      if(!base.every(dry))return;
      const top=Math.max(...base.map(ground))+h;
      const rim=ring(at,r+.045);
      const walls = bastion ? masonry : ashlar.clone().lerp(masonry, .38);
      box(buildings,base.map(pt=>vertex(pt,ground(pt)-.22)),base.map(pt=>vertex(pt,top)),walls,surface.masonry);
      if (illustrated) {
        const foot = ring(at, r + .065);
        if (foot.every(dry)) box(buildings, foot.map(pt => vertex(pt, ground(pt) - .15)),
          foot.map(pt => vertex(pt, ground(pt) + .28)), walls.clone().multiplyScalar(.81), surface.masonry);
        levelStone(ring(at,r+.06),top-.31,top-.22,walls.clone().multiplyScalar(.84));
      }
      levelStone(rim,top-.13,top+.04,ashlar);
      if(bastion){
        levelStone(ring(at,r*.8),top+.04,top+.07,shadow);
        for (let i=0;i<16;i+=2) levelStone(strip(rim[i],rim[i+1],.19),top,top+.29,ashlar);
      } else {
        const roof=ring(at,r+.12);
        const crown=vertex(at,top+r*.79);
        if (illustrated) levelStone(roof, top - .006, top + .058, brick.clone().multiplyScalar(.69));
        for(let i=0;i<16;i++) panel(buildings,i%2?brick:brick.clone().multiplyScalar(.94), surface.tile,
          [vertex(roof[i],top+.05),crown,vertex(roof[(i+1)%16],top+.05)]);
        if (illustrated) levelStone(ring(at,.12,6),crown[1]-.13,crown[1]+.11,ashlar);
      }
      for(let i=1;i<16;i+=2) opening(base[i],base[(i+1)%16],top-.72,top-.28,.5,.41);
    }
    function passage(at:Point,axis:Point,r:number) {
      const [a,b]=[-1,1].map(sign=>[at[0]+sign*axis[0]*r,at[1]+sign*axis[1]*r] as Point);
      if(!dry(a)||!dry(b))return;
      const y=Math.max(ground(a),ground(b));
      if (illustrated) {
        const normal: Point = [-axis[1], axis[0]];
        const atArch = (angle: number, depth: number, trim = 0): Vertex => {
          const span = Math.cos(angle) * (r + trim);
          return [at[0] + axis[0] * span + normal[0] * depth,
            y + 1.08 + Math.sin(angle) * (.60 + trim), at[1] + axis[1] * span + normal[1] * depth];
        };
        for (let i = 0; i < 10; i++) {
          const from = i * Math.PI / 10, to = (i + 1) * Math.PI / 10;
          for (const depth of [-.44, .44]) {
            const inner = [atArch(from, depth), atArch(to, depth)];
            const outer = [atArch(from, depth, .18), atArch(to, depth, .18)];
            const coping = outer.map(([x, , z]): Vertex => [x, y + 1.99, z]);
            const oriented = (points: Vertex[]) => depth > 0 ? points.toReversed() : points;
            face(buildings, ashlar.clone().multiplyScalar(.84 + (i % 3) * .07), ...oriented([...inner, ...outer.toReversed()]));
            panel(buildings, masonry, surface.masonry, oriented([...outer, ...coping.toReversed()]), [outer[0], outer[1]]);
          }
          face(buildings, masonry.clone().multiplyScalar(.74), atArch(from, .44), atArch(to, .44), atArch(to, -.44), atArch(from, -.44));
        }
      } else {
        levelStone(strip(a,b,.88),y+1.52,y+1.99,masonry);
      }
      levelStone(strip(a,b,.98),y+1.97,y+2.09,ashlar);
      for(const pt of [a,b]) drum(pt,r*.48,2.54,true);
    }
    for(let i=0;i<circuit.length;i++){
      const a=circuit[i],b=circuit[(i+1)%circuit.length],len=distance(a,b);
      const from=gates.some(g=>g===a)?1.5:0, end=len-(gates.some(g=>g===b)?1.5:0);
      for(let t=from;t+.01<end;t+=2.6){
        const x=linear(a,b,t/len),z=linear(a,b,Math.min(end,t+2.6)/len);
        if(strip(x,z,.72).every(dry))masonryStrip(x,z,.66,1.36);
      }
      if(!gates.some(g=>g===a) && len>3.3 && i%2===1)drum(a,.83,1.95,true);
    }
    gates.forEach((gate,i)=>passage(gate,i%2?[0,1]:[1,0],1.5));
    passage(arch,[.39,.92],1.01);
    for(const center of insideTowers)drum(center,.8,2.66,true);
    for(const [i,at] of drums.entries())drum(at,i<3?1.79:i===4?1.68:1.11,i<5?2.58:1.66,false);
    if (illustrated) {
      for (const [index, path] of roads.entries()) {
        const external = index < 5;
        const fade: readonly [number, number] = [index > 8 ? 4 : 0, external || index > 10 ? 8 : 0];
        groundedRoad(path, external ? 1.47 : 1.22, .077 + (index % 3) * .009, pavingTint, dry, fade);
      }
      const courts = [
        { point: [355, 129], width: 3.8, depth: 2.1 }, { point: [191, 274], width: 2.7, depth: 1.95 },
        { point: [518, 259], width: 2.9, depth: 1.8 }, { point: [331, 327], width: 3.22, depth: 2.37 },
      ] as const;
      for (const { point, width, depth } of courts) {
        const [x, z] = planOfCapustan.projectCapustan(point);
        pavedArea({ x, z, width, depth }, pavingTint.clone().lerp(ashlar, .31), .064, local, circuit);
      }
    } else {
      for (const path of roads) for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i], length = distance(a, b);
        for (let t = 0; t < length; t += .58) {
          const edge = strip(linear(a, b, t / length), linear(a, b, Math.min(1, (t + .61) / length)), .94);
          if (edge.every(dry)) face(paving, pavingTint, ...edge.reverse().map(pt => vertex(pt, ground(pt) + .087)));
        }
      }
    }
    const reservedLots=[...drums,...insideTowers,...cemeteries,arch,...gates];
    for(const pt of cemeteries){
      for(const x of [-.64,0,.64])for(const z of [-.5,.15,.8]){
        const lot=corners({x:pt[0]+x,z:pt[1]+z,width:.28,depth:.48});
        const high=Math.max(...lot.map(ground));
        if(lot.every(dry))levelStone(lot,high-.15,high+.19,ashlar);
      }
    }
    const green=planOfCapustan.projectCapustan([203,156]);
    const trees:PlantInstance[]=[];
    for(let i=0;i<12;i++){
      const at=linear(green,ring(green,2.21,12)[i],.37+.6*random());
      if(!dry(at))continue;
      trees.push({x:at[0],z:at[1],y:ground(at),height:1.22+random()*.81,shade:random(),form:i%4===0?1:0,bearing:i*2.41});
    }
    const garden=buildVegetation(trees,[],height,closePlan);
    garden.object.name='The Green';
    garden.update(closePlan?12:4,0);
    group.add(garden.object);
    const randomLot=randomFor('capustan lots');
    for(let row=0;row<18;row++)for(let col=0;col<23;col++) {
      const x=41+col*1.8+(randomLot()-.5)*.27;
      const z=8.9+row*1.86+(randomLot()-.5)*.22;
      const pt:Point=[x,z];
      if(signedDistance(circuit,x,z)<1.62 || distance(pt,green)<2.7
        || roads.some(path=>waterLineDistance(path,x,z)<1.45)
        || reservedLots.some((a,i)=>distance(pt,a)<(i<5?2.94:2.18))) continue;
      const parcel = randomFor(`capustan parcel ${row},${col}`);
      const lot = { x, z, width: 1.12 + randomLot() * .38, depth: 1.04 + randomLot() * .39 };
      const roof = randomLot() < .24 ? 'hip' : 'gable';
      const tall = .81 + randomLot() * .66;
      if (!illustrated) {
        house(lot, roof, local, circuit, tall, capustanPaints);
        continue;
      }
      const angle = (parcel() - .5) * .22 + (parcel() < .33 ? Math.PI * .5 : 0);
      const align: Projection = ([px,pz]) => [x + Math.cos(angle) * (px-x) - Math.sin(angle) * (pz-z),
        z + Math.sin(angle) * (px-x) + Math.cos(angle) * (pz-z)];
      house(lot, roof, align, circuit, tall, capustanPaints);
    }
  }

  function neighborhoods() {
    lanes();
    const styleKey = id === 'yghatan' || id === 'ugarat' ? 'arid' : site;
    const profile = styleKey && !citiesWithPlans.has(id) ? settlementStyles[styleKey] : undefined;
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
            // Reserve the same open parcels at every checkpoint to keep the seeded blocks stable.
            if (id === 'unta' && closePlan) {
              const [x,z]=toSite([tx,tz]);
              if (waterLineDistance(capitalApproach,x,z) < 2.95 ||
                capitalFountains.some(([cx,cz])=>Math.hypot(cx-x,cz-z) < 4.8)) continue;
            }
            if (Math.hypot(tx / 34, tz / 23) > 1.07 || random() < .065) continue;
            if (Math.abs(tx) < 4.35 && Math.abs(tz) < 4.45) continue;
            if (Math.abs(tx - (style < .5 ? blockWidth : -blockWidth)) < 2.95 && Math.abs(tz - blockDepth) < 3.1) continue;
            const kind = random();
            const flat = site === 'inland' ? .55 : site === 'coast' || site === 'island' ? .10 : .23 + style * .31;
            const roof = profile
              ? kind < profile.flatShare ? 'flat' : kind < profile.flatShare + profile.hipShare ? 'hip' : 'gable'
              : kind > .962 ? 'tower' : kind < flat ? 'flat' : kind > .79 ? 'hip' : 'gable';
            const width = dense ? 1.56 + random() * .55 : 1.87 + random() * .82;
            house({ x: tx, z: tz, width, depth: 1.48 + random() * .95 }, roof, toSite, undefined, undefined, profile);
          }
        }
      }
    }
  }

  // The regional coast establishes which side of Unta faces the water.
  // Keep the illustrative wharves anchored to the sampled bank across eras.
  function easternWharves() {
    const timber = new THREE.Color(0x987456);
    const landings: Point[] = [];
    for (const z of [44,50,56]) {
      let x=96;
      while (x<146 && height(x,z)>.02) x+=.28;
      if (x>=146 || x<102) continue;
      const end=x+(z===50?10:7), start=x-1.7;
      const width=z===50?2.4:1.7;
      if ([z-width/2,z+width/2].some(v=>height(start,v)<=.12 || height(x+2,v)>.03 || height(end,v)>.03)) continue;
      const y=Math.max(.45,height(start,z)+.14);
      const deck=corners({x:(end+start)/2,z,width:end-start,depth:width});
      box(quay,deck.map(p=>vertex(p,y-.32)),deck.map(p=>vertex(p,y)),timber,surface.timber);
      for (let i=0;i<4;i++) for(const side of [-1,1]) {
        const post=corners({x:start+.24+i*(end-start-.48)/3,z:z+side*(width/2-.09),width:.26,depth:.26});
        box(quay,post.map(p=>vertex(p,-1)),post.map(p=>vertex(p,y+.36)),shadow,surface.timber);
      }
      landings.push([start-2,z]);
      groundedRoad([[start-2,z],[start+.15,z]],width,.08,ashlar,p=>ground(p)>.03,[0,0]);
      if(start>113) for(const at of [start-7,start-12]) {
        house({x:at,z:z-2.1,width:4.25,depth:2.6},'gable',p=>p,undefined,1.7);
      }
    }
    if (landings.length>1) groundedRoad(landings,2.5,.09,ashlar,p=>ground(p)>.04,[0,0]);
    for (const [x,z] of landings) {
      groundedRoad([[90,z+2],[99,z],[x,z]],1.65,.075,stone,p=>ground(p)>.04,[4,0]);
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
      box(quay,corners.map(p => vertex(p,-.31)),corners.map(p => vertex(p,deck)),timber,surface.timber);
      for (const z of [end+.16, edge-1.4, start-.34]) {
        for (const p of path(z)) {
          const post = [0,1,2,3].map(i => [p[0]+(i===0||i===3?-.13:.13),p[1]+(i<2?-.13:.13)] as Point);
          box(quay,post.map(s => vertex(s,-.15)),post.map(s => vertex(s,deck+.31)),shadow,surface.timber);
        }
      }
    }
  }

  function harbourDistrict() {
    // The printed city sheet gives both channels and the intervening strip.
    // Span lengths fit the exaggerated bank widths of the local drawing.
    const stonework = newBatch();
    function slab(shape: readonly Point[], low: number, high: number, tint: THREE.Color, finish: Surface = surface.masonry) {
      box(stonework, shape.map((point) => vertex(point, low)), shape.map((point) => vertex(point, high)), tint, finish);
    }
    const weatheredStone = masonry.clone().multiplyScalar(.81);
    const capstone = ashlar.clone().multiplyScalar(.97);
    function bridge(x: number, z0: number, z1: number) {
      const length = z1 - z0;
      const north = Math.max(.42, height(x, z0)) + .13;
      const south = Math.max(.42, height(x, z1)) + .13;
      const deck = (z: number) => {
        const t = (z - z0) / length;
        return THREE.MathUtils.lerp(north, south, t) + .61 * Math.sin(t * Math.PI);
      };
      const width = 1.72;
      function bridgeCourse(from: number, to: number, across: number, thickness: number, low: (z: number) => number,
        high: (z: number) => number, tint: THREE.Color) {
        const shape = corners({ x: x + across, z: (from + to) / 2, width: thickness, depth: to - from });
        box(stonework, shape.map((point) => vertex(point, low(point[1]))),
          shape.map((point) => vertex(point, high(point[1]))), tint, surface.masonry);
      }
      const midpoint = (z0 + z1) / 2;
      for (const [start, end] of [[z0, midpoint], [midpoint, z1]]) {
        const arch = (z: number) => {
          const t = (z - start) / (end - start);
          const u = Math.min(1, Math.abs(t * 2 - 1) * 1.12);
          return -.19 + Math.sqrt(1 - u * u) * .86;
        };
        for (let i = 0; i < 12; i++) {
          const from = THREE.MathUtils.lerp(start, end, i / 12), to = THREE.MathUtils.lerp(start, end, (i + 1) / 12);
          bridgeCourse(from, to, 0, width - .08, arch, (z) => deck(z) - .05, weatheredStone);
          const soffit = corners({ x, z: (from + to) / 2, width: width - .08, depth: to - from })
            .map((point) => vertex(point, arch(point[1])));
          panel(stonework, weatheredStone.clone().multiplyScalar(.82), surface.masonry, soffit);
          for (const side of [-1, 1]) {
            bridgeCourse(from, to, side * .82, .13, (z) => arch(z) - .045, (z) => arch(z) + .13,
              capstone.clone().multiplyScalar(.86 + (i % 3) * .063));
            bridgeCourse(from, to, side * .78, .19, (z) => deck(z) - .12, (z) => deck(z) + .25, masonry);
            bridgeCourse(from, to, side * .78, .26, (z) => deck(z) + .24, (z) => deck(z) + .34, capstone);
          }
          const walking = corners({ x, z: (from + to) / 2, width: width - .29, depth: to - from }).reverse();
          polygon(stonework, capstone, walking.map((point) => vertex(point, deck(point[1]))),
            walking.map(([px, pz]) => [px, pz, surface.paving, 1]));
        }
      }
      const cutwater: Point[] = [[x - 1.21, midpoint], [x - .79, midpoint - .24], [x + .79, midpoint - .24],
        [x + 1.21, midpoint], [x + .79, midpoint + .24], [x - .79, midpoint + .24]];
      slab(cutwater, Math.min(-1.15, height(x, midpoint) - .32), .38, weatheredStone);
      const shoulder = cutwater.map((point) => linear([x, midpoint], point, .82));
      box(stonework, cutwater.map((point) => vertex(point, .38)),
        shoulder.map((point) => vertex(point, deck(midpoint) - .10)), masonry, surface.masonry);
      for (const [end, outward] of [[z0, -1], [z1, 1]] as const) {
        const landing = end + outward * 1.18;
        const outer = Math.max(.08, height(x, landing) + .07);
        const grade = (z: number) => THREE.MathUtils.lerp(deck(end), outer, (z - end) / (landing - end));
        bridgeCourse(Math.min(end, landing), Math.max(end, landing), 0, width - .29,
          (z) => Math.min(-.33, height(x, z) - .15), grade, capstone);
        for (const side of [-1, 1]) {
          const buttress = corners({ x: x + side * .78, z: end, width: .43, depth: .42 });
          slab(buttress, Math.min(-.54, height(x, end) - .2), deck(end) + .42, masonry);
        }
      }
    }
    for (const [x,start,end] of spans) bridge(x,start,end);
    for (const walk of walks) groundedRoad(walk,1.33,.095,capstone,p=>ground(p)>0,[0,0]);

    // Wide limestone treads bind the zigzag climb to the cliff. Their lower
    // edges sink into the grade, leaving risers only where the path steepens.
    for (let i = 3; i < rampartWay.length; i++) {
      const from = rampartWay[i - 1], to = rampartWay[i];
      const count = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / .49);
      for (let step = 0; step < count; step++) {
        const a = linear(from, to, step / count), b = linear(from, to, (step + 1) / count);
        const tread = strip(a, b, 1.27);
        const levels = tread.map(ground);
        const top = Math.max(...levels) + .14;
        const tint = capstone.clone().multiplyScalar(.87 + (step % 3) * .061);
        box(stonework, tread.map((p, j) => vertex(p, levels[j] - .14)),
          tread.map(p => vertex(p, top)), tint, surface.masonry);
      }
    }

    const timber = new THREE.Color(0xa17b51);
    const piles = new THREE.Color(0x624e3e);
    const wharfEdge = (z: number) => {
      for (let x = 84; x >= 78.5; x -= .15) {
        if (height(x, z) > .08) return x;
      }
      return 80.6;
    };
    const quayLevel = .49;
    for (let z = 40.7; z < 49.7; z += .75) {
      const next = z + .75;
      const east = wharfEdge(z) + .51, nextEast = wharfEdge(next) + .51;
      const edge: Point[] = [[east - 2.04, z], [east, z], [nextEast, next], [nextEast - 2.04, next]];
      slab(edge, -.47, quayLevel, weatheredStone);
      const lip: Point[] = [[east - .44, z], [east + .06, z], [nextEast + .06, next], [nextEast - .44, next]];
      slab(lip, quayLevel - .11, quayLevel + .06, capstone);
    }
    for (const z of [42, 44.2, 46.4, 48.6]) {
      const start = wharfEdge(z) - .39;
      const reach = z === 46.4 ? 8.3 : 5.35;
      const end = start + reach;
      const width = z === 46.4 ? 1.57 : 1.20;
      const deck = quayLevel + .02;
      slab(strip([start, z], [end, z], width), deck - .29, deck - .05, piles, surface.timber);
      const planks = Math.ceil(reach / .40);
      for (let i = 0; i < planks; i++) {
        const a = start + reach * i / planks, b = start + reach * (i + 1) / planks - .019;
        const board = strip([a, z], [b, z], width).reverse().map((point) => vertex(point, deck));
        const tint = timber.clone().multiplyScalar(.84 + Math.sin(i * 1.73 + z) ** 2 * .25);
        panel(stonework, tint, surface.timber, board, [board[0], board[3]]);
      }
      for (const side of [-1, 1]) {
        const edge = z + side * (width / 2 - .11);
        slab(strip([start, edge], [end, edge], .14), deck - .26, deck - .006, piles, surface.timber);
        for (let x = start + .65; x < end - .12; x += 1.70) {
          const post = corners({ x, z: edge, width: .23, depth: .23 });
          slab(post, Math.min(-1.15, height(x, edge) - .20), deck + .32, piles, surface.timber);
          slab(corners({ x, z: edge, width: .29, depth: .28 }), deck + .25, deck + .35, timber, surface.timber);
          if (x + 1.70 >= end - .12) continue;
          const brace = strip([x, edge], [x + 1.70, edge], .13);
          const rise = [deck - .92, deck - .24, deck - .24, deck - .92];
          box(stonework, brace.map((point, i) => vertex(point, rise[i] - .14)),
            brace.map((point, i) => vertex(point, rise[i])), piles, surface.timber);
        }
      }
    }
    for(let i=0;i<17;i++) {
      const x=62+(i%6)*.88,z=49.5+Math.floor(i/6)*.8-.24*(i%6);
      const y=height(x,z);
      if (y<=.055 || walks.some(path=>waterLineDistance(path,x,z)<.88)) continue;
      gardens.push({x,y,z,height:1.14+.45*(1+Math.cos(i)),shade:(i*.67)%1,bearing:i*2.37,form:i%4===0?1:0});
    }
    // Break the southern curtain on the axis of the river crossing.
    // The two gate drums share the same lintel, with a free passage below.
    const ridge=[15,27,39,51,58.15,61.85,74,83].map(x=>[x,73.42-.00165*(x-41)**2] as Point);
    for(const [i,[x,z]] of ridge.entries()){
      const gate=i===4||i===5;
      const r=gate?1.03:i%3===0?1.25:.87;
      const y=ground([x,z]),top=y+(gate?3.17:2.14+.31*Math.cos(i));
      const ring=(width:number)=>Array.from({length:12},(_,j):Point=>[
        x+Math.sin(j*Math.PI/6)*width,z+Math.cos(j*Math.PI/6)*width]);
      slab(ring(r),y-.74,top,weatheredStone);
      slab(ring(r*1.16),top-.22,top+.06,capstone);
      for(let k=0;k<8;k++){
        const t=k*Math.PI/4;
        slab(corners({x:x+r*Math.cos(t),z:z+r*Math.sin(t),width:.36,depth:.36}),top,top+.42,masonry);
      }
      if(gate){
        const eaves=ring(r*.95);
        const slate=new THREE.Color(0x424449);
        box(stonework,eaves.map(p=>vertex(p,top+.12)),ring(.26).map(p=>vertex(p,top+1.39)),slate,surface.tile);
      }
    }
    for(let i=1;i<ridge.length;i++){
      if(i===5){
        const level=Math.max(ground(ridge[4]),ground(ridge[5]));
        const opening=strip(ridge[4],ridge[5],1.27);
        slab(opening,level+1.74,level+2.33,masonry);
        panel(stonework,weatheredStone,surface.masonry,opening.map(p=>vertex(p,level+1.74)));
        slab(strip(ridge[4],ridge[5],1.54),level+2.32,level+2.49,capstone);
        continue;
      }
      const part=strip(ridge[i-1],ridge[i],.82);
      const floor=part.map(p=>vertex(p,ground(p)-.42));
      box(stonework,floor,part.map(p=>vertex(p,ground(p)+1.23)),masonry,surface.masonry);
      const coping = strip(ridge[i-1],ridge[i],1.04);
      box(stonework,coping.map(p=>vertex(p,ground(p)+1.12)),coping.map(p=>vertex(p,ground(p)+1.33)),capstone,surface.masonry);
      const count=Math.ceil((ridge[i][0]-ridge[i-1][0])/1.35);
      for(let j=1;j<count;j++){
        const a=linear(ridge[i-1],ridge[i],j/count);
        const y=ground(a);
        slab(corners({x:a[0],z:a[1]+.29,width:.61,depth:.43}),y+1.28,y+1.69,masonry);
      }
    }
    group.add(mesh(stonework,'River crossings, central quays and southern wall',true));
  }
  const placeHouse:Parameters<typeof buildLetheras>[1]=(lot,roof,project,wallHeight,paints)=>
    house(lot,roof,project,undefined,wallHeight,paints);
  if(closePlan && id==='kharkanas') group.add(buildKharkanas(height,placeHouse));
  else if(closePlan && (id==='hissar'||id==='ehrlitan')) group.add(buildSevenPort(id,height,placeHouse));
  else if(closePlan && (id==='aren'||id==='saltoan')) group.add(buildGateTown(id,height,placeHouse));
  else if(closePlan && id==='li-heng') group.add(buildLiHeng(height,placeHouse));
  else if(closePlan && id==='coral') group.add(buildCoral(height,placeHouse,edition==='later'));
  else if (id==='capustan') capustan();
  else if (paleFootprint) walledTown(paleFootprint);
  else if (portSite) port(portSite);
  else {
    const riverCity = id === 'letheras' && (closePlan ? buildCentralLetheras : buildLetheras)(height,placeHouse);
    if (riverCity) group.add(riverCity);
    else {
      neighborhoods();
      if (id==='unta' && closePlan) easternWharves();
      else shoreLandings();
      if (dense && closePlan) harbourDistrict();
    }
  }
  for (const terrain of reserved.filter((item) => hasIllustratedFootprint(id, item))) {
    if (id === 'malaz-city') keep(terrain.shape);
    if (id === 'unta') palace(terrain.shape, terrain.shape[0]);
  }

  if(closePlan && id==='unta' && edition) capitalGardens();
  if(gardens.length) {
    const grove=buildVegetation(gardens,[],height);
    grove.object.name='Courtyard gardens';
    grove.update(16,0);
    group.add(grove.object);
  }
  if (paving.vertices.length) group.add(mesh(paving, portSite ? 'Port streets' : 'Lanes and courts', false, illustrated));
  if (buildings.vertices.length) group.add(mesh(buildings, 'Walls and rooflines', true));
  if (quay.vertices.length) group.add(mesh(quay, 'Harbour quays', true));
  if (craft.vertices.length) group.add(mesh(craft, 'Moored craft', true));
  return group;
}
