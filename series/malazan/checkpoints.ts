import type { AtlasBook } from '../../engine/series/manifest.ts';
import type { Panel, Snapshot } from '../../engine/series/atlas-types.ts';
import { validateReading, type Reading } from '../../engine/reading/reading.ts';
import { validateSnapshot } from '../../engine/reading/checkpoint.ts';
import { malazan } from './series.ts';

// Keep the first volume's legacy URLs and snapshot shape at the edition boundary.
// Other worlds go through compileEdition and supply their own SeriesPack.
export const fileFor = (volume: AtlasBook, position: string) => malazan.checkpointUrl(volume.id, position);
export function isReading(
  value: unknown,
  volume: AtlasBook,
  id: string,
  panels: readonly Panel[] = [],
): value is Reading {
  return validateReading(malazan, value, volume, id, panels);
}
export function isSnapshot(
  value: unknown,
  id: string,
  checkpoints: readonly { id: string; completed: string }[],
  volume?: string,
): value is Snapshot {
  return validateSnapshot(malazan.legacy, value, id, checkpoints, volume);
}
