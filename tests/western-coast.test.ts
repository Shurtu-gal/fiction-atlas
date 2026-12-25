import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const chart = compileReview(read<Review>('series/asoiaf/review.json')).get('worlds/asoiaf.json') as ChartData;
const water = compileWater(chart.water);

test('the western survey preserves the estuary and headland on either side of the Neck', () => {
  for (const p of [
    [155, 201],
    [190, 199],
    [220, 197.3],
  ] as const)
    assert.ok(water.shoreDistance(p[0], p[1]) > 0, p.join(','));
  for (const p of [
    [187, 197],
    [200, 204],
  ] as const)
    assert.ok(water.shoreDistance(p[0], p[1]) < -1, p.join(','));
  assert.ok(water.shoreDistance(132, 30) > 2, 'Sea west of the Frozen Shore');
  assert.ok(water.shoreDistance(146, 36) < -5, 'Frozen Shore interior');
});

test('the Shield Islands and Pebble stay separated from their facing coasts', () => {
  const mainland = water.features.find((feature) => feature.id === 'northern-mainland')!;
  for (const p of [
    [151.94, 358.74],
    [150.17, 366.43],
    [152.93, 362.74],
    [145.91, 363.17],
    [318, 213.7],
  ] as const) {
    assert.ok(water.shoreDistance(p[0], p[1]) < 0, 'Dry island at ' + p.join(','));
    assert.ok(mainland.distance(p[0], p[1]) < -2, 'Mainland channel at ' + p.join(','));
  }
  assert.ok(water.shoreDistance(318, 216.8) > 0.5, 'Open water between Pebble and the Fingers');
});

test('the two lake additions retain their distinct inland settings', () => {
  const reach = water.features.find((feature) => feature.id === 'reach-west-basin')!;
  const dagger = water.features.find((feature) => feature.id === 'rhoyne-narrow-basin')!;
  const river = water.features.find((feature) => feature.id === 'rhoyne')!;
  assert.ok(reach.distance(163.5, 342.8) > 0.75);
  assert.ok(water.shoreDistance(166, 342.9) < 0);
  assert.ok(dagger.distance(530, 350) > 1);
  assert.ok(river.distance(529.5, 349.5) > 0);
  assert.ok(dagger.distance(529.5, 349.5) > 0);
});
