import type { ReliefGrid, TerrainMesh } from '../series/atlas-types.ts';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function sampleElevation(grid: ReliefGrid, u: number, v: number) {
  const x = clamp(u, 0, 1) * (grid.columns - 1);
  const z = clamp(v, 0, 1) * (grid.rows - 1);
  const column = Math.min(grid.columns - 2, Math.floor(x));
  const row = Math.min(grid.rows - 2, Math.floor(z));
  const dx = x - column;
  const dz = z - row;
  const northwest = row * grid.columns + column;
  const a = grid.heights[northwest];
  const b = grid.heights[northwest + grid.columns];
  const c = grid.heights[northwest + grid.columns + 1];
  const d = grid.heights[northwest + 1];
  // PlaneGeometry uses the southwest–northeast diagonal.
  if (dx + dz <= 1) return a + dx * (d - a) + dz * (b - a);
  return c + (1 - dx) * (b - c) + (1 - dz) * (d - c);
}

export function apronWeight(x: number, z: number, width: number, depth: number) {
  const ramp = (distance: number) => {
    const t = clamp(distance / (Math.min(width, depth) * 0.22), 0, 1);
    return t * t * (3 - 2 * t);
  };
  return ramp(Math.min(x, width - x)) * ramp(Math.min(z, depth - z));
}

export function isReliefGrid(value: unknown): value is ReliefGrid {
  if (typeof value !== 'object' || value === null) return false;
  const { columns, rows, heights, colors } = value as Partial<ReliefGrid>;
  const validDimension = (size: unknown): size is number => typeof size === 'number'
    && Number.isInteger(size) && size >= 2 && size <= 256;
  if (!validDimension(columns) || !validDimension(rows)) return false;
  const cells = columns * rows;
  return Array.isArray(heights) && heights.length === cells && heights.every(Number.isFinite)
    && (colors === undefined || (Array.isArray(colors) && colors.length === cells
      && colors.every((color) => typeof color === 'string' && /^[0-9a-f]{6}$/i.test(color))));
}

export function isTerrainMesh(value: unknown): value is TerrainMesh {
  if (typeof value !== 'object' || value === null) return false;
  const { color, positions, indices } = value as Partial<TerrainMesh>;
  return typeof color === 'string' && /^[0-9a-f]{6}$/i.test(color)
    && Array.isArray(positions) && positions.length > 0 && positions.length % 3 === 0 && positions.every(Number.isFinite)
    && Array.isArray(indices) && indices.length > 0 && indices.length % 3 === 0
    && indices.every((index) => Number.isInteger(index) && index >= 0 && index < positions.length / 3);
}
