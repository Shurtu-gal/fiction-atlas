import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateReading, type Reading } from '../engine/reading/reading.ts';
import type { Point, Snapshot } from '../engine/series/atlas-types.ts';
import { defineSeries } from '../engine/series/pack.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const review = read<Review>('series/inheritance/review.json');
const files = compileReview(review);
const chart = files.get('worlds/inheritance.json') as ChartData;
const water = compileWater(chart.water);
const frame = (key: string) =>
  files.get('checkpoints/inheritance/' + key + '.json') as Snapshot & { reading: Reading };
const roadsAt = (key: string) => frame(key).reading.names.filter((name) => name.roadRank);
const places = new Map(chart.source.geography.map((place) => [place.id, place.at]));

test('standing roads release with their cited chapters and carry into later volumes', () => {
  const valley = 'carvahall-therinsford-road';
  const pass = 'uru-baen-teirm-road';
  const coast = 'narda-teirm-road';
  for (const [key, ids] of [
    ['eragon/start', []],
    ['eragon/chapter-15', []],
    ['eragon/chapter-16', [valley]],
    ['eragon/chapter-22', [valley]],
    ['eragon/chapter-23', [valley, pass]],
    ['eldest/start', [valley, pass]],
    ['eldest/chapter-50', [valley, pass]],
    ['eldest/chapter-51', [valley, pass, coast]],
    ['brisingr/start', [valley, pass, coast]],
    ['inheritance/start', [valley, pass, coast]],
  ] as const) {
    const snapshot = frame(key);
    assert.deepEqual(
      roadsAt(key).map((road) => road.id),
      ids,
      key,
    );
    assert.ok(
      roadsAt(key).every((road) => road.maps.length === 0),
      key,
    );
    assert.ok(
      snapshot.entries.every((entry) => ![valley, pass, coast].includes(entry.id)),
      key,
    );
  }
  const [road] = roadsAt('eragon/chapter-16');
  assert.match(road.note, /^Approximate/);
  assert.deepEqual(road.passage, {
    volume: 'eragon',
    section: 'chapter-16',
    scene: 3,
    paragraph: 80,
    end: 98,
  });
  assert.ok(frame('eragon/palancar-valley').entries.some((entry) => entry.id === 'home-from-carvahall'));
  const pack = defineSeries(chart.source);
  const early = frame('eragon/chapter-15');
  const leaked = { ...early.reading, names: [...early.reading.names, road] };
  assert.equal(validateReading(pack, leaked, pack.volumes[0], 'chapter-15', early.panels), false);
});

test('regional roads stay on the mainland with one crossing each at the Anora and Toark', () => {
  const mainland = water.features.find((feature) => feature.id === 'western-coast')!;
  const inlandWater = water.features.filter((feature) => feature.kind === 'river' || feature.kind === 'lake');
  const roads = roadsAt('inheritance/start');
  for (const [id, start, end, channel] of [
    ['carvahall-therinsford-road', 'carvahall', 'therinsford', 'anora-river'],
    ['uru-baen-teirm-road', 'uru-baen', 'teirm', 'toark-river'],
    ['narda-teirm-road', 'narda', 'teirm', undefined],
  ] as const) {
    const { path } = roads.find((road) => road.id === id)!;
    assert.deepEqual(path[0], places.get(start));
    assert.deepEqual(path.at(-1), places.get(end));
    const crossings: (string | undefined)[] = [undefined];
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1];
      const [u, v] = path[i];
      for (let j = 0; j <= 256; j++) {
        const at: Point = [x + ((u - x) * j) / 256, z + ((v - z) * j) / 256];
        assert.ok(mainland.distance(...at) > 1, id);
        const wet = inlandWater.find((feature) => feature.distance(...at) > 0)?.id;
        if (wet !== crossings.at(-1)) crossings.push(wet);
      }
    }
    assert.deepEqual(crossings, channel ? [undefined, channel, undefined] : [undefined], id);
  }
});

test('the compiler requires one road source and a valid passage release', () => {
  const invalid = structuredClone(review);
  const road = invalid.roads![0];
  Object.assign(road, { plate: 'west' });
  assert.throws(() => compileReview(invalid), /Expected one road source/);
  delete road.plate;
  road.passage!.section = 'outside-reading-order';
  assert.throws(() => compileReview(invalid), /Invalid road passage/);
});
