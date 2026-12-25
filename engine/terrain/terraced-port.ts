import * as THREE from 'three';
import type { Point } from '../series/atlas-types.ts';

type Sample = (x: number, z: number) => number;
type Size = [width: number, height: number, depth: number];
type Piece = { at: Point; base: number; size: Size; color: string; yaw: number };

// A schematic dry-side circuit. The north and west runs follow the river and bay.
const circuit: Point[] = [
  [44, 32],
  [60, 30],
  [81, 32],
  [100, 35],
  [101, 58],
  [94, 70],
  [53, 73],
  [37, 65],
  [39, 49],
];
const bricks = ['#bb7f56', '#c0836a', '#d2a172', '#cfb288', '#a76a58', '#c2966e'];
const trims = ['#e8c899', '#bd846b', '#ead2ac', '#d7b17c'];
const roofs = ['#ab6247', '#be855c', '#bf995d', '#9c7762', '#a46051', '#c99e76'];
const foliage = ['#65734c', '#869458', '#99a061'];
const homes = [
  [48, 36, 3.4, 3.3, 3.1],
  [54, 36, 4, 3.8, 2.8],
  [61, 35, 4.3, 3.2, 3.8],
  [68, 35, 4.5, 3.3, 2.6],
  [77, 37, 3.4, 3.8, 3.3],
  [83, 38, 3.6, 4, 3.1],
  [91, 40, 4.5, 4.6, 3.5],
  [96, 42, 3, 3.4, 2.7],
  [45, 43, 3.3, 4, 2.8],
  [51, 43, 3.4, 3.5, 2.4],
  [57, 44, 4.4, 4.6, 3.9],
  [50, 49, 3.7, 4.2, 2.8],
  [58, 51, 3.4, 3.9, 3.3],
  [88, 45, 4.5, 3.8, 3.2],
  [94, 48, 3.6, 3.2, 2.6],
  [44, 55, 4.3, 4.5, 3.1],
  [49, 54, 3, 3.2, 2.6],
  [47, 61, 4.1, 3.6, 3.8],
  [45, 65, 3.1, 3.4, 2.4],
  [62, 61, 3.7, 4, 3.3],
  [70, 61, 4.2, 3.7, 2.4],
  [77, 61, 4.7, 3.8, 3.4],
  [83, 58, 3.5, 4.1, 2.7],
  [95, 55, 3.7, 3.4, 3.2],
  [95, 62, 4.2, 3.5, 2.8],
  [89, 64, 4, 3.6, 3.3],
  [52, 66, 4, 3.2, 2.9],
  [59, 67, 3.6, 3.2, 3.3],
  [66, 68, 4.4, 3.4, 3.7],
  [82, 67, 4, 3.2, 2.7],
];

