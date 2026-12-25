import assert from 'node:assert/strict';
import test from 'node:test';
import { along } from '../engine/reading/chart-names.ts';
import { westIndex } from '../series/malazan/labels-west.ts';
import { platesByBook } from '../series/malazan/plate-index.ts';
import { regionalNames } from '../series/malazan/regional-guides.ts';
import { chartWater } from '../series/malazan/water-world.ts';
import { worldWaterNoise } from '../series/malazan/water-world-controls.ts';

test('the two places named The Reach have distinct regions and opening maps', () => {
  const matches = regionalNames.filter((name) => name.name === 'The Reach');
  assert.deepEqual(
    matches.map(({ id, region, sheets }) => ({ id, region, sheets })),
    [
      { id: 'the-reach', region: 'Genabackis', sheets: ['1.1', '3.1'] },
      { id: 'lether-the-reach', region: 'Northern Lether', sheets: ['5.1', '7.1', '9.1'] },
    ],
  );
  assert.ok(matches[1].sheets.every((sheet) => westIndex[sheet].includes('The Reach')));
});

test('The Reach follows one drawn island north of Saltsong’s Reach', () => {
  const reach = regionalNames.find((name) => name.id === 'lether-the-reach');
  const saltsongs = regionalNames.find((name) => name.id === 'saltsongs-reach');
  assert.ok(reach && saltsongs);

  let seed = 460917;
  const chart = chartWater(() => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  }, worldWaterNoise);
  const coastAt = (x: number, z: number) =>
    chart.features.find((feature) => feature.kind === 'coast' && feature.distance(x, z) > 0);
  const reachIsland = coastAt(...along(reach.path, 0.5));
  const saltsongsIsland = coastAt(...along(saltsongs.path, 0.5));
  assert.ok(reachIsland && saltsongsIsland);
  assert.notEqual(reachIsland, saltsongsIsland);
  assert.ok(reachIsland.bounds.bottom < saltsongsIsland.bounds.top);

  for (let i = 0; i <= 100; i++) {
    const at = along(reach.path, i / 100);
    assert.equal(coastAt(...at), reachIsland);
    assert.ok(chart.shoreDistance(...at) < 0);
  }
});

test('the Kolanse sheet records the full Estobanse name and has its map target', () => {
  assert.ok(westIndex['10.1'].includes('Estobanse Province'));
  assert.ok(platesByBook[9][0].places.includes('estobanse'));
});
