import assert from 'node:assert/strict';
import test from 'node:test';
import { validateReading, type Reading } from '../engine/reading/reading.ts';
import type { Snapshot } from '../engine/series/atlas-types.ts';
import { defineSeries } from '../engine/series/pack.ts';
import { compileReview } from '../importer/compile.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const review: Review = {
  id: 'fixture',
  title: 'Fixture Atlas',
  space: 'island',
  era: 'Unknown',
  calendar: 'Unknown',
  palette: { land: '#606060', sea: '#505050', mountain: '#404040', roof: '#303030' },
  plates: [{ id: 'island', title: 'Island', file: 'map.png' }],
  places: [
    {
      id: 'island',
      name: 'Island',
      kind: 'island',
      at: [200, 200],
      approximate: true,
      note: 'The island on the plate.',
      plate: 'island',
    },
  ],
  water: [],
  ridges: [],
  volumes: [
    {
      id: 'voyage',
      title: 'Voyage',
      epub: 'voyage.epub',
      sections: [
        { id: 'prologue', name: 'Prologue', file: 'prologue.xhtml' },
        { id: 'chapter-1', name: 'Chapter 1', file: 'first.xhtml', viewpoint: 'Navigator I' },
        { id: 'chapter-2', name: 'Chapter 2', file: 'second.xhtml', viewpoint: 'Castaway I' },
      ],
    },
  ],
  events: [
    {
      id: 'island-in-view',
      kind: 'place',
      name: 'Island in view',
      volume: 'voyage',
      section: 'chapter-1',
      after: 'chapter-2',
      scene: 1,
      paragraph: 1,
      text: 'The island is visible from the ship.',
      time: 'Morning',
      certainty: 'stated',
      at: 'island',
    },
  ],
};

test('viewpoint labels travel only with completed sections, independently of citation release', () => {
  const files = compileReview(review);
  const chart = files.get('worlds/fixture.json') as ChartData;
  assert.doesNotMatch(JSON.stringify(chart), /viewpoint|Navigator I|Castaway I/);
  const pack = defineSeries(chart.source);
  const [book] = pack.volumes;
  const frame = (id: string) => files.get(pack.checkpointUrl(book.id, id)) as Snapshot & { reading: Reading };
  const opening = frame('start');
  const prologue = frame('prologue');
  const first = frame('chapter-1');
  const second = frame('chapter-2');
  assert.equal(opening.reading.viewpoints, undefined);
  assert.equal(prologue.reading.viewpoints, undefined);
  assert.deepEqual(first.reading.viewpoints, { 'chapter-1': 'Navigator I' });
  assert.deepEqual(second.reading.viewpoints, { 'chapter-1': 'Navigator I', 'chapter-2': 'Castaway I' });
  assert.equal(first.entries.length, 0);
  assert.equal(second.entries[0].references[0].source.section, 'Chapter 1');
  assert.ok(validateReading(pack, first.reading, book, 'chapter-1'));
  assert.equal(
    validateReading(pack, { ...first.reading, viewpoints: second.reading.viewpoints }, book, 'chapter-1'),
    false,
  );
  assert.equal(
    validateReading(pack, { ...opening.reading, viewpoints: first.reading.viewpoints }, book, 'start'),
    false,
  );
  assert.equal(
    validateReading(pack, { ...first.reading, viewpoints: { 'chapter-1': ' ' } }, book, 'chapter-1'),
    false,
  );
  assert.equal(
    validateReading(pack, { ...first.reading, viewpoints: ['Navigator I'] }, book, 'chapter-1'),
    false,
  );
});
