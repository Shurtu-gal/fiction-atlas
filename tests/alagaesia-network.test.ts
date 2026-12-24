import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Point } from '../engine/series/atlas-types.ts';
import { compileCover } from '../engine/terrain/cover.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import { read } from '../importer/files.ts';
import type { ChartData, Review } from '../importer/model.ts';

const files = compileReview(read<Review>('series/inheritance/review.json'));
const chart = files.get('worlds/inheritance.json') as ChartData;
const water = compileWater(chart.water);

test('the three northern skerries stay detached from the Spine and one another', () => {
  const islands: [string, Point][] = [
    ['northern-skerry-west', [170, 36]],
    ['northern-skerry-middle', [183, 29]],
    ['northern-skerry-east', [200, 29]],
  ];
  for (const [id, at] of islands) {
    const shore = water.features.find(feature => feature.id === id);
    assert.ok(shore?.kind === 'coast' && shore.distance(...at) > 0, id);
    assert.ok(!chart.source.geography.some(place => shore.distance(...place.at) > 0), id);
  }
  const channels: Point[] = [[178, 34], [191, 31], [210, 28]];
  for (const at of channels) assert.ok(water.shoreDistance(...at) > 1, String(at));
});

test('the Tüdosten woods sit on dry ground with an open strip between them', () => {
  const cover = compileCover(chart.cover!);
  const woods: Point[] = [[406, 418], [425, 448], [421, 466]];
  for (const at of woods) {
    assert.ok(water.shoreDistance(...at) < 0);
    assert.equal(cover(...at).kind, 'forest');
    assert.ok(cover(...at).weight > .65);
  }
  assert.ok(cover(420, 457).weight < .3);
  assert.ok(water.shoreDistance(386, 439) > 0);
  assert.equal(cover(386, 439).kind, undefined);
});
