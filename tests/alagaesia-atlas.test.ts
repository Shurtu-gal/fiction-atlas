import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Point } from '../engine/series/atlas-types.ts';
import { chartRelief } from '../engine/terrain/chart-relief.ts';
import { compileCover } from '../engine/terrain/cover.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const files = compileReview(read<Review>('series/inheritance/review.json'));
const chart = files.get('worlds/inheritance.json') as ChartData;
const water = compileWater(chart.water);
const feature = (id: string) => {
  const match = water.features.find((row) => row.id === id);
  assert.ok(match, id);
  return match;
};

test('the Iron Cliffs tarn is enclosed by dry land and the skerries keep open channels', () => {
  const mainland = feature('western-coast');
  const tarn = feature('iron-cliff-tarn');
  assert.equal(tarn.kind, 'lake');
  assert.ok(tarn.geometry.type === 'polygon');
  for (const point of tarn.geometry.rings[0]) assert.ok(mainland.distance(...point) > 2);
  assert.ok(tarn.distance(102, 317) > 1);
  assert.ok(!chart.source.geography.some((place) => tarn.distance(...place.at) > 0));

  const skerries: [string, Point][] = [
    ['north-spine-skerry-western-tip', [184.6, 17.4]],
    ['north-spine-skerry-middle-tip', [197.7, 8.7]],
  ];
  for (const [id, point] of skerries) assert.ok(feature(id).distance(...point) > 0);
  for (const [x, z] of [
    [191, 14],
    [199, 17],
    [186, 23],
  ]) {
    assert.ok(water.shoreDistance(x, z) > 1, `channel at ${x},${z}`);
  }
});

test('the Beartooth and Az Ragni valleys stay below the wider mountain shoulders', () => {
  const relief = chartRelief(chart.ridges);
  const transects: { channel: Point; shoulders: [Point, Point] }[] = [
    {
      channel: [674.6, 513.5],
      shoulders: [
        [675, 487],
        [675, 541],
      ],
    },
    {
      channel: [878.6, 421.6],
      shoulders: [
        [853, 420],
        [909, 420],
      ],
    },
  ];
  for (const { channel, shoulders } of transects) {
    assert.ok(water.shoreDistance(...channel) > 0);
    for (const point of shoulders) {
      assert.ok(relief(...point) > relief(...channel) + 1.5, String(point));
      assert.ok(water.shoreDistance(...point) < 0, String(point));
    }
  }
  const foothill = relief(721, 388);
  assert.ok(foothill > relief(720, 369) + 1);
  assert.ok(foothill < relief(721, 405));
});

test('the Beor lakes meet both branches above Hedarth and leave the settlements dry', () => {
  const lake = feature('tarnag-lake'),
    pool = feature('farthen-pool');
  const outlet = feature('tarnag-outlet').geometry,
    main = feature('az-ragni-river');
  assert(outlet.type === 'line' && main.geometry.type === 'line');
  assert(lake.distance(...outlet.points[0]) > 0);
  assert(main.distance(...outlet.points.at(-1)!) > 0);
  assert(pool.distance(...main.geometry.points[0]) > 0);
  const town = chart.source.geography.find((p) => p.id === 'tarnag')!;
  const [x, z] = town.at;
  assert(lake.distance(x, z) < -1 && lake.distance(x + 5, z) > 0);
  for (const id of ['farthen-dur', 'tarnag'])
    assert(water.shoreDistance(...chart.source.geography.find((p) => p.id === id)!.at) < 0);
});

test('the Gaena links both lakes and the Toark stops beside its tidal mouth', () => {
  const gaena = feature('gaena-river').geometry;
  assert.ok(gaena.type === 'line');
  assert.ok(feature('ardwen-shore').distance(...gaena.points[0]) > 0);
  assert.ok(feature('eldor-shore').distance(...gaena.points.at(-1)!) > 0);
  assert.ok(feature('gaena-river').distance(917.9, 163.8) > 0);

  const toark = feature('toark-river').geometry;
  assert.ok(toark.type === 'line');
  const shoreline = feature('western-coast');
  const mouth = shoreline.distance(...toark.points[0]);
  assert.ok(mouth > -5 && mouth < 0);
  assert.ok(shoreline.distance(...toark.points.at(-1)!) > 0);
});

test('Weldenvarden crosses the plate join and leaves open ground south of its fringe', () => {
  const cover = compileCover(chart.cover!);
  for (const x of [476, 490, 500, 512, 526]) {
    const woodland = cover(x, 102);
    assert.equal(woodland.kind, 'forest');
    assert.ok(woodland.weight > 0.85);
    assert.notEqual(cover(x, 151).kind, 'forest');
  }
  assert.equal(cover(650, 240).kind, 'desert');
  assert.equal(cover(866, 250).kind, 'forest');
});
