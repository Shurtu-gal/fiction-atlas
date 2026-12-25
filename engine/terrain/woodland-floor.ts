import * as THREE from 'three';
import type { PlantInstance } from '../renderer/vegetation.ts';
import type { Elevation } from '../series/scene.ts';

/** A single blended mesh for the woodland's contact shade. */
export function woodlandFloor(
  trees: readonly PlantInstance[],
  height: Elevation,
  clearance: Elevation,
  lift: (tree: PlantInstance) => number,
  amount: Elevation = () => 1,
) {
  const positions: number[] = [],
    colors: number[] = [],
    triangles: number[] = [];
  const shade = new THREE.Color('#293e2d'),
    moss = new THREE.Color('#65714a');
  const pigment = new THREE.Color();
  const sides = 6;
  for (const tree of trees) {
    const { x, z, bearing, shade: sun } = tree;
    const radius = Math.min(clearance(x, z) * 0.96, tree.height * (tree.form === 1 ? 0.4 : 0.48));
    if (radius <= 0) continue;
    const opacity = amount(x, z) * (0.51 - sun * 0.15);
    const offset = lift(tree);
    pigment.copy(shade).lerp(moss, sun * 0.76);
    const vertex = (a: number, b: number, alpha: number) => {
      const index = positions.length / 3;
      positions.push(a, height(a, b) + offset, b);
      colors.push(pigment.r, pigment.g, pigment.b, alpha);
      return index;
    };
    const center = vertex(x, z, opacity);
    const shoulder: number[] = [],
      rim: number[] = [];
    for (let i = 0; i < sides; i++) {
      const angle = bearing + (i * Math.PI * 2) / sides;
      const a = radius * (Math.cos(angle) * 0.89 + 0.1);
      const b = radius * (Math.sin(angle) * 0.79 + 0.12);
      const u = x + a * 0.33,
        v = z + b * 0.33;
      if (clearance(x + a, z + b) <= 0.001 || clearance(u, v) <= 0.001) continue;
      shoulder[i] = vertex(u, v, opacity * 0.39);
      rim[i] = vertex(x + a, z + b, 0);
    }
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      if (rim[i] === undefined || rim[j] === undefined) continue;
      triangles.push(
        center,
        shoulder[j],
        shoulder[i],
        shoulder[i],
        shoulder[j],
        rim[i],
        shoulder[j],
        rim[j],
        rim[i],
      );
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  geometry.setIndex(triangles);
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const floor = new THREE.Mesh(geometry, material);
  floor.name = 'Woodland floor';
  return floor;
}
