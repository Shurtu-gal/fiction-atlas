import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AtlasEntry, MapSnapshot } from '../engine/series/atlas-types.ts';
import { createSearchIndex, searchable } from '../reader/search.ts';
const place = (name: string, aliases: string[] = []): AtlasEntry => ({
  name,
  id: name,
  kind: 'place',
  aliases,
  references: [],
});
const view = (...entries: AtlasEntry[]): MapSnapshot => ({ checkpoint: 'start', panels: [], entries });

test('a rewind discards previously searchable aliases even for the same place id', () => {
  const search = createSearchIndex();
  const later = view(place('Hill', ['The Captain’s Post']));
  const start = view(place('Hill'));
  assert.equal(search(later, undefined, "captain's", 'chapter-2').total, 1);
  assert.equal(search(start, undefined, "captain's", 'start').total, 0);
  assert.equal(search(later, undefined, "captain's", 'chapter-2').total, 1);
});
test('chart abbreviations, accents and stable match order survive indexing', () => {
  const search = createSearchIndex();
  const current = view(
    place('Near Ellesméra'),
    place('Ellesméra grove'),
    place('Ellesméra'),
    place('Wood', ['Ellesméra']),
  );
  assert.deepEqual(
    search(current, undefined, 'ellesmera', 'start').entries.map((e) => e.name),
    ['Ellesméra', 'Wood', 'Ellesméra grove', 'Near Ellesméra'],
  );
  assert.equal(searchable('N. Caravan Rd.'), 'north caravan road');
  assert.equal(search(view(place('Echo River')), undefined, 'R. Echo', 'start').total, 1);
  assert.equal(search(current, undefined, 'mapped routes', 'start').total, 0);
});
