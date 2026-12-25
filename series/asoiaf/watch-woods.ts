import * as THREE from 'three';
import type { Masonry } from '../../assets/architecture/structure.ts';
import { buildVegetation, type PlantInstance } from '../../engine/renderer/vegetation.ts';
import { paperNoise } from '../../engine/terrain/engraving.ts';
import { villageClearing } from './watch-village.ts';

const tau = Math.PI * 2;
const grey = new THREE.Color('#d5e4ee');

type Plant = { matrix: THREE.Matrix4; tint: THREE.Color };
function scatter(name: string, geo: THREE.BufferGeometry, trees: Plant[], shadow = true) {
  const mat = new THREE.MeshStandardMaterial({
    roughness: 1,
    side: THREE.DoubleSide,
    vertexColors: geo.hasAttribute('color'),
  });
  const mesh = new THREE.InstancedMesh(geo, mat, trees.length);
  mesh.name = name;
  for (const [i, t] of trees.entries()) {
    mesh.setMatrixAt(i, t.matrix);
    mesh.setColorAt(i, t.tint);
  }
  mesh.receiveShadow = true;
  mesh.castShadow = shadow;
  mesh.computeBoundingSphere();
  return mesh;
}

export function watchWoods({ height, dry, crest }: Pick<Masonry, 'height' | 'dry' | 'crest'>) {
  const group = new THREE.Group();
  group.name = 'Snowbound clearing';
  if (!crest) return group;
  const pines: PlantInstance[] = [],
    stones: Plant[] = [],
    drifts: Plant[] = [];
  const pose = new THREE.Object3D();
  let seed = 813221;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function plant(
    list: Plant[],
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: THREE.Color,
  ) {
    pose.position.set(x, y, z);
    pose.rotation.set(0.047 * (rand() - 0.5), rand() * tau, 0.115 * (rand() - 0.5));
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push({ matrix: pose.matrix.clone(), tint });
  }
  // Keep the northern clearing open. Densities fall away through a broken
  // woodland edge and small isolated trees on the two shoulders of the Gift.
  for (let i = 0; i < 10300; i++) {
    const x = rand() * 320 - 100,
      z = rand() * 285 - 137;
    const treeLine = paperNoise(x * 0.029, z * 0.036);
    const north = z < 7;
    const limit = north ? -z - 1.2 : Math.hypot(x - 60, (z - 43) * 1.26) - 51;
    if (limit + treeLine * 20 < 0 || (!north && (z < 25 || Math.abs(x - 59) < 6 || villageClearing(x, z))))
      continue;
    const fringe = THREE.MathUtils.smoothstep(
      Math.min(z + 137, 148 - z, 220 - x, x + 100) + treeLine * 29,
      0,
      25,
    );
    const density = fringe * (north ? 0.93 + 0.47 * treeLine : 0.48 + 1.14 * treeLine);
    if (rand() > density || dry(x, z) < 2) continue;
    const y = height(x, z);
    const h =
      (2.15 + rand() ** 0.7 * 4.87) * THREE.MathUtils.lerp(0.55, 1, THREE.MathUtils.smoothstep(limit, 0, 19));
    pines.push({
      form: 1,
      x,
      y: y - 0.06,
      z,
      height: h * (north ? 1.26 : 1),
      bearing: tau * rand(),
      shade: rand(),
    });
  }
  // Reuse the same snow-tipped branching pines seen on free exploration.
  // They retain their own positions as the camera turns back over the Wall.
  const stand = buildVegetation(pines, [], height, false, { spread: 0.29, cold: () => 0.95, frost: true });
  const crowns = stand.object.children[0];
  for (const batch of crowns.children) batch.castShadow = true;
  group.add(crowns);
  // Glacial debris forms fans around the foot, with wind-packed drifts
  // between the stones. Clear the stair and winch landings.
  for (let i = 0; i < 154; i++) {
    const x = rand() * 145 - 14,
      edge = crest(x);
    if (!edge || (x > 55 && x < 77)) continue;
    const sign = rand() < 0.83 ? 1 : -1,
      z = edge.z + sign * (4 + rand() * 3.8);
    const breadth = rand() ** 2 * 2.15 + 0.43;
    for (let j = 0; j < 7; j++) {
      const u = x + (rand() - 0.5) * breadth * 3.7,
        v = z + (rand() - 0.5) * breadth * 1.92;
      const y = height(u, v);
      const r = breadth * (0.13 + rand() * 0.64);
      plant(
        stones,
        u,
        y - 0.17 * r,
        v,
        r,
        rand() * r + 0.36 * r,
        r * 0.87,
        new THREE.Color(rand() < 0.6 ? '#516073' : '#889aaf').multiplyScalar(0.48 + 0.67 * rand()),
      );
      if (j < 3) plant(drifts, u, y + 0.045 * r, v, r * 1.47, r * 0.53, r * 1.02, grey);
    }
  }
  // Smaller stones and drifts lie in irregular banks on the way down
  // from the yard. Leave breaks for the cart tracks and the side lanes.
  for (const [x, z, r] of [
    [37, 70, 9],
    [24, 53, 5],
    [83, 68, 8],
    [73, 78, 8],
    [49, 82, 5],
    [68, 87, 4],
    [33, 114, 6],
    [79, 118, 7],
    [51, 132, 6],
    [71, 124, 5],
    [84, 41, 3],
    [57, 50, 1.1],
  ]) {
    for (let i = 0; i < 42; i++) {
      const u = x + (rand() + rand() - 1) * r * 1.47,
        v = z + (rand() + rand() - 1) * r * 0.84;
      const y = height(u, v),
        size = 0.12 + rand() ** 3 * Math.min(1.19, r * 0.15);
      plant(
        stones,
        u,
        y - 0.07,
        v,
        size * 1.64,
        0.91 * size,
        size,
        new THREE.Color('#605e5e').multiplyScalar(0.51 + rand() * 0.53),
      );
      if (rand() > 0.31) plant(drifts, u, y + 0.18 * size, v, size * 1.29, 0.54 * size, size, grey);
    }
  }
  group.add(
    scatter('Talus', new THREE.DodecahedronGeometry(0.64), stones),
    scatter('Windblown snow', new THREE.IcosahedronGeometry(0.74, 1), drifts),
  );
  return group;
}
