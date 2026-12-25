import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import type { Point } from '../engine/series/atlas-types.ts';
import { buildHillVillage, hillVillageRise } from '../engine/terrain/hill-village.ts';

const center: Point = [60, 45];
const ground = (x: number, z: number) => 1 + hillVillageRise(x - 60, z - 45) + 0.018 * (x - 60);
const clear = () => Infinity;

function meshAt(village: THREE.Group, name: string) {
  const mesh = village.getObjectByName(name);
  assert.ok(mesh instanceof THREE.Mesh);
  return mesh;
}

function batches(village: THREE.Group) {
  const meshes: THREE.InstancedMesh[] = [];
  village.traverse((node) => {
    if (node instanceof THREE.InstancedMesh) meshes.push(node);
  });
  return meshes;
}

test('the dry village has six bank-set homes, batched fixtures and a planted grove', () => {
  const village = buildHillVillage(center, clear, ground);
  const doorways = meshAt(village, 'Round doors and windows');
  assert.ok(doorways instanceof THREE.InstancedMesh);
  assert.equal(doorways.count, 30);
  assert.ok(doorways.instanceColor);
  const door = new THREE.Matrix4();
  doorways.getMatrixAt(1, door);
  const { x, y, z } = new THREE.Vector3().setFromMatrixPosition(door);
  assert.ok(z < 30 && y > ground(x, z));
  const roof = meshAt(village, 'Turf banks');
  assert.ok(roof.geometry.getAttribute('position').count > 1000);
  assert.ok(village.getObjectByName('Rooted trees')?.visible);
  const lanes = meshAt(village, 'Rising lanes').geometry;
  const path = lanes.getAttribute('position');
  const pigment = lanes.getAttribute('color');
  assert.ok(
    Array.from({ length: path.count }, (_, i) => i).some(
      (i) => Math.hypot(path.getX(i) - x, path.getZ(i) - z) < 0.4 && pigment.getW(i) > 0.85,
    ),
  );
  const all = batches(village);
  assert.ok(all.length < 14);
  assert.ok(all.reduce((count, mesh) => count + mesh.count, 0) > 340);
});

test('tracks and washes follow the terrain and all features keep clear of the Water', () => {
  const dry = (x: number, z: number) => 55.2 + 0.08 * x - z;
  const village = buildHillVillage(center, dry, ground);
  for (const name of ['Meadow wash', 'Rising lanes']) {
    const mesh = meshAt(village, name);
    const field = mesh.geometry.getAttribute('position');
    const normals = mesh.geometry.getAttribute('normal');
    assert.ok(field.count > 50);
    assert.ok(mesh.geometry.index && mesh.geometry.index.count > 50);
    for (let i = 0; i < field.count; i++) {
      const x = field.getX(i),
        y = field.getY(i),
        z = field.getZ(i);
      assert.ok(dry(x, z) > 0);
      assert.ok(y > ground(x, z) && y < ground(x, z) + 0.14);
      assert.ok(normals.getY(i) >= 0);
      if (name === 'Meadow wash' && dry(x, z) < 0.8) {
        assert.equal(mesh.geometry.getAttribute('color').getW(i), 0);
      }
    }
  }
  const matrix = new THREE.Matrix4();
  for (const mesh of batches(village))
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      const { x, z } = new THREE.Vector3().setFromMatrixPosition(matrix);
      assert.ok(dry(x, z) > 0);
    }
  assert.equal(buildHillVillage(center, () => -1, ground).children.length, 0);
  assert.ok(hillVillageRise(-8, -22) > hillVillageRise(-8, 0));
  assert.equal(hillVillageRise(0, 24), 0);
});

test('rebuilds preserve layout, color and elevation above sampled land', () => {
  const first = buildHillVillage(center, clear, ground);
  const second = buildHillVillage(center, clear, ground);
  const raised = buildHillVillage(center, clear, (x, z) => ground(x, z) + 5);
  const a = batches(first),
    b = batches(second),
    c = batches(raised);
  assert.equal(a.length, b.length);
  assert.equal(a.length, c.length);
  for (const [i, batch] of a.entries()) {
    assert.equal(batch.name, b[i].name);
    assert.equal(batch.count, b[i].count);
    assert.deepEqual(batch.instanceMatrix.array, b[i].instanceMatrix.array);
    assert.deepEqual(batch.instanceColor?.array, b[i].instanceColor?.array);
    for (let j = 0; j < batch.count; j++) {
      const matrixOffset = j * 16 + 13;
      const difference = c[i].instanceMatrix.array[matrixOffset] - batch.instanceMatrix.array[matrixOffset];
      assert.ok(Math.abs(difference - 5) < 0.00001);
    }
  }
});

test('the timber deck spans the registered crossing and meets dry paths on both banks', () => {
  const bridge: Point[] = [
    [58.15, 71.13],
    [57.63, 67.61],
    [57.46, 63.05],
    [61.9, 58.07],
    [55.91, 50.46],
  ];
  const southRoad: Point[] = [[40.82, 74.31], bridge[0], [68.28, 70.84], [88.15, 77.19]];
  const dry = (x: number, z: number) => Math.abs(z - 67.61 + (x - 57.63) * 0.071) - 1.32;
  const riverbank = (x: number, z: number) => Math.min(0.95, dry(x, z) * 0.48);
  const village = buildHillVillage(center, dry, riverbank, { bridge, southRoad });
  const footbridge = meshAt(village, 'Timber footbridge');
  assert.ok(footbridge instanceof THREE.InstancedMesh);
  const matrix = new THREE.Matrix4();
  const planks: THREE.Vector3[] = [];
  for (let i = 0; i < footbridge.count; i++) {
    footbridge.getMatrixAt(i, matrix);
    if (new THREE.Vector3().setFromMatrixColumn(matrix, 0).length() > 2) {
      planks.push(new THREE.Vector3().setFromMatrixPosition(matrix));
    }
  }
  assert.ok(planks.length > 7 && planks.length < 20);
  const middle = planks.find((p) => Math.hypot(p.x - bridge[1][0], p.z - bridge[1][1]) < 0.26);
  assert.ok(middle && middle.y > 0.46 && dry(middle.x, middle.z) < 0);
  const lane = meshAt(village, 'Rising lanes').geometry.getAttribute('position');
  for (const end of [planks[0], planks[planks.length - 1]]) {
    assert.ok(dry(end.x, end.z) > 0.36);
    assert.ok(
      Array.from({ length: lane.count }, (_, i) => i).some(
        (i) =>
          Math.hypot(lane.getX(i) - end.x, lane.getZ(i) - end.z) < 0.36 &&
          Math.abs(lane.getY(i) - end.y) < 0.23,
      ),
    );
  }
  assert.ok(
    !buildHillVillage(center, clear, ground, { bridge, southRoad }).getObjectByName('Timber footbridge'),
  );
});
