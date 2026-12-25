import { BufferAttribute, MathUtils, type PlaneGeometry } from 'three';
import { landscapeLight } from '../renderer/landscape-light.ts';

// Bake one byte per vertex while the displaced surface is still bound.
// The short, symmetric component reads cavities independently of aspect.
// The longer taps see across the valley in the direction of the sun.
export function terrainShade(mesh: PlaneGeometry) {
  const { widthSegments: nx, heightSegments: nz, width, height } = mesh.parameters;
  const step = nx + 1,
    dx = width / nx,
    dz = height / nz;
  const heights = mesh.getAttribute('position').array;
  const shade = new Uint8Array(step * (nz + 1));
  const [x, y, z] = landscapeLight(0, 0).sun;
  const taps = [2, 4, 7, 12, 20].map((i) => {
    const j = Math.max(1, Math.round((i * dx * z) / (x * dz)));
    return { i, j, offset: 3 * (i + step * j), rise: (-i * dx * y) / x };
  });
  for (let j = 1; j < nz; j++)
    for (let i = 1, k = j * step + 1; i < nx; i++, k++) {
      const n = 3 * k + 1,
        h = heights[n];
      if (h <= 0) continue;
      const cross =
        (heights[n - 3] + heights[n + 3] - 2 * h) / dx +
        (heights[n - 3 * step] + heights[n + 3 * step] - 2 * h) / dz;
      const cavity = MathUtils.smoothstep(cross, 0.08, 1.75);
      let blocked = 0;
      for (const tap of taps) {
        if (i < tap.i || j < tap.j) break;
        blocked = Math.max(blocked, (heights[n - tap.offset] - h) / tap.rise);
      }
      const lee = MathUtils.smoothstep(blocked, 0.84, 1.56);
      shade[k] = Math.round(255 * (0.35 * cavity + lee * (0.65 - 0.17 * cavity)));
    }
  return new BufferAttribute(shade, 1, true);
}
