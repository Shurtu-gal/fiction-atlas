import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import { buildSite } from '../engine/terrain/built-site.ts';
import { siteRelief } from '../engine/terrain/site-relief.ts';
import { teirm } from '../series/inheritance/teirm.ts';

test('Teirm has stepped blocks and flooded berths while both gates remain open', () => {
  const plan = read<Review>('series/inheritance/review.json').approaches!.find(
    (a) => a.place === 'teirm',
  )!.site!;
  const original = structuredClone(plan);
  const { bank, level } = siteRelief(plan, () => 16, 4, '#234155');
  const port = buildSite(plan, bank, level, teirm);
  port.updateMatrixWorld(true);
  assert.deepEqual(plan, original);
  const hit = (from: THREE.Vector3, along: THREE.Vector3, far = 100) =>
    new THREE.Raycaster(from, along, 0, far).intersectObject(port, true)[0];
  for (const [x, z, dx, dz] of [
    [41, 52.5, 1, 0],
    [62.5, 68, 0, 1],
  ]) {
    for (const offset of [-0.9, 0, 0.9]) {
      const u = x + dz * offset,
        v = z + dx * offset,
        y = level(u, v) + 1.35;
      assert.equal(
        hit(new THREE.Vector3(u - 1.65 * dx, y, v - 1.65 * dz), new THREE.Vector3(dx, 0, dz), 3.3),
        undefined,
      );
      assert(hit(new THREE.Vector3(u, y, v), new THREE.Vector3(0, 1, 0)));
    }
  }
  const roof = (x: number, z: number) =>
    hit(new THREE.Vector3(x, 30, z), new THREE.Vector3(0, -1, 0))!.point.y;
  assert(roof(51.5, 33) > roof(54.5, 33) + 0.6);
  assert(roof(76.5, 38) > roof(51.5, 33) + 2);
  assert(bank(16.3, 48.05) < 0);
  assert(roof(16.3, 48.05) > 0.45);
});
