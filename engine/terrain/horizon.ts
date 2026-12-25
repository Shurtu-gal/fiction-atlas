import * as THREE from 'three';
import { chartWidth, chartDepth } from '../camera/frame.ts';
import type { ReliefGrid } from '../series/atlas-types.ts';

// Keep every survey vertex in its original position, including the diagonal
// sampled by the camera. The last few rows grow geometrically to fill wide
// or rotated viewports without a second render pass or a duplicate world.
const rows = [
  3.125, 6.25, 10, 14, 18, 22, 26, 30, 35, 40, 46, 52, 60, 69, 79, 90, 104, 122, 145, 175, 225, 300, 420, 750,
  1500, 3000, 5200,
];
export function horizonGeometry(grid: ReliefGrid, outside?: (x: number, z: number) => number) {
  const n = rows.length,
    nx = grid.columns + 2 * n,
    nz = grid.rows + 2 * n;
  const geometry = new THREE.PlaneGeometry(1, 1, nx - 1, nz - 1);
  const { position, uv } = geometry.attributes;
  function station(i: number, limit: number, count: number) {
    if (i < 0) return -rows[-i - 1];
    if (i >= count) return limit + rows[i - count];
    return (i * limit) / (count - 1);
  }
  for (let j = 0, k = 0; j < nz; j++) {
    const z = station(j - n, chartDepth, grid.rows);
    const row = THREE.MathUtils.clamp(j - n, 0, grid.rows - 1);
    for (let i = 0; i < nx; i++, k++) {
      const x = station(i - n, chartWidth, grid.columns);
      const col = THREE.MathUtils.clamp(i - n, 0, grid.columns - 1);
      const far = Math.max(-x, x - chartWidth, -z, z - chartDepth);
      const edge = grid.heights[row * grid.columns + col];
      const h =
        far > 0
          ? THREE.MathUtils.lerp(edge, outside?.(x, z) ?? -1.5, THREE.MathUtils.smoothstep(far, 0, 6))
          : edge;
      position.setXYZ(k, x, h, z);
      uv.setXY(k, x / chartWidth, 1 - z / chartDepth);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}
