import { validateManifest, type SeriesSource } from './manifest.ts';
import { assetIds } from '../materials/catalog.ts';

export interface SeriesPack extends SeriesSource {
  checkpointUrl(volumeId: string, positionId: string): string;
  progressKey(volumeId: string): string;
}

export function defineSeries(data: SeriesSource, assets = assetIds): SeriesPack {
  validateManifest(data, assets);
  const books = new Map(
    data.volumes.map((book) => [book.id, new Set(['start', ...book.sections.map((ch) => ch.id)])]),
  );
  const original = data.legacy?.volume;
  return {
    ...data,
    checkpointUrl(volume, position) {
      if (!books.get(volume)?.has(position)) throw new Error('Unknown reading position');
      const folder = volume === original ? '' : volume + '/';
      return 'checkpoints/' + data.id + '/' + folder + position + '.json';
    },
    progressKey(volume) {
      if (!books.has(volume)) throw new Error('Unknown volume');
      return volume === original ? 'checkpoint' : 'checkpoint:' + volume;
    },
  };
}