function instanceBatch(label: string, geometry: THREE.BufferGeometry, pieces: Piece[]) {
  const mesh = new THREE.InstancedMesh(
    geometry,
    new THREE.MeshStandardMaterial({ roughness: 0.91 }),
    pieces.length,
  );
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  for (const [
    i,
    {
      at: [x, z],
      base,
      size,
      yaw,
      color: shade,
    },
  ] of pieces.entries()) {
    transform.position.set(x, base + size[1] / 2, z);
    transform.rotation.y = yaw;
    transform.scale.set(...size);
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
    mesh.setColorAt(i, color.set(shade));
  }
  mesh.name = label;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

export function buildTerracedPort(
  center: Point,
  dry: Sample,
  height: Sample,
  stage: 'citadel' | 'terraces',
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Terraced port';
  const shift = ([x, z]: Point): Point => [x + center[0] - 60, z + center[1] - 45];
  const box: Piece[] = [],
    roof: Piece[] = [],
    bastion: Piece[] = [],
    pyramid: Piece[] = [],
    plants: Piece[] = [],
    domes: Piece[] = [];
  const advanced = stage === 'terraces';
  const add = (parts: Piece[], at: Point, base: number, size: Size, color: string, yaw = 0) =>
    parts.push({ at, base, size, color, yaw });

  function foundation([x, z]: Point, width: number, depth: number, yaw = 0) {
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    let low = Infinity,
      high = -Infinity;
    for (const u of [-0.5, 0, 0.5])
      for (const v of [-0.5, 0, 0.5]) {
        const a = x + u * width * cos + v * depth * sin;
        const b = z - u * width * sin + v * depth * cos;
        if (dry(a, b) < 0.15) return;
        const level = height(a, b);
        low = Math.min(low, level);
        high = Math.max(high, level);
      }
    return { low: low - 0.2, high: high + 0.08 };
  }

  const lanes: number[] = [];
  function street(points: Point[], width: number) {
    const local = points.map(shift);
    for (let i = 1; i < local.length; i++) {
      const [x, z] = local[i - 1],
        [endX, endZ] = local[i];
      const distance = Math.hypot(endX - x, endZ - z);
      const dx = (endX - x) / distance,
        dz = (endZ - z) / distance;
      const count = Math.ceil(distance / 1.1);
      const row = (j: number, side: number): Point => [
        x + (dx * distance * j) / count + (dz * side * width) / 2,
        z + (dz * distance * j) / count - (dx * side * width) / 2,
      ];
      for (let j = 0; j < count; j++) {
        const a = row(j, -1),
          b = row(j, 1),
          c = row(j + 1, -1),
          d = row(j + 1, 1);
        if ([a, b, c, d].some((p) => dry(...p) <= 0.2)) continue;
        for (const [u, v] of [a, c, b, b, c, d]) lanes.push(u, height(u, v) + 0.055, v);
      }
    }
  }

  street(
    [
      [42, 49],
      [54, 48],
      [61, 48],
    ],
    1.7,
  );
  street(
    [
      [46, 39.5],
      [61, 39.5],
      [78, 40],
      [94, 43],
      [100.6, 47],
      [108, 49],
      [114, 53],
    ],
    1.55,
  );
  street(
    [
      [41, 59],
      [51, 60],
      [61, 63.5],
      [73, 64],
    ],
    1.7,
  );
  street(
    [
      [74.5, 59],
      [74.5, 68],
      [73.5, 73],
      [77, 83],
    ],
    2.1,
  );
  street(
    [
      [79, 63.5],
      [91, 59],
      [98, 48],
    ],
    1.25,
  );

  for (const [i, start] of circuit.entries()) {
    const [x, z] = shift(start),
      [endX, endZ] = shift(circuit[(i + 1) % circuit.length]);
    const distance = Math.hypot(endX - x, endZ - z);
    const dx = (endX - x) / distance,
      dz = (endZ - z) / distance,
      yaw = -Math.atan2(dz, dx);
    const wallHeight = i < 3 ? 4.3 : 3.7;
    const station = (d: number): Point => [x + dx * d, z + dz * d];
    const gate = i === 3 || i === 5;
    const gateCenter = i === 3 ? distance * 0.52 : distance * 0.5;
    const cuts = gate
      ? [
          [0, gateCenter - 1.6],
          [gateCenter + 1.6, distance],
        ]
      : [[0, distance]];
    for (const [from, to] of cuts) {
      const count = Math.ceil((to - from) / 1.75),
        length = (to - from) / count;
      for (let j = 0; j < count; j++) {
        const at = station(from + (j + 0.5) * length),
          w = length + 0.055;
        const land = foundation(at, w, 1.65, yaw);
        if (!land) continue;
        const top = height(...at) + wallHeight;
        add(
          box,
          at,
          land.low,
          [w, top - land.low, 1.45],
          bricks[(i + Math.floor(j / 3)) % bricks.length],
          yaw,
        );
        add(roof, at, top - 0.15, [w, 0.25, 1.63], trims[i % trims.length], yaw);
        add(box, at, top + 0.1, [0.57, 0.45, 1.37], trims[(i + 1) % trims.length], yaw);
      }
    }
    if (gate) {
      const at = station(gateCenter),
        land = foundation(at, 3.22, 1.55, yaw);
      if (land) add(box, at, land.high + 2.35, [3.45, 1.19, 1.55], trims[0], yaw);
    }
    const towerStations = [0];
    if (gate) towerStations.push(gateCenter - 2.8, gateCenter + 2.8);
    else if (distance > 17) towerStations.push(distance * 0.52);
    for (const d of towerStations) {
      const at = station(d),
        width = d === 0 ? 3.7 : 2.9;
      const land = foundation(at, width, width);
      if (!land) continue;
      const top = land.high + wallHeight + (d === 0 ? 2.3 : 1.5);
      add(bastion, at, land.low, [width, top - land.low, width], bricks[(i + 2) % bricks.length]);
      add(bastion, at, top - 0.2, [width + 0.36, 0.42, width + 0.36], trims[i % trims.length]);
      for (let tooth = 0; tooth < 8; tooth++) {
        const a = (tooth * Math.PI) / 4,
          radius = width * 0.44;
        const spot: Point = [at[0] + Math.cos(a) * radius, at[1] + Math.sin(a) * radius];
        if (dry(...spot) > 0.25) add(box, spot, top + 0.22, [0.4, 0.6, 0.48], trims[2], -a);
      }
    }
  }

  for (const [i, [x, z, width, depth, rise]] of homes.entries()) {
    const at = shift([x, z]),
      yaw = (((i * 13) % 7) - 3) * 0.075;
    const land = foundation(at, width + 0.18, depth + 0.18, yaw);
    if (!land) continue;
    const top = land.high + rise;
    add(box, at, land.low, [width, top - land.low, depth], bricks[i % bricks.length], yaw);
    add(roof, at, top - 0.18, [width + 0.16, 0.32, depth + 0.16], roofs[i % roofs.length], yaw);
    add(box, at, top + 0.13, [width * 0.94, 0.37, depth * 0.94], trims[i % trims.length], yaw);
    add(roof, at, top + 0.29, [width * 0.73, 0.19, depth * 0.73], roofs[(i + 3) % roofs.length], yaw);
    if (i % 5 === 0)
      add(domes, at, top + 0.32, [width * 0.72, 1.8, depth * 0.72], i % 2 ? '#7a8c77' : '#c2a269');
    const south: Point = [at[0] + (Math.sin(yaw) * depth) / 2, at[1] + (Math.cos(yaw) * depth) / 2];
    add(box, south, land.high, [0.67, 1.23, 0.14], '#4c352c', yaw);
    for (const side of [-1, 1]) {
      const sideStep = width * 0.27 * side;
      const window: Point = [south[0] + Math.cos(yaw) * sideStep, south[1] - Math.sin(yaw) * sideStep];
      add(box, window, top - 1.15, [0.41, 0.62, 0.13], '#483d38', yaw);
      add(roof, window, top - 0.54, [0.6, 0.08, 0.34], trims[i % trims.length], yaw);
    }
  }

  function terraces(mark: Point, width: number, depth: number, rise: number, bands: number, garden: boolean) {
    const at = shift(mark),
      land = foundation(at, width + 0.48, depth + 0.48);
    if (!land) return;
    add(pyramid, at, land.low - 0.1, [width + 0.4, land.high - land.low + 0.32, depth + 0.4], '#bea57f');
    const tierHeight = rise / bands;
    for (let i = 0; i < bands; i++) {
      const t = 1 - (0.79 * i) / bands,
        next = 1 - (0.79 * (i + 1)) / bands;
      const base = land.high + tierHeight * i,
        w = width * t,
        d = depth * t;
      add(pyramid, at, base, [w, tierHeight + 0.02, d], i % 2 ? '#cda780' : '#daaf83');
      add(roof, at, base + tierHeight - 0.28, [w * 0.97, 0.16, d * 0.97], '#90573b');
      add(roof, at, base + tierHeight - 0.12, [w * 0.99, 0.16, d * 0.99], i % 2 ? '#f0ce9c' : '#e6bf91');
      if (width > 12) {
        // Project a continuous staircase onto the southern face. Each run
        // ends at the tread above and starts at the footing of this tier.
        const steps = Math.ceil(tierHeight / 0.24);
        const run = (d - next * depth) * 0.5;
        for (let step = 0; step < steps; step++) {
          const z = at[1] + d / 2 + 0.27 - (run * step) / steps;
          add(
            box,
            [at[0], z],
            base + (step * tierHeight) / steps - 0.06,
            [1.54, tierHeight / steps + 0.08, 0.82],
            step % 2 ? '#ae754d' : '#ca905c',
          );
        }
      }
      if (!garden || (i > 1 && i !== bands - 1 && !(advanced && i % 2 === 0))) continue;
      const offset = Math.min(0.43 * d - 0.12, (next * depth + 0.86 * d) / 4);
      const y = base + tierHeight;
      for (const j of [-2, -1, 1, 2]) {
        const spot: Point = [at[0] + j * w * 0.125, at[1] + offset];
        add(plants, spot, y, [0.83, 0.75 + 0.18 * (j + 2), 0.75], foliage[(j + 2) % foliage.length]);
        if (advanced)
          add(plants, [spot[0], at[1] - offset], y, [0.7, 0.74, 0.72], foliage[(j + 3) % foliage.length]);
      }
    }
    const summit = land.high + rise;
    add(box, at, summit, [width * 0.14, 1.25, depth * 0.14], '#e0bc91');
    add(roof, at, summit + 1.2, [width * 0.165, 0.25, depth * 0.165], '#b88760');
  }

  terraces([72, 50], 17, advanced ? 17 : 15.8, advanced ? 16 : 14.4, advanced ? 8 : 5, true);
  terraces([55, 58], 7.5, 7, advanced ? 5.2 : 3.4, advanced ? 4 : 2, advanced);
  if (advanced) terraces([89, 55], 7.1, 6.3, 4.7, 3, false);

  for (const [i, p] of (
    [
      [45, 46],
      [49, 63],
      [58, 62],
      [83, 64],
      [92, 51],
      [96.5, 65],
      [64, 39],
    ] as Point[]
  ).entries()) {
    const at = shift(p),
      land = foundation(at, 1.05, 1.05);
    if (!land) continue;
    add(box, at, land.high, [0.24, 0.92, 0.24], '#7c6040');
    add(plants, at, land.high + 0.59, [1.15, 1.44, 1.18], foliage[i % foliage.length]);
  }

  if (lanes.length) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(lanes, 3));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: '#c6aa7c',
        roughness: 0.98,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    mesh.name = 'Shore streets';
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  if (box.length) group.add(instanceBatch('Brick masonry', new THREE.BoxGeometry(), box));
  if (roof.length) group.add(instanceBatch('Roof and coping', new THREE.BoxGeometry(), roof));
  if (bastion.length)
    group.add(instanceBatch('Wall bastions', new THREE.CylinderGeometry(0.5, 0.5, 1, 8), bastion));
  if (pyramid.length)
    group.add(
      instanceBatch(
        'Terraced pyramids',
        new THREE.CylinderGeometry(0.475, 0.5, 1, 4, 1, false, Math.PI / 4).scale(Math.SQRT2, 1, Math.SQRT2),
        pyramid,
      ),
    );
  if (plants.length)
    group.add(instanceBatch('Terrace gardens', new THREE.IcosahedronGeometry(0.5, 1), plants));
  if (domes.length)
    group.add(
      instanceBatch(
        'Rounded roofs',
        new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)
          .scale(1, 2, 1)
          .translate(0, -0.5, 0),
        domes,
      ),
    );
  return group;
}
