import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { fitFoundation, vault } from '../assets/architecture/structure.ts';
import type { Point } from '../engine/series/atlas-types.ts';

test('footings see a low bank between high corners and keep floors dry', () => {
  const lot: Point[] = [
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
  ];
  const land = (x: number) => Math.abs(x - 2) - 0.5;
  const hill = (x: number, z: number) => Math.abs(x - 2) + z;
  assert.equal(fitFoundation(lot, hill, land, 'building'), undefined);
  const support = fitFoundation(lot, hill, () => 1, 'building')!;
  assert.equal(support.floor, 5);
  assert.equal(Math.min(...support.spans.map((s) => s.bottom)), 0);
  assert(fitFoundation(lot, hill, (_, z) => Math.abs(z - 1.5) - 0.5, 'bridge'));
  assert(!fitFoundation(lot, hill, () => -1, 'bridge'));
  assert(fitFoundation(lot, hill, (_, z) => 2 - z, 'pier'));
});
test('the vault casts a shadow above the road and leaves a clear passage through the mesh', () => {
  const mesh = new THREE.Mesh(vault(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const hit = (x: number, y: number) =>
    new THREE.Raycaster(new THREE.Vector3(x, y, 2), new THREE.Vector3(0, 0, -1)).intersectObject(mesh).length;
  assert.equal(hit(0, 0), 0);
  assert(hit(0, 0.46) > 0);
  assert(hit(0.48, 0.04) > 0);
});
