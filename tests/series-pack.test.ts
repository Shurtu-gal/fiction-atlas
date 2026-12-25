import { test } from 'node:test';
import assert from 'node:assert/strict';
import { malazan } from '../series/malazan/series.ts';
import { estuary } from './fixtures/estuary/series.ts';
import { storageKeys } from '../engine/reading/progress.ts';
import { defineSeries } from '../engine/series/pack.ts';

test('original first book bookmark and URLs survive reordering while fixture stays independent', () => {
  const pack = { ...malazan, volumes: [...malazan.volumes].reverse() };
  const first = 'gardens-of-the-moon';
  assert.equal(pack.progressKey(first), 'checkpoint');
  assert.equal(pack.checkpointUrl(first, 'start'), 'checkpoints/malazan/start.json');
  const db = new Map(
    Object.entries({
      'fiction-atlas:malazan:volume': 'deadhouse-gates',
      'fiction-atlas:malazan:clouds': 'on',
      'fiction-atlas:malazan:checkpoint': 'chapter-5',
      'fiction-atlas:malazan:checkpoint:deadhouse-gates': 'prologue',
    }),
  );
  const keys = storageKeys(pack);
  assert.deepEqual(
    ['volume', 'clouds', pack.progressKey(first), pack.progressKey('deadhouse-gates')].map((k) =>
      db.get(keys(k)),
    ),
    ['deadhouse-gates', 'on', 'chapter-5', 'prologue'],
  );
  assert.equal(db.get(storageKeys(estuary)('checkpoint')), undefined);
  assert.throws(() => pack.checkpointUrl(first, '../../chapter-6'));
  assert.throws(() => defineSeries({ ...estuary, schemaVersion: 42 }));
  assert.throws(() => defineSeries({ ...estuary, volumes: [estuary.volumes[0], estuary.volumes[0]] }));
});

test('packs reject foreign and missing assets and out-of-bounds geography', () => {
  assert.throws(() =>
    defineSeries({ ...estuary, requires: ['malazan:private/roof'] }, new Set(['malazan:private/roof'])),
  );
  assert.throws(() => defineSeries({ ...estuary, requires: ['shared:shader/missing'] }));
  assert.throws(() => defineSeries({ ...estuary, bounds: [0, 0, 1, 1] }));
});

import { isPermanentMap } from '../engine/reading/physical.ts';
import { readFileSync } from 'node:fs';
test('the permanent cache rejects malformed sheets, other worlds and release conditions', () => {
  const source = JSON.parse(readFileSync('public/landscapes.json', 'utf8'));
  assert.ok(isPermanentMap(source, malazan));
  assert.ok(!isPermanentMap(null, malazan));
  assert.equal(isPermanentMap(structuredClone(source), estuary), false);
  source.darujhistan.terrain[0].after = 'chapter-5';
  assert.ok(!isPermanentMap(source, malazan));
});
