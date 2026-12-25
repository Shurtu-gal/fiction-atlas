import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../importer/files.ts';
import type { ChartData } from '../engine/series/chart-data.ts';
import { chartRecipe } from '../series/chart-recipe.ts';
import { divide, dunes } from '../engine/terrain/landforms.ts';
import { highlands, mineral } from '../series/malazan/highlands.ts';

const edition = (world: string) => read<ChartData>('public/worlds/' + world + '.json');

test('an authored divide joins summits through a saddle with finite, tapered feet', () => {
  const ridge = divide([1, 2, 3, 5], [6, 2, 2, 1], [12, 2, 4, 7]);
  assert.equal(ridge(1, 2), 5);
  assert.equal(ridge(6, 2), 1);
  assert.equal(ridge(12, 2), 7);
  assert.ok(ridge(12, 3) > ridge(12, 4));
  assert.equal(ridge(12, 6), 0);
  assert.equal(ridge(16, 2), 0);
  assert.throws(() => divide([0, 0, 1, 1], [0, 0, 1, 1]), /Invalid ridge/);
  for (let i = -70; i < 80; i++) {
    const u = i * 0.234;
    assert.ok(Math.abs(dunes(u, 4) - dunes(u + 0.0001, 4)) < 0.002);
  }
});

test('the Lonely Mountain frames the Running River and the High Pass stays below both crowns', () => {
  const chart = edition('middle-earth');
  const { relief: h, confinement } = chartRecipe(chart);
  assert.ok(h && confinement);
  const [x, z] = chart.source.geography.find((p) => p.id === 'erebor')!.at;
  assert.ok(h(x, z) > 10 && h(x, z) > h(x + 4, z + 2) + 3);
  assert.ok(h(x + 2, z + 7) < 2 && h(x, z + 13) < 1);
  assert.ok(confinement(x, z) > 0.65 && confinement(x, z + 15) === 0);
  assert.ok(h(498, 154) + 6 < Math.min(h(504, 134), h(488, 181)));
  const moved = chartRecipe({
    ...chart,
    source: {
      ...chart.source,
      geography: chart.source.geography.map((p) => (p.id === 'erebor' ? { ...p, at: [x + 4, z - 6] } : p)),
    },
  });
  assert.ok(moved.relief!(x + 4, z - 6) > 10 && moved.relief!(x, z) < h(x, z));
});

test('Farthen Dûr encloses a low floor with a northern outlet while Helgrind has four distinct fins', () => {
  const { relief: h, bedrock, confinement } = chartRecipe(edition('inheritance'));
  assert.ok(h && bedrock && confinement);
  assert.ok(h(884, 508) < 1 && h(884, 494) < 4);
  for (const [x, z] of [
    [884, 523],
    [870, 508],
    [900, 508],
  ])
    assert.ok(h(x, z) > 5);
  assert.ok(confinement(884, 494) > 0.9 && confinement(884, 450) === 0);
  const profile = (x: number) => Math.max(...Array.from({ length: 13 }, (_, i) => h(x, 352 + i * 0.4)));
  const peaks = [241, 244.5, 248, 251.5].map(profile);
  for (const [k, x] of [242.5, 246.5, 249].entries())
    assert.ok(profile(x) < Math.min(peaks[k], peaks[k + 1]) - 1);
  assert.equal(bedrock(246, 355)?.weight, 1);
  assert.equal(bedrock(884, 508), undefined);
  assert.ok(h(751, 411) > 14);
  assert.ok(h(598, 244) < 1);
});

test('the Bones keep three lower crossings, separated from the Waste and the volcanic islands', () => {
  const { relief: h, bedrock } = chartRecipe(edition('asoiaf'));
  assert.ok(h && bedrock);
  for (const [x, z] of [
    [728, 293],
    [720, 348],
    [723, 420],
  ])
    assert.ok(h(x, z) < 4);
  for (const [x, z] of [
    [734, 321],
    [729, 390],
    [725, 434],
    [153, 51],
  ])
    assert.ok(h(x, z) > 10);
  assert.ok(h(454, 469) > h(454, 451) + 2);
  const ash = bedrock(454, 451)!,
    clay = bedrock(665, 418)!;
  assert.ok(ash.colour[0] + 35 < clay.colour[0]);
  assert.equal(bedrock(729, 390), undefined);
  assert.equal(bedrock(159, 148), undefined);
});

test('Malazan keeps the dry floor, stair of tablelands, river channels and sea level distinct', () => {
  assert.ok(highlands(508, 104, 2, 0) < 0.7);
  assert.ok(highlands(479, 98, 2, 0) > 8 && highlands(575, 73, 2, 0) > 5);
  const main = highlands(741, 148, 1, 0),
    lesser = highlands(727, 150, 1, 0);
  assert.ok(main > lesser + 1 && lesser > 4);
  for (const [x, z] of [
    [741, 148],
    [508, 104],
    [580, 83],
    [479, 98],
  ]) {
    assert.equal(highlands(x, z, -0.32, 0), -0.32);
    assert.equal(highlands(x, z, 1, 1), 1);
  }
  assert.ok(mineral(579, 84)!.colour[1] < mineral(508, 104)!.colour[1]);
  assert.equal(mineral(741, 148), undefined);
  assert.equal(highlands(690, 218, 3.2, 0), 3.2);
});
