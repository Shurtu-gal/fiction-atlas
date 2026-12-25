import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { Reading } from '../engine/reading/reading.ts';
import type { Point, Snapshot } from '../engine/series/atlas-types.ts';
import { compileWater, waterPolygonSampler } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const review: Review = JSON.parse(readFileSync('series/middle-earth/review.json', 'utf8'));
const files = compileReview(review);
const chart = files.get('worlds/middle-earth.json') as ChartData;
const water = compileWater(chart.water);
const feature = (id: string) => water.features.find((row) => row.id === id)!;
const road = (id: string) => review.roads!.find((row) => row.id === id)!.points;
const land = (id: string) => review.places.find((row) => row.id === id)!.at;

function name(section: string, id: string) {
  return frame(section).reading.names.find((row) => row.id === id);
}

function frame(section: string) {
  return files.get('checkpoints/middle-earth/' + section + '.json') as Snapshot & { reading: Reading };
}

function channelPath(id: string) {
  const { geometry } = feature(id);
  assert(geometry.type === 'line', id);
  return geometry.points;
}

function reaches(path: readonly Point[], id: string) {
  const channel = feature(id);
  const wet: boolean[] = [];
  for (let j = 1; j < path.length; j++) {
    const [x, z] = path[j - 1],
      [u, v] = path[j];
    for (let i = 0; i <= 128; i++) {
      const sample = channel.distance(x + ((u - x) * i) / 128, z + ((v - z) * i) / 128) > 0;
      if (wet.at(-1) !== sample) wet.push(sample);
    }
  }
  return wet;
}

test('the road network joins across sheets and reaches the intended river crossings', () => {
  assert.deepEqual(road('greenway').at(-1), road('north-south-road-enedwaith')[0]);
  assert.deepEqual(road('north-south-road-enedwaith').at(-1), road('west-road-gap-of-rohan')[0]);
  assert.deepEqual(road('west-road-gap-of-rohan').at(-1), road('great-west-road-anorien')[0]);
  assert.deepEqual(road('great-west-road-anorien').at(-1), land('minas-tirith'));
  assert.deepEqual(road('osgiliath-road').at(-1), road('morgul-vale-road')[0]);
  assert(
    road('harad-road').some((point) => point.every((value, i) => value === road('morgul-vale-road')[0][i])),
  );
  assert.deepEqual(road('poros-pelargir-road').at(-1), land('crossings-of-poros'));
  assert.deepEqual(road('durthang-isenmouthe-road').at(-1), land('isenmouthe'));
  assert.deepEqual(road('high-pass-road').at(-1), road('old-forest-road')[0]);

  for (const [id, river] of [
    ['osgiliath-road', 'anduin'],
    ['south-road-pelargir', 'erui'],
    ['harad-road', 'poros'],
    ['harad-road', 'harnen'],
    ['old-forest-road', 'running'],
  ]) {
    assert.deepEqual(reaches(road(id), river), [false, true, false], id + ' crosses ' + river);
  }
  assert.deepEqual(reaches(road('south-road-pelargir'), 'anduin'), [false]);
  assert(feature('poros').distance(...land('crossings-of-poros')) > 0);
  assert(water.shoreDistance(...land('emyn-arnen')) < 0);
});

test('Gondor tributaries and mouths connect to their intended receiving water', () => {
  const hosts: Record<string, string> = {
    poros: 'anduin',
    adorn: 'isen',
    snowbourn: 'entwash',
    'mering-stream': 'entwash',
    'entwash-north-mouth': 'anduin',
    'entwash-middle-mouth': 'anduin',
    morgulduin: 'anduin',
    erui: 'anduin',
    sirith: 'anduin',
    celos: 'sirith',
    gilrain: 'serni',
    ringlo: 'morthond',
    ciril: 'ringlo',
    'forest-river': 'long-lake-water',
  };
  for (const [id, host] of Object.entries(hosts)) {
    assert(feature(host).distance(...channelPath(id).at(-1)!) > 0, id + ' → ' + host);
  }
  for (const id of ['entwash-north-mouth', 'entwash-middle-mouth']) {
    assert(feature('entwash').distance(...channelPath(id)[0]) > 0, id);
  }
  for (const id of ['serni', 'morthond', 'lefnui']) {
    const coast = feature('westlands');
    const trace = channelPath(id);
    assert(coast.distance(...trace[0]) > 0, id);
    const mouth = coast.distance(...trace.at(-1)!);
    assert(mouth < 0 && mouth >= -2, id);
  }
  assert(channelPath('celos')[0][0] < channelPath('sirith')[0][0]);
});

test('beacon relief sits within the woods and landmark and road names follow the reading checkpoint', () => {
  const westRoad = road('great-west-road-anorien');
  for (const [hill, wood] of [
    ['halifirien', 'firien-wood'],
    ['eilenach', 'druadan-forest'],
  ]) {
    const polygon = review.cover!.find((area) => area.id === wood)!.points;
    const [x, z] = land(hill);
    assert(waterPolygonSampler([polygon])(x, z) > 0, hill);
    const east = westRoad.findIndex(([u]) => u >= x);
    assert(east > 0, hill);
    const [a, b] = westRoad[east - 1],
      [c, d] = westRoad[east];
    assert(b + ((d - b) * (x - a)) / (c - a) < z, hill);
  }
  const tags = (section: string) => frame(section).panels.map((p) => p.id);
  assert.equal(name('fellowship/book-2-chapter-9', 'harad-road'), undefined);
  assert.deepEqual(name('fellowship/book-2-chapter-10', 'harad-road')?.maps, [6]);
  assert.deepEqual(name('two-towers/book-4-chapter-10', 'harad-road')?.maps, [5]);
  assert.equal(name('two-towers/book-4-chapter-10', 'great-west-road-anorien'), undefined);
  assert.deepEqual(name('return-of-the-king/start', 'great-west-road-anorien')?.maps, [1]);
  assert(!tags('return-of-the-king/start').includes('emyn-arnen'));
  assert(tags('return-of-the-king/book-5-chapter-1').includes('emyn-arnen'));
  assert(!tags('return-of-the-king/book-5-chapter-4').includes('druadan-forest'));
  assert(tags('return-of-the-king/book-5-chapter-5').includes('druadan-forest'));
  assert(!tags('return-of-the-king/book-6-chapter-1').includes('isenmouthe'));
  assert.equal(name('return-of-the-king/book-6-chapter-1', 'durthang-isenmouthe-road'), undefined);
  assert(tags('return-of-the-king/book-6-chapter-2').includes('isenmouthe'));
  assert.deepEqual(name('return-of-the-king/book-6-chapter-2', 'durthang-isenmouthe-road')?.maps, []);
  assert(
    !chart.source.geography.some((location) =>
      ['emyn-arnen', 'druadan-forest', 'isenmouthe'].includes(location.id),
    ),
  );
});
