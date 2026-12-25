import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { chartRelief } from '../engine/terrain/chart-relief.ts';
import { compileCover } from '../engine/terrain/cover.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const review: Review = JSON.parse(
  readFileSync(new URL('../series/middle-earth/review.json', import.meta.url), 'utf8'),
);
const output = compileReview(review);
const chart = output.get('worlds/middle-earth.json') as ChartData;
const relief = chartRelief(chart.ridges);
const cover = compileCover(chart.cover!);
const water = compileWater(chart.water);

function feature(id: string) {
  const found = water.features.find((row) => row.id === id);
  assert.ok(found, id);
  return found;
}

function endpoints(id: string) {
  const { geometry } = feature(id);
  assert.equal(geometry.type, 'line', id);
  return [geometry.points[0], geometry.points.at(-1)!] as const;
}

test('the Rushdown joins the upper Anduin after receiving its own mountain branch', () => {
  const [, mouth] = endpoints('rushdown');
  assert.ok(feature('anduin').distance(...mouth) > 0);
  assert.ok(mouth[1] > endpoints('langwell')[1][1] && mouth[1] < 150);
  assert.ok(feature('rushdown').distance(...endpoints('rushdown-south-feed')[1]) > 0);
});

test('the small islands leave separate wet passages and preserve the downstream outlet', () => {
  const [upstream, downstream] = endpoints('girdley-east-channel');
  assert.ok(feature('brandywine').distance(...upstream) > 0);
  assert.ok(feature('brandywine').distance(...downstream) > 0);
  assert.ok(feature('brandywine').distance(270.4, 156.51) > 0);
  assert.ok(feature('girdley-east-channel').distance(271.16, 156.51) > 0);
  assert.ok(water.shoreDistance(270.83, 156.51) < 0, 'dry ground on Girdley Island');

  const lake = feature('nen-hithoel');
  assert.ok(lake.distance(591.1, 363.9) < 0, 'dry Tol Brandir');
  assert.ok(lake.distance(588, 365) > 0, 'west branch above Rauros');
  assert.ok(lake.distance(593.4, 363.6) > 0, 'east branch above Rauros');
  assert.ok(lake.distance(591.2, 366.2) > 0, 'branches reconnect before the outlet');
  for (const [x, z] of [
    [582.4, 365],
    [591.1, 363.9],
    [596.2, 364.5],
  ] as const) {
    assert.ok(relief(x, z) > 2.5, 'each summit rises above the outlet');
  }
});

test('the extra Ethir mouths diverge across dry delta ground and reach the bay', () => {
  const main = feature('anduin');
  const mainland = feature('westlands');
  const [innerStart, innerEnd] = endpoints('ethir-inner-mouth');
  const [outerStart, outerEnd] = endpoints('ethir-outer-mouth');
  assert.deepEqual(innerStart, outerStart);
  assert.ok(main.distance(...innerStart) > 0);
  assert.ok(mainland.distance(...innerEnd) < 0 && mainland.distance(...outerEnd) < 0);
  assert.ok(water.shoreDistance(553.5, 491.03) > 0);
  assert.ok(water.shoreDistance(550.65, 495.56) > 0);
  assert.ok(water.shoreDistance(553, 494.8) < 0, 'dry land between channels');
  assert.ok(mainland.distance(...endpoints('harnen')[1]) < 0, 'Harnen reaches its own estuary');
});

test('the eastern foothills fall away to open lowlands and wooded shores', () => {
  assert.equal(cover(900, 41).kind, 'tundra');
  assert.ok(cover(900, 105).weight < 0.2, 'the northern tint tapers away before the Iron Hills');
  assert.ok(relief(880, 126) > relief(800, 154) + 1, 'Iron Hills descend toward the Carnen');
  assert.ok(relief(811, 291) > relief(812, 325) + 2, 'hills fan out southwest of the Sea of Rhûn');
  assert.ok(water.shoreDistance(920, 266) < 0, 'wooded island remains dry');
  assert.equal(cover(920, 266).kind, 'forest');
  assert.equal(cover(897, 406).kind, 'steppe', 'Lithlad below Ered Lithui');
  assert.ok(relief(872, 516) > relief(849, 481) + 1, 'Ephel Dúath falls away toward Núrnen');
});
