import * as THREE from 'three';
import { vault } from '../../../assets/architecture/structure.ts';
import type { Point } from '../../../engine/series/atlas-types.ts';
import type { SceneLandmark } from '../../../engine/series/scene.ts';

// Small enough for the observed ground plan and approaches to remain visible.
const scale = 0.315;
// Lift the retaining courses to expose the crag, preserving keel clearance.
const shoulderRise = 0.45;

// The overhanging galleries and the top of the crag share this plan. The
// layout, including the axis of light, interprets the supplied painting.
// +Z is the front. The eastern spur is longer, the west shoulder higher.
const shoulder: Point[] = [
  [-0.45, 2.23],
  [0.45, 2.23],
  [1.45, 1.98],
  [2.26, 1.59],
  [2.79, 0.98],
  [3.46, 0.24],
  [3.38, -0.35],
  [2.38, -1.35],
  [1.64, -1.88],
  [0.37, -1.97],
  [-0.94, -2.18],
  [-2.1, -1.55],
  [-2.64, -0.91],
  [-3.31, -0.34],
  [-3.42, 0.32],
  [-2.61, 1.28],
  [-1.49, 1.96],
];

// Upper terraces rake back from the front gate to a high inner court.
function plan(size: number, setback: number): Point[] {
  return shoulder.map(([x, z]) => [size * x, size * z - setback]);
}

function basalt() {
  const vertices: number[] = [],
    colors: number[] = [];
  function face(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, colour: THREE.Color) {
    for (const p of [a, b, c]) {
      vertices.push(p.x, p.y, p.z);
      const depth = 0.68 + 0.32 * THREE.MathUtils.smoothstep(p.y, -2.7, -0.2);
      colors.push(colour.r * depth, colour.g * depth, colour.b * depth);
    }
  }
  // Jointed rock. A fracture persists down successive ledges before it
  // breaks off. Keep the close vertical fluting distinct from the wider
  // fracture planes, especially in the lee of the galleries.
  const rim: Point[] = [];
  shoulder.forEach(([x, z], i) => {
    const [u, v] = shoulder[(i + 1) % shoulder.length];
    const columns = Math.ceil(Math.hypot(u - x, v - z) / 0.21);
    for (let j = 0; j < columns; j++) rim.push([x + ((u - x) * j) / columns, z + ((v - z) * j) / columns]);
  });
  const strata = [
    [0.95, 0.06 + shoulderRise, 0, 0, 0],
    [0.985, -0.32 + shoulderRise, 0.025, 0.04, 0],
    [0.95, -0.58 + shoulderRise, 0.05, 0.065, -0.015],
    [1.014, -1.06, 0.056, 0.128, -0.03],
    [0.961, -1.51, 0.062, 0.17, -0.06],
    [0.884, -1.84, 0.077, 0.14, -0.14],
    [0.691, -2.38, 0.067, 0.13, -0.21],
    [0.36, -2.67, 0.05, 0.11, -0.29],
    [0.21, -2.88, 0.032, 0.075, -0.36],
  ];
  const layers = strata.map(([radius, y, rough, split, shift], k) =>
    rim.map(([x, z], i) => {
      const fault =
        0.46 * Math.sin(2.33 * i) + 0.43 * Math.cos(0.67 * i) + 0.39 * Math.cos(i * 1.26 + k * 0.54);
      const offset = Math.atan2(z, x);
      const ledge = Math.sin(offset * 5.0 + 0.38 * k) + 0.45 * Math.cos(7 * offset - 0.67 * k);
      const r = radius + rough * (1.34 * fault + 0.94 * ledge);
      const breakage =
        split * (0.91 * Math.sin(1.53 * i + k * 0.45) + 0.86 * Math.cos(i * 0.43 - k * 0.9) + 0.8 * ledge);
      return new THREE.Vector3(x * r + shift, y + breakage, z * r - shift * 0.3);
    }),
  );
  const summit = new THREE.Vector3(0, 0.06 + shoulderRise, 0),
    toe = new THREE.Vector3(-0.44, -3.16, 0.15);
  const stone = new THREE.Color('#767385');
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length;
    face(summit, layers[0][i], layers[0][j], stone);
    const seam = 0.68 + 0.2 * Math.sin(i * 2.33) + 0.13 * Math.cos(i * 0.93);
    for (let k = 1; k < layers.length; k++) {
      const top = layers[k - 1],
        foot = layers[k];
      const colour = stone.clone().multiplyScalar(seam * (0.86 + 0.18 * Math.sin(k * 1.71 + i * 0.14)));
      face(top[i], foot[i], top[j], colour);
      face(top[j], foot[i], foot[j], colour);
    }
    face(layers.at(-1)![i], toe, layers.at(-1)![j], stone);
  }

  // Uneven broken ends below the long joints. Bury the broad end of
  // each splinter in a ledge and leave a few long teeth at the keel.
  for (let i = 0; i < rim.length; i += 2) {
    const k = 3 + ((i * 7) % 5);
    const p = layers[k][i],
      a = Math.atan2(p.z, p.x + 0.2);
    const r = 0.055 + 0.095 * Math.cos(i * 1.32) ** 2;
    const cap = Array.from({ length: 5 }, (_, j) => {
      const t = a + (j * Math.PI * 2) / 5;
      return new THREE.Vector3(p.x + r * Math.cos(t), p.y + 0.05, p.z + r * Math.sin(t));
    });
    const end = new THREE.Vector3(
      p.x - 0.064,
      Math.max(-3.16, p.y - 0.22 - 0.55 * Math.sin(i * 2.32) ** 2),
      p.z + 0.035,
    );
    const root = new THREE.Vector3(p.x * 0.85, p.y + 0.28, p.z * 0.85);
    for (let j = 0; j < cap.length; j++) {
      const b = cap[(j + 1) % cap.length];
      face(root, b, cap[j], stone);
      face(cap[j], b, end, stone);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.98 }),
  );
  mesh.name = 'fractured basalt';
  mesh.receiveShadow = true;
  return mesh;
}

