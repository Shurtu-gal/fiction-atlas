import { validateSnapshot } from '../engine/reading/checkpoint.ts';
import type { Snapshot } from './atlas-types.ts';
import { bundledSeries } from './series-registry.ts';
export function isSnapshot(
  value: unknown,
  id: string,
  checkpoints: readonly { id: string; completed: string }[],
  volume?: string,
): value is Snapshot {
  return validateSnapshot(bundledSeries.legacy, value, id, checkpoints, volume);
}
