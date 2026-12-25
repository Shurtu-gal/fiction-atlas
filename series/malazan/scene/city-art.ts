import { buildVegetation, type PlantInstance } from '../../../engine/renderer/vegetation.ts';
import {
  architectureSurface as surface,
  shadeArchitecture,
} from '../../../assets/architecture/micro-surfaces.ts';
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
type Surface = (typeof surface)[keyof typeof surface];
type SurfaceSample = readonly [u: number, v: number, material: Surface, coverage: number];
type Projection = (point: Point) => Point;

const replacementFootprints: Readonly<Record<string, readonly Point[]>> = {
  'malaz-city': [[81, 20]],
  pale: [
    [83, 26],
    [81, 29],
    [81, 44],
  ],
  unta: [
    [22, 24],
    [40, 21],
    [91, 22],
  ],
  genabaris: [
    [32, 39],
    [38, 48],
    [75, 26],
    [79, 47],
  ],
};

export function hasIllustratedFootprint(id: string, terrain: Terrain) {
  return (
    terrain.tone === 'building' &&
    Boolean(
      replacementFootprints[id]?.some(([x, z]) => x === terrain.shape[0]?.[0] && z === terrain.shape[0]?.[1]),
    )
  );
}

const palettes = [
  { walls: ['c8aa82', 'e0c5a0', 'b5a084'], roofs: ['96604f', 'ac7862', '586560', 'b49b70'], stone: 'a59b7e' },
  { walls: ['b4b29a', 'c9bd9e', 'd4be97'], roofs: ['486463', '61786a', '877455', '865c4d'], stone: 'a9a78d' },
  { walls: ['ceb192', 'ba9a77', 'd2bb93'], roofs: ['9c6b4a', 'a57f53', '79594e', '5f7067'], stone: 'baa387' },
  { walls: ['b2ab98', 'd6bc97', 'a69785'], roofs: ['63716c', '8a7d66', '895d50', '415e60'], stone: 'a19b87' },
];
const capustanPaints = {
  walls: ['e1c7a2', 'd3b089', 'ceb198', 'dfd2b2'],
  roofs: ['ac674b', '955446', '936658', '72786f', 'b87d57'],
  stone: 'b5a284',
};
const malazTimber = {
  walls: ['d6bda4', 'bf9d7b', 'ddc59b', 'ad9987'],
  roofs: ['704638', '465860', '566568', '8c5641', 'a46942'],
};
const portRoofs = {
  walls: ['c7b496', 'd6c39e', 'ae987e'],
  roofs: ['536767', '466263', '72695a', '7a564c'],
  stone: 'a49a83',
};
const harbourStreets = {
  walls: ['cdb793', 'c1ad94', 'dbbf96'],
  roofs: ['a3654d', '81736b', '65807a', '906254'],
  stone: 'a59b82',
};

type HouseStyle = Pick<(typeof palettes)[number], 'walls' | 'roofs'> & {
  pitch?: number;
  wallScale?: number;
  parapet?: number;
};
type SettlementStyle = HouseStyle & { flatShare: number; hipShare: number };

// Use broad forms and colours that survive the regional view. The parcels,
// shore landings and water exclusions are independent of these choices.
const settlementStyles: Record<(typeof citySites)[string] | 'arid', SettlementStyle> = {
  ridge: {
    flatShare: 0.03,
    hipShare: 0.08,
    pitch: 1.53,
    walls: ['aea797', 'bab39f', 'c3baa8'],
    roofs: ['524f51', '595559', '6b6460'],
  },
  river: {
    flatShare: 0.07,
    hipShare: 0.78,
    pitch: 0.74,
    walls: ['c6aa89', 'd4bb9d', 'bfa48a'],
    roofs: ['a76a52', '996048', 'b07559'],
  },
  coast: {
    flatShare: 0.05,
    hipShare: 0.11,
    pitch: 1.07,
    walls: ['d8c4a3', 'bfaa91', 'cbbcaa'],
    roofs: ['45656b', '557174', '647578'],
  },
  island: {
    flatShare: 0.17,
    hipShare: 0.63,
    pitch: 1.03,
    wallScale: 0.9,
    walls: ['d2c4ad', 'd8cbb0', 'c2b69d'],
    roofs: ['626465', '706b68', '665c57'],
  },
  lake: {
    flatShare: 0.26,
    hipShare: 0.51,
    pitch: 0.88,
    walls: ['c9ba9b', 'd8c7aa', 'bfb195'],
    roofs: ['69725e', '746f55', '808064'],
  },
  inland: {
    flatShare: 0.32,
    hipShare: 0.22,
    pitch: 0.92,
    walls: ['bbaa94', 'c6b393', 'cdbda4'],
    roofs: ['8c6757', '84745d', '836e58'],
  },
  arid: {
    flatShare: 0.92,
    hipShare: 0.05,
    pitch: 0.58,
    wallScale: 0.82,
    parapet: 0.28,
    walls: ['d6ba96', 'ddc4a3', 'c6a985'],
    roofs: ['c4a17a', 'b99874', 'cbaa80'],
  },
};
const capitalApproach: Point[] = [
  [60, 39],
  [57, 34],
  [58, 27],
  [64, 23],
  [73, 22],
  [84, 26],
  [91, 30],
];
const capitalFountains: Point[] = [
  [32, 41],
  [42, 39],
  [75, 24],
  [98, 43],
];
const citiesWithPlans = new Set([
  'capustan',
  'darujhistan',
  'genabaris',
  'letheras',
  'malaz-city',
  'pale',
  'unta',
]);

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
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) result = !result;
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

function polygon(
  batch: Batch,
  color: THREE.Color,
  vertices: readonly Vertex[],
  samples?: readonly SurfaceSample[],
) {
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

function panel(
  batch: Batch,
  color: THREE.Color,
  finish: Surface,
  vertices: readonly Vertex[],
  grain?: readonly [Vertex, Vertex],
) {
  if (!batch.architecture) {
    polygon(batch, color, vertices);
    return;
  }
  const [a, b] = grain ?? [vertices[0], vertices[vertices.length - 1]];
  const dx = b[0] - a[0],
    dz = b[2] - a[2];
  const length = Math.hypot(dx, dz) || 1;
  const samples = vertices.map(([x, y, z]): SurfaceSample => {
    const u = ((x - a[0]) * dx + (z - a[2]) * dz) / length;
    const across = ((z - a[2]) * dx - (x - a[0]) * dz) / length;
    const v =
      finish === surface.tile
        ? Math.hypot(across, y - a[1])
        : finish === surface.timber
          ? across + y - a[1]
          : y - a[1];
    return [u, v, finish, 1];
  });
  polygon(batch, color, vertices, samples);
}

function box(
  batch: Batch,
  lower: readonly Vertex[],
  upper: readonly Vertex[],
  tint: THREE.Color,
  finish: Surface = surface.plain,
) {
  for (let i = 0; i < lower.length; i++) {
    const j = (i + 1) % lower.length;
    panel(batch, tint.clone().multiplyScalar(i % 2 ? 0.92 : 1), finish, [
      lower[i],
      upper[i],
      upper[j],
      lower[j],
    ]);
  }
  const lid = [...upper].reverse();
  polygon(
    batch,
    tint,
    lid,
    lid.map(([x, , z]) => [x, z, finish, 1]),
  );
}

function corners({ x, z, width, depth }: Rect, expand = 0): Point[] {
  const halfWidth = width / 2 + expand;
  const halfDepth = depth / 2 + expand;
  return [
    [x - halfWidth, z - halfDepth],
    [x + halfWidth, z - halfDepth],
    [x + halfWidth, z + halfDepth],
    [x - halfWidth, z + halfDepth],
  ];
}

function strip(a: Point, b: Point, thickness: number): Point[] {
  const tangent = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = ((b[1] - a[1]) * thickness) / (2 * tangent);
  const nz = ((a[0] - b[0]) * thickness) / (2 * tangent);
  return [
    [a[0] + nx, a[1] + nz],
    [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz],
    [a[0] - nx, a[1] - nz],
  ];
}

function mesh(batch: Batch, name: string, shadow: boolean, blend = false) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(batch.colors, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.89 });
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

