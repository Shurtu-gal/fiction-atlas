import { districts } from '../../assets/architecture/vernacular.ts';
import { settlementMarks, type Geography } from './atlas-types.ts';

export interface AtlasBook {
  id: string;
  title: string;
  sections: readonly { id: string; name: string }[];
}
export interface BookPlate {
  title: string;
  reference: string;
  places: readonly string[];
  bounds?: readonly [west: number, north: number, east: number, south: number];
}
export interface Manifest {
  schemaVersion: number;
  id: string;
  title: string;
  subtitle?: string;
  bounds: readonly number[];
  landscapeUrl: string;
  styleProfile: string;
  assetCatalogVersion: number;
  requires: readonly string[];
  legacy?: { volume: string; unscopedSourcesThrough: string };
}
export interface SeriesSource extends Manifest {
  volumes: readonly AtlasBook[];
  geography: readonly Geography[];
}

const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function checkIds(items: readonly { id: string }[]) {
  if (
    !items.length ||
    new Set(items.map((row) => row.id)).size !== items.length ||
    items.some((row) => !slug.test(row.id))
  )
    throw new Error('Missing, unsafe or repeated identifier');
}

export function validateManifest(data: SeriesSource, assets: ReadonlySet<string>) {
  if (data.schemaVersion !== 1 || data.assetCatalogVersion !== 1)
    throw new Error('Unsupported atlas version');
  checkIds([data]);
  checkIds(data.volumes);
  checkIds(data.geography);
  const [x, y, e, s] = data.bounds;
  if (
    data.bounds.length !== 4 ||
    !data.bounds.every(Number.isFinite) ||
    x >= e ||
    y >= s ||
    !data.title.trim() ||
    !slug.test(data.styleProfile)
  )
    throw new Error('Missing style, title or invalid bounds');
  if (data.landscapeUrl !== 'landscapes.json' && data.landscapeUrl !== 'landscapes/' + data.id + '.json')
    throw new Error('Unsafe landscape path');
  for (const book of data.volumes) {
    checkIds([{ id: 'start' }, ...book.sections]);
    if (!book.title.trim() || !book.sections.length || book.sections.some((ch) => !ch.name.trim()))
      throw new Error('Invalid book');
  }
  if (
    data.legacy &&
    !data.volumes
      .find((v) => v.id === data.legacy?.volume)
      ?.sections.some((s) => s.id === data.legacy?.unscopedSourcesThrough)
  )
    throw new Error('Invalid compatibility settings');
  for (const place of data.geography) {
    if (
      place.vernacular !== undefined &&
      (place.kind !== 'city' || !Object.hasOwn(districts, place.vernacular))
    )
      throw new Error('Invalid regional style ' + place.id);
    if (place.mark !== undefined && (place.kind !== 'city' || !settlementMarks.includes(place.mark)))
      throw new Error('Invalid settlement mark ' + place.id);
    if (
      !place.source.trim() ||
      !place.name.trim() ||
      !place.at.every(Number.isFinite) ||
      place.at[0] < x ||
      place.at[0] > e ||
      place.at[1] < y ||
      place.at[1] > s
    )
      throw new Error('Invalid place ' + place.id);
  }
  for (const id of data.requires) {
    if (!(id.startsWith('shared:') || id.startsWith(data.id + ':')) || !assets.has(id))
      throw new Error('Unavailable asset ' + id);
  }
}
