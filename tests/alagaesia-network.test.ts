import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Point } from '../engine/series/atlas-types.ts';
import { compileCover } from '../engine/terrain/cover.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const files = compileReview(read<Review>('series/inheritance/review.json'));
const chart = files.get('worlds/inheritance.json') as ChartData;
const water = compileWater(chart.water);

test('the three northern skerries stay detached from the Spine and one another', () => {
  const islands: [string, Point][] = [
    ['northern-skerry-west', [170, 36]],
    ['northern-skerry-middle', [183, 29]],
    ['northern-skerry-east', [200, 29]],
  ];
  for (const [id, at] of islands) {
    const shore = water.features.find((feature) => feature.id === id);
    assert.ok(shore?.kind === 'coast' && shore.distance(...at) > 0, id);
    assert.ok(!chart.source.geography.some((place) => shore.distance(...place.at) > 0), id);
  }
  const channels: Point[] = [
    [178, 34],
    [191, 31],
    [210, 28],
  ];
  for (const at of channels) assert.ok(water.shoreDistance(...at) > 1, String(at));
});

test('the Tüdosten woods sit on dry ground with an open strip between them', () => {
  const cover = compileCover(chart.cover!);
  const woods: Point[] = [
    [406, 418],
    [425, 448],
    [421, 466],
  ];
  for (const at of woods) {
    assert.ok(water.shoreDistance(...at) < 0);
    assert.equal(cover(...at).kind, 'forest');
    assert.ok(cover(...at).weight > 0.65);
  }
  assert.ok(cover(420, 457).weight < 0.3);
  assert.ok(water.shoreDistance(386, 439) > 0);
  assert.equal(cover(386, 439).kind, undefined);
});

test('the west panel keeps the Ninor running past both village marks to Isenstar', () => {
  const river = water.features.find((f) => f.id === 'ninor-river')!;
  const lake = water.features.find((f) => f.id === 'isenstar-shore')!;
  assert.ok(river.geometry.type === 'line');
  for (const id of ['yazuac', 'daret']) {
    const at = chart.source.geography.find((p) => p.id === id)!.at;
    const gap = -river.distance(...at);
    assert.ok(gap > 0.2 && gap < 4, id + ' is just clear of the bank, ' + gap);
    for (const end of [river.geometry.points[0], river.geometry.points.at(-1)!]) {
      assert.ok(
        Math.abs(end[0] - at[0]) > 9.6 || Math.abs(end[1] - at[1]) > 7.2,
        id + ' has a through channel',
      );
    }
  }
  assert.ok(lake.distance(...river.geometry.points.at(-1)!) > 0, 'the chart reaches the western lake arm');
});

test('the open sea reaches Teirm’s quays without going inland to the river', () => {
  const coast = water.features.find((f) => f.id === 'western-coast')!;
  const [x, z] = chart.source.geography.find((p) => p.id === 'teirm')!.at;
  for (const row of [49, 52, 57]) {
    for (let u = -20; u <= 25; u += 0.5)
      assert.ok(coast.distance(x + (u - 60) * 0.16, z + (row - 45) * 0.16) < 0, 'open water on row ' + row);
    assert.ok(coast.distance(x + (38 - 60) * 0.16, z + (row - 45) * 0.16) > 0, 'dry foot of quay');
  }
});

test('a continuous strait separates Nía from the eastern spur of Beirland', () => {
  for (let y = 483; y <= 500; y += 0.1) assert.ok(water.shoreDistance(126, y) > 0.75, 'open channel at ' + y);
  for (const id of ['nia', 'beirland', 'eoam']) {
    const at = chart.source.geography.find((p) => p.id === id)!.at;
    const coast = water.features.find((f) => f.id === (id === 'nia' ? 'nia' : 'beirland') + '-coast')!;
    assert.ok(coast.distance(...at) > 0, id);
  }
});
