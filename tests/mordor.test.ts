import test from 'node:test';
import assert from 'node:assert/strict';
import { mordorTerrain } from '../series/middle-earth/mordor.ts';
import { sampleSurface } from '../engine/terrain/surface-field.ts';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';
import { chartRecipe } from '../series/chart-recipe.ts';
import { chartRelief } from '../engine/terrain/chart-relief.ts';

const review = read<Review>('series/middle-earth/review.json');
const [x, z] = review.places.find((place) => place.id === 'orodruin')!.at;
const original = chartRelief(review.ridges);
const { relief: terrain, bedrock } = mordorTerrain(original, review.places);
assert.ok(bedrock);
const mordorStone = bedrock;

test('Orodruin has a recessed crater at the mapped summit and independent flanks', () => {
  const floor = terrain(x, z);
  for (let i = 0; i < 12; i++) {
    const dx = Math.cos((i * Math.PI) / 6),
      dz = Math.sin((i * Math.PI) / 6);
    const rim = terrain(x + 2 * dx, z + 2 * dz);
    assert.ok(rim > floor + 1.6 && rim > terrain(x + 9 * dx, z + 9 * dz) + 4);
  }
  for (const [u, v] of [
    [642, 402],
    [811, 462],
    [744, 505],
    [695, 351],
  ]) {
    assert.equal(terrain(u, v), original(u, v));
    assert.equal(mordorStone(u, v), undefined);
  }
});

test('the summit resolves as bare volcanic rock without snow or pasture at close range', () => {
  const east = x + 2,
    south = z,
    bedrock = mordorStone(east, south)?.weight;
  assert.equal(bedrock, 1);
  const surface = sampleSurface({
    east,
    south,
    elevation: terrain(east, south),
    bedrock,
    slope: 0,
    exposure: 0,
    canopy: 0,
    bank: 14,
    moisture: 0,
    weight: 1,
    kind: 'steppe',
    pathClearance: Infinity,
  });
  assert.equal(surface.stone, 1);
  assert.equal(surface.grass + surface.snow + surface.plantDensity, 0);
});

test('the cone follows the edition point and remains local to that edition', () => {
  const moved = mordorTerrain(original, [{ id: 'orodruin', at: [x + 6, z - 4] }]);
  assert.ok(moved.relief(x + 8, z - 4) > moved.relief(x + 6, z - 4) + 1.6);
  assert.equal(moved.bedrock?.(x + 6, z - 4)?.weight, 1);
  assert.notDeepEqual(moved.bedrock?.(x, z), mordorStone(x, z));
  assert.equal(terrain(x, z), mordorTerrain(original, review.places).relief(x, z));
  assert.deepEqual(mordorTerrain(original, []), { relief: original });
});

test('only the Middle-earth chart registers the volcanic province', () => {
  const chart = read<ChartData>('public/worlds/middle-earth.json');
  const base = chartRecipe(chart);
  assert.equal(base.bedrock?.(x, z)?.weight, 1);
  const other = chartRecipe({ ...chart, source: { ...chart.source, id: 'inheritance' } });
  assert.equal(other.bedrock, undefined);
  const empty = chartRecipe({ ...chart, source: { ...chart.source, geography: [] } });
  assert.equal(empty.bedrock, undefined);
  assert.equal(empty.relief?.(x, z), original(x, z));
});