export function buildCityArt(
  id: string,
  height: Elevation,
  reserved: readonly Terrain[],
  closePlan = false,
  edition?: string,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Illustrative city';
  const random = randomFor(id);
  const palette = palettes[Math.floor(random() * palettes.length)];
  const style = random();
  const orientation = (random() - 0.5) * 0.64;
  const phase = random() * Math.PI * 2;
  const scale = 0.94 + random() * 0.15;
  const stone = new THREE.Color('#' + palette.stone);
  const shadow = new THREE.Color(0x464743);
  const leaves = new THREE.Color(0x557055);
  const gardens: PlantInstance[] = [];
  const masonry = new THREE.Color(id === 'pale' ? 0xc1b89e : id === 'capustan' ? 0xb8a589 : 0xc0b59c);
  const ashlar = new THREE.Color(id === 'capustan' ? 0xd2c0a0 : 0xd4c9af);
  const dryLand = reserved.some(({ tone }) => tone === 'water')
    ? reserved.filter(({ tone }) => tone === 'land')
    : [];
  const portSite = id === 'genabaris' ? dryLand[0]?.shape : undefined;
  const illustrated = Boolean(portSite || closePlan);
  const newBatch = (): Batch => ({ vertices: [], colors: [], architecture: illustrated ? [] : undefined });
  const buildings = newBatch();
  const paving = newBatch();
  const quay = newBatch();
  const craft = newBatch();
  // The permanent streets and supply yards use a schematic layout. Keep them
  // stable while the separate chapter road overlay comes and goes.
  const exclusions = reserved.filter(
    ({ tone, height }) =>
      (tone === 'building' && height) || (tone === 'road' && !portSite) || tone === 'river',
  );
  const paleFootprint =
    id === 'pale'
      ? reserved.find((terrain) => terrain.shape[0][0] === 83 && hasIllustratedFootprint(id, terrain))?.shape
      : undefined;
  const dense = id === 'malaz-city';
  const site = citySites[id];
  const northBank = ['capustan', 'saltoan', 'kurzan', 'ubaryd'].includes(id);
  const plan = site && !reserved.length && !northBank ? sitePlan(site, height, style, phase) : undefined;
  const blockWidth = dense ? 8.25 : 11;
  const blockDepth = dense ? 7.4 : 8.9;

  const cos = Math.cos(orientation);
  const sin = Math.sin(orientation);
  const toSite = ([u, v]: Point): Point => {
    if (plan) return plan.warp([u, v]);
    const x = u + (1.44 + style * 1.8) * Math.sin(v / 9 + phase) + 0.51 * Math.sin(u / 8 + v / 5);
    const z = v + (1.12 + (1 - style) * 1.9) * Math.sin(u / 12 - phase);
    const centerZ = dense ? 48 : northBank ? 32 : 45;
    return [(dense ? 43 : 60) + scale * (x * cos - z * sin), centerZ + scale * (x * sin + z * cos)];
  };
  const vertex = (at: Point, y: number): Vertex => [at[0], y, at[1]];
  const ground = (at: Point) => height(...at);

  function available(
    rect: Rect,
    margin = 0.37,
    project = toSite,
    interior?: readonly Point[],
    authored = false,
  ) {
    const footprint = corners(rect, margin).map(project);
    const probes = [...footprint, project([rect.x, rect.z])];
    // At canal junctions a point of water can split a facade between
    // two dry corners. Check the actual wall and the overhang along it.
    if (id === 'letheras' && closePlan) {
      const rim = corners(rect, 0.13).map(project);
      for (const [i, p] of rim.entries()) {
        for (const t of [0, 0.25, 0.5, 0.75]) probes.push(linear(p, rim[(i + 1) % 4], t));
      }
    }
    // The campaign plate pins the city to the north bank. A dry footprint
    // south of the meander is on the wrong side even if no wall touches water.
    if (northBank) {
      for (const [x, z] of probes) {
        for (let north = z; north >= 4; north -= 0.8) if (height(x, north) <= 0) return false;
      }
    }
    // Preserve the open southern edge of the estate district even when the
    // current volume has no street overlay. Otherwise houses fill the walk.
    if (
      id === 'unta' &&
      closePlan &&
      probes.some(
        ([x, z]) => x >= 28 && x < 101 && z > Math.min(65, 86 - 0.43 * x) - (x > 89 ? 0.9 * (x - 89) : 0),
      )
    )
      return false;
    if (dense && closePlan && walks.some((path) => probes.some((p) => waterLineDistance(path, ...p) < 0.81)))
      return false;
    if (dryLand.length && probes.some((point) => !dryLand.some((land) => inside(point, land.shape))))
      return false;
    if (interior && footprint.some((point) => !inside(point, interior))) return false;
    if (
      exclusions.some(
        (item) => (!authored || !hasIllustratedFootprint(id, item)) && overlaps(footprint, item.shape),
      )
    )
      return false;
    const levels = probes.map(ground);
    return (
      Math.min(...levels) > 0.1 &&
      Math.max(...levels) - Math.min(...levels) < Math.hypot(rect.width, rect.depth) * 0.24 + 0.22
    );
  }

  function pavement(rect: Rect, tint: THREE.Color, lift: number, project: Projection) {
    const outline = corners(rect).map(project);
    const verts = outline.map((point) => vertex(point, ground(point) + lift));
    const middle = project([rect.x, rect.z]);
    const center = vertex(middle, ground(middle) + lift);
    for (let i = 0; i < verts.length; i++) {
      const triangle = [verts[(i + 1) % 4], verts[i], center];
      polygon(
        paving,
        tint,
        triangle,
        triangle.map(([x, , z]) => [x, z, surface.paving, 1]),
      );
    }
  }

  function pavedArea(
    rect: Rect,
    tint: THREE.Color,
    lift = 0.084,
    project = toSite,
    interior?: readonly Point[],
  ) {
    if (!available(rect, 0.12, project, interior, Boolean(interior))) return;
    const pigment = randomFor(id + ':paving:' + rect.x + ',' + rect.z);
    const columns = Math.ceil(rect.width / 1.35);
    const rows = Math.ceil(rect.depth / 1.35);
    const width = rect.width / columns;
    const depth = rect.depth / rows;
    for (let z = 0; z < rows; z++) {
      for (let x = 0; x < columns; x++) {
        const color = tint.clone().multiplyScalar(0.94 + 0.1 * pigment());
        pavement(
          {
            x: rect.x + (x + 0.5 - columns / 2) * width,
            z: rect.z + (z + 0.5 - rows / 2) * depth,
            width,
            depth,
          },
          color,
          lift,
          project,
        );
      }
    }
  }

  function groundedRoad(
    path: readonly Point[],
    width: number,
    lift: number,
    tint: THREE.Color,
    isDry: (point: Point) => boolean,
    fadeEnds: readonly [start: number, end: number],
  ) {
    const centers: Point[] = [path[0]];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.56));
      for (let step = 1; step <= steps; step++) centers.push(linear(a, b, step / steps));
    }
    const stations = centers.map((center, i) => {
      const a = centers[Math.max(0, i - 1)],
        b = centers[Math.min(centers.length - 1, i + 1)];
      const dx = b[0] - a[0],
        dz = b[1] - a[1];
      const half = width * (0.46 + 0.044 * Math.sin(center[0] * 0.68 + center[1] * 0.38));
      const factor = half / (Math.hypot(dx, dz) || 1);
      const points: Point[] = [1, 0.61, -0.61, -1].map((at) => [
        center[0] + dz * factor * at,
        center[1] - dx * factor * at,
      ]);
      return { dry: points.every(isDry), points };
    });
    const runLength = stations.length - 1;
    const taper = (i: number) => {
      const from = fadeEnds[0] ? 1 - i / fadeEnds[0] : 0;
      const to = fadeEnds[1] ? 1 - (runLength - i) / fadeEnds[1] : 0;
      const end = 1 - Math.max(0, from, to);
      const bank = (i > 0 && !stations[i - 1].dry) || (i < runLength && !stations[i + 1].dry) ? 0.16 : 1;
      return end * bank;
    };
    for (let i = 1; i <= runLength; i++) {
      const a = stations[i - 1],
        b = stations[i];
      if (!a.dry || !b.dry) continue;
      const shade = tint.clone().multiplyScalar(0.93 + Math.sin(i * 0.48) ** 2 * 0.13);
      const ca = taper(i - 1),
        cb = taper(i);
      const coverages = [
        [ca, cb, 0, 0],
        [ca, cb, cb, ca],
        [0, 0, cb, ca],
      ];
      for (const [side, coverage] of coverages.entries()) {
        const points = [a.points[side + 1], b.points[side + 1], b.points[side], a.points[side]];
        polygon(
          paving,
          shade,
          points.map((point) => vertex(point, ground(point) + lift)),
          points.map(([x, z], index) => [x, z, surface.paving, coverage[index]]),
        );
      }
    }
  }

  function lanes() {
    const lane = stone.clone().multiplyScalar(0.91);
    const plaza = stone.clone().multiplyScalar(1.15);
    const streets = (dense ? [-3, -2, -1, 0, 1, 2, 3] : [-2, -1, 0, 1, 2]).map((value) => value * blockWidth);
    const alleys = (dense ? [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5] : [-1.5, -0.5, 0.5, 1.5]).map(
      (value) => value * blockDepth,
    );
    for (let z = dense ? -22 : -17; z <= (dense ? 22 : 17); z += 1.38) {
      for (const x of streets) {
        if (Math.hypot(x / 31, z / 24) > 1.08) continue;
        pavedArea({ x, z, width: x === 0 ? 1.84 : 1.03, depth: 1.38 }, lane, 0.045);
      }
    }
    for (let x = -30; x <= 30; x += 1.38) {
      for (const z of alleys) {
        if (Math.hypot(x / 31, z / 21) > 1.08) continue;
        pavedArea({ x, z, width: 1.38, depth: Math.abs(z) < 5 ? 1.38 : 0.95 }, lane, 0.061);
      }
    }
    for (const x of [0, style < 0.5 ? blockWidth : -blockWidth]) {
      pavedArea(
        { x, z: x === 0 ? 0 : blockDepth, width: x === 0 ? 6.7 : 4.1, depth: x === 0 ? 6.4 : 4.2 },
        plaza,
      );
      if (x === 0) {
        plantedCourt(-2.4, -2.17);
        plantedCourt(2.4, 2.17);
      }
    }
  }

  function plantedCourt(x: number, z: number) {
    const rect = { x, z, width: 1.21, depth: 1.21 };
    if (!available(rect, 0.12)) return;
    const pavingEdge = corners(rect).map(toSite);
    const center = toSite([x, z]);
    const base = ground(center) + 0.23;
    box(
      buildings,
      pavingEdge.map((point) => vertex(point, ground(point))),
      pavingEdge.map((point) => vertex(point, base)),
      stone.clone().multiplyScalar(0.86),
      surface.masonry,
    );
    if (closePlan) {
      const angle = x * 9.3 + z * 4.07;
      gardens.push({
        x: center[0],
        z: center[1],
        y: base,
        height: 1.81 + 0.44 * Math.sin(angle),
        shade: 0.5 + 0.46 * Math.cos(angle),
        bearing: angle,
        form: x > 6 ? 1 : 0,
      });
      return;
    }
    const trunk = corners({ x, z, width: 0.18, depth: 0.18 }).map(toSite);
    box(
      buildings,
      trunk.map((point) => vertex(point, base)),
      trunk.map((point) => vertex(point, base + 0.84)),
      shadow,
    );
    const canopy = corners({ x: x - 0.14, z, width: 1.36, depth: 1.33 }).map(toSite);
    const crown = vertex(toSite([x - 0.2, z + 0.16]), base + 1.67);
    const skirt = canopy.map((point) => vertex(point, base + 0.92));
    for (let i = 0; i < 4; i++) {
      const tint = leaves.clone().multiplyScalar(0.82 + i * 0.11);
      face(buildings, tint, skirt[i], crown, skirt[(i + 1) % 4]);
    }
  }

  function opening(
    a: Point,
    b: Point,
    low: number,
    high: number,
    center: number,
    width: number,
    tint = shadow,
    projection = 0.018,
    target = buildings,
  ) {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const side = Math.hypot(dx, dz);
    const at = (along: number, y: number): Vertex => [
      a[0] + dx * along + (dz * projection) / side,
      y,
      a[1] + dz * along - (dx * projection) / side,
    ];
    const start = center - width / 2;
    const end = center + width / 2;
    face(target, tint, at(start, low), at(start, high), at(end, high), at(end, low));
  }

  function house(
    rect: Rect,
    roof: Roof,
    project = toSite,
    interior?: readonly Point[],
    wallHeight?: number,
    paints: HouseStyle = palette,
  ) {
    if (!available(rect, 0.37, project, interior, Boolean(interior))) return;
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
    const top =
      base +
      (wallHeight ??
        (roof === 'tower'
          ? 2.65 + variation() * 1.35
          : (0.91 + central * 0.46 + variation() * 0.55) * (paints.wallScale ?? 1))) +
      (malaz && form < 0.44 && roof !== 'tower' ? 0.67 : 0);
    const wall = new THREE.Color('#' + paints.walls[Math.floor(variation() * paints.walls.length)]);
    const cap = new THREE.Color('#' + paints.roofs[Math.floor(variation() * paints.roofs.length)]);
    wall.multiplyScalar(0.93 + variation() * 0.12);
    box(
      buildings,
      site.map((point, i) => vertex(point, levels[i] - 0.39)),
      site.map((point) => vertex(point, top)),
      wall,
      surface.plaster,
    );
    let facing = rect.z < 0 ? 2 : 0;
    if (malaz) facing = rect.z > Math.round(rect.z / blockDepth) * blockDepth ? 2 : 0;
    if (lether) facing = project([rect.x, rect.z])[1] < 51 ? 2 : 0;
    if (illustrated && id === 'capustan') {
      const distances = site.map((point, index) => {
        const [x, z] = linear(point, site[(index + 1) % 4], 0.5);
        return Math.min(...planOfCapustan.roads.map((path) => waterLineDistance(path, x, z)));
      });
      facing = distances.indexOf(Math.min(...distances));
    }
    const next = (facing + 1) % 4;
    const doorBase = (levels[facing] + levels[next]) / 2;
    const doorTop = Math.min(top - 0.19, doorBase + (paints === portRoofs ? 0.91 : 0.69));
    if (illustrated) {
      const foot = corners(rect, 0.044).map(project);
      box(
        buildings,
        foot.map((point) => vertex(point, ground(point) - 0.22)),
        foot.map((point) => vertex(point, ground(point) + 0.18)),
        wall.clone().lerp(stone, 0.62).multiplyScalar(0.73),
        surface.masonry,
      );
      const threshold = wall.clone().lerp(ashlar, 0.42);
      opening(site[facing], site[next], doorBase + 0.06, doorTop + 0.053, 0.5, 0.24, threshold, 0.055);
      opening(site[facing], site[next], doorBase + 0.055, doorTop, 0.5, 0.19, shadow, 0.064);
      const shutters = new THREE.Color(
        id === 'capustan' ? 0x647064 : lether ? 0x37766d : malaz ? 0x724c36 : 0x576960,
      );
      const beam = new THREE.Color(malaz ? 0x5f4131 : 0x915f3f);
      for (const side of [facing, (facing + 1) % 4, (facing + 2) % 4, (facing + 3) % 4]) {
        const a = site[side];
        const b = site[(side + 1) % 4];
        if (waterfront) {
          const high = top - base >= 1.55;
          const lintel = top - 0.24;
          const sill = Math.max(base + 0.25, lintel - 0.42);
          const band = malaz ? beam : threshold;
          opening(a, b, top - 0.17, top - 0.06, 0.5, 1, band, 0.029);
          if (high) opening(a, b, top - 0.84, top - 0.735, 0.5, 1, band, 0.043);
          if (malaz || (lether && high))
            for (const post of [0.054, 0.946]) {
              const y = ground(linear(a, b, post));
              opening(a, b, y + 0.11, top - 0.09, post, 0.069, band, 0.05);
            }
          const bays = side % 2 ? [0.5] : [0.245, 0.755];
          for (const t of bays) {
            opening(a, b, sill, lintel, t, 0.246, shutters, 0.021);
            opening(a, b, sill, lintel, t, 0.126, shadow, 0.029);
            opening(a, b, sill - 0.061, sill, t, 0.272, threshold, 0.047);
            if (high) opening(a, b, base + 0.3, base + 0.62, t, 0.137, shadow, 0.027);
          }
          continue;
        }
        for (const offset of side === facing || side % 2 === 0 ? [0.22, 0.77] : [0.48]) {
          opening(a, b, top - 0.451, top - 0.217, offset, 0.168, shutters, 0.021);
          opening(a, b, top - 0.426, top - 0.222, offset, 0.067, shadow, 0.026);
          opening(a, b, top - 0.48, top - 0.423, offset, 0.19, threshold, 0.039);
        }
      }
      if (paints === portRoofs && rect.width > 4) {
        const beam = new THREE.Color(0x715843);
        for (const side of [0, 2]) {
          const a = site[side];
          const b = site[(side + 1) % 4];
          opening(a, b, top - 0.14, top - 0.01, 0.5, 0.99, beam, 0.043);
          for (const offset of [0.06, 0.36, 0.64, 0.94]) {
            opening(a, b, top - 1.42, top - 0.08, offset, 0.026, beam, 0.044);
          }
        }
      }
    } else {
      opening(site[facing], site[next], doorBase + 0.06, doorTop, 0.5, 0.19);
      for (const offset of [0.23, 0.76])
        opening(site[facing], site[next], top - 0.47, top - 0.2, offset, 0.13);
    }
    if (roof === 'tower') {
      for (let i = 0; i < 4; i++) opening(site[i], site[(i + 1) % 4], top - 1.09, top - 0.51, 0.5, 0.19);
    }

    const parapet = roof === 'flat' ? (lether ? 0.23 : paints.parapet) : undefined;
    const overhang = parapet
      ? 0
      : waterfront
        ? 0.126
        : illustrated
          ? Math.min(0.19, rect.width * 0.105)
          : 0.12;
    const eaves = corners(rect, overhang).map(project);
    if (illustrated && roof !== 'flat') {
      const fascia = cap.clone().multiplyScalar(0.62);
      box(
        buildings,
        eaves.map((point) => vertex(point, top - 0.066)),
        eaves.map((point) => vertex(point, top + 0.024)),
        fascia,
        surface.timber,
      );
    }
    const [a, b, c, d] = eaves.map((point) => vertex(point, top + 0.024));
    const muted = cap.clone().multiplyScalar(0.8);
    const dark = cap.clone().multiplyScalar(0.61);
    if (roof === 'flat') {
      const flatTop = [a, d, c, b];
      polygon(
        buildings,
        cap,
        flatTop,
        flatTop.map(([x, , z]) => [x, z, surface.plaster, 1]),
      );
      const rimHeight = top + (parapet ?? 0.15);
      const rim: Vertex[] = eaves.map((point) => vertex(point, rimHeight));
      const inset = corners({ ...rect, width: rect.width - 0.24, depth: rect.depth - 0.24 }).map(project);
      const trim = inset.map((point) => vertex(point, rimHeight));
      const trimColor = wall.clone().multiplyScalar(0.82);
      for (let i = 0; i < 4; i++) {
        const next = (i + 1) % 4;
        face(buildings, trimColor, rim[i], trim[i], trim[next], rim[next]);
        if (parapet) {
          face(buildings, wall, vertex(eaves[i], top), rim[i], rim[next], vertex(eaves[next], top));
          face(
            buildings,
            trimColor,
            vertex(inset[next], top + 0.024),
            trim[next],
            trim[i],
            vertex(inset[i], top + 0.024),
          );
        }
      }
    } else if (roof === 'tower') {
      const peak = vertex(project([rect.x, rect.z]), top + 1.08 + variation() * 0.59);
      panel(buildings, cap, surface.tile, [a, peak, b]);
      panel(buildings, muted, surface.tile, [b, peak, c]);
      panel(buildings, dark, surface.tile, [c, peak, d]);
      panel(buildings, muted, surface.tile, [d, peak, a]);
    } else if (malaz && roof === 'gable' && form < 0.66) {
      // On the broadest frontage two parallel roofs meet at a valley.
      const bays = form < 0.24 && rect.width > 1.78 ? 2 : 1;
      const low = top + 0.024;
      const high = low + ((rect.width + overhang * 2) / bays) * (0.52 + form * 0.16);
      const beam = new THREE.Color(0x613f30);
      for (let i = 0; i < bays; i++) {
        const north = (u: number) => linear(eaves[0], eaves[1], (i + u) / bays);
        const south = (u: number) => linear(eaves[3], eaves[2], (i + u) / bays);
        const peak = vertex(north(0.5), high),
          far = vertex(south(0.5), high);
        const left = vertex(north(0), low),
          right = vertex(north(1), low);
        const backLeft = vertex(south(0), low),
          backRight = vertex(south(1), low);
        panel(buildings, cap, surface.tile, [left, backLeft, far, peak], [left, backLeft]);
        panel(buildings, muted, surface.tile, [backRight, right, peak, far], [backRight, right]);
        for (const edge of [north, south]) {
          const u = edge === north ? 0 : 1,
            v = 1 - u;
          const apex = vertex(edge(0.5), high);
          panel(
            buildings,
            wall,
            surface.plaster,
            [vertex(edge(u), low), apex, vertex(edge(v), low)],
            [vertex(edge(u), low), vertex(edge(v), low)],
          );
          opening(edge(u), edge(v), low + 0.04, low + (high - low) * 0.49, 0.5, 0.17, shadow, 0.024);
          for (const t of [u, v]) {
            const end = vertex(edge(t), low);
            const [l, r] = t === u ? [end, apex] : [apex, end];
            const dx = r[0] - l[0],
              dz = r[2] - l[2],
              scale = 0.018 / Math.hypot(dx, dz);
            const trim = (p: Vertex, dy: number): Vertex => [p[0] + dz * scale, p[1] + dy, p[2] - dx * scale];
            panel(buildings, beam, surface.timber, [
              trim(l, -0.098),
              trim(l, 0.018),
              trim(r, 0.018),
              trim(r, -0.098),
            ]);
          }
        }
      }
    } else if (lether && (roof === 'hip' || form < 0.25)) {
      // Shallow two-stage tile roofs over a timber clerestory. All tiers
      // follow the street angle and fit inside the original eave line.
      const tier = (width: number, depth: number) =>
        corners({ ...rect, width: rect.width * width, depth: rect.depth * depth }).map(project);
      const slope = (foot: Point[], crown: Point[], bottom: number, high: number) => {
        for (const [i, p] of foot.entries()) {
          const j = (i + 1) % 4;
          panel(buildings, i % 2 ? muted : cap, surface.tile, [
            vertex(p, bottom),
            vertex(crown[i], high),
            vertex(crown[j], high),
            vertex(foot[j], bottom),
          ]);
        }
      };
      const transverse = form > 0.68 || form < 0.17;
      const ledge = transverse ? tier(0.53, 0.76) : tier(0.73, 0.54);
      const step = top + 0.31;
      slope(eaves, ledge, top + 0.024, step);
      const raised = form < 0.58;
      const crown = raised ? step + 0.33 : step;
      if (raised) {
        const timber = new THREE.Color(0x814f30);
        box(
          buildings,
          ledge.map((p) => vertex(p, step)),
          ledge.map((p) => vertex(p, crown)),
          timber,
          surface.timber,
        );
        for (const i of [0, 2])
          for (const t of [0.2, 0.5, 0.8])
            opening(ledge[i], ledge[i + 1], step + 0.035, crown - 0.04, t, 0.21, shadow);
      }
      const crest = transverse ? tier(0.09, 0.43) : tier(0.48, 0.09);
      const upper = transverse ? tier(0.71, 0.88) : tier(0.86, 0.72);
      const peak = crown + 0.31 + form * 0.23;
      slope(raised ? upper : ledge, crest, crown, peak);
      const ridge = crest.toReversed().map((p) => vertex(p, peak));
      polygon(
        buildings,
        cap.clone().lerp(ashlar, 0.33),
        ridge,
        ridge.map(([x, , z]) => [x, z, surface.masonry, 1]),
      );
    } else {
      const ridgeX = (rect.width / 2 + overhang) * (roof === 'hip' ? 0.55 : 1);
      const ridgeY = top + Math.min(1.28, 0.34 + rect.depth * 0.27) * (paints.pitch ?? 1);
      const left = vertex(project([rect.x - ridgeX, rect.z]), ridgeY);
      const right = vertex(project([rect.x + ridgeX, rect.z]), ridgeY);
      panel(buildings, cap, surface.tile, [a, left, right, b]);
      panel(buildings, muted, surface.tile, [left, d, c, right], [d, c]);
      panel(
        buildings,
        roof === 'hip' ? dark : wall,
        roof === 'hip' ? surface.tile : surface.plaster,
        [a, d, left],
        [a, d],
      );
      panel(
        buildings,
        roof === 'hip' ? muted : wall,
        roof === 'hip' ? surface.tile : surface.plaster,
        [b, right, c],
        [b, c],
      );
      if (illustrated) {
        const ridge = strip([left[0], left[2]], [right[0], right[2]], 0.12);
        const raised = [left[0], ridgeY + 0.073, left[2]] as const;
        const far = [right[0], ridgeY + 0.073, right[2]] as const;
        face(
          buildings,
          cap.clone().multiplyScalar(1.17),
          vertex(ridge[0], ridgeY - 0.006),
          raised,
          far,
          vertex(ridge[1], ridgeY - 0.006),
        );
        face(
          buildings,
          cap.clone().multiplyScalar(0.91),
          vertex(ridge[2], ridgeY - 0.006),
          far,
          raised,
          vertex(ridge[3], ridgeY - 0.006),
        );
      }
      if (variation() > 0.73) {
        const chimneySite = corners({
          x: rect.x - rect.width * 0.19,
          z: rect.z,
          width: 0.27,
          depth: 0.27,
        }).map(project);
        box(
          buildings,
          chimneySite.map((point) => vertex(point, ridgeY - 0.22)),
          chimneySite.map((point) => vertex(point, ridgeY + 0.33)),
          wall.clone().multiplyScalar(0.83),
          surface.masonry,
        );
        if (illustrated) {
          const capSite = corners({ x: rect.x - rect.width * 0.19, z: rect.z, width: 0.34, depth: 0.34 }).map(
            project,
          );
          levelStone(capSite, ridgeY + 0.29, ridgeY + 0.39, wall.clone().multiplyScalar(0.7));
          levelStone(chimneySite, ridgeY + 0.38, ridgeY + 0.399, shadow);
        }
      }
    }
  }

  function levelStone(
    shape: readonly Point[],
    low: number,
    high: number,
    tint: THREE.Color,
    finish: Surface = surface.masonry,
  ) {
    box(
      buildings,
      shape.map((point) => vertex(point, low)),
      shape.map((point) => vertex(point, high)),
      tint,
      finish,
    );
  }

  function masonryStrip(a: Point, b: Point, width: number, high: number) {
    const shape = strip(a, b, width);
    const levels = shape.map(ground);
    box(
      buildings,
      shape.map((point, i) => vertex(point, levels[i] - 0.45)),
      shape.map((point, i) => vertex(point, levels[i] + high)),
      masonry,
      surface.masonry,
    );
    if (illustrated) {
      const footing = strip(a, b, width + 0.16);
      if (footing.every((point) => ground(point) > 0.05)) {
        box(
          buildings,
          footing.map((point) => vertex(point, ground(point) - 0.28)),
          footing.map((point) => vertex(point, ground(point) + 0.26)),
          masonry.clone().multiplyScalar(0.84),
          surface.masonry,
        );
      }
    }
    const trim = strip(a, b, width + 0.2);
    box(
      buildings,
      trim.map((point) => vertex(point, ground(point) + high - 0.21)),
      trim.map((point) => vertex(point, ground(point) + high)),
      ashlar,
    );
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let at = 0.37; at + 0.48 < length; at += 1.19) {
      const merlon = strip(linear(a, b, at / length), linear(a, b, (at + 0.48) / length), width * 0.91);
      box(
        buildings,
        merlon.map((point) => vertex(point, ground(point) + high - 0.06)),
        merlon.map((point) => vertex(point, ground(point) + high + 0.46)),
        ashlar,
      );
    }
  }

  function stoneTower([x, z]: Point, width: number, depth: number, heightOfTower: number) {
    const shape = corners({ x, z, width, depth });
    const levels = shape.map(ground);
    const top = Math.max(...levels) + heightOfTower;
    box(
      buildings,
      shape.map((point, i) => vertex(point, levels[i] - 0.51)),
      shape.map((point) => vertex(point, top)),
      masonry,
      surface.masonry,
    );
    const cornice = corners({ x, z, width: width + 0.23, depth: depth + 0.23 });
    levelStone(cornice, top - 0.23, top + 0.06, ashlar);
    const crown = new THREE.Color(0x766f64);
    levelStone(corners({ x, z, width: width * 0.85, depth: depth * 0.85 }), top + 0.055, top + 0.105, crown);
    for (let i = 0; i < 4; i++) {
      const a = shape[i];
      const b = shape[(i + 1) % 4];
      const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (const along of [0.12, 0.5, 0.88]) {
        const [mx, mz] = linear(a, b, along);
        levelStone(corners({ x: mx, z: mz, width: 0.43, depth: 0.43 }), top, top + 0.57, ashlar);
      }
      opening(a, b, top - 1.61, top - 0.91, 0.5, 0.24 / span);
      if (heightOfTower > 3.5) opening(a, b, top - 2.64, top - 2.06, 0.5, 0.22 / span);
    }
  }

  function stoneCircuit(ring: readonly Point[], heightOfWall: number, gate = false) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      if (!gate || a[0] !== 83 || b[0] !== 83) {
        masonryStrip(a, b, 0.91, heightOfWall);
        continue;
      }
      // The existing entrance span stays open at the west wall.
      const south: Point = [83, 44];
      const north: Point = [83, 40];
      masonryStrip(a, south, 0.91, heightOfWall);
      masonryStrip(north, b, 0.91, heightOfWall);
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
      const foot = strip(a, b, 1.79),
        shoulder = strip(a, b, 0.97);
      box(
        buildings,
        foot.map((p) => vertex(p, ground(p) - 0.46)),
        shoulder.map((p) => vertex(p, ground(p) + 0.48)),
        batteredStone,
        surface.masonry,
      );
      masonryStrip(a, b, 0.91, wallHeight);
    }
    for (const [index, a] of footprint.entries()) {
      const b = footprint[(index + 1) % footprint.length];
      if (index !== 4) {
        curtain(a, b);
        continue;
      }
      // The approach reaches the southern curtain. Leave daylight under its arch.
      const gateA = linear(a, b, 0.61),
        gateB = linear(a, b, 0.84);
      masonryStrip(a, gateA, 0.91, wallHeight);
      masonryStrip(gateB, b, 0.91, wallHeight);
      const sill = Math.max(ground(gateA), ground(gateB));
      const lintel = sill + 2.24;
      for (let i = 0; i < 10; i++) {
        const rise = (t: number) => sill + 0.87 + 0.64 * Math.sin(Math.PI * t) ** 0.7;
        const from = i / 10,
          to = (i + 1) / 10;
        const opening = strip(linear(gateA, gateB, from), linear(gateA, gateB, to), 1.02);
        const arch = opening.map((point, j) => vertex(point, rise(j === 0 || j === 3 ? from : to)));
        const edge = arch.map(([x, y, z]): Vertex => [x, y + 0.2, z]);
        const voussoir = coping.clone().multiplyScalar(0.86 + (i % 3) * 0.07);
        panel(buildings, voussoir, surface.masonry, [arch[0], edge[0], edge[1], arch[1]]);
        panel(buildings, voussoir, surface.masonry, [arch[2], edge[2], edge[3], arch[3]]);
        panel(buildings, batteredStone, surface.masonry, arch, [arch[0], arch[1]]);
        box(
          buildings,
          edge,
          opening.map((point) => vertex(point, lintel)),
          masonry,
          surface.masonry,
        );
      }
      levelStone(strip(gateA, gateB, 1.18), lintel - 0.09, lintel + 0.1, coping, surface.masonry);
      for (const post of [gateA, gateB]) {
        const [x, z] = post;
        const jamb = corners({ x, z, width: 0.33, depth: 1.24 });
        levelStone(jamb, sill - 0.42, sill + 1.06, coping, surface.masonry);
      }
      const gate = linear(gateA, gateB, 0.5);
      const parapet = strip(gateA, gateB, 0.96);
      levelStone(parapet, lintel + 0.04, lintel + 0.34, masonry);
      for (const t of [0.14, 0.5, 0.86]) {
        const [x, z] = linear(gateA, gateB, t);
        levelStone(corners({ x, z, width: 0.26, depth: 0.43 }), lintel + 0.31, lintel + 0.65, coping);
      }
      const [x, z] = gate;
      // The foot of the arch remains open between the guard turrets.
      for (const side of [-1, 1])
        stoneTower([x + side * 1.4, z - 0.25], 1.01, 1.46, 2.46 + (side + 1) * 0.15);
    }

    // From the bay, the tall landward watch rises behind a wide, dark hall.
    stoneTower([84.8, 19.55], 2.04, 2.18, 6.37);
    stoneTower([90.65, 22.9], 1.42, 1.54, 2.54);
    const [x, z] = [93.1, 18.6];
    const drum = (radius: number): Point[] =>
      Array.from({ length: 16 }, (_, i) => [
        x + radius * Math.cos((i * Math.PI) / 8),
        z + radius * Math.sin((i * Math.PI) / 8),
      ]);
    const base = drum(1.48),
      shoulder = drum(1.2),
      cornice = drum(1.32);
    const top = Math.max(...base.map(ground)) + 3.49;
    const plinth = base.map((point) => vertex(point, ground(point) - 0.44));
    const shoulderLevel = shoulder.map((point) => vertex(point, top - 2.67));
    box(buildings, plinth, shoulderLevel, batteredStone, surface.masonry);
    box(
      buildings,
      shoulderLevel,
      shoulder.map((point) => vertex(point, top)),
      masonry,
      surface.masonry,
    );
    levelStone(cornice, top - 0.23, top + 0.05, coping, surface.masonry);
    levelStone(drum(1.04), top + 0.045, top + 0.077, shadow);
    for (let i = 0; i < cornice.length; i += 2) {
      const next = (i + 1) % cornice.length;
      const merlon = strip(cornice[i], cornice[next], 0.24);
      levelStone(merlon, top, top + 0.44, coping, surface.masonry);
      opening(shoulder[i], shoulder[next], top - 1.44, top - 0.77, 0.49, 0.26);
    }

    const hall = { x: 88.85, z: 19.1, width: 5.45, depth: 2.83 };
    const masonryBase = Math.max(...corners(hall).map(ground));
    const footing = corners(hall, 0.2);
    const eaves = masonryBase + 2.67;
    box(
      buildings,
      footing.map((point) => vertex(point, ground(point) - 0.32)),
      footing.map((point) => vertex(point, masonryBase + 0.47)),
      batteredStone,
      surface.masonry,
    );
    const hallWalls = corners(hall);
    levelStone(hallWalls, masonryBase + 0.41, eaves, masonry);
    levelStone(corners(hall, 0.1), eaves - 0.18, eaves + 0.07, coping);
    const [a, b, c, d] = corners(hall, 0.16).map((p) => vertex(p, eaves + 0.055));
    const west: Vertex = [a[0], eaves + 1.44, hall.z];
    const east: Vertex = [b[0], west[1], hall.z];
    panel(buildings, slate, surface.tile, [a, west, east, b], [a, b]);
    panel(buildings, slate.clone().multiplyScalar(1.22), surface.tile, [west, d, c, east], [d, c]);
    panel(buildings, masonry, surface.masonry, [a, d, west], [a, d]);
    panel(buildings, masonry, surface.masonry, [b, east, c], [b, c]);
    levelStone(strip([west[0], hall.z], [east[0], hall.z], 0.12), west[1] - 0.04, west[1] + 0.08, slate);
    for (const t of [0.18, 0.39, 0.61, 0.82]) {
      for (const side of [0, 2])
        opening(hallWalls[side], hallWalls[side + 1], eaves - 1.3, eaves - 0.45, t, 0.052);
    }
    for (const offset of [-1.57, 0, 1.57]) {
      const buttress = corners({ x: hall.x + offset, z: hall.z + 1.42, width: 0.37, depth: 0.85 });
      const cap = corners({ x: hall.x + offset, z: hall.z + 1.43, width: 0.26, depth: 0.46 });
      box(
        buildings,
        buttress.map((point) => vertex(point, ground(point) - 0.21)),
        cap.map((point) => vertex(point, eaves - 0.38)),
        batteredStone,
        surface.masonry,
      );
    }
  }

  function walledTown(footprint: readonly Point[]) {
    stoneCircuit(footprint, 2.11, true);
    for (const [index, point] of footprint.entries()) {
      if (index % 2 === 0) stoneTower(point, 1.66, 1.66, 3.08);
    }
    const lane = stone.clone().multiplyScalar(1.06);
    for (let z = 27; z < 57; z += 1.28) {
      pavedArea({ x: 98, z, width: 1.64, depth: 1.28 }, lane, 0.052, local, footprint);
    }
    for (let x = 84; x < 111; x += 1.28) {
      pavedArea({ x, z: 42, width: 1.28, depth: 1.7 }, lane, 0.067, local, footprint);
    }
    pavedArea(
      { x: 98, z: 42, width: 5.5, depth: 4.7 },
      lane.clone().multiplyScalar(1.08),
      0.087,
      local,
      footprint,
    );
    for (let z = 25.8; z < 58; z += 3.7) {
      for (let x = 85.2; x < 111; x += 2.81) {
        if (Math.abs(z - 42) < 2.04 || Math.abs(x - 98) < 1.93) continue;
        const variation = randomFor(id + ':lane:' + x + ',' + z);
        const top = variation() > 0.81 ? 'tower' : variation() > 0.47 ? 'hip' : 'gable';
        house(
          {
            x: x + (variation() - 0.5) * 0.58,
            z: z + (variation() - 0.5) * 0.72,
            width: 1.64 + variation() * 0.57,
            depth: 1.64 + variation() * 0.59,
          },
          top,
          local,
          footprint,
        );
      }
    }
  }

  function capitalGardens() {
    // The chapter supplies the order of the landmarks, but no bearings.
    // Fit the promenade to the gap between the two existing estate groups.
    const floor = (x: number, z: number) => ground([x, z]) > 0.1;
    const approach = capitalApproach;
    groundedRoad(approach, 2.03, 0.075, ashlar, (p) => floor(...p), [1, 1]);
    const civic = newBatch();
    function roof(x: number, z: number, r: number, tall: boolean, paint: number) {
      const n = tall ? 8 : 16;
      const circle = (radius: number): Point[] =>
        Array.from({ length: n }, (_, i) => {
          const angle = (i * 2 * Math.PI) / n;
          return [x + radius * Math.cos(angle), z + radius * Math.sin(angle)];
        });
      const foot = circle(r);
      if (foot.some((p) => !floor(...p))) return;
      const eave = Math.max(...foot.map(ground)) + (tall ? 4.5 : 3.3);
      const drum = circle(r * 0.9);
      box(
        civic,
        foot.map((p) => vertex(p, ground(p) - 0.25)),
        foot.map((p) => vertex(p, eave - 0.97)),
        ashlar,
        surface.masonry,
      );
      box(
        civic,
        drum.map((p) => vertex(p, eave - 1)),
        drum.map((p) => vertex(p, eave)),
        new THREE.Color(0xe6cc98),
        surface.plaster,
      );
      for (const y of [eave - 0.98, eave - 0.1])
        box(
          civic,
          foot.map((p) => vertex(p, y)),
          foot.map((p) => vertex(p, y + 0.17)),
          masonry,
          surface.masonry,
        );
      for (let i = 0; i < n; i += tall ? 1 : 2)
        opening(drum[i], drum[(i + 1) % n], eave - 0.81, eave - 0.23, 0.5, 0.31, shadow, 0.018, civic);
      const contour = tall
        ? [
            [1, 0],
            [0.51, 1.32],
            [0.12, 3.1],
          ]
        : [
            [1, 0],
            [0.98, 0.36],
            [0.84, 0.82],
            [0.63, 1.19],
            [0.33, 1.46],
            [0.09, 1.55],
          ];
      const tint = new THREE.Color(paint);
      for (let j = 1; j < contour.length; j++) {
        const a = circle(contour[j - 1][0] * r),
          b = circle(contour[j][0] * r);
        const y = eave + contour[j - 1][1],
          cap = eave + contour[j][1];
        for (let i = 0; i < n; i++) {
          const k = (i + 1) % n;
          panel(civic, tint.clone().multiplyScalar(i % 2 ? 0.93 : 1.08), surface.tile, [
            vertex(a[i], y),
            vertex(b[i], cap),
            vertex(b[k], cap),
            vertex(a[k], y),
          ]);
        }
      }
      const finial = circle(r * 0.096),
        peak = eave + contour.at(-1)![1];
      box(
        civic,
        finial.map((p) => vertex(p, peak - 0.08)),
        finial.map((p) => vertex(p, peak + 0.54)),
        new THREE.Color(0xd3a347),
      );
    }
    // The later view adds the painted skyline beyond the walls, keeping
    // ordinary houses, courtyards and the road in their earlier positions.
    if (edition === 'skyline') {
      roof(52, 22, 1.05, true, 0x327276);
      roof(63, 18, 2.13, false, 0x539b8e);
      roof(70, 17, 1.21, true, 0xcd692b);
      roof(82, 19, 1.7, false, 0x994731);
      roof(90, 20, 0.91, true, 0x267975);
    }
    for (const [x, z] of capitalFountains) {
      if (!floor(x, z)) continue;
      const y = height(x, z);
      const bowl = (r: number) =>
        Array.from(
          { length: 12 },
          (_, j): Point => [x + r * Math.cos((Math.PI * j) / 6), z + r * Math.sin((Math.PI * j) / 6)],
        );
      box(
        civic,
        bowl(1.24).map((p) => vertex(p, ground(p) - 0.22)),
        bowl(1.24).map((p) => vertex(p, y + 0.28)),
        ashlar,
        surface.masonry,
      );
      face(
        civic,
        new THREE.Color(0x44959d),
        ...bowl(1.04)
          .reverse()
          .map((p) => vertex(p, y + 0.31)),
      );
      box(
        civic,
        bowl(0.23).map((p) => vertex(p, y + 0.31)),
        bowl(0.16).map((p) => vertex(p, y + 1.04)),
        ashlar,
        surface.masonry,
      );
      for (let j = 0; j < 12; j++) {
        const angle = (j * Math.PI) / 6,
          px = x + 3.1 * Math.cos(angle),
          pz = z + 2.4 * Math.sin(angle);
        if (!floor(px, pz) || waterLineDistance(approach, px, pz) < 1.4) continue;
        gardens.push({
          x: px,
          y: height(px, pz),
          z: pz,
          height: 1.64 + 0.54 * Math.cos(j * 2.4),
          bearing: angle,
          form: j % 4 === 1 ? 0 : 1,
          shade: (j * 0.69) % 1,
        });
      }
    }
    group.add(mesh(civic, 'Estate fountains and skyline', true));
  }

  function palace(footprint: readonly Point[], start: Point) {
    if (start[0] === 40) {
      stoneTower([43.35, 25.2], 3.25, 3.26, 3.3);
      house({ x: 45.72, z: 26.7, width: 1.38, depth: 2.02 }, 'hip', local, footprint, 1.72);
      return;
    }
    const inner =
      start[0] === 22
        ? { x: 29.15, z: 28.8, width: 9.1, depth: 6.6 }
        : { x: 98.8, z: 28.6, width: 13.0, depth: 8.6 };
    const { x, z, width, depth } = inner;
    const outline = corners(inner);
    const court = stone.clone().multiplyScalar(1.16);
    pavedArea({ x, z, width: width - 0.9, depth: depth - 0.9 }, court, 0.081, local, footprint);
    for (const i of [0, 1, 3]) masonryStrip(outline[i], outline[(i + 1) % 4], 0.59, 1.12);
    house({ x, z: z - depth * 0.18, width: width * 0.5, depth: depth * 0.38 }, 'hip', local, footprint, 2.28);
    for (const wing of [-1, 1]) {
      const tx = x + wing * width * 0.36;
      house(
        { x: tx, z: z + depth * 0.16, width: width * 0.18, depth: depth * 0.47 },
        'gable',
        local,
        footprint,
        1.63,
      );
      stoneTower([tx, z - depth * 0.34], 1.2, 1.27, 2.31);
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
      for (let x = 38; x < 78; x += 0.25) {
        if (inside([x, z], fabric) && height(x, z) > 0.07 && height(x + 0.85, z) > 0.1) return x;
      }
      return 61;
    };
    const wharfLevel = (z: number) => Math.max(0.24, height(wharfEdge(z) + 1.45, z) + 0.085);
    const deckBox = (
      batch: Batch,
      shape: readonly Point[],
      low: number,
      top: number,
      color: THREE.Color,
      finish: Surface = surface.timber,
    ) =>
      box(
        batch,
        shape.map((point) => vertex(point, low)),
        shape.map((point) => vertex(point, top)),
        color,
        finish,
      );
    function brace(
      batch: Batch,
      a: Point,
      b: Point,
      low: number,
      high: number,
      width: number,
      tint: THREE.Color,
    ) {
      const beam = strip(a, b, width);
      const slope = [low, high, high, low];
      box(
        batch,
        beam.map((point, index) => vertex(point, slope[index] - width * 0.62)),
        beam.map((point, index) => vertex(point, slope[index] + width * 0.38)),
        tint,
        surface.timber,
      );
    }

    for (let z = 24; z < 69; z += 0.95) {
      const top = z + 0.95;
      const x = wharfEdge(z);
      const next = wharfEdge(top);
      const shape: Point[] = [
        [x - 0.85, z],
        [x + 2.78, z],
        [next + 2.78, top],
        [next - 0.85, top],
      ];
      box(
        quay,
        shape.map((point) => vertex(point, Math.min(-0.32, ground(point) - 0.1))),
        shape.map((point) => vertex(point, wharfLevel(point[1]))),
        dockstone.clone().multiplyScalar(0.96 + 0.08 * Math.sin(z * 1.79) ** 2),
        surface.masonry,
      );
      const lip: Point[] = [
        [x - 0.98, z],
        [x - 0.3, z],
        [next - 0.3, top],
        [next - 0.98, top],
      ];
      box(
        quay,
        lip.map((point) => vertex(point, wharfLevel(point[1]) - 0.12)),
        lip.map((point) => vertex(point, wharfLevel(point[1]) + 0.039)),
        dockstone.clone().multiplyScalar(1.14),
      );
    }

    for (const [west, z] of [
      [32.35, 40.5],
      [38.2, 49.15],
      [39.7, 29.15],
    ] as const) {
      const bank = wharfEdge(z);
      const landward = bank + 1.72;
      const top = wharfLevel(z) + 0.055;
      const width = z === 40.5 ? 3.05 : 2.8;
      if (landward <= west + 2) continue;
      deckBox(quay, strip([west, z], [landward, z], width), top - 0.24, top - 0.042, piles);
      const plankCount = Math.ceil((landward - west) / 0.58);
      for (let i = 0; i < plankCount; i++) {
        const a = west + ((landward - west) * i) / plankCount;
        const b = west + ((landward - west) * (i + 1)) / plankCount;
        const plank = strip([a, z], [b, z], width);
        const color = timber.clone().multiplyScalar(0.85 + 0.24 * Math.sin(i * 1.79 + z) ** 2);
        const deck = plank.toReversed().map((point) => vertex(point, top));
        panel(quay, color, surface.timber, deck, [deck[0], deck[3]]);
      }
      for (let x = west + 0.14; x < landward; x += 2.55) {
        for (const side of [-1, 1]) {
          const base = z + side * (width / 2 - 0.15);
          const post = corners({ x, z: base, width: 0.32, depth: 0.3 });
          deckBox(quay, post, Math.min(-0.68, height(x, base) - 0.23), top + 0.32, piles);
          deckBox(quay, corners({ x, z: base, width: 0.38, depth: 0.36 }), top + 0.26, top + 0.37, timber);
          if (x + 2.27 < landward)
            brace(quay, [x + 0.12, base], [x + 2.26, base], top - 0.84, top - 0.1, 0.15, piles);
        }
      }
      for (const side of [-1, 1]) {
        const edge = z + side * (width / 2 - 0.064);
        deckBox(quay, strip([west, edge], [landward, edge], 0.135), top - 0.26, top + 0.021, piles);
      }
      const end = strip([west + 0.03, z - width * 0.63], [west + 0.03, z + width * 0.63], 1.15);
      deckBox(quay, end, top - 0.36, top + 0.012, timber);
      for (const side of [-1, 1]) {
        const at = [west + 0.3, z + side * width * 0.45];
        deckBox(
          quay,
          corners({ x: at[0], z: at[1], width: 0.17, depth: 0.17 }),
          top + 0.012,
          top + 0.35,
          piles,
        );
        deckBox(
          quay,
          corners({ x: at[0], z: at[1], width: 0.28, depth: 0.23 }),
          top + 0.28,
          top + 0.39,
          piles,
        );
      }
    }

    function street(path: readonly Point[], width: number, lift: number) {
      groundedRoad(
        path,
        width + 0.22,
        lift,
        cobble,
        (point) => ground(point) > 0.09 && inside(point, fabric),
        [0, 3],
      );
    }

    const portLane = ([x, z]: Point): Point => [
      x + 1.48 * Math.sin(z * 0.151) + 0.045 * (z - 44),
      z + 1.09 * Math.sin(x * 0.122 + 0.2) + 0.061 * (x - 82),
    ];
    const shoreRoad = Array.from(
      { length: 45 },
      (_, index): Point => [wharfEdge(index + 24) + 2.46, index + 24],
    );
    street(shoreRoad, 1.65, 0.11);
    const streets = [24.5, 32.8, 42.3, 51.2, 59.7, 67.9];
    const lanes = [57.5, 68.1, 78.7, 89.4, 100.0, 111.0];
    for (const [index, z] of streets.entries()) {
      const west = wharfEdge(z) + 2.45;
      street(
        [[west, z], ...lanes.filter((x) => x > west + 1).map((x) => portLane([x, z]))],
        index === 2 ? 2.25 : 1.22,
        0.081,
      );
    }
    for (const x of lanes)
      street(
        streets.map((z) => portLane([x, z])),
        x === 89.4 ? 1.83 : 1.09,
        0.058,
      );
    pavedArea({ x: 64.4, z: 44.4, width: 7.1, depth: 7.4 }, hardstand, 0.115, local, fabric);
    pavedArea({ x: 93.4, z: 49.4, width: 6.3, depth: 5.6 }, hardstand, 0.107, local, fabric);

    for (const z of [26.4, 33.8, 37.0, 53.7, 58.1, 64.5]) {
      const x = wharfEdge(z) + 7.25;
      house({ x, z, width: 5.8, depth: 2.75 }, 'gable', local, fabric, 1.75, portRoofs);
      house({ x: x + 6.4, z: z - 0.25, width: 5.05, depth: 2.55 }, 'hip', local, fabric, 1.56, portRoofs);
    }

    for (let row = 0; row < streets.length - 1; row++) {
      for (let col = 0; col < lanes.length - 1; col++) {
        const wx = lanes[col];
        const sz = streets[row];
        for (let lot = 0; lot < 3; lot++) {
          for (const side of [0, 1]) {
            const seed = randomFor(id + ':port:' + row + ',' + col + ',' + lot + ',' + side);
            const x = wx + 2.1 + lot * 3.16 + (seed() - 0.5) * 0.3;
            const z = sz + 2.02 + side * 3.83 + (seed() - 0.5) * 0.34;
            if (x < wharfEdge(z) + 16.6 || (x >= 90.4 && x <= 96.8 && z > 46.2 && z < 52.4)) continue;
            const roof = seed();
            house(
              { x, z, width: 2.3 + seed() * 0.52, depth: 1.64 + seed() * 0.66 },
              roof > 0.96 ? 'tower' : roof > 0.71 ? 'hip' : roof > 0.14 ? 'gable' : 'flat',
              portLane,
              fabric,
              roof > 0.96 ? 3.13 : 1.12 + seed() * 0.82,
              x > 80 ? harbourStreets : portRoofs,
            );
          }
        }
      }
    }

    // Short outer lanes continue to the houses behind the shore stores. Their
    // staggered edges frame the denser blocks without enclosing the port.
    for (const [x, z, angle, length] of [
      [54.8, 22.3, 0.12, 18],
      [54.2, 68.1, 0.47, 18],
      [82.0, 68.6, 0.17, 13],
    ]) {
      const align = ([u, v]: Point): Point => [
        x + u * Math.cos(angle) - v * Math.sin(angle),
        z + u * Math.sin(angle) + v * Math.cos(angle),
      ];
      const end = align([length, 0]);
      street([align([0, 0]), align([length * 0.6, 0]), end], 1.08, 0.066);
      const edge = z < 40 ? -1 : 1;
      for (let i = 0; i < Math.floor(length / 2.77); i++) {
        const seed = randomFor(id + ':edge:' + x + ',' + i);
        house(
          {
            x: 1.5 + i * 2.78,
            z: edge * (1.83 + seed() * 0.31),
            width: 1.92 + seed() * 0.36,
            depth: 1.78 + seed() * 0.53,
          },
          i % 3 === 1 ? 'hip' : 'gable',
          align,
          fabric,
          0.95 + seed() * 0.44,
          harbourStreets,
        );
      }
    }

    for (let i = 0; i < 17; i++) {
      const seed = randomFor('port-yard-' + i);
      const z = 41.7 + seed() * 5.4;
      const x = wharfEdge(z) + 3.62 + seed() * 8.22;
      const size = 0.3 + seed() * 0.59;
      if (height(x, z) < 0.13 || i % 6 === 0) continue;
      const footprint = corners({ x, z, width: size, depth: size * 0.88 });
      const y = ground([x, z]) + 0.12;
      const color = i % 3 ? timber : hardstand;
      levelStone(footprint, y - 0.12, y + size * 0.6, color, surface.timber);
      const lid = corners({ x, z, width: size + 0.045, depth: size * 0.88 + 0.045 });
      levelStone(lid, y + size * 0.53, y + size * 0.62, piles);
      if (i % 4 === 0)
        levelStone(
          corners({ x: x + 0.04, z, width: size * 0.63, depth: size * 0.73 }),
          y + size * 0.59,
          y + size * 1.04,
          color,
          surface.timber,
        );
    }

    function boat(x: number, z: number, length: number, beam: number, heading: number, rigged: boolean) {
      const place = ([along, athwart]: Point): Point => [
        x + along * Math.cos(heading) - athwart * Math.sin(heading),
        z + along * Math.sin(heading) + athwart * Math.cos(heading),
      ];
      const stations = [
        [-0.5, -0.03],
        [-0.28, -0.43],
        [0.17, -0.5],
        [0.41, -0.34],
        [0.5, 0],
        [0.41, 0.34],
        [0.17, 0.5],
        [-0.28, 0.43],
      ] as const;
      const ring = stations.map(([a, b]) => place([a * length, b * beam]));
      if (ring.some((point) => ground(point) > -0.17 || inside(point, fabric))) return;
      const rail = 0.42 + length * 0.031;
      const keel = stations.map(([a, b]) => place([a * length * 0.83, b * beam * 0.65]));
      const hull = new THREE.Color(rigged ? 0x755446 : 0x7b5b46);
      const inner = stations.map(([a, b]) => place([a * length * 0.91, b * beam * 0.86]));
      const floor = rail - 0.21;
      for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length;
        const [a, b, c, d] = [
          vertex(keel[i], -0.16),
          vertex(keel[j], -0.16),
          vertex(ring[j], rail),
          vertex(ring[i], rail),
        ];
        const bandY = -0.16 + (rail + 0.16) * 0.81;
        const port = vertex(linear(keel[i], ring[i], 0.81), bandY);
        const stern = vertex(linear(keel[j], ring[j], 0.81), bandY);
        panel(craft, hull, surface.timber, [a, port, stern, b]);
        panel(craft, piles, surface.timber, [port, d, c, stern]);
        face(craft, timber, d, vertex(inner[i], rail + 0.015), vertex(inner[j], rail + 0.015), c);
        face(
          craft,
          piles,
          vertex(inner[i], rail + 0.015),
          vertex(inner[i], floor),
          vertex(inner[j], floor),
          vertex(inner[j], rail + 0.015),
        );
      }
      const deck = inner.toReversed().map((point) => vertex(point, floor));
      panel(craft, timber, surface.timber, deck, [
        vertex(place([0, 0]), floor),
        vertex(place([1, 0]), floor),
      ]);
      for (const offset of rigged ? [-0.19, 0.2] : [0]) {
        const mast = corners({ x: offset * length, z: 0, width: 0.14, depth: 0.15 }).map(place);
        if (rigged) {
          const top = rail + length * (offset < 0 ? 0.5 : 0.42);
          deckBox(craft, mast, floor, top, piles);
          const yard = offset < 0 ? 0.29 : 0.22;
          const a = place([length * (offset - yard), -0.11]);
          const b = place([length * (offset + yard), -0.11]);
          brace(craft, a, b, top - 0.6, top - 0.46, 0.13, piles);
          brace(
            craft,
            linear(a, b, 0.13),
            linear(a, b, 0.85),
            top - 0.64,
            top - 0.58,
            0.2,
            new THREE.Color(0xb9a083),
          );
        }
        const bench = corners({ x: offset * length, z: 0, width: 0.37, depth: beam * 0.6 }).map(place);
        deckBox(craft, bench, floor + 0.014, rail + 0.07, piles);
      }
      if (rigged) {
        const cabin = corners({ x: length * 0.25, z: 0, width: length * 0.19, depth: beam * 0.57 }).map(
          place,
        );
        deckBox(craft, cabin, floor, rail + 0.52, timber);
      }
    }
    boat(40.2, 36.4, 9.6, 3.3, -0.065, true);
    boat(44.9, 53.3, 10.4, 3.25, -0.14, true);
    boat(35.3, 43.9, 4.65, 1.55, 0.25, false);
    boat(36.4, 26.05, 5.1, 1.7, -0.62, false);

    // Small clusters break up the outer edge of the illustrative street grid.
    // These carry no destination, route or narrative label.
    const planting: PlantInstance[] = [];
    const green = randomFor('harbour-gardens');
    for (const [cx, cz, size] of [
      [59, 14, 9],
      [80, 17, 7],
      [96, 14, 13],
      [118, 32, 9],
      [121, 55, 14],
      [107, 76, 15],
      [80, 78, 7],
      [56, 82, 5],
      [39, 88, 8],
      [131, 88, 19],
      [132, 11, 17],
    ]) {
      for (let n = 0; n < size * 2; n++) {
        const x = cx + (green() - 0.5) * size * 1.8,
          z = cz + (green() - 0.5) * size;
        const root = height(x, z);
        if (root < 0.22 || (x < 114 && z > 20 && z < 73) || (x < 76 && z > 67 && z < 78)) continue;
        const h = 1.65 + green() * 2.25;
        if (
          Math.min(
            height(x - 0.39 * h, z),
            height(x + 0.39 * h, z),
            height(x, z + 0.39 * h),
            height(x, z - 0.39 * h),
          ) < 0.1
        )
          continue;
        planting.push({
          x,
          y: root,
          z,
          height: h,
          bearing: green() * Math.PI * 2,
          form: root < 0.58 ? 2 : green() < 0.23 ? 1 : 0,
          shade: green(),
        });
      }
    }
    const grove = buildVegetation(planting, [], height);
    grove.object.name = 'Harbour gardens';
    grove.update(16, 0);
    group.add(grove.object);
  }

  function capustan() {
    const { circuit, gates, roads, insideTowers, drums, arch, cemeteries } = planOfCapustan;
    const pavingTint = new THREE.Color(0xc3a986);
    const brick = new THREE.Color(0x9e6449);
    const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const dry = (a: Point) => ground(a) > 0.05;
    const ring = (at: Point, r: number, n = 16): Point[] =>
      Array.from({ length: n }, (_, i) => {
        const angle = (i * Math.PI * 2) / n;
        return [at[0] + r * Math.cos(angle), at[1] + r * Math.sin(angle)];
      });
    // A thick rampart with round flanking bastions and four through passages.
    function drum(at: Point, r: number, h: number, bastion: boolean) {
      const base = ring(at, r);
      if (!base.every(dry)) return;
      const top = Math.max(...base.map(ground)) + h;
      const rim = ring(at, r + 0.045);
      const walls = bastion ? masonry : ashlar.clone().lerp(masonry, 0.38);
      box(
        buildings,
        base.map((pt) => vertex(pt, ground(pt) - 0.22)),
        base.map((pt) => vertex(pt, top)),
        walls,
        surface.masonry,
      );
      if (illustrated) {
        const foot = ring(at, r + 0.065);
        if (foot.every(dry))
          box(
            buildings,
            foot.map((pt) => vertex(pt, ground(pt) - 0.15)),
            foot.map((pt) => vertex(pt, ground(pt) + 0.28)),
            walls.clone().multiplyScalar(0.81),
            surface.masonry,
          );
        levelStone(ring(at, r + 0.06), top - 0.31, top - 0.22, walls.clone().multiplyScalar(0.84));
      }
      levelStone(rim, top - 0.13, top + 0.04, ashlar);
      if (bastion) {
        levelStone(ring(at, r * 0.8), top + 0.04, top + 0.07, shadow);
        for (let i = 0; i < 16; i += 2) levelStone(strip(rim[i], rim[i + 1], 0.19), top, top + 0.29, ashlar);
      } else {
        const roof = ring(at, r + 0.12);
        const crown = vertex(at, top + r * 0.79);
        if (illustrated) levelStone(roof, top - 0.006, top + 0.058, brick.clone().multiplyScalar(0.69));
        for (let i = 0; i < 16; i++)
          panel(buildings, i % 2 ? brick : brick.clone().multiplyScalar(0.94), surface.tile, [
            vertex(roof[i], top + 0.05),
            crown,
            vertex(roof[(i + 1) % 16], top + 0.05),
          ]);
        if (illustrated) levelStone(ring(at, 0.12, 6), crown[1] - 0.13, crown[1] + 0.11, ashlar);
      }
      for (let i = 1; i < 16; i += 2) opening(base[i], base[(i + 1) % 16], top - 0.72, top - 0.28, 0.5, 0.41);
    }
    function passage(at: Point, axis: Point, r: number) {
      const [a, b] = [-1, 1].map((sign) => [at[0] + sign * axis[0] * r, at[1] + sign * axis[1] * r] as Point);
      if (!dry(a) || !dry(b)) return;
      const y = Math.max(ground(a), ground(b));
      if (illustrated) {
        const normal: Point = [-axis[1], axis[0]];
        const atArch = (angle: number, depth: number, trim = 0): Vertex => {
          const span = Math.cos(angle) * (r + trim);
          return [
            at[0] + axis[0] * span + normal[0] * depth,
            y + 1.08 + Math.sin(angle) * (0.6 + trim),
            at[1] + axis[1] * span + normal[1] * depth,
          ];
        };
        for (let i = 0; i < 10; i++) {
          const from = (i * Math.PI) / 10,
            to = ((i + 1) * Math.PI) / 10;
          for (const depth of [-0.44, 0.44]) {
            const inner = [atArch(from, depth), atArch(to, depth)];
            const outer = [atArch(from, depth, 0.18), atArch(to, depth, 0.18)];
            const coping = outer.map(([x, , z]): Vertex => [x, y + 1.99, z]);
            const oriented = (points: Vertex[]) => (depth > 0 ? points.toReversed() : points);
            face(
              buildings,
              ashlar.clone().multiplyScalar(0.84 + (i % 3) * 0.07),
              ...oriented([...inner, ...outer.toReversed()]),
            );
            panel(buildings, masonry, surface.masonry, oriented([...outer, ...coping.toReversed()]), [
              outer[0],
              outer[1],
            ]);
          }
          face(
            buildings,
            masonry.clone().multiplyScalar(0.74),
            atArch(from, 0.44),
            atArch(to, 0.44),
            atArch(to, -0.44),
            atArch(from, -0.44),
          );
        }
      } else {
        levelStone(strip(a, b, 0.88), y + 1.52, y + 1.99, masonry);
      }
      levelStone(strip(a, b, 0.98), y + 1.97, y + 2.09, ashlar);
      for (const pt of [a, b]) drum(pt, r * 0.48, 2.54, true);
    }
    for (let i = 0; i < circuit.length; i++) {
      const a = circuit[i],
        b = circuit[(i + 1) % circuit.length],
        len = distance(a, b);
      const from = gates.some((g) => g === a) ? 1.5 : 0,
        end = len - (gates.some((g) => g === b) ? 1.5 : 0);
      for (let t = from; t + 0.01 < end; t += 2.6) {
        const x = linear(a, b, t / len),
          z = linear(a, b, Math.min(end, t + 2.6) / len);
        if (strip(x, z, 0.72).every(dry)) masonryStrip(x, z, 0.66, 1.36);
      }
      if (!gates.some((g) => g === a) && len > 3.3 && i % 2 === 1) drum(a, 0.83, 1.95, true);
    }
    gates.forEach((gate, i) => passage(gate, i % 2 ? [0, 1] : [1, 0], 1.5));
    passage(arch, [0.39, 0.92], 1.01);
    for (const center of insideTowers) drum(center, 0.8, 2.66, true);
    for (const [i, at] of drums.entries())
      drum(at, i < 3 ? 1.79 : i === 4 ? 1.68 : 1.11, i < 5 ? 2.58 : 1.66, false);
    if (illustrated) {
      for (const [index, path] of roads.entries()) {
        const external = index < 5;
        const fade: readonly [number, number] = [index > 8 ? 4 : 0, external || index > 10 ? 8 : 0];
        groundedRoad(path, external ? 1.47 : 1.22, 0.077 + (index % 3) * 0.009, pavingTint, dry, fade);
      }
      const courts = [
        { point: [355, 129], width: 3.8, depth: 2.1 },
        { point: [191, 274], width: 2.7, depth: 1.95 },
        { point: [518, 259], width: 2.9, depth: 1.8 },
        { point: [331, 327], width: 3.22, depth: 2.37 },
      ] as const;
      for (const { point, width, depth } of courts) {
        const [x, z] = planOfCapustan.projectCapustan(point);
        pavedArea({ x, z, width, depth }, pavingTint.clone().lerp(ashlar, 0.31), 0.064, local, circuit);
      }
    } else {
      for (const path of roads)
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1],
            b = path[i],
            length = distance(a, b);
          for (let t = 0; t < length; t += 0.58) {
            const edge = strip(
              linear(a, b, t / length),
              linear(a, b, Math.min(1, (t + 0.61) / length)),
              0.94,
            );
            if (edge.every(dry))
              face(paving, pavingTint, ...edge.reverse().map((pt) => vertex(pt, ground(pt) + 0.087)));
          }
        }
    }
    const reservedLots = [...drums, ...insideTowers, ...cemeteries, arch, ...gates];
    for (const pt of cemeteries) {
      for (const x of [-0.64, 0, 0.64])
        for (const z of [-0.5, 0.15, 0.8]) {
          const lot = corners({ x: pt[0] + x, z: pt[1] + z, width: 0.28, depth: 0.48 });
          const high = Math.max(...lot.map(ground));
          if (lot.every(dry)) levelStone(lot, high - 0.15, high + 0.19, ashlar);
        }
    }
    const green = planOfCapustan.projectCapustan([203, 156]);
    const trees: PlantInstance[] = [];
    for (let i = 0; i < 12; i++) {
      const at = linear(green, ring(green, 2.21, 12)[i], 0.37 + 0.6 * random());
      if (!dry(at)) continue;
      trees.push({
        x: at[0],
        z: at[1],
        y: ground(at),
        height: 1.22 + random() * 0.81,
        shade: random(),
        form: i % 4 === 0 ? 1 : 0,
        bearing: i * 2.41,
      });
    }
    const garden = buildVegetation(trees, [], height, closePlan);
    garden.object.name = 'The Green';
    garden.update(closePlan ? 12 : 4, 0);
    group.add(garden.object);
    const randomLot = randomFor('capustan lots');
    for (let row = 0; row < 18; row++)
      for (let col = 0; col < 23; col++) {
        const x = 41 + col * 1.8 + (randomLot() - 0.5) * 0.27;
        const z = 8.9 + row * 1.86 + (randomLot() - 0.5) * 0.22;
        const pt: Point = [x, z];
        if (
          signedDistance(circuit, x, z) < 1.62 ||
          distance(pt, green) < 2.7 ||
          roads.some((path) => waterLineDistance(path, x, z) < 1.45) ||
          reservedLots.some((a, i) => distance(pt, a) < (i < 5 ? 2.94 : 2.18))
        )
          continue;
        const parcel = randomFor(`capustan parcel ${row},${col}`);
        const lot = { x, z, width: 1.12 + randomLot() * 0.38, depth: 1.04 + randomLot() * 0.39 };
        const roof = randomLot() < 0.24 ? 'hip' : 'gable';
        const tall = 0.81 + randomLot() * 0.66;
        if (!illustrated) {
          house(lot, roof, local, circuit, tall, capustanPaints);
          continue;
        }
        const angle = (parcel() - 0.5) * 0.22 + (parcel() < 0.33 ? Math.PI * 0.5 : 0);
        const align: Projection = ([px, pz]) => [
          x + Math.cos(angle) * (px - x) - Math.sin(angle) * (pz - z),
          z + Math.sin(angle) * (px - x) + Math.cos(angle) * (pz - z),
        ];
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
        const x = (column + 0.5) * blockWidth;
        const z = row * blockDepth;
        if (Math.hypot(x / 32, z / 24) > 1.1) continue;
        const courtyard = random() < (site === 'inland' ? 0.58 : 0.32);
        if (courtyard) {
          pavedArea({ x, z, width: 2.9, depth: 2.15 }, stone.clone().multiplyScalar(1.04));
          if (random() < 0.69) plantedCourt(x + 0.82, z - 0.24);
        }
        for (const side of [-1, 1]) {
          for (let parcel = -1; parcel <= 1; parcel++) {
            const tx = x + parcel * (dense ? 2.36 : 3.07) + (random() - 0.5) * 0.39;
            const tz = z + side * (courtyard ? 2.48 : 1.99) + (random() - 0.5) * 0.32;
            // Reserve the same open parcels at every checkpoint to keep the seeded blocks stable.
            if (id === 'unta' && closePlan) {
              const [x, z] = toSite([tx, tz]);
              if (
                waterLineDistance(capitalApproach, x, z) < 2.95 ||
                capitalFountains.some(([cx, cz]) => Math.hypot(cx - x, cz - z) < 4.8)
              )
                continue;
            }
            if (Math.hypot(tx / 34, tz / 23) > 1.07 || random() < 0.065) continue;
            if (Math.abs(tx) < 4.35 && Math.abs(tz) < 4.45) continue;
            if (
              Math.abs(tx - (style < 0.5 ? blockWidth : -blockWidth)) < 2.95 &&
              Math.abs(tz - blockDepth) < 3.1
            )
              continue;
            const kind = random();
            const flat =
              site === 'inland' ? 0.55 : site === 'coast' || site === 'island' ? 0.1 : 0.23 + style * 0.31;
            const roof = profile
              ? kind < profile.flatShare
                ? 'flat'
                : kind < profile.flatShare + profile.hipShare
                  ? 'hip'
                  : 'gable'
              : kind > 0.962
                ? 'tower'
                : kind < flat
                  ? 'flat'
                  : kind > 0.79
                    ? 'hip'
                    : 'gable';
            const width = dense ? 1.56 + random() * 0.55 : 1.87 + random() * 0.82;
            house(
              { x: tx, z: tz, width, depth: 1.48 + random() * 0.95 },
              roof,
              toSite,
              undefined,
              undefined,
              profile,
            );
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
    for (const z of [44, 50, 56]) {
      let x = 96;
      while (x < 146 && height(x, z) > 0.02) x += 0.28;
      if (x >= 146 || x < 102) continue;
      const end = x + (z === 50 ? 10 : 7),
        start = x - 1.7;
      const width = z === 50 ? 2.4 : 1.7;
      if (
        [z - width / 2, z + width / 2].some(
          (v) => height(start, v) <= 0.12 || height(x + 2, v) > 0.03 || height(end, v) > 0.03,
        )
      )
        continue;
      const y = Math.max(0.45, height(start, z) + 0.14);
      const deck = corners({ x: (end + start) / 2, z, width: end - start, depth: width });
      box(
        quay,
        deck.map((p) => vertex(p, y - 0.32)),
        deck.map((p) => vertex(p, y)),
        timber,
        surface.timber,
      );
      for (let i = 0; i < 4; i++)
        for (const side of [-1, 1]) {
          const post = corners({
            x: start + 0.24 + (i * (end - start - 0.48)) / 3,
            z: z + side * (width / 2 - 0.09),
            width: 0.26,
            depth: 0.26,
          });
          box(
            quay,
            post.map((p) => vertex(p, -1)),
            post.map((p) => vertex(p, y + 0.36)),
            shadow,
            surface.timber,
          );
        }
      landings.push([start - 2, z]);
      groundedRoad(
        [
          [start - 2, z],
          [start + 0.15, z],
        ],
        width,
        0.08,
        ashlar,
        (p) => ground(p) > 0.03,
        [0, 0],
      );
      if (start > 113)
        for (const at of [start - 7, start - 12]) {
          house({ x: at, z: z - 2.1, width: 4.25, depth: 2.6 }, 'gable', (p) => p, undefined, 1.7);
        }
    }
    if (landings.length > 1) groundedRoad(landings, 2.5, 0.09, ashlar, (p) => ground(p) > 0.04, [0, 0]);
    for (const [x, z] of landings) {
      groundedRoad(
        [
          [90, z + 2],
          [99, z],
          [x, z],
        ],
        1.65,
        0.075,
        stone,
        (p) => ground(p) > 0.04,
        [4, 0],
      );
    }
  }

  function shoreLandings() {
    if (plan?.shore === undefined || site === 'river' || plan.shore > 25) return;
    const project = plan.project;
    const timber = new THREE.Color(0x9c805b);
    for (const x of [-13, 0, 14]) {
      let edge = 12;
      while (edge > -28 && ground(project(x, edge)) > 0.03) edge -= 0.34;
      if (edge <= -28 || edge > 4) continue;
      const end = edge - (x === 0 ? 6.2 : 4.2);
      const width = x === 0 ? 1.76 : 1.29;
      const start = edge + 1.25;
      if (ground(project(x, start)) <= 0.11 || ground(project(x, start)) > 0.97) continue;
      const path = (d: number) => [project(x - width / 2, d), project(x + width / 2, d)];
      if ([end, (end + edge) / 2, edge - 0.45].some((d) => path(d).some((pt) => ground(pt) >= 0.03)))
        continue;
      const corners = [...path(end), ...path(start).reverse()];
      const deck = Math.max(0.33, ground(project(x, start)) + 0.055);
      box(
        quay,
        corners.map((p) => vertex(p, -0.31)),
        corners.map((p) => vertex(p, deck)),
        timber,
        surface.timber,
      );
      for (const z of [end + 0.16, edge - 1.4, start - 0.34]) {
        for (const p of path(z)) {
          const post = [0, 1, 2, 3].map(
            (i) => [p[0] + (i === 0 || i === 3 ? -0.13 : 0.13), p[1] + (i < 2 ? -0.13 : 0.13)] as Point,
          );
          box(
            quay,
            post.map((s) => vertex(s, -0.15)),
            post.map((s) => vertex(s, deck + 0.31)),
            shadow,
            surface.timber,
          );
        }
      }
    }
  }

  function harbourDistrict() {
    // The printed city sheet gives both channels and the intervening strip.
    // Span lengths fit the exaggerated bank widths of the local drawing.
    const stonework = newBatch();
    function slab(
      shape: readonly Point[],
      low: number,
      high: number,
      tint: THREE.Color,
      finish: Surface = surface.masonry,
    ) {
      box(
        stonework,
        shape.map((point) => vertex(point, low)),
        shape.map((point) => vertex(point, high)),
        tint,
        finish,
      );
    }
    const weatheredStone = masonry.clone().multiplyScalar(0.81);
    const capstone = ashlar.clone().multiplyScalar(0.97);
    function bridge(x: number, z0: number, z1: number) {
      const length = z1 - z0;
      const north = Math.max(0.42, height(x, z0)) + 0.13;
      const south = Math.max(0.42, height(x, z1)) + 0.13;
      const deck = (z: number) => {
        const t = (z - z0) / length;
        return THREE.MathUtils.lerp(north, south, t) + 0.61 * Math.sin(t * Math.PI);
      };
      const width = 1.72;
      function bridgeCourse(
        from: number,
        to: number,
        across: number,
        thickness: number,
        low: (z: number) => number,
        high: (z: number) => number,
        tint: THREE.Color,
      ) {
        const shape = corners({ x: x + across, z: (from + to) / 2, width: thickness, depth: to - from });
        box(
          stonework,
          shape.map((point) => vertex(point, low(point[1]))),
          shape.map((point) => vertex(point, high(point[1]))),
          tint,
          surface.masonry,
        );
      }
      const midpoint = (z0 + z1) / 2;
      for (const [start, end] of [
        [z0, midpoint],
        [midpoint, z1],
      ]) {
        const arch = (z: number) => {
          const t = (z - start) / (end - start);
          const u = Math.min(1, Math.abs(t * 2 - 1) * 1.12);
          return -0.19 + Math.sqrt(1 - u * u) * 0.86;
        };
        for (let i = 0; i < 12; i++) {
          const from = THREE.MathUtils.lerp(start, end, i / 12),
            to = THREE.MathUtils.lerp(start, end, (i + 1) / 12);
          bridgeCourse(from, to, 0, width - 0.08, arch, (z) => deck(z) - 0.05, weatheredStone);
          const soffit = corners({ x, z: (from + to) / 2, width: width - 0.08, depth: to - from }).map(
            (point) => vertex(point, arch(point[1])),
          );
          panel(stonework, weatheredStone.clone().multiplyScalar(0.82), surface.masonry, soffit);
          for (const side of [-1, 1]) {
            bridgeCourse(
              from,
              to,
              side * 0.82,
              0.13,
              (z) => arch(z) - 0.045,
              (z) => arch(z) + 0.13,
              capstone.clone().multiplyScalar(0.86 + (i % 3) * 0.063),
            );
            bridgeCourse(
              from,
              to,
              side * 0.78,
              0.19,
              (z) => deck(z) - 0.12,
              (z) => deck(z) + 0.25,
              masonry,
            );
            bridgeCourse(
              from,
              to,
              side * 0.78,
              0.26,
              (z) => deck(z) + 0.24,
              (z) => deck(z) + 0.34,
              capstone,
            );
          }
          const walking = corners({ x, z: (from + to) / 2, width: width - 0.29, depth: to - from }).reverse();
          polygon(
            stonework,
            capstone,
            walking.map((point) => vertex(point, deck(point[1]))),
            walking.map(([px, pz]) => [px, pz, surface.paving, 1]),
          );
        }
      }
      const cutwater: Point[] = [
        [x - 1.21, midpoint],
        [x - 0.79, midpoint - 0.24],
        [x + 0.79, midpoint - 0.24],
        [x + 1.21, midpoint],
        [x + 0.79, midpoint + 0.24],
        [x - 0.79, midpoint + 0.24],
      ];
      slab(cutwater, Math.min(-1.15, height(x, midpoint) - 0.32), 0.38, weatheredStone);
      const shoulder = cutwater.map((point) => linear([x, midpoint], point, 0.82));
      box(
        stonework,
        cutwater.map((point) => vertex(point, 0.38)),
        shoulder.map((point) => vertex(point, deck(midpoint) - 0.1)),
        masonry,
        surface.masonry,
      );
      for (const [end, outward] of [
        [z0, -1],
        [z1, 1],
      ] as const) {
        const landing = end + outward * 1.18;
        const outer = Math.max(0.08, height(x, landing) + 0.07);
        const grade = (z: number) => THREE.MathUtils.lerp(deck(end), outer, (z - end) / (landing - end));
        bridgeCourse(
          Math.min(end, landing),
          Math.max(end, landing),
          0,
          width - 0.29,
          (z) => Math.min(-0.33, height(x, z) - 0.15),
          grade,
          capstone,
        );
        for (const side of [-1, 1]) {
          const buttress = corners({ x: x + side * 0.78, z: end, width: 0.43, depth: 0.42 });
          slab(buttress, Math.min(-0.54, height(x, end) - 0.2), deck(end) + 0.42, masonry);
        }
      }
    }
    for (const [x, start, end] of spans) bridge(x, start, end);
    for (const walk of walks) groundedRoad(walk, 1.33, 0.095, capstone, (p) => ground(p) > 0, [0, 0]);

    // Wide limestone treads bind the zigzag climb to the cliff. Their lower
    // edges sink into the grade, leaving risers only where the path steepens.
    for (let i = 3; i < rampartWay.length; i++) {
      const from = rampartWay[i - 1],
        to = rampartWay[i];
      const count = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.49);
      for (let step = 0; step < count; step++) {
        const a = linear(from, to, step / count),
          b = linear(from, to, (step + 1) / count);
        const tread = strip(a, b, 1.27);
        const levels = tread.map(ground);
        const top = Math.max(...levels) + 0.14;
        const tint = capstone.clone().multiplyScalar(0.87 + (step % 3) * 0.061);
        box(
          stonework,
          tread.map((p, j) => vertex(p, levels[j] - 0.14)),
          tread.map((p) => vertex(p, top)),
          tint,
          surface.masonry,
        );
      }
    }

    const timber = new THREE.Color(0xa17b51);
    const piles = new THREE.Color(0x624e3e);
    const wharfEdge = (z: number) => {
      for (let x = 84; x >= 78.5; x -= 0.15) {
        if (height(x, z) > 0.08) return x;
      }
      return 80.6;
    };
    const quayLevel = 0.49;
    for (let z = 40.7; z < 49.7; z += 0.75) {
      const next = z + 0.75;
      const east = wharfEdge(z) + 0.51,
        nextEast = wharfEdge(next) + 0.51;
      const edge: Point[] = [
        [east - 2.04, z],
        [east, z],
        [nextEast, next],
        [nextEast - 2.04, next],
      ];
      slab(edge, -0.47, quayLevel, weatheredStone);
      const lip: Point[] = [
        [east - 0.44, z],
        [east + 0.06, z],
        [nextEast + 0.06, next],
        [nextEast - 0.44, next],
      ];
      slab(lip, quayLevel - 0.11, quayLevel + 0.06, capstone);
    }
    for (const z of [42, 44.2, 46.4, 48.6]) {
      const start = wharfEdge(z) - 0.39;
      const reach = z === 46.4 ? 8.3 : 5.35;
      const end = start + reach;
      const width = z === 46.4 ? 1.57 : 1.2;
      const deck = quayLevel + 0.02;
      slab(strip([start, z], [end, z], width), deck - 0.29, deck - 0.05, piles, surface.timber);
      const planks = Math.ceil(reach / 0.4);
      for (let i = 0; i < planks; i++) {
        const a = start + (reach * i) / planks,
          b = start + (reach * (i + 1)) / planks - 0.019;
        const board = strip([a, z], [b, z], width)
          .reverse()
          .map((point) => vertex(point, deck));
        const tint = timber.clone().multiplyScalar(0.84 + Math.sin(i * 1.73 + z) ** 2 * 0.25);
        panel(stonework, tint, surface.timber, board, [board[0], board[3]]);
      }
      for (const side of [-1, 1]) {
        const edge = z + side * (width / 2 - 0.11);
        slab(strip([start, edge], [end, edge], 0.14), deck - 0.26, deck - 0.006, piles, surface.timber);
        for (let x = start + 0.65; x < end - 0.12; x += 1.7) {
          const post = corners({ x, z: edge, width: 0.23, depth: 0.23 });
          slab(post, Math.min(-1.15, height(x, edge) - 0.2), deck + 0.32, piles, surface.timber);
          slab(
            corners({ x, z: edge, width: 0.29, depth: 0.28 }),
            deck + 0.25,
            deck + 0.35,
            timber,
            surface.timber,
          );
          if (x + 1.7 >= end - 0.12) continue;
          const brace = strip([x, edge], [x + 1.7, edge], 0.13);
          const rise = [deck - 0.92, deck - 0.24, deck - 0.24, deck - 0.92];
          box(
            stonework,
            brace.map((point, i) => vertex(point, rise[i] - 0.14)),
            brace.map((point, i) => vertex(point, rise[i])),
            piles,
            surface.timber,
          );
        }
      }
    }
    for (let i = 0; i < 17; i++) {
      const x = 62 + (i % 6) * 0.88,
        z = 49.5 + Math.floor(i / 6) * 0.8 - 0.24 * (i % 6);
      const y = height(x, z);
      if (y <= 0.055 || walks.some((path) => waterLineDistance(path, x, z) < 0.88)) continue;
      gardens.push({
        x,
        y,
        z,
        height: 1.14 + 0.45 * (1 + Math.cos(i)),
        shade: (i * 0.67) % 1,
        bearing: i * 2.37,
        form: i % 4 === 0 ? 1 : 0,
      });
    }
    // Break the southern curtain on the axis of the river crossing.
    // The two gate drums share the same lintel, with a free passage below.
    const ridge = [15, 27, 39, 51, 58.15, 61.85, 74, 83].map(
      (x) => [x, 73.42 - 0.00165 * (x - 41) ** 2] as Point,
    );
    for (const [i, [x, z]] of ridge.entries()) {
      const gate = i === 4 || i === 5;
      const r = gate ? 1.03 : i % 3 === 0 ? 1.25 : 0.87;
      const y = ground([x, z]),
        top = y + (gate ? 3.17 : 2.14 + 0.31 * Math.cos(i));
      const ring = (width: number) =>
        Array.from(
          { length: 12 },
          (_, j): Point => [x + Math.sin((j * Math.PI) / 6) * width, z + Math.cos((j * Math.PI) / 6) * width],
        );
      slab(ring(r), y - 0.74, top, weatheredStone);
      slab(ring(r * 1.16), top - 0.22, top + 0.06, capstone);
      for (let k = 0; k < 8; k++) {
        const t = (k * Math.PI) / 4;
        slab(
          corners({ x: x + r * Math.cos(t), z: z + r * Math.sin(t), width: 0.36, depth: 0.36 }),
          top,
          top + 0.42,
          masonry,
        );
      }
      if (gate) {
        const eaves = ring(r * 0.95);
        const slate = new THREE.Color(0x424449);
        box(
          stonework,
          eaves.map((p) => vertex(p, top + 0.12)),
          ring(0.26).map((p) => vertex(p, top + 1.39)),
          slate,
          surface.tile,
        );
      }
    }
    for (let i = 1; i < ridge.length; i++) {
      if (i === 5) {
        const level = Math.max(ground(ridge[4]), ground(ridge[5]));
        const opening = strip(ridge[4], ridge[5], 1.27);
        slab(opening, level + 1.74, level + 2.33, masonry);
        panel(
          stonework,
          weatheredStone,
          surface.masonry,
          opening.map((p) => vertex(p, level + 1.74)),
        );
        slab(strip(ridge[4], ridge[5], 1.54), level + 2.32, level + 2.49, capstone);
        continue;
      }
      const part = strip(ridge[i - 1], ridge[i], 0.82);
      const floor = part.map((p) => vertex(p, ground(p) - 0.42));
      box(
        stonework,
        floor,
        part.map((p) => vertex(p, ground(p) + 1.23)),
        masonry,
        surface.masonry,
      );
      const coping = strip(ridge[i - 1], ridge[i], 1.04);
      box(
        stonework,
        coping.map((p) => vertex(p, ground(p) + 1.12)),
        coping.map((p) => vertex(p, ground(p) + 1.33)),
        capstone,
        surface.masonry,
      );
      const count = Math.ceil((ridge[i][0] - ridge[i - 1][0]) / 1.35);
      for (let j = 1; j < count; j++) {
        const a = linear(ridge[i - 1], ridge[i], j / count);
        const y = ground(a);
        slab(corners({ x: a[0], z: a[1] + 0.29, width: 0.61, depth: 0.43 }), y + 1.28, y + 1.69, masonry);
      }
    }
    group.add(mesh(stonework, 'River crossings, central quays and southern wall', true));
  }
  const placeHouse: Parameters<typeof buildLetheras>[1] = (lot, roof, project, wallHeight, paints) =>
    house(lot, roof, project, undefined, wallHeight, paints);
  if (closePlan && id === 'kharkanas') group.add(buildKharkanas(height, placeHouse));
  else if (closePlan && (id === 'hissar' || id === 'ehrlitan'))
    group.add(buildSevenPort(id, height, placeHouse));
  else if (closePlan && (id === 'aren' || id === 'saltoan')) group.add(buildGateTown(id, height, placeHouse));
  else if (closePlan && id === 'li-heng') group.add(buildLiHeng(height, placeHouse));
  else if (closePlan && id === 'coral') group.add(buildCoral(height, placeHouse, edition === 'later'));
  else if (id === 'capustan') capustan();
  else if (paleFootprint) walledTown(paleFootprint);
  else if (portSite) port(portSite);
  else {
    const riverCity =
      id === 'letheras' && (closePlan ? buildCentralLetheras : buildLetheras)(height, placeHouse);
    if (riverCity) group.add(riverCity);
    else {
      neighborhoods();
      if (id === 'unta' && closePlan) easternWharves();
      else shoreLandings();
      if (dense && closePlan) harbourDistrict();
    }
  }
  for (const terrain of reserved.filter((item) => hasIllustratedFootprint(id, item))) {
    if (id === 'malaz-city') keep(terrain.shape);
    if (id === 'unta') palace(terrain.shape, terrain.shape[0]);
  }

  if (closePlan && id === 'unta' && edition) capitalGardens();
  if (gardens.length) {
    const grove = buildVegetation(gardens, [], height);
    grove.object.name = 'Courtyard gardens';
    grove.update(16, 0);
    group.add(grove.object);
  }
  if (paving.vertices.length)
    group.add(mesh(paving, portSite ? 'Port streets' : 'Lanes and courts', false, illustrated));
  if (buildings.vertices.length) group.add(mesh(buildings, 'Walls and rooflines', true));
  if (quay.vertices.length) group.add(mesh(quay, 'Harbour quays', true));
  if (craft.vertices.length) group.add(mesh(craft, 'Moored craft', true));
  return group;
}
