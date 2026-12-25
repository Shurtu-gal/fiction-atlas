import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { Snapshot } from '../engine/series/atlas-types.ts';
import { validateSnapshot } from '../engine/reading/checkpoint.ts';
import { checkpointsFor, type Reading } from '../engine/reading/reading.ts';
import { compileReview } from '../importer/compile.ts';
import { compileWater } from '../engine/terrain/water.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

test('Appendix B discloses the overlap without adding chronology to earlier snapshots or the world', () => {
  const review: Review = JSON.parse(readFileSync('series/middle-earth/review.json', 'utf8'));
  const output = compileReview(review);
  const snapshot = (volume: string, section: string): Snapshot & { reading: Reading } =>
    output.get('checkpoints/middle-earth/' + volume + '/' + section + '.json') as Snapshot & {
      reading: Reading;
    };
  const shire = snapshot('fellowship', 'prologue').reading!;
  assert.deepEqual(snapshot('fellowship', 'start').reading!.plates, []);
  assert.deepEqual(
    shire.plates.map((p) => p.title),
    ['A Part of the Shire'],
  );
  assert.equal(snapshot('fellowship', 'book-2-chapter-10').reading!.plates.length, 6);
  assert.deepEqual(
    snapshot('return-of-the-king', 'start').reading!.names.find((n) => n.id === 'anduin')?.maps,
    [1],
  );
  assert.deepEqual(
    snapshot('return-of-the-king', 'appendix-f').reading!.names.find((n) => n.id === 'anduin')?.maps,
    [1, 2],
  );
  const king = review.volumes.find((volume) => volume.id === 'return-of-the-king')!;
  const positions = checkpointsFor(king);
  const before = positions.slice(
    0,
    positions.findIndex(({ id }) => id === 'appendix-b'),
  );
  const towers = review.volumes.find((volume) => volume.id === 'two-towers')!;
  const earlier = [
    ...before.map(({ id }) => snapshot(king.id, id)),
    ...checkpointsFor(towers).map(({ id }) => snapshot(towers.id, id)),
  ];
  for (const data of [...earlier, output.get('worlds/middle-earth.json')]) {
    assert.doesNotMatch(
      JSON.stringify(data),
      /comparison|calendarMonth|March [145]|[145] March|March table|approach-appendix/,
    );
  }
  const oldRide = snapshot(towers.id, 'book-3-chapter-8').entries.find(
    (entry) => entry.id === 'theoden-rides-to-isengard',
  )!;
  assert.match(oldRide.references[0].storyTime!, /the next day/);
  const appendix = snapshot(king.id, 'appendix-b');
  const dated = appendix.entries.filter((entry) => entry.comparison);
  assert.equal(dated.length, 2);
  const ride = dated.find((entry) => entry.id === 'appendix-theoden-to-isengard')!;
  const other = dated.find((entry) => entry.id === ride.comparison!.with)!;
  assert.deepEqual(ride.comparison!.interval, [4, 5]);
  assert.deepEqual(other.comparison!.interval, [1, 5]);
  assert.equal(ride.comparison!.month, 'March');
  assert.equal(other.comparison!.with, ride.id);
  assert.deepEqual(ride.route!.regional!.path, oldRide.route!.regional!.path);
  for (const entry of dated) {
    assert.equal(entry.references[0].source.table, 'March table');
    assert.equal(entry.references[0].source.paragraph, 14);
    assert.equal(entry.references[0].after, 'appendix-b');
  }
  assert.ok(validateSnapshot(undefined, appendix, 'appendix-b', positions, king.id));
  assert.ok(!validateSnapshot(undefined, { ...appendix, entries: [ride] }, 'appendix-b', positions, king.id));
  assert.ok(
    !validateSnapshot(undefined, { ...appendix, checkpoint: 'appendix-a' }, 'appendix-a', positions, king.id),
  );
  const broken = structuredClone(review);
  broken.events.find((event) => event.id === ride.id)!.comparisonWith = ride.id;
  assert.throws(() => compileReview(broken), /reciprocal route/);
});

