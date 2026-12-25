import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compileEdition, fitSheet } from '../importer/sheet-fit.ts';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';
import { compileWater } from '../engine/terrain/water.ts';
import type { Reading } from '../engine/reading/reading.ts';
import type { Snapshot } from '../engine/series/atlas-types.ts';

const source = read<Review>('series/asoiaf/review.json');
test('the eastern sheet regains width while sites, road ends and chapter evidence move together', () => {
  const untouched = structuredClone(source);
  const drawn = fitSheet(source);
  const files = compileEdition(source);
  const chart = files.get('worlds/asoiaf.json') as ChartData;
  const locations = new Map(drawn.places.map((p) => [p.id, p.at]));
  const water = compileWater(chart.water);
  assert.deepEqual(untouched, source);
  assert.deepEqual(drawn.towns, source.towns);
  assert.deepEqual(drawn.approaches, source.approaches);
  assert.ok(locations.get('meereen')![0] < 610);
  const span = (west: string, east: string) => locations.get(east)![0] - locations.get(west)![0];
  assert.ok(span('volantis', 'meereen') > 165, 'room along the southern Essos coast');
  assert.ok(span('braavos', 'meereen') > 290, 'Free Cities to Slaver’s Bay');
  assert.ok(span('oldtown', 'sunspear') < 150, 'southern Westeros keeps its narrower proportions');
  const jade = chart.water.find((f) => f.id === 'jade-west-main-island')!.geometry;
  assert.ok(jade.type === 'polygon');
  const xs = jade.rings[0].map((p) => p[0]);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 39);
  for (const p of drawn.places) {
    if (p.kind === 'city' || p.kind === 'island') assert.ok(water.shoreDistance(...p.at) < 0, p.name);
    if (p.kind === 'lake' || p.kind === 'sea') assert.ok(water.shoreDistance(...p.at) > 0, p.name);
  }
  for (const [key, data] of files) {
    if (!key.startsWith('checkpoints/')) continue;
    const snap = data as Snapshot & { reading: Reading };
    for (const place of snap.reading.locations ?? []) assert.deepEqual(place.at, locations.get(place.id));
    for (const p of snap.panels) if (p.anchor) assert.deepEqual(p.anchor.at, locations.get(p.id));
    for (const entry of snap.entries) {
      const r = entry.route?.regional;
      if (r)
        for (const s of r.stops ?? []) {
          assert.ok(
            drawn.places.some((p) => p.name === s.name && p.at.every((v, k) => v === r.path[s.index][k])),
            entry.id,
          );
        }
    }
  }
});
test('reject a folded sheet before generating any snapshot', () => {
  const broken = structuredClone(source);
  broken.sheetFit!.eastings[1] = [90, 0];
  assert.throws(() => compileEdition(broken), /Fold/);
});

test('the registered north continues through the survey and the southern islands remain separate', () => {
  const published = fitSheet(source);
  const water = compileWater((compileEdition(source).get('worlds/asoiaf.json') as ChartData).water);
  // The last station on the eastern ice cap is at source easting 307.
  for (const x of [96, 126, 165, 194, 212]) assert.ok(water.shoreDistance(x, 1) < 0, 'Northern land at ' + x);
  assert.ok(water.shoreDistance(231, 1) > 0, 'water east of the reprojected ice cap');
  const shards = published.water.filter((w) => w.id.startsWith('smoking-') || w.id === 'grief-middle-isle');
  assert.equal(shards.length, 10);
  for (const isle of shards) {
    for (const f of water.features) {
      if (f.id === isle.id || f.kind !== 'coast') continue;
      assert.ok(
        isle.points.every((p) => f.distance(...p) < 0),
        isle.id + ' joins ' + f.id,
      );
    }
  }
});

test('woodland, marshes and separate mountain spurs survive the projection', async () => {
  const { compileCover } = await import('../engine/terrain/cover.ts');
  const { chartRelief } = await import('../engine/terrain/chart-relief.ts');
  const published = fitSheet(source);
  const cover = compileCover(published.cover!),
    height = chartRelief(published.ridges);
  // The forest above the Rhoyne follows source easting 584 westwards.
  for (const [x, z] of [
    [112, 136],
    [183, 57],
    [445, 277],
    [809, 498],
    [863, 468],
  ])
    assert.equal(cover(x, z).kind, 'forest');
  assert.equal(cover(472, 277).kind, 'steppe');
  assert.equal(cover(145, 220).kind, 'marsh');
  assert.equal(cover(812, 300).kind, 'steppe');
  for (const [x, z] of [
    [180, 248],
    [137, 322],
    [477, 388],
    [699, 348],
    [970, 434],
  ])
    assert.ok(height(x, z) > 1.8);
  assert.ok(height(145, 220) < 0.3);
});
