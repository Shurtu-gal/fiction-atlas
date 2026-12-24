import { waterSegmentDistanceSq, type WaterImportance, type WaterPoint } from './water.ts';

export interface ProjectedWater {
  kind: 'basin' | 'channel';
  importance: WaterImportance;
  projectedArea: number;
  width: number;
  visibleLength: number;
  attached?: boolean;
  eligible?: boolean;
}
export interface WaterStyle {
  mode: 'hidden' | 'symbol' | 'line' | 'fill' | 'banks';
  bankWeight: number;
}

export function chooseWaterStyle(sample: ProjectedWater, previous?: WaterStyle): WaterStyle {
  const style = (mode: WaterStyle['mode'], bankWeight = 0): WaterStyle => ({ mode, bankWeight });
  if (sample.eligible === false) return style('hidden');
  if (sample.kind === 'basin') {
    const diameter = Math.sqrt(Math.max(0, sample.projectedArea) * 4 / Math.PI);
    if (sample.importance === 'landmark') {
      const threshold = previous?.mode === 'fill' ? 3.8 : 4;
      return style(diameter >= threshold ? 'fill' : 'symbol');
    }
    // Small basins compete with town dots below a readable footprint.
    // Landmark lakes keep their symbol at every scale.
    return style(diameter > (previous?.mode === 'fill' ? 9 : 12) ? 'fill' : 'hidden');
  }
  if (sample.importance === 'ordinary') {
    const threshold = previous && previous.mode !== 'hidden' ? 18 : 24;
    if (!sample.attached || sample.visibleLength <= threshold) return style('hidden');
  }
  if (sample.width > (previous?.mode === 'banks' ? 3 : 4)) {
    const blend = Math.max(0, Math.min(1, sample.width - 3));
    return style('banks', blend * blend * (3 - 2 * blend));
  }
  return style('line');
}

export type WaterProjection = (point: WaterPoint) => WaterPoint | undefined;
type Viewport = { width: number; height: number };

// Liang–Barsky clipping keeps only the length the reader can see.
export function visibleWaterLength(a: WaterPoint, b: WaterPoint, viewport: Viewport) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const edges = [[-dx, a[0]], [dx, viewport.width - a[0]], [-dz, a[1]], [dz, viewport.height - a[1]]];
  let lo = 0, hi = 1;
  for (const [speed, distance] of edges) {
    if (!speed) {
      if (distance < 0) return 0;
    } else if (speed < 0) lo = Math.max(lo, distance / speed);
    else hi = Math.min(hi, distance / speed);
    if (lo > hi) return 0;
  }
  return (hi - lo) * Math.hypot(dx, dz);
}

export function measureWater(points: readonly WaterPoint[], project: WaterProjection, viewport: Viewport,
  shape: { closed?: boolean; channelWidth?: number } = {}) {
  const projected = points.map(project);
  let area = 0, visibleLength = 0, weightedWidth = 0;
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const point of projected) {
    if (!point) continue;
    left = Math.min(left, point[0]); right = Math.max(right, point[0]);
    top = Math.min(top, point[1]); bottom = Math.max(bottom, point[1]);
  }
  for (let i = 0; i < points.length - Number(!shape.closed); i++) {
    const j = (i + 1) % points.length;
    const a = projected[i], b = projected[j];
    if (!a || !b) continue;
    if (shape.closed) area += a[0] * b[1] - a[1] * b[0];
    const visible = visibleWaterLength(a, b, viewport);
    visibleLength += visible;
    if (shape.channelWidth && visible) {
      const [x, z] = points[i], [east, south] = points[j];
      const dx = east - x, dz = south - z;
      const length = Math.hypot(dx, dz);
      if (!length) continue;
      const half = shape.channelWidth / (2 * length);
      const midX = (x + east) / 2, midZ = (z + south) / 2;
      const bankA = project([midX - dz * half, midZ + dx * half]);
      const bankB = project([midX + dz * half, midZ - dx * half]);
      if (!bankA || !bankB) continue;
      const screenDX = b[0] - a[0], screenDZ = b[1] - a[1];
      const screenLength = Math.hypot(screenDX, screenDZ);
      if (screenLength) {
        const across = Math.abs((bankB[0] - bankA[0]) * screenDZ - (bankB[1] - bankA[1]) * screenDX) / screenLength;
        weightedWidth += visible * across;
      }
    }
  }
  return { projectedArea: shape.closed && projected.every(Boolean) ? Math.abs(area) / 2 : 0,
    width: visibleLength ? weightedWidth / visibleLength : 0, visibleLength,
    visible: left <= viewport.width && right >= 0 && top <= viewport.height && bottom >= 0 };
}

// Return vertex indices so each tier can reference the original physical
// geometry. A locked split protects joins, crossings, or other controls.
export function simplifyWaterLine(projected: readonly (WaterPoint | undefined)[], locked: readonly number[] = [], error = .75) {
  if (projected.length < 2) return projected.map((_, i) => i);
  const fixed = [...new Set([0, ...locked, projected.length - 1])].sort((a, b) => a - b);
  const kept = new Set(fixed);
  function reduce(first: number, last: number) {
    if (last - first < 2) return;
    const a = projected[first], b = projected[last];
    let split = -1, furthest = error * error;
    for (let i = first + 1; i < last; i++) {
      const point = projected[i];
      if (!a || !b || !point) {
        split = i;
        break;
      }
      const distance = waterSegmentDistanceSq(point[0], point[1], a, b);
      if (distance > furthest) { furthest = distance; split = i; }
    }
    if (split < 0) return;
    kept.add(split);
    reduce(first, split);
    reduce(split, last);
  }
  for (let i = 1; i < fixed.length; i++) reduce(fixed[i - 1], fixed[i]);
  return [...kept].sort((a, b) => a - b);
}
