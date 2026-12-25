import { waterPolygonSampler, type WaterNetwork } from './water.ts';
import type { Elevation } from '../series/scene.ts';
import { chartWidth, chartDepth } from '../camera/frame.ts';

// Signed distance and relief outside the high-resolution sheet. Two chart
// units per sample keep the extra field near 1 MiB, even in portrait.
// Use the same ordinates for the horizon vertices and its fragment shader.
export const margin = 336;
const dx = 2,
  columns = (chartWidth + 2 * margin) / dx + 1,
  rows = (chartDepth + 2 * margin) / dx + 1;

export function outsideSurvey(water: WaterNetwork, relief?: Elevation) {
  const coasts = water.features.flatMap(({ kind, geometry, bounds: b }) => {
    if (
      kind !== 'coast' ||
      geometry.type !== 'polygon' ||
      (b.left >= 0 && b.right <= chartWidth && b.top >= 0 && b.bottom <= chartDepth)
    )
      return [];
    return [waterPolygonSampler(geometry.rings, 16)];
  });
  const pixels = new Uint8ClampedArray(columns * rows * 2);
  for (let j = 0; j < rows; j++) {
    const z = j * dx - margin;
    for (let i = 0; i < columns; i++) {
      const x = i * dx - margin,
        k = 2 * (i + j * columns);
      const gap = Math.max(-x, x - chartWidth, -z, z - chartDepth);
      if (gap < -38) continue;
      let d = -16;
      for (const coast of coasts) d = Math.max(d, coast(x, z));
      pixels[k] = 128 + 8 * d;
      if (d > 0 && relief && gap < 165) pixels[k + 1] = 13 * relief(x, z);
    }
  }
  const height = (x: number, z: number) => {
    const i = Math.round((x + margin) / dx),
      j = Math.round((z + margin) / dx);
    if (i < 0 || j < 0 || i >= columns || j >= rows) return 0;
    const k = 2 * (i + j * columns),
      d = (pixels[k] - 128) / 8;
    return d < 0
      ? Math.max(-1.5, 0.35 * d)
      : Math.min(1, d * 0.24) + (pixels[k + 1] / 13) * Math.min(1, d / 9);
  };
  return { data: new Uint8Array(pixels.buffer), columns, rows, height };
}
