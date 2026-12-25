import * as THREE from 'three';
import type { Point, ReliefGrid, Terrain } from '../series/atlas-types.ts';
import { chartWidth, chartDepth } from '../camera/frame.ts';

export function signedDistance(shape: readonly Point[], x: number, z: number) {
  let inside = false;
  let nearest = Infinity;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [a, b] = shape[i];
    const [c, d] = shape[j];
    const dx = c - a;
    const dz = d - b;
    const length = dx * dx + dz * dz;
    const t = length ? THREE.MathUtils.clamp(((x - a) * dx + (z - b) * dz) / length, 0, 1) : 0;
    nearest = Math.min(nearest, (x - a - dx * t) ** 2 + (z - b - dz * t) ** 2);
    if (b > z !== d > z && x < a + (dx * (z - b)) / dz) inside = !inside;
  }
  return Math.sqrt(nearest) * (inside ? 1 : -1);
}

export function worldGeometry(grid: ReliefGrid) {
  const mesh = new THREE.PlaneGeometry(chartWidth, chartDepth, grid.columns - 1, grid.rows - 1);
  mesh.rotateX(-Math.PI / 2);
  mesh.translate(chartWidth / 2, 0, chartDepth / 2);
  for (let i = 0; i < grid.heights.length; i++) mesh.attributes.position.setY(i, grid.heights[i]);
  mesh.computeVertexNormals();
  return mesh;
}

export function buildingTop(terrain: Terrain, height: (x: number, z: number) => number) {
  return (
    Math.max(...terrain.shape.map(([x, z]) => height(x, z))) + Math.max(0.8, (terrain.height ?? 0) * 0.63)
  );
}
