import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { Reading } from '../engine/reading/reading.ts';
import type { Point } from '../engine/series/atlas-types.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const review: Review = JSON.parse(readFileSync('series/asoiaf/review.json', 'utf8'));
const output = compileReview(review);
const chart = output.get('worlds/asoiaf.json') as ChartData;
const water = compileWater(chart.water);
const road = (id: string) => review.roads!.find((item) => item.id === id)!.points;
const place = (id: string) => review.places.find((item) => item.id === id)!.at;
const channel = (id: string) => water.features.find((item) => item.id === id)!;

function samplePath(path: readonly Point[]) {
  const samples: Point[] = [path[0]];
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1];
    const [u, v] = path[i];
    const steps = Math.ceil(Math.hypot(u - x, v - z) * 20);
    for (let step = 1; step <= steps; step++) {
      samples.push([x + ((u - x) * step) / steps, z + ((v - z) * step) / steps]);
    }
  }
  return samples;
}

function crossings(path: readonly Point[], id: string) {
  const feature = channel(id);
  let count = 0,
    previouslyWet = false;
  for (const point of samplePath(path)) {
    const wet = feature.distance(...point) > 0;
    if (wet && !previouslyWet) count++;
    previouslyWet = wet;
  }
  return count;
}

test('the Kingsroad joins at the Neck, bypasses the Twins and preserves the Blackwater ferry gap', () => {
  const north = road('kingsroad-north');
  const riverlands = road('kingsroad-riverlands');
  const stormlands = road('kingsroad-stormlands');
  assert.deepEqual(north[0], place('castle-black'));
  assert(north.some((p) => p[0] === place('winterfell')[0] && p[1] === place('winterfell')[1]));
  assert(north.some((p) => p[0] === place('moat-cailin')[0] && p[1] === place('moat-cailin')[1]));
  assert.deepEqual(north.at(-1), riverlands[0]);
  assert.equal(crossings(north, 'last-river'), 1);
  assert.equal(crossings(north, 'inland-lake'), 0);
  assert.equal(crossings(north, 'the-green-fork'), 0);
  assert.equal(crossings(riverlands, 'the-green-fork'), 0);
  assert.equal(crossings(riverlands, 'trident'), 1);
  assert.deepEqual(riverlands.at(-1), place('kings-landing'));
  assert.deepEqual(stormlands.at(-1), place('storms-end'));
  assert.equal(crossings(riverlands, 'blackwater'), 0);
  assert.equal(crossings(stormlands, 'blackwater'), 0);
  assert.equal(crossings([riverlands.at(-1)!, stormlands[0]], 'blackwater'), 1);
});

test('road junctions share vertices and the traced routes stay off the open sea', () => {
  const hasPoint = (id: string, [x, z]: Point) => road(id).some(([u, v]) => u === x && v === z);
  const highRoad = road('high-road');
  const roseroad = road('roseroad');
  assert(hasPoint('kingsroad-riverlands', highRoad[0]));
  assert.deepEqual(highRoad.at(-1), place('bloody-gate'));
  assert(hasPoint('kingsroad-stormlands', roseroad[0]));
  assert(hasPoint('roseroad', place('highgarden')));
  assert.deepEqual(road('searoad').at(-1), place('highgarden'));
  assert.deepEqual(road('goldroad')[0], road('searoad')[0]);
  assert.deepEqual(road('goldroad').at(-1), place('kings-landing'));
  assert.equal(crossings(road('goldroad'), 'blackwater'), 1);
  assert.equal(crossings(road('goldroad'), 'gods-eye-run'), 1);
  assert.equal(crossings(roseroad, 'mander'), 2);
  assert.deepEqual(road('ar-noy-road')[0], road('valyrian-road-pentos-qohor').at(-1));
  assert(hasPoint('black-cliffs-road', road('tolos-road')[0]));
  assert.deepEqual(road('volantis-sar-mell-road')[0], place('volantis'));
  assert.deepEqual(road('demon-road-volantis')[0], place('volantis'));
  const coasts = water.features.filter((item) => item.kind === 'coast');
  for (const { id, points } of review.roads!) {
    for (const point of samplePath(points)) {
      assert(
        coasts.some((coast) => coast.distance(...point) >= 0),
        `${id} leaves the coast at ${point}`,
      );
    }
  }
});

test('every checkpoint uses the correct road release and available map reference', () => {
  const idsIn = (plate: string) => review.roads!.filter((r) => r.plate === plate).map((r) => r.id);
  for (const [i, { id }] of review.volumes.entries()) {
    const expected = new Map<string, number[]>([
      ...idsIn('north').map((id) => [id, i < 4 ? [1] : []] as const),
      ...idsIn('south').map((id) => [id, i < 4 ? [2] : []] as const),
    ]);
    if (i >= 2) for (const id of idsIn('valyria')) expected.set(id, i === 2 ? [4] : i === 4 ? [2] : []);
    if (i === 4) for (const id of idsIn('free')) expected.set(id, [1]);
    const checkpoints = [...output].filter(([key]) => key.startsWith(`checkpoints/asoiaf/${id}/`));
    assert(checkpoints.some(([key]) => key.endsWith('/start.json')));
    for (const [key, data] of checkpoints) {
      const { reading } = data as { reading: Reading };
      const names = reading.names.filter((n) => n.roadRank);
      assert.deepEqual(new Map(names.map((n) => [n.id, n.maps])), expected, key);
      for (const name of names) assert.deepEqual(name.path, road(name.id), `${key}/${name.id}`);
    }
  }
});

test('three separate unnamed lakes west of the road match the North sheet', () => {
  for (const [id, x, y] of [
    ['rills-north', 149, 412],
    ['barrowlands-lake', 181, 417],
    ['rills-south', 134, 477],
  ] as const) {
    const feature = channel(id);
    assert.ok(feature.distance(119 + 0.435 * x, 43.806 + 0.301 * y) > 0);
    assert.equal(crossings(road('kingsroad-north'), id), 0);
    assert.ok(!chart.source.geography.some((p) => p.id === id));
  }
  assert.ok(water.shoreDistance(119 + 0.435 * 162, 43.806 + 0.301 * 418) < 0);
});
