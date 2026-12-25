import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { Point, Snapshot } from '../engine/series/atlas-types.ts';
import type { Reading } from '../engine/reading/reading.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const review: Review = JSON.parse(readFileSync('series/middle-earth/review.json', 'utf8'));
const output = compileReview(review);
const chart = output.get('worlds/middle-earth.json') as ChartData;
const water = compileWater(chart.water);
const frame = (key: string) =>
  output.get('checkpoints/middle-earth/' + key + '.json') as Snapshot & { reading: Reading };
const roadNames = (key: string) => frame(key).reading.names.filter((n) => n.roadRank);
const road = (id: string) => review.roads!.find((r) => r.id === id)!.points;
const point = (id: string) => chart.source.geography.find((p) => p.id === id)!.at;
const channel = (id: string) => water.features.find((f) => f.id === id)!;

function wetIntervals(path: readonly Point[], river: string) {
  const feature = channel(river);
  const intervals: boolean[] = [];
  for (let k = 1; k < path.length; k++) {
    const [x, z] = path[k - 1],
      [u, v] = path[k];
    for (let i = 0; i <= 256; i++) {
      const wet = feature.distance(x + ((u - x) * i) / 256, z + ((v - z) * i) / 256) > 0;
      if (intervals.at(-1) !== wet) intervals.push(wet);
    }
  }
  return intervals;
}

test('Ferry Lane joins the west-bank road to the dry landing without replacing the ferry journey', () => {
  const eastRoad = road('great-east-road-shire');
  const causeway = road('shire-causeway');
  const ferryLane = road('ferry-lane');
  assert(eastRoad.some((p) => p[0] === causeway[0][0] && p[1] === causeway[0][1]));
  assert.deepEqual(causeway[4], road('stock-road-east').at(-1));
  assert.deepEqual(causeway[6], ferryLane[0]);
  assert.deepEqual(ferryLane.at(-1), point('bucklebury-ferry'));
  assert.deepEqual(wetIntervals(eastRoad, 'brandywine'), [false, true, false]);
  assert.deepEqual(wetIntervals(causeway, 'stock-brook'), [false, true, false]);
  assert.deepEqual(wetIntervals(causeway, 'brandywine'), [false]);
  assert.deepEqual(wetIntervals(ferryLane, 'brandywine'), [false]);
  assert(channel('brandywine').distance(...point('brandywine-bridge')) > 0);
  const ferryRide = 'ferry-to-buckland';
  assert.equal(
    frame('fellowship/chapter-4').entries.some((e) => e.id === ferryRide),
    false,
  );
  const crossing = frame('fellowship/chapter-5').entries.find((e) => e.id === ferryRide)!.route!.regional!
    .path;
  assert.deepEqual(crossing[0], ferryLane.at(-1));
  assert.deepEqual(wetIntervals(crossing, 'brandywine'), [false, true, false]);
});

test('the East Road, Greenway and High Pass preserve the sheet joins and separate river crossings', () => {
  const eastRoad = road('great-east-road-eriador');
  const greenway = road('greenway');
  const highPass = road('high-pass-road');
  assert.deepEqual(eastRoad[0], road('great-east-road-shire').at(-1));
  assert.deepEqual(eastRoad.at(-1), highPass[0]);
  assert.deepEqual(eastRoad[4], greenway[4]);
  assert(eastRoad[4][0] < point('bree')[0]);
  for (const [roadPath, river, crossing] of [
    [eastRoad, 'hoarwell', 'last-bridge'],
    [eastRoad, 'bruinen', 'ford-bruinen'],
    [greenway, 'greyflood', 'tharbad'],
    [highPass, 'anduin', undefined],
  ] as const) {
    assert.deepEqual(wetIntervals(roadPath, river), [false, true, false], river);
    if (crossing) assert(channel(river).distance(...point(crossing)) > 0, crossing);
  }
  const waterPoints = (id: string) => {
    const geometry = channel(id).geometry;
    assert(geometry.type === 'line');
    return geometry.points;
  };
  assert.deepEqual(waterPoints('bruinen').at(-1), waterPoints('greyflood')[0]);
  assert.deepEqual(waterPoints('hoarwell').at(-1), waterPoints('greyflood')[0]);
});

test('the Bruinen drains past Rivendell from the mountains and leaves the town on dry ground', () => {
  const river = channel('bruinen'),
    g = river.geometry;
  assert(g.type === 'line');
  const [x, z] = point('rivendell');
  assert(g.points[0][0] > x + 10 && g.points[0][1] < z);
  assert(river.distance(x, z) < -0.5);
  assert(river.distance(x, z + 1.43) > 0);
  assert(river.distance(...point('ford-bruinen')) > 0);
});

test('standing roads follow their own maps, including rewinds and the repeated sheets', () => {
  const regional = ['great-east-road-eriador', 'greenway', 'high-pass-road'];
  const ids = (key: string) => roadNames(key).map((n) => n.id);
  assert.deepEqual(ids('fellowship/start'), []);
  assert(ids('fellowship/prologue').includes('ferry-lane'));
  for (const id of regional) {
    assert(!ids('fellowship/book-2-chapter-9').includes(id));
    assert(!ids('fellowship/prologue').includes(id));
  }
  assert.deepEqual(
    roadNames('fellowship/book-2-chapter-10')
      .slice(-3)
      .map((n) => [n.id, n.maps]),
    [
      [regional[0], [3]],
      [regional[1], [3]],
      [regional[2], [4]],
    ],
  );
  assert.deepEqual(
    roadNames('two-towers/start')
      .slice(-3)
      .map((n) => [n.id, n.maps]),
    regional.map((id) => [id, []]),
  );
  assert.deepEqual(
    roadNames('two-towers/book-4-chapter-10')
      .slice(-3)
      .map((n) => [n.id, n.maps]),
    [
      [regional[0], [2]],
      [regional[1], [2]],
      [regional[2], [3]],
    ],
  );
  assert.deepEqual(
    roadNames('return-of-the-king/appendix-f')
      .slice(-3)
      .map((n) => [n.id, n.maps]),
    [
      [regional[0], [3]],
      [regional[1], [3]],
      [regional[2], [4]],
    ],
  );
  for (const key of ['fellowship/start', 'fellowship/book-2-chapter-9']) {
    assert(!frame(key).reading.names.some((n) => n.id === 'bruinen'));
  }
  assert(frame('fellowship/book-2-chapter-10').reading.names.some((n) => n.id === 'bruinen'));
});
