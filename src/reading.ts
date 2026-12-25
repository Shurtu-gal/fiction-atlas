import type { AtlasBook } from '../engine/series/manifest.ts';
import { validateReading } from '../engine/reading/reading.ts';
import { bundledSeries } from './series-registry.ts';
export * from '../engine/reading/reading.ts';

export function isReading(
  value: unknown,
  volume: AtlasBook,
  id: string,
  panels: readonly import('./atlas-types.ts').Panel[] = [],
): value is import('../engine/reading/reading.ts').Reading {
  return validateReading(bundledSeries, value, volume, id, panels);
}
export const fileFor = (volume: AtlasBook, position: string) =>
  bundledSeries.checkpointUrl(volume.id, position);
