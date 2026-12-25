import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { Reading } from '../engine/reading/reading.ts';
import type { Point, Snapshot } from '../engine/series/atlas-types.ts';
import { compileWater, waterLineDistance } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const review: Review = JSON.parse(readFileSync('series/middle-earth/review.json', 'utf8'));
const output = compileReview(review);
const chart = output.get('worlds/middle-earth.json') as ChartData;
const water = compileWater(chart.water);
const road = (id: string) => review.roads!.find((r) => r.id === id)!.points;
const frame = (key: string) =>
  output.get('checkpoints/middle-earth/' + key + '.json') as Snapshot & { reading: Reading };
const approach = (key: string, id: string) => frame(key).reading.approaches?.find((row) => row.place === id);
const bywater = approach('fellowship/chapter-2', 'bywater')!;
const stock = approach('fellowship/chapter-4', 'stock')!;

function toChart(place: string, point: Point): Point {
  const geography = chart.source.geography.find((row) => row.id === place)!;
  const [x, z] = geography.at;
  const [u, v] = point;
  const [a, b] = (place === 'bywater' ? bywater : stock).anchor!;
  const scale = Math.min(0.16, geography.radius! * 0.027);
  return [x + (u - a) * scale, z + (v - b) * scale];
}

test('Shire site approaches appear at their first inn mentions, after the standing roads', () => {
  for (const [id, first, prior, roads] of [
    ['bywater', 'chapter-2', 'chapter-1', ['bywater-road', 'great-east-road-shire']],
    ['stock', 'chapter-4', 'chapter-3', ['stock-road-east', 'shire-causeway', 'ferry-lane']],
  ] as const) {
    const before = frame('fellowship/' + prior),
      after = frame('fellowship/' + first);
    assert.equal(approach('fellowship/prologue', id), undefined);
    assert.equal(approach('fellowship/' + prior, id), undefined);
    assert.equal(approach('fellowship/' + first, id)?.form, 'site');
    assert.equal(approach('return-of-the-king/start', id)?.section, first);
    for (const roadId of roads) {
      assert.deepEqual(before.reading.names.find((row) => row.id === roadId)?.path, road(roadId));
      assert.deepEqual(after.reading.names.find((row) => row.id === roadId)?.path, road(roadId));
    }
  }
});

test('the two local plans keep their through roads, brook crossing and village pieces on the source geography', () => {
  assert.equal(bywater.site!.water, undefined);
  assert.equal(stock.site!.water, undefined);
  for (const [id, path, source] of [
    ['bywater', 0, 'bywater-road'],
    ['bywater', 1, 'great-east-road-shire'],
    ['stock', 0, 'stock-road-east'],
    ['stock', 1, 'shire-causeway'],
    ['stock', 2, 'shire-causeway'],
    ['stock', 3, 'shire-causeway'],
    ['stock', 4, 'ferry-lane'],
    ['stock', 5, 'great-east-road-shire'],
  ] as const) {
    const { site } = id === 'bywater' ? bywater : stock;
    const course = site!.paths[path][1].map((point) => toChart(id, point));
    for (let i = 1; i < course.length; i++) {
      const [x, z] = course[i - 1],
        [u, v] = course[i];
      for (let j = 0; j <= 8; j++) {
        assert(
          waterLineDistance(road(source), x + ((u - x) * j) / 8, z + ((v - z) * j) / 8) < 0.003,
          id + ' · ' + source,
        );
      }
    }
  }
  const bywaterRoad = bywater.site!.paths[0][1];
  assert(
    bywater.site!.paths[1][1].some((point) => point.every((value, i) => value === bywaterRoad.at(-1)![i])),
  );
  const bridge = stock.site!.paths[2];
  assert.equal(bridge[0], 'bridge');
  const [start, end] = bridge[1].map((point) => toChart('stock', point));
  const brook = water.features.find((row) => row.id === 'stock-brook')!;
  assert(brook.distance(...start) < 0 && brook.distance(...end) < 0);
  assert(brook.distance((start[0] + end[0]) / 2, (start[1] + end[1]) / 2) > 0);

  for (const plan of [bywater, stock]) {
    for (const [kind, x, z] of plan.site!.pieces) {
      if (['house', 'inn'].includes(kind))
        assert(water.shoreDistance(...toChart(plan.place, [x, z])) < 0, plan.place + ' · ' + kind);
    }
  }
});
