import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const review: Review = JSON.parse(readFileSync('series/middle-earth/review.json', 'utf8'));
const chart = compileReview(review).get('worlds/middle-earth.json') as ChartData;
const water = compileWater(chart.water);
const feature = (id: string) => water.features.find((row) => row.id === id)!;

test('the Sea of Rhûn preserves both southern points, the bay between them, and its island', () => {
  const lake = feature('rhun-basin');
  assert.equal(lake.geometry.type, 'polygon');
  assert.equal(lake.geometry.rings.length, 2);
  assert(lake.distance(879, 288) > 0, 'southwestern point');
  assert(lake.distance(927, 288) > 0, 'southeastern point');
  assert(lake.distance(895, 286) < 0, 'land between the points');
  assert(water.shoreDistance(920, 266) < 0, 'island');
  assert(lake.distance(930, 267) > 0, 'water east of the island');
  const anchor = review.places.find((place) => place.id === 'sea-of-rhun')!.at;
  assert(lake.distance(...anchor) > 0, 'lake label anchor');
});

test('Redwater joins the Running River upstream of the northwestern inlet', () => {
  const lake = feature('rhun-basin');
  const running = feature('running');
  const redwater = feature('carnen');
  assert.equal(running.geometry.type, 'line');
  assert.equal(redwater.geometry.type, 'line');
  const confluence = redwater.geometry.points.at(-1)!;
  const mouth = running.geometry.points.at(-1)!;
  assert(running.distance(...confluence) > 0);
  assert(lake.distance(...confluence) < 0);
  assert(mouth[0] < 880 && mouth[1] < 240);
  assert(lake.distance(...mouth) > 0);
});
