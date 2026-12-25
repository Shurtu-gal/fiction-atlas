import { isReliefGrid, isTerrainMesh } from '../terrain/relief-grid.ts';
import type { PhysicalSheet } from '../series/atlas-types.ts';
import type { SeriesPack } from '../series/pack.ts';

const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const tones = new Set(['water', 'river', 'land', 'field', 'ridge', 'cliff', 'building', 'road']);
const profiles = new Set(['coast', 'city', 'headland', 'approach', 'avenue']);
const point = (v: unknown) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite);

// The shared landscape is intentionally stricter than a chapter. For example
// a polygon with an "after" field is never eligible for this cache.
export function isPermanentMap(value: unknown, pack: SeriesPack): value is Record<string, PhysicalSheet> {
  if (!object(value)) return false;
  const places = new Set(pack.geography.map((p) => p.id));
  return Object.entries(value).every(
    ([id, sheet]) =>
      places.has(id) &&
      object(sheet) &&
      Object.keys(sheet).every((key) => ['terrain', 'radius', 'profile', 'relief'].includes(key)) &&
      Array.isArray(sheet.terrain) &&
      sheet.terrain.every(
        (t) =>
          object(t) &&
          Object.keys(t).every((k) => ['tone', 'shape', 'height'].includes(k)) &&
          typeof t.tone === 'string' &&
          tones.has(t.tone) &&
          Array.isArray(t.shape) &&
          t.shape.length >= 3 &&
          t.shape.every(point) &&
          (t.height === undefined || Number.isFinite(t.height)),
      ) &&
      (sheet.radius === undefined ||
        (typeof sheet.radius === 'number' && Number.isFinite(sheet.radius) && sheet.radius > 0)) &&
      (sheet.profile === undefined || (typeof sheet.profile === 'string' && profiles.has(sheet.profile))) &&
      (sheet.relief === undefined ||
        (object(sheet.relief) &&
          Object.keys(sheet.relief).every((k) => k === 'field' || k === 'details') &&
          isReliefGrid(sheet.relief.field) &&
          (sheet.relief.details === undefined ||
            (Array.isArray(sheet.relief.details) && sheet.relief.details.every(isTerrainMesh))))),
  );
}
