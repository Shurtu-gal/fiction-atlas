import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Reading } from '../engine/reading/reading.ts';
import type { Approach } from '../engine/series/approach.ts';
import type { SitePlan } from '../engine/series/site-plan.ts';
import { siteRelief } from '../engine/terrain/site-relief.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const review = read<Review>('series/inheritance/review.json');
const files = compileReview(review);
const chart = files.get('worlds/inheritance.json') as ChartData;
const water = compileWater(chart.water);
const approachAt = (key: string, place: string) =>
  (files.get('checkpoints/inheritance/' + key + '.json') as { reading: Reading }).reading.approaches?.find(
    (a) => a.place === place,
  );

function terrainFor({ place, anchor, site }: Approach & { site: SitePlan }) {
  const [east, south] = chart.source.geography.find((p) => p.id === place)!.at;
  const [x, z] = anchor ?? [60, 45];
  const dry = (u: number, v: number) =>
    -water.shoreDistance(east + (u - x) * 0.16, south + (v - z) * 0.16) / 0.16;
  return siteRelief(site, dry, 5.5, chart.palette.sea);
}

test('Dras-Leona keeps its lakeside cathedral while the granite palace releases separately', () => {
  const place = 'dras-leona';
  assert.equal(approachAt('eragon/chapter-31', place), undefined);
  const arrival = approachAt('eragon/chapter-32', place);
  const palace = approachAt('eragon/chapter-33', place);
  assert.ok(arrival?.site && palace?.site);
  assert.match(arrival.source, /Chapter 32 · Scene 2 · ¶ 234–252/u);
  assert.match(palace.source, /Chapter 33 · Scene 2 · ¶ 20–26/u);
  assert.deepEqual(approachAt('brisingr/start', place), palace);
  assert.deepEqual(palace.site.pieces.slice(0, arrival.site.pieces.length), arrival.site.pieces);

  const terrain = terrainFor({ ...palace, site: palace.site });
  const height = ([, x, z, , , building]: SitePlan['pieces'][number]) => terrain.level(x, z) + building;
  const skyline = Math.max(...arrival.site.pieces.map(height));
  const addition = palace.site.pieces.slice(arrival.site.pieces.length).filter(([kind]) => kind === 'hall');
  assert.equal(addition.length, 2);
  assert.ok(Math.max(...addition.map(height)) < skyline - 4);
  assert.ok(
    Math.max(...addition.map(height)) >
      Math.max(...arrival.site.pieces.filter((piece) => piece[0] !== 'spire').map(height)),
  );
  assert.ok(terrain.bank(5, 54) < 0 && terrain.bank(80, 43) > 0);
  assert.ok(palace.site.pieces.every(([, x, z]) => terrain.bank(x, z) > 0));
});

test('Narda descends from the inland gate through a low town to two real shore crossings', () => {
  const place = 'narda';
  assert.equal(approachAt('eldest/chapter-43', place), undefined);
  const arrival = approachAt('eldest/chapter-44', place);
  assert.ok(arrival?.site);
  assert.match(arrival.source, /Chapter 44 · Scenes 1–3 · ¶ 8–264/u);
  assert.deepEqual(approachAt('inheritance/start', place), arrival);
  const terrain = terrainFor({ ...arrival, site: arrival.site });
  assert.ok(terrain.level(98, 47) > terrain.level(76, 49) + 2);
  assert.ok(terrain.level(76, 49) > terrain.level(41, 53) + 2);
  const decks = arrival.site.paths.filter(([kind]) => kind === 'pier').map(([, ends]) => ends);
  const projecting = decks.filter(([start, end]) => terrain.bank(...start) > 0 && terrain.bank(...end) < 0);
  assert.equal(projecting.length, 2);
  assert.deepEqual(decks[0][1], decks[1][0]);
  assert.ok(arrival.site.pieces.every(([, x, z, , , height]) => terrain.bank(x, z) > 0 && height < 4));
});

test('the overview uses a sparse set of permanent anchors across both panels', () => {
  assert.equal(chart.overview?.length, 19);
  const anchors = new Set(chart.overview);
  assert.equal(anchors.size, 19);
  for (const id of anchors)
    assert.ok(
      chart.source.geography.some((place) => place.id === id),
      id,
    );
  for (const id of ['vroengard', 'narda', 'dras-leona', 'aberon', 'ellesmera', 'hadarac', 'beor-mountains']) {
    assert.ok(anchors.has(id), id);
  }
  assert.ok(chart.source.geography.some((place) => place.id === 'sharktooth' && !anchors.has(place.id)));
});

import { boardwalks } from '../engine/terrain/boardwalk.ts';
test('the piled beach walk clears uphill ground and shares both landings with its piers', () => {
  const arrival = approachAt('eldest/chapter-44', 'narda');
  assert.ok(arrival?.site);
  const terrain = terrainFor({ ...arrival, site: arrival.site });
  const levels = boardwalks(arrival.site.paths, terrain.level);
  assert.equal(levels.size, 4);
  assert.equal(new Set(levels.values()).size, 1);
  for (const [[, [[x, z], [u, v]], width], top] of levels) {
    const length = Math.hypot(u - x, v - z);
    for (let j = 0; j <= 70; j++)
      for (const s of [-0.47, 0, 0.47]) {
        const a = x + ((u - x) * j) / 70 - (s * width * (v - z)) / length;
        const b = z + ((v - z) * j) / 70 + (s * width * (u - x)) / length;
        assert(top > terrain.level(a, b));
      }
  }
});
