import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compileReview } from '../importer/compile.ts';
import { read } from '../importer/files.ts';
import { fairWater } from '../engine/terrain/water-controls.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';
import type { Reading } from '../engine/reading/reading.ts';
import type { Snapshot, Point } from '../engine/series/atlas-types.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileCover } from '../engine/terrain/cover.ts';
import { chartRelief } from '../engine/terrain/chart-relief.ts';

const series = read<Review>('series/inheritance/review.json');
const files = compileReview(series);
const chart = files.get('worlds/inheritance.json') as ChartData;
const frame = (book: string, id = 'start') =>
  files.get('checkpoints/inheritance/' + book + '/' + id + '.json') as Snapshot & { reading: Reading };
const at = (id: string) => chart.source.geography.find((p) => p.id === id)!.at;

test('the four actual editions have distinct reading orders and source plates', () => {
  assert.deepEqual(
    series.volumes.map((v) => v.sections.length),
    [60, 71, 59, 79],
  );
  assert.equal(files.size - 2, 273);
  assert.deepEqual(
    series.volumes.map((v) => frame(v.id).reading.plates.length),
    [2, 0, 2, 3],
  );
  assert.deepEqual(
    series.volumes.map((v) => frame(v.id).entries.length),
    [0, 0, 0, 0],
  );
  assert.ok(frame('eldest').reading.priorDiscovery.length > 50);
  assert.equal(frame('eldest').reading.names.find((n) => n.name === 'Jiet River')!.maps.length, 0);
  assert.deepEqual(frame('inheritance').reading.names.find((n) => n.name === 'Jiet River')!.maps, [1, 2]);
  assert.ok(!JSON.stringify(frame('brisingr', 'chapter-1')).includes('belatona-varden-camp'));
  assert.ok(!JSON.stringify(frame('inheritance', 'chapter-2')).includes('belatona-varden-camp'));
  assert.ok(frame('inheritance', 'chapter-3').panels.some((p) => p.id === 'belatona-varden-camp'));
  assert.equal(frame('brisingr', 'chapter-1').reading.scenes.length, 0);
});

test('both Alagaësia panels agree on dry settlements, water and the northern forest', () => {
  const network = compileWater(chart.water);
  for (const p of chart.source.geography) {
    assert.equal(network.shoreDistance(...p.at) > 0, p.kind === 'lake', p.id);
  }
  assert.ok(at('ellesmera')[0] > at('osilon')[0]);
  assert.ok(at('dras-leona')[0] > at('leona-lake')[0]);
  assert.ok(at('belatona')[1] > at('leona-lake')[1]);
  assert.ok(at('carvahall')[1] < at('therinsford')[1]);
  const field = compileCover(chart.cover!);
  for (const id of ['ellesmera', 'kirtan', 'niadindel']) assert.equal(field(...at(id)).kind, 'forest');
  assert.equal(field(...at('hadarac')).kind, 'desert');
  const terrain = chartRelief(chart.ridges);
  assert.ok(terrain(...at('beor-mountains')) > terrain(...at('hadarac')) + 2);
});

test('curves keep stations, confluences, and the page boundary intact', () => {
  const points: Point[] = [
    [1, 0],
    [30, 0],
    [40, 7],
    [54, 47],
  ];
  const path = fairWater(points, false);
  assert.ok(path.length > points.length);
  assert.deepEqual(path.at(-1), points.at(-1));
  for (const row of points) assert.ok(path.includes(row));
  assert.ok(path.slice(0, path.indexOf(points[1])).every((p) => p[1] === 0));
  for (const id of ['gaena-river', 'ninor-river']) {
    const water = compileWater(chart.water);
    const target = id === 'gaena-river' ? 'eldor-shore' : 'isenstar-shore';
    const f = water.features.find((k) => k.id === id)!;
    assert.ok(f.geometry.type === 'line');
    const lake = water.features.find((k) => k.id === target)!;
    assert.ok(lake.distance(...f.geometry.points.at(-1)!) > 0, id);
  }
});

test('the western river mouths meet the coast and the two eastern courses join by Hedarth', () => {
  const network = compileWater(chart.water);
  const mouth = (id: string, index: number) => {
    const g = network.features.find((f) => f.id === id)!.geometry;
    assert.ok(g.type === 'line');
    return g.points.at(index)!;
  };
  const continent = network.features.find((f) => f.id === 'western-coast')!;
  for (const p of [mouth('jiet-river', -1), mouth('toark-river', 0), mouth('anora-river', -1)]) {
    assert.ok(continent.distance(...p) < 0);
  }
  const end = mouth('az-ragni-river', -1);
  assert.ok(network.features.find((f) => f.id === 'edda-river')!.distance(...end) > 0);
  const [x, z] = at('hedarth');
  // At the town the two strokes are distinct. They meet to the east.
  assert.ok(end[0] > x && Math.hypot(x - end[0], z - end[1]) < 19);
  assert.ok(network.shoreDistance(x, z) < -2);
  assert.ok(
    network.features.find((f) => f.id === 'beartooth-pool')!.distance(...mouth('beartooth-river', 0)) > 0,
  );
  assert.ok(network.features.find((f) => f.id === 'beirland-coast')!.distance(...at('eoam')) > 0);
  assert.equal(chart.source.geography.find((p) => p.id === 'eoam')!.mark, 'site');
  assert(!network.features.some((f) => f.id === 'eoam-coast'));
});

test('northern woodland retains the open notch, separate stands and southern groves', () => {
  const cover = compileCover(chart.cover!);
  for (const [x, z] of [
    [936, 101],
    [965, 115],
    [451, 161],
    [270, 445],
    [194, 503],
  ]) {
    const patch = cover(x, z);
    assert.equal(patch.kind, 'forest');
    assert.ok(patch.weight > 0.52);
  }
  assert.notEqual(cover(951, 88).kind, 'forest');
  for (const id of ['osilon', 'ilia-feon']) assert.equal(cover(...at(id)).kind, 'forest');
  for (const id of ['ceunon', 'hedarth']) assert.notEqual(cover(...at(id)).kind, 'forest');
});
