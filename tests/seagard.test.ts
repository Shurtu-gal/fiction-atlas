import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Reading } from '../engine/reading/reading.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const output = compileReview(read<Review>('series/asoiaf/review.json'));
const chart = output.get('worlds/asoiaf.json') as ChartData;
const seagard = chart.source.geography.find((place) => place.id === 'seagard')!;
const water = compileWater(chart.water);

function opening(volume: string) {
  return (output.get(`checkpoints/asoiaf/${volume}/start.json`) as { reading: Reading }).reading;
}

test('Seagard faces open bay water within its approach while the Cape shelters the north', () => {
  const [east, south] = seagard.at;
  const bank = water.shoreDistance(east, south);
  assert.ok(bank < 0 && bank > -2, 'the castle belongs on the dry edge of the bay');
  const halfTile = 60 * seagard.radius! * 0.027;
  for (const west of [3, halfTile, 12, 25]) {
    assert.ok(water.shoreDistance(east - west, south + 3) > 0, 'open bay west of the castle');
  }
  assert.ok(water.shoreDistance(east - 5, south - 6) < 0, 'the cape shelters the bay to the north');
  assert.ok(water.shoreDistance(east + 3, south + 2) < 0, 'dry ground east of the castle');
});

test('the Blue Fork head is an inland source separate from the bay', () => {
  const mainland = water.features.find((feature) => feature.id === 'northern-mainland')!;
  const fork = water.features.find((feature) => feature.id === 'blue-fork')!;
  assert.equal(fork.geometry.type, 'line');
  const [source] = fork.geometry.points;
  assert.ok(source[0] > seagard.at[0] + 6 && source[1] > seagard.at[1] + 2);
  assert.ok(mainland.distance(...source) > 6, 'land separates the headwaters from the sea');
  assert.equal(fork.release, 'permanent');
  assert.equal(mainland.release, 'permanent');
});

test('the castle remains on the opening South plate and the Iron Islands inset arrives in book four', () => {
  assert.equal(seagard.source, 'A Game of Thrones · The South');
  assert.equal(seagard.mark, 'castle');
  const first = opening('a-game-of-thrones');
  const fourth = opening('a-feast-for-crows');
  assert.ok(first.plates.some((plate) => plate.title === 'The South' && plate.places.includes(seagard.id)));
  assert.ok(!first.plates.some((plate) => plate.title === 'Iron Islands'));
  assert.ok(
    fourth.plates.some((plate) => plate.title === 'Iron Islands' && plate.places.includes(seagard.id)),
  );
  assert.ok(!fourth.approaches?.some((approach) => approach.place === seagard.id));
});
