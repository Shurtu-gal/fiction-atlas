import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sketchSettlement } from '../engine/terrain/settlement.ts';
import { waterLineDistance } from '../engine/terrain/water.ts';
import type { Point } from '../engine/series/atlas-types.ts';

const level = () => 2,
  land = () => 80;
const road: Point[] = [
  [-180, 32],
  [52, 43],
  [230, 49],
];
test('local lots respect a released road, even with both ends off the sheet', () => {
  const town = sketchSettlement('crossing', [60, 45], '#464136', land, level, 'village', undefined, [road]);
  const street = town.paths.find(([kind]) => kind === 'road')![1];
  assert(street.length > 3 && street.every((p) => waterLineDistance(road, ...p) < 0.001));
  assert(street[0][0] < 4 && street.at(-1)![0] > 116);
  const houses = town.pieces.filter(([k]) => k === 'hall' || k === 'house');
  assert(houses.length > 4);
  for (const [, x, z, w, d] of houses) assert(waterLineDistance(road, x, z) > Math.hypot(w, d) / 2);
  const early = sketchSettlement('crossing', [60, 45], '#464136', land, level, 'village');
  assert.notDeepEqual(early.paths, town.paths);
  assert.deepEqual(
    early,
    sketchSettlement('crossing', [60, 45], '#464136', land, level, 'village', undefined, []),
  );
});
test('a frontier hamlet lays out fields on dry ground without inventing a river crossing', () => {
  const dry = (x: number) => Math.abs(x - 78) - 2.2;
  const village = sketchSettlement('ford', [60, 45], '#723528', dry, level, 'village', undefined, [road]);
  assert(village.pieces.some(([k]) => k === 'field' || k === 'orchard'));
  for (const [, ps] of village.paths) for (const [x] of ps) assert(x < 76);
  const forest = sketchSettlement(
    'ford',
    [60, 45],
    '#723528',
    dry,
    level,
    'village',
    { weight: 1, kind: 'forest' },
    [road],
  );
  assert(!forest.pieces.some(([k]) => k === 'field' || k === 'orchard'));
});
test('the principal lane of an upland village runs along the contours', () => {
  const slope = (x: number) => 5 + 0.26 * x;
  const town = sketchSettlement('dale', [60, 45], '#464136', land, slope, 'village');
  const line = town.paths[0][1],
    a = line[0],
    b = line.at(-1)!;
  assert(Math.abs(b[0] - a[0]) < Math.abs(b[1] - a[1]) * 0.24);
});
