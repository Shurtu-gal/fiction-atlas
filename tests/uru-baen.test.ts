import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import { buildSite } from '../engine/terrain/built-site.ts';
import { siteRelief } from '../engine/terrain/site-relief.ts';
import { uruBaen } from '../series/inheritance/uru-baen.ts';

test('the released Urû’baen shelf shelters the citadel and both gates span open lanes', () => {
  const plan = read<Review>('series/inheritance/review.json').approaches!.find(
    (a) => a.place === 'uru-baen',
  )!.site!;
  const original = structuredClone(plan);
  const { level, bank } = siteRelief(plan, () => 15, 3, '#21212a');
  const city = buildSite(plan, bank, level, uruBaen);
  city.updateMatrixWorld(true);
  assert.deepEqual(plan, original);
  const above = (x: number, y: number, z: number) =>
    new THREE.Raycaster(new THREE.Vector3(x, y, z), new THREE.Vector3(0, 1, 0)).intersectObject(city, true)[0]
      ?.point.y;
  for (const [x, z] of [
    [54.5, 72.5],
    [81, 46],
  ]) {
    for (const offset of [-1, 0, 1]) {
      const y = level(x + offset, z) + 1;
      const hit = new THREE.Raycaster(
        new THREE.Vector3(x + offset, y, z - 2.4),
        new THREE.Vector3(0, 0, 1),
        0,
        4.8,
      ).intersectObject(city, true)[0];
      assert(!hit, 'obstruction at ' + hit?.point.toArray());
      const crown = above(x + offset, y, z);
      assert(crown > y + 3 && crown < y + 10);
    }
  }
  const [, under, depth] = plan.shelves![0];
  assert.equal(above(81, under - 1, 45), under);
  assert(above(78, under + depth + 0.1, 50) > under + depth + 3);
});
