import type { SeriesPack } from '../series/pack.ts';

export function storageKeys(pack: Pick<SeriesPack, 'id'>) {
  const prefix = 'fiction-atlas:' + pack.id + ':';
  return (key: string) => prefix + key;
}
