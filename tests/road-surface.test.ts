import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import type { SitePlan } from '../engine/series/site-plan.ts';
import { buildSite } from '../engine/terrain/built-site.ts';

const colors = {
  stone: '#b8a388',
  wood: '#573821',
  roof: '#96513b',
  light: '#ddd1b9',
  green: '#567049',
  soil: '#a38769',
};
const slope = (x: number, z: number) => 1 + 0.13 * x + 0.07 * z;

function build(paths: SitePlan['paths'], pieces: SitePlan['pieces'] = []) {
  const group = buildSite({ colors, paths, pieces }, () => 20, slope);
  group.updateMatrixWorld(true);
  const ground = group.getObjectByName('Ground paths');
  assert.ok(ground instanceof THREE.Mesh && ground.material instanceof THREE.MeshStandardMaterial);
  return ground as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
}

function roadAt(ground: ReturnType<typeof build>, x: number, z: number) {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 100, z), new THREE.Vector3(0, -1, 0));
  const profile = ground.geometry.getAttribute('roadProfile');
  return ray.intersectObject(ground).flatMap(({ face, barycoord, point }) => {
    if (!face || !barycoord || profile.getX(face.a) === 0) return [];
    const edge =
      barycoord.x * profile.getY(face.a) +
      barycoord.y * profile.getY(face.b) +
      barycoord.z * profile.getY(face.c);
    return edge > 0 ? [point] : [];
  });
}

test('joined roads share one surface through the elbow and across the branch', () => {
  const ground = build([
    [
      'road',
      [
        [8, 15],
        [20, 15],
        [20, 25],
      ],
      2,
      0,
    ],
    [
      'road',
      [
        [20, 21],
        [28, 21],
      ],
      1.5,
      0,
      '#b88f60',
    ],
  ]);
  for (const [x, z] of [
    [19.88, 15.18],
    [20.26, 14.56],
    [20.12, 21.07],
    [20.88, 21.15],
    [24.13, 21.12],
  ]) {
    const hit = roadAt(ground, x, z);
    assert.equal(hit.length, 1, `continuous road surface at ${x},${z}`);
    assert.ok(Math.abs(hit[0].y - slope(x, z) - 0.108) < 0.00001);
  }
  assert.ok(ground.material.alphaToCoverage);
});

test('a free tip narrows while the bridge landing keeps its width and the field its own profile', () => {
  const ground = build(
    [
      [
        'road',
        [
          [10, 10],
          [25, 10],
        ],
        2.4,
        0,
      ],
      [
        'bridge',
        [
          [25, 10],
          [31, 10],
        ],
        2.3,
        1,
      ],
    ],
    [['field', 36, 20, 5, 5, 1]],
  );
  assert.equal(roadAt(ground, 10.14, 10.06).length, 1);
  assert.equal(roadAt(ground, 10.14, 10.75).length, 0);
  assert.equal(roadAt(ground, 24.78, 10.75).length, 1);
  assert.equal(roadAt(ground, 25.28, 10.06).length, 0);
  const profile = ground.geometry.getAttribute('roadProfile');
  assert.ok(profile.getX(0) === 0 && profile.getX(profile.count - 1) === 1);
  assert.equal(profile.count, ground.geometry.getAttribute('position').count);
});