test('the Shire streams join the registered Brandywine and regional mouths reach the shore', () => {
  const review: Review = JSON.parse(readFileSync('series/middle-earth/review.json', 'utf8'));
  const chart = compileReview(review).get('worlds/middle-earth.json') as ChartData;
  const { features } = compileWater(chart.water);
  const receiving: Record<string, string> = {
    'the-water': 'brandywine',
    'stock-brook': 'brandywine',
    hoarwell: 'greyflood',
    glanduin: 'greyflood',
    running: 'rhun-basin',
    carnen: 'running',
    gladden: 'anduin',
    entwash: 'anduin',
    'ethir-north': 'westlands',
    'ethir-south': 'westlands',
    'anduin-east-branch': 'anduin',
    brandywine: 'westlands',
    lhun: 'westlands',
    greyflood: 'westlands',
    anduin: 'westlands',
    isen: 'westlands',
    harnen: 'westlands',
  };
  for (const [id, host] of Object.entries(receiving)) {
    const path = features.find((w) => w.id === id)!.geometry;
    assert.equal(path.type, 'line');
    const overlap =
      features.find((w) => w.id === host)!.distance(...path.points.at(-1)!) * (host === 'westlands' ? -1 : 1);
    assert.ok(
      overlap >= 0 && overlap < (host === 'westlands' ? 2.5 : 4),
      id + ' → ' + host + ' · ' + overlap,
    );
  }
});

test('the head of the delta, the island beyond it and Cair Andros stay distinct', () => {
  const review: Review = JSON.parse(readFileSync('series/middle-earth/review.json', 'utf8'));
  const chart = compileReview(review).get('worlds/middle-earth.json') as ChartData;
  const water = compileWater(chart.water);
  const position = (id: string) => chart.source.geography.find((p) => p.id === id)!.at;
  const coast = water.features.find((f) => f.id === 'westlands')!;
  assert(coast.distance(...position('tolfalas')) < -6);
  assert(water.shoreDistance(...position('tolfalas')) < 0);
  assert(water.shoreDistance(...position('anduin-mouth')) > 0);
  assert(water.shoreDistance(...position('cair-andros')) < 0);
  const trunk = water.features.find((f) => f.id === 'anduin')!;
  for (const id of ['ethir-north', 'ethir-south', 'anduin-east-branch']) {
    const g = water.features.find((f) => f.id === id)!.geometry;
    assert(g.type === 'line');
    assert(trunk.distance(...g.points[0]) > 0, id);
  }
});

test('the Bucklebury crossing reaches the opposite bank once and only after the crossing chapter', () => {
  const review: Review = JSON.parse(readFileSync('series/middle-earth/review.json', 'utf8'));
  const files = compileReview(review);
  const chart = files.get('worlds/middle-earth.json') as ChartData;
  const network = compileWater(chart.water);
  const river = network.features.find((f) => f.id === 'brandywine')!;
  const crossing = (n: number) =>
    (files.get('checkpoints/middle-earth/fellowship/chapter-' + n + '.json') as Snapshot).entries.find(
      (e) => e.id === 'ferry-to-buckland',
    )?.route;
  assert.equal(crossing(4), undefined);
  const route = crossing(5)!;
  assert.equal(route.certainty, 'approximate');
  const path = route.regional!.path;
  const [west, east] = [path[0], path.at(-1)!];
  const point = (id: string) => chart.source.geography.find((p) => p.id === id)!.at;
  assert(west[0] > point('stock')[0] && west[1] > point('brandywine-bridge')[1]);
  assert(east[0] > west[0] && east[1] < point('sarn-ford')[1]);
  assert(network.shoreDistance(...west) < 0 && network.shoreDistance(...east) < 0);
  const changes: boolean[] = [];
  for (let k = 1; k < path.length; k++) {
    const [x, z] = path[k - 1],
      [u, v] = path[k];
    for (let i = 0; i <= 128; i++) {
      const wet = river.distance(x + ((u - x) * i) / 128, z + ((v - z) * i) / 128) > 0;
      if (changes.at(-1) !== wet) changes.push(wet);
    }
  }
  assert.deepEqual(changes, [false, true, false]);
});