type Piece = [x: number, y: number, z: number, w: number, h: number, d: number, angle: number, color: string];

function buildPieces(
  name: string,
  pieces: Piece[],
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
) {
  const mesh = new THREE.InstancedMesh(geometry, material, pieces.length);
  const transform = new THREE.Object3D(),
    paint = new THREE.Color();
  pieces.forEach(([x, y, z, w, h, d, angle, color], i) => {
    transform.position.set(x, y, z);
    transform.rotation.y = angle;
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
    mesh.setColorAt(i, paint.set(color));
  });
  mesh.name = name;
  mesh.computeBoundingSphere();
  return mesh;
}

function citadel() {
  const ash = '#675c5a',
    silver = '#998a78',
    chalk = '#bfad8e',
    iron = '#49414b',
    slate = '#594e4b';
  const bronze = '#986338',
    gilt = '#c69956',
    recess = '#292331',
    light = '#ffcb73';
  const walls: Piece[] = [],
    arches: Piece[] = [],
    lights: Piece[] = [];
  // A local frame along a curtain. Depth is measured outward from the
  // wall. Keeping all the heights absolute ties the stairs to the sills.
  function bay(x: number, z: number, angle = 0) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    function put(
      u: number,
      v: number,
      base: number,
      top: number,
      w: number,
      d: number,
      colour: string,
      batch = walls,
    ) {
      batch.push([x + u * c + v * s, (base + top) / 2, z - u * s + v * c, w, top - base, d, angle, colour]);
    }
    function opening(u: number, v: number, base: number, top: number, w: number, d: number, stone: string) {
      const spring = top - 0.52 * w;
      put(u, v, spring, top, w, d, stone, arches);
      for (const pier of [-1, 1]) {
        const edge = u + pier * 0.45 * w;
        put(edge, v, base, spring, 0.1 * w, d, stone);
        put(edge, v, spring - 0.038, spring, 0.15 * w, d + 0.035, chalk);
      }
    }
    return { put, opening };
  }

  // Silver galleries projecting beyond the dark lip. The outer piers
  // hang down into deep rock joints. Omit bays at the two pointed spurs.
  const paving: number[] = [];
  function curtain(outline: Point[], tier: number, base: number, top: number) {
    const stone = [ash, silver, chalk, silver][tier];
    outline.forEach(([x, z], i) => {
      const [u, v] = outline[(i + 1) % outline.length];
      paving.push(0, top, 0, x, top, z, u, top, v);
      const w = Math.hypot(u - x, v - z),
        angle = Math.atan2(z - v, u - x);
      const { put, opening } = bay((u + x) / 2, (v + z) / 2, angle);
      const edge = tier === 0,
        gate = i === 0;
      const arcaded = edge ? [1, 2, 3, 7, 9, 10, 12, 15, 16].includes(i) : tier === 2;
      const lip = edge ? 0.21 : 0.095;
      const bottom = edge ? (arcaded || gate ? -0.76 : -0.26) - 0.12 * Math.sin(i * 2) ** 2 : base;
      put(0, -0.085, bottom, top - 0.03, w + 0.065, 0.18, arcaded || gate ? recess : stone);
      put(0, 0, top - 0.082, top - 0.03, w + 0.085, lip * 2, slate);
      put(0, 0, top - 0.034, top + 0.009, w + 0.11, lip * 2 + 0.05, tier === 1 ? gilt : chalk);
      if (gate) return;
      if (arcaded) {
        const n = Math.max(2, Math.round(w / (edge ? 0.31 : 0.235))),
          span = w / n;
        for (let floor = 0; floor < (edge ? 2 : 1); floor++) {
          const head = top - 0.08 - floor * 0.405,
            sill = edge ? head - 0.39 : base;
          put(0, 0.075, sill - 0.035, sill, w + 0.04, 0.23, ash);
          for (let j = 0; j < n; j++) {
            const p = (j + 0.5) * span - w / 2;
            opening(p, edge ? 0.155 : 0.092, sill, head, span, 0.079, floor ? ash : silver);
            if ((j + i * 3 + floor) % 5 === 1)
              put(p, 0.014, sill + 0.042, head - 0.16, 0.045, 0.029, light, lights);
          }
        }
      } else if (edge) {
        // Interrupted flanks leave the underlying rock visible beside
        // the long flights, between the short bronze-clad brackets.
        for (const side of [-1, 1]) {
          const p = side * w * 0.27;
          put(p, 0.044, bottom - 0.19, top - 0.04, 0.108, 0.18, iron);
          put(p, 0.136, bottom - 0.03, top - 0.1, 0.046, 0.018, bronze);
        }
      } else if (tier === 1) {
        for (const side of [-1, 1]) {
          const p = side * w * 0.24;
          put(p, 0, base + 0.04, top - 0.15, 0.095, 0.025, iron);
          put(p, 0.021, base + 0.16, top - 0.18, 0.025, 0.025, light, lights);
        }
        put(0, 0.011, base, base + 0.09, w + 0.04, 0.15, ash);
      }
      if (tier === 3) {
        put(0, 0, base + 0.024, top - 0.083, w * 0.44, 0.04, iron);
        put(
          0,
          0.022,
          base + 0.06,
          top - 0.11,
          w * 0.116,
          0.024,
          i % 3 ? bronze : light,
          i % 3 ? walls : lights,
        );
        return;
      }
      const rib = bay(x, z, angle).put;
      const toe = edge ? bottom - 0.12 - 0.32 * Math.sin(1.15 * i) ** 2 : base - 0.04;
      rib(0, 0.02, toe, top + 0.073, edge ? 0.132 : 0.084, lip * 2, edge ? ash : silver);
      rib(0, 0.012, top + 0.05, top + 0.11, edge ? 0.16 : 0.118, lip * 2 + 0.02, chalk);
      if (edge) {
        rib(0, -0.11, toe - 0.06, bottom + 0.18, 0.181, 0.56, iron);
        rib(0, 0.15, bottom - 0.04, top + 0.068, 0.067, 0.13, silver);
        rib(0, 0.23, bottom + 0.04, top - 0.15, 0.028, 0.041, bronze);
      }
    });
  }
  curtain(shoulder, 0, -0.75, 0.14);
  curtain(plan(0.785, 0.27), 1, 0.1, 0.84);
  curtain(plan(0.575, 0.46), 2, 0.81, 1.29);
  curtain(plan(0.36, 0.55), 3, 1.25, 1.71);

  // Square-cut watchtowers with deep lantern chambers, offset vanes and
  // a dark inset parapet. Their broad backs brace the tier behind them.
  function tower(
    x: number,
    z: number,
    angle: number,
    width: number,
    base: number,
    top: number,
    stone: string,
  ) {
    const { put } = bay(x, z, angle);
    const d = width * 0.83;
    put(0, 0, base, top - 0.08, width, d, stone);
    put(0, 0, base, base + 0.12, width + 0.063, d + 0.07, ash);
    put(0, 0, top - 0.14, top - 0.069, width + 0.064, d + 0.064, slate);
    put(0, 0, top - 0.075, top, width + 0.097, d + 0.093, chalk);
    put(0, 0, top, top + 0.017, width - 0.021, d - 0.032, iron);
    put(0, 0, top + 0.016, top + 0.038, width * 0.39, d * 0.46, bronze);
    if (top - base > 0.76) {
      put(0, 0, top - 0.37, top - 0.342, width + 0.024, d + 0.096, bronze);
      for (const side of [-1, 1]) put(side * width * 0.5, 0, base + 0.21, top - 0.16, 0.035, d * 0.34, iron);
    }
    for (const side of [-1, 1]) {
      put(width * 0.433 * side, 0, base + 0.055, top + 0.085, width * 0.178, d + 0.055, silver);
      put(width * 0.433 * side, 0, top, top + 0.095, width * 0.19, d + 0.066, chalk);
      const wall = bay(x, z, side === 1 ? angle : angle + Math.PI);
      wall.put(0, d / 2, base + 0.16, top - 0.139, width * 0.43, 0.024, recess);
      wall.put(0, d / 2 + 0.017, top - 0.31, top - 0.17, width * 0.135, 0.027, light, lights);
    }
  }
  for (const [x, z, angle, w, base, top] of [
    [-2.51, 0.85, -0.85, 0.45, -0.23, 0.97],
    [-1.52, 1.71, -0.37, 0.35, -0.28, 0.69],
    [1.57, 1.63, 0.39, 0.39, -0.26, 0.76],
    [2.61, 0.85, 0.8, 0.42, -0.23, 0.58],
    [2.16, -1.32, 2.36, 0.45, -0.28, 1.06],
    [0.34, -1.78, 3.13, 0.37, -0.27, 0.67],
    [-1.32, -1.61, 3.49, 0.51, -0.3, 0.84],
    [-2.75, -0.49, -1.92, 0.38, -0.2, 0.71],
    [-1.72, 0.77, -0.47, 0.37, 0.25, 1.43],
    [1.54, 0.85, 0.39, 0.33, 0.2, 1.31],
    [2.03, -0.28, 1.53, 0.39, 0.2, 1.18],
    [-1.18, -1.37, 3.4, 0.49, 0.23, 1.64],
    [0.81, -1.48, 2.95, 0.32, 0.23, 1.51],
  ])
    tower(x, z, angle, w, base, top, base < 0 ? ash : silver);

  // Outboard steps project over the air on the two long flanks.
  for (const side of [-1, 1]) {
    const { put } = bay(3 * side, 0, (side * Math.PI) / 2);
    for (let n = 0; n < 5; n++) {
      put(0, 0.08 + n * 0.134, -0.19, 0.465 - 0.097 * n, 0.89 - n * 0.105, 0.3, n % 2 ? silver : ash);
      put(0, 0.08 + n * 0.134, 0.45 - 0.097 * n, 0.48 - 0.097 * n, 0.94 - n * 0.105, 0.315, chalk);
    }
  }

  // The great landing breaks through the galleries. A bright line of
  // thresholds rises from a gold lantern to the summit court.
  const { put, opening } = bay(0, 2.23);
  put(0, 0.08, -1.27, -0.65, 0.95, 0.52, iron);
  put(0, 0.16, -0.71, -0.64, 1.02, 0.56, silver);
  put(0, 0.06, -0.64, 0.06, 0.72, 0.11, recess);
  opening(0, 0.286, -0.64, 0.102, 0.74, 0.23, bronze);
  put(0, 0.154, -0.64, -0.071, 0.11, 0.032, light, lights);
  put(0, 0.11, 0.06, 0.188, 1.04, 0.68, bronze);
  put(0, 0.12, 0.172, 0.213, 1.09, 0.7, gilt);
  for (const side of [-1, 1]) {
    put(0.43 * side, 0.165, -1.52, 0.39, 0.174, 0.42, ash);
    put(0.43 * side, 0.365, -1.22, 0.42, 0.08, 0.092, silver);
    put(0.43 * side, 0.186, 0.327, 0.405, 0.193, 0.437, chalk);
    put(0.169 * side, 0.147, 0.2, 1.011, 0.062, 0.13, bronze);
  }
  put(0, 0.14, 0.207, 0.91, 0.181, 0.126, '#ffe996', lights);
  put(0, 0.14, 0.872, 0.962, 0.46, 0.28, gilt);
  put(0, 0.14, 0.96, 1.08, 0.233, 0.192, chalk);
  for (const [outer, inner, from, to] of [
    [2.23, 1.48, 0.14, 0.85],
    [1.48, 0.82, 0.85, 1.3],
    [0.82, 0.26, 1.3, 1.72],
  ]) {
    const steps = Math.round((to - from) / 0.065);
    for (let i = 0; i < steps; i++) {
      const depth = (outer - inner) / steps,
        level = from + ((to - from) * (i + 1)) / steps;
      const step = bay(0, outer - depth * (i + 0.5)).put;
      step(0, 0, from - 0.025, level, 0.456, depth + 0.006, ash);
      step(0, 0, level, level + 0.011, 0.089, depth + 0.01, '#ffe59c', lights);
      for (const side of [-1, 1])
        step(0.225 * side, 0, level - 0.108, level + 0.057, 0.053, depth + 0.009, bronze);
    }
  }

  // High court, crossing galleries and two unequal skyline accents.
  const hall = bay(0, -0.68).put;
  hall(0, 0, 1.68, 1.993, 1.16, 0.54, silver);
  hall(0, 0, 1.982, 2.021, 1.22, 0.63, chalk);
  hall(0, 0, 2.02, 2.043, 1.075, 0.496, ash);
  hall(0, 0.285, 1.692, 1.99, 0.15, 0.082, light, lights);
  for (const side of [-1, 1]) {
    const walk = bay(side * 0.75, -0.526, (side * Math.PI) / 2);
    for (let i = 0; i < 3; i++) walk.opening((i - 1) * 0.21, 0, 1.68, 1.959, 0.21, 0.16, silver);
    walk.put(0, 0, 1.95, 2.013, 0.82, 0.26, chalk);
    tower(side * 0.74, -0.86, side * 0.08, 0.315, 1.42, side === 1 ? 2.098 : 2.42, silver);
    tower(side * 0.74, -0.14, side * 0.16, 0.32, 1.43, side === 1 ? 2.128 : 1.978, silver);
  }
  tower(0.307, -0.657, 0, 0.309, 1.8, 2.728, chalk);
  tower(-0.295, -0.865, 0, 0.229, 1.81, 2.242, silver);
  tower(-1.255, -0.12, -0.18, 0.24, 0.96, 1.733, ash);
  tower(1.236, -0.56, 0.16, 0.317, 1.048, 1.903, ash);
  for (const side of [-1, 1]) {
    hall(0.205 * side, 0.276, 1.71, 1.99, 0.071, 0.093, bronze);
    hall(0.412 * side, 0.272, 1.71, 1.953, 0.13, 0.042, iron);
  }

  // Shadow the foot of each stone and pick up a little more light at
  // the top cut. No distant texture requests for a released landmark.
  const stoneMaterial = new THREE.MeshStandardMaterial({ roughness: 0.93, vertexColors: true });
  function weather(geometry: THREE.BufferGeometry) {
    const positions = geometry.getAttribute('position'),
      tones = [];
    for (let i = 0; i < positions.count; i++) {
      const tone = 0.88 + 0.52 * positions.getY(i) + 0.19 * positions.getX(i);
      tones.push(tone, tone, tone);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
    return geometry;
  }
  const courts = new THREE.BufferGeometry();
  courts.setAttribute('position', new THREE.Float32BufferAttribute(paving, 3));
  courts.computeVertexNormals();
  const terraces = new THREE.Mesh(courts, new THREE.MeshStandardMaterial({ color: slate, roughness: 0.97 }));
  terraces.name = 'terrace pavements';
  const group = new THREE.Group();
  group.name = 'silver citadel';
  group.position.y = shoulderRise;
  group.add(
    terraces,
    buildPieces('curtains and hanging piers', walls, weather(new THREE.BoxGeometry()), stoneMaterial),
    buildPieces('arcades', arches, weather(vault()), stoneMaterial),
    buildPieces('axial lantern and windows', lights, new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()),
    lanternHaze(),
  );
  return group;
}

