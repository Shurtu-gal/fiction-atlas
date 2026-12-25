import { waterPolygonSampler, type WaterNetwork } from './water.ts';

type Basin = WaterNetwork['features'][number];

// A single small atlas for a world. The signed distance is measured against
// every ring, including holes. Tile centres stay a texel inside their own
// bounds so adjacent lakes cannot bleed into each other while magnifying.
export function basinField(features: readonly Basin[], side = 112) {
  const lakes = features.filter((f) => f.kind === 'lake' && f.geometry.type === 'polygon');
  const columns = Math.ceil(Math.sqrt(lakes.length)) || 1;
  const width = columns * side,
    height = side * (Math.ceil(lakes.length / columns) || 1);
  const data = new Uint8Array(width * height);
  const field = new Float32Array(side * side);
  const horizontal = new Float32Array(side * side);
  const tiles = new Map<string, { u: number; v: number; du: number; dv: number; span: number }>();
  for (const [index, lake] of lakes.entries()) {
    if (lake.geometry.type !== 'polygon') continue;
    const { left, top, right, bottom } = lake.bounds;
    const span = Math.max(0.001, Math.min(right - left, bottom - top));
    const dx = Math.max(0.001, right - left) / (side - 3);
    const dz = Math.max(0.001, bottom - top) / (side - 3);
    const ox = (index % columns) * side,
      oy = Math.floor(index / columns) * side;
    const distance = waterPolygonSampler(lake.geometry.rings, span * 0.5);
    for (let j = 0; j < side; j++) {
      for (let i = 0; i < side; i++) {
        const d = distance(left + (i - 1) * dx, top + (j - 1) * dz);
        field[j * side + i] = d / span;
      }
    }
    // A raw nearest-shore field pinches and breaks into dots where two
    // headlands meet. Round just the ink with a separable binomial filter.
    // Keep the bank, river mouths, islands and picking geometry exact.
    for (let j = 0; j < side; j++) {
      for (let i = 0; i < side; i++) horizontal[j * side + i] = soften(field, j * side, i, side, 1);
    }
    for (let j = 0; j < side; j++) {
      for (let i = 0; i < side; i++) {
        const original = field[j * side + i];
        const blend = Math.min(1, Math.max(0, (original - 0.018) * 18));
        const depth = original + (soften(horizontal, i, j, side, side) - original) * blend;
        data[(oy + j) * width + ox + i] = Math.max(0, Math.min(255, Math.round(16 + 470 * depth)));
      }
    }
    tiles.set(lake.id, {
      u: (ox + 1.5) / width,
      v: (oy + 1.5) / height,
      du: 1 / (dx * width),
      dv: 1 / (dz * height),
      span,
    });
  }
  return { data, width, height, tiles };
}

const kernel = [1, 8, 28, 56, 70, 56, 28, 8, 1];
function soften(values: Float32Array, start: number, index: number, count: number, stride: number) {
  let sum = 0;
  for (let i = 0; i < kernel.length; i++)
    sum += kernel[i] * values[start + Math.min(count - 1, Math.max(0, index + i - 4)) * stride];
  return sum / 256;
}
