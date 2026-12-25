import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import { winterfell } from '../series/asoiaf/winterfell.ts';
import { buildSite } from '../engine/terrain/built-site.ts';
import { siteRelief } from '../engine/terrain/site-relief.ts';

const plans = read<Review>('series/asoiaf/review.json').approaches!.filter((a) => a.place === 'winterfell');
for (const release of plans) {
  const stage = 'section' in release ? release.section : release.plate;
  test('Winterfell moat, occupied towers and gallery at ' + stage, () => {
    const plan = winterfell.grade!(release.site!);
    const { bank, level } = siteRelief(plan, () => 15, 10, '#21212a');
    for (const [x, z] of [
      [24, 39],
      [53, 17],
      [92, 42],
      [47, 68],
    ])
      assert(bank(x, z) < 0, 'missing channel at ' + [x, z]);
    for (let z = 60; z < 74; z += 0.5) assert(bank(75.5, z) > 1.4, 'flooded gate at ' + z);

    const mesh = buildSite(plan, bank, level, winterfell);
    mesh.updateMatrixWorld(true);
    function down(x: number, z: number) {
      const hits = new THREE.Raycaster(
        new THREE.Vector3(x, 64, z),
        new THREE.Vector3(0, -1, 0),
      ).intersectObject(mesh, true);
      return hits[0]?.point.y ?? -Infinity;
    }
    // The inner gate bastions and the corner watches overhang the water.
    // Rejecting their wet corners would leave the walls without towers.
    for (const [x, z] of [
      [70, 62],
      [80, 61],
      [33, 16],
      [89, 20],
      [87, 47],
      [36, 58],
    ]) {
      assert(down(x, z) > level(x, z) + 8, 'missing bastion at ' + [x, z]);
    }
    const x = 76.5,
      z = 30;
    assert(down(x, z) > level(x, z) + 7);
    const under = new THREE.Raycaster(new THREE.Vector3(x, level(x, z) + 1, z), new THREE.Vector3(0, 1, 0));
    assert(under.intersectObject(mesh, true)[0]?.distance > 3, 'gallery should clear the yard');
    assert.equal(down(95.23, 81.68) > level(95.23, 81.68) + 2, stage === 'chapter-24');
  });
}
