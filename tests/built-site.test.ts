import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildSite } from '../engine/terrain/built-site.ts';
import type { SitePlan } from '../engine/series/site-plan.ts';

test('a house on a slope presents its framed door, side openings and plaster gable', () => {
  const x = 60,
    z = 45,
    w = 4.4,
    d = 3.6,
    h = 4.8,
    turn = 38;
  const plan: SitePlan = {
    colors: {
      stone: '#b8a388',
      wood: '#573821',
      roof: '#96513b',
      light: '#ddd1b9',
      green: '#567049',
      soil: '#a38769',
    },
    paths: [],
    pieces: [['house', x, z, w, d, h, turn]],
  };
  const slope = (u: number, v: number) => 2 + (u - x) * 0.16 + (v - z) * 0.11;
  const angle = (-turn * Math.PI) / 180;
  const axis = new THREE.Vector3(0, 1, 0);
  const world = (u: number, y: number, v: number) =>
    new THREE.Vector3(u, y, v).applyAxisAngle(axis, angle).add(new THREE.Vector3(x, 0, z));
  const corners = [-1, 1].flatMap((a) => [-1, 1].map((b) => world(a * w * 0.49, 0, b * d * 0.49)));
  const base = Math.max(...corners.map((p) => slope(p.x, p.z))) + 0.03;
  const scene = buildSite(plan, () => 20, slope);
  scene.updateMatrixWorld(true);

  const hit = (u: number, v: number, y: number, du: number, dv: number) => {
    const direction = new THREE.Vector3(du, 0, dv).applyAxisAngle(axis, angle);
    const ray = new THREE.Raycaster(world(u, base + y, v), direction);
    return ray.intersectObject(scene, true)[0];
  };
  const door = hit(0, 10, 1.25, 0, -1);
  assert.ok(door?.object instanceof THREE.InstancedMesh && door.object.name === 'joinery');
  const doorColor = new THREE.Color();
  door.object.getColorAt(door.instanceId!, doorColor);
  assert.ok(doorColor.r < new THREE.Color(plan.colors.wood).r * 0.5);
  for (const side of [-1, 1]) {
    assert.equal(hit(10 * side, 0, 1.56, -side, 0)?.object.name, 'joinery');
    assert.equal(hit(10 * side, 0.14 * d, 0.765 * h, -side, 0)?.object.name, 'plaster');
    assert.equal(hit(10 * side, 0, 0.045 * h, -side, 0)?.object.name, 'block');
  }

  // Test the actual extent in the authored frame even after yaw is applied.
  const bounds = new THREE.Box3();
  const matrix = new THREE.Matrix4();
  const anchor = new THREE.Vector3(x, 0, z);
  scene.traverse((object) => {
    if (!(object instanceof THREE.InstancedMesh)) return;
    const geometry = object.geometry.getAttribute('position');
    const vertex = new THREE.Vector3();
    for (let i = 0; i < object.count; i++) {
      object.getMatrixAt(i, matrix);
      for (let j = 0; j < geometry.count; j++) {
        vertex.fromBufferAttribute(geometry, j).applyMatrix4(matrix).sub(anchor).applyAxisAngle(axis, -angle);
        bounds.expandByPoint(vertex);
      }
    }
  });
  assert.ok(bounds.min.x >= -w * 0.571 && bounds.max.x <= w * 0.571);
  assert.ok(bounds.min.z >= -d * 0.575 && bounds.max.z <= d * 0.575);
  assert.ok(bounds.min.y < Math.min(...corners.map((p) => slope(p.x, p.z))));
});
