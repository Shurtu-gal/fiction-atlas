import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Reading } from '../engine/reading/reading.ts';
import type { Point } from '../engine/series/atlas-types.ts';
import { siteChannelBank, siteRelief } from '../engine/terrain/site-relief.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const review = read<Review>('series/middle-earth/review.json');
const files = compileReview(review);
const chart = files.get('worlds/middle-earth.json') as ChartData;
const water = compileWater(chart.water);
const basins = compileWater(chart.water.filter((feature) => feature.geometry.type === 'polygon'));

function approach(place: string, checkpoint: string) {
  const { reading } = files.get('checkpoints/middle-earth/' + checkpoint + '.json') as { reading: Reading };
  return reading.approaches?.find((a) => a.place === place && a.site);
}

function survey(place: string, checkpoint: string) {
  const view = approach(place, checkpoint)!;
  const anchor = review.places.find((p) => p.id === place)!;
  const scale = Math.min(0.16, anchor.radius! * 0.027);
  const [x, z] = view.anchor ?? [60, 45];
  const origin: Point = [anchor.at[0] - x * scale, anchor.at[1] - z * scale];
  const toChart = (x: number, z: number): Point => [origin[0] + x * scale, origin[1] + z * scale];
  const regional = (x: number, z: number) => -water.shoreDistance(...toChart(x, z)) / scale;
  const basin = (x: number, z: number) => -basins.shoreDistance(...toChart(x, z)) / scale;
  const site = view.site!;
  return {
    site,
    toChart,
    ...siteRelief(
      site,
      siteChannelBank(water, origin, scale, regional, basin, 120, 90),
      6,
      chart.palette.sea,
    ),
  };
}

function channelsAcross(bank: (x: number, z: number) => number, z: number) {
  const reaches: [number, number][] = [];
  for (let x = 0; x <= 120; x += 0.25) {
    if (bank(x, z) >= 0) continue;
    const previous = reaches.at(-1);
    if (previous && previous[1] === x - 0.25) previous[1] = x;
    else reaches.push([x, x]);
  }
  return reaches;
}

test('Edoras fords one western Snowbourn before climbing to a dry hill town', () => {
  assert.equal(approach('edoras', 'two-towers/book-3-chapter-5'), undefined);
  const { site, bank, level, toChart } = survey('edoras', 'two-towers/book-3-chapter-6');
  const snowbourn = water.features.find((feature) => feature.id === 'snowbourn')!;
  for (const z of [0, 10, 25, 35, 50, 65, 80, 90]) {
    const reaches = channelsAcross(bank, z);
    assert.equal(reaches.length, 1, 'Snowbourn at z=' + z);
    const [west, east] = reaches[0];
    assert(snowbourn.distance(...toChart((west + east) * 0.5, z)) > 0, 'chart and site overlap at z=' + z);
    if (z >= 25) assert(east < 30, 'channel stays west of the fortifications');
  }
  const [, road] = site.paths.find(([kind]) => kind === 'road')!;
  const crossing: boolean[] = [];
  for (let i = 1; i < road.length; i++) {
    const [x, z] = road[i - 1],
      [u, v] = road[i];
    for (let step = 0; step <= 32; step++) {
      const wet = bank(x + ((u - x) * step) / 32, z + ((v - z) * step) / 32) < 0;
      if (crossing.at(-1) !== wet) crossing.push(wet);
    }
  }
  assert.deepEqual(crossing, [false, true, false]);
  for (const [kind, x, z, w, d, , angle = 0] of site.pieces) {
    if (!['hall', 'house', 'tower'].includes(kind)) continue;
    const yaw = (angle * Math.PI) / 180;
    const heights = [level(x, z)];
    for (const i of [-0.5, 0.5])
      for (const j of [-0.5, 0.5]) {
        const u = x + w * i * Math.cos(yaw) - d * j * Math.sin(yaw),
          v = z + w * i * Math.sin(yaw) + d * j * Math.cos(yaw);
        assert(bank(u, v) > 4.2, kind + ' foundation clears the cut bank');
        heights.push(level(u, v));
      }
    assert(Math.max(...heights) - Math.min(...heights) < 1, kind + ' has a shallow foundation');
  }
});

test('Pelargir inherits one Sirith channel and its confluence west of the harbour', () => {
  assert.equal(approach('pelargir', 'return-of-the-king/book-5-chapter-8'), undefined);
  const { site, bank, toChart } = survey('pelargir', 'return-of-the-king/book-5-chapter-9');
  const sirith = water.features.find((feature) => feature.id === 'sirith')!;
  const anduin = water.features.find((feature) => feature.id === 'anduin')!;
  for (const z of [0, 15, 30, 40]) {
    const reaches = channelsAcross(bank, z);
    assert.equal(reaches.length, 1, 'Sirith above the confluence at z=' + z);
    const [west, east] = reaches[0];
    assert(sirith.distance(...toChart((west + east) * 0.5, z)) > 0);
  }
  const mouth: Point = [24.4, 73];
  assert(sirith.distance(...toChart(...mouth)) > 0);
  assert(anduin.distance(...toChart(...mouth)) > 0);
  assert(bank(...mouth) < 0);
  const shorePiers = site.paths.filter(([kind, [start]]) => kind === 'pier' && bank(...start) > 0);
  assert.equal(shorePiers.length, 2);
  for (const [, [[x], [u, v]]] of shorePiers) {
    assert(x > mouth[0] && bank(u, v) < 0 && anduin.distance(...toChart(u, v)) > 0);
  }
});