// Feather the two recessed light sources in camera space. Keep depth
// testing on, so that solid stone hides the glow from the opposite side.
function lanternHaze() {
  const geometry = new THREE.BufferGeometry();
  const positions: number[] = [],
    coords: number[] = [];
  for (const [y, z, radius] of [
    [0.55, 2.49, 0.65],
    [0.27, 2.52, 0.54],
    [1.87, -0.32, 0.39],
  ]) {
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      positions.push(0, y, z);
      coords.push(u, v, radius);
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('ray', new THREE.Float32BufferAttribute(coords, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 ray;
      varying vec2 offset;
      void main(){
        offset=ray.xy;
        vec4 center=modelViewMatrix*vec4(position,1.0);
        center.xy+=offset*ray.z*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader: `
      varying vec2 offset;
      void main(){
        float falloff=max(1.0-length(offset),0.0);
        gl_FragColor=vec4(1.0,.49,.11,.54*falloff*falloff);
        #include <colorspace_fragment>
      }`,
  });
  const haze = new THREE.Mesh(geometry, material);
  haze.name = 'lantern haze';
  return haze;
}

function shadow() {
  const geometry = new THREE.PlaneGeometry(9.8, 7.5, 10, 8)
    .rotateX(-Math.PI / 2)
    .translate(1, 0, 0.62)
    .scale(scale, 1, scale);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    vertexShader: `
      varying vec2 ellipse;
      void main() {
        ellipse = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 ellipse;
      void main() {
        float shade = 1.0 - smoothstep(0.15, 1.0, length(ellipse));
        gl_FragColor = vec4(0.016, 0.023, 0.041, shade * 0.49);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'soft ground shadow';
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  return mesh;
}

export function buildMoonsSpawn(): SceneLandmark {
  const object = new THREE.Group(),
    mountain = new THREE.Group(),
    shade = shadow();
  object.name = 'mobile landmark';
  mountain.name = 'airborne fortress';
  mountain.add(basalt(), citadel());
  mountain.scale.setScalar(scale);
  mountain.rotation.y = -0.22;
  object.add(mountain, shade);
  const surface = shade.geometry.getAttribute('position');
  return {
    object,
    placeAbove(ground) {
      let crest = ground(0, 0);
      for (let i = 0; i < surface.count; i++) {
        const x = surface.getX(i),
          z = surface.getZ(i),
          grade = ground(x, z);
        surface.setY(i, grade + 0.045);
        if (x * x + z * z < 8 * scale * scale) crest = Math.max(crest, grade);
      }
      surface.needsUpdate = true;
      mountain.position.y = crest + 6.4 * scale;
    },
  };
}
