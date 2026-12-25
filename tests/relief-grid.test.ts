import assert from 'node:assert/strict';
import test from 'node:test';
import { PlaneGeometry } from 'three';
import { sampleElevation, apronWeight, reliefNormals } from '../engine/terrain/relief-grid.ts';

const field = { columns: 2, rows: 2, heights: [0, 3, 6, 20] };

test('fast relief normals match Three across both morph states, including the apron', () => {
  const mesh = new PlaneGeometry(120, 90, 36, 27).rotateX(-Math.PI / 2);
  const p = mesh.getAttribute('position');
  for (const height of [1.3, 12]) {
    for (let i = 0; i < p.count; i++)
      p.setY(i, height * Math.cos(p.getX(i) * 0.63) * Math.sin(p.getZ(i) * 0.38));
    const reference = mesh.clone();
    reference.computeVertexNormals();
    reliefNormals(mesh);
    assert.deepEqual(mesh.getAttribute('normal').array, reference.getAttribute('normal').array);
  }
});

test('a stitched vertex samples the same triangle surface as the world mesh', () => {
  assert.equal(sampleElevation(field, 0.25, 0.25), 2.25);
  assert.equal(sampleElevation(field, 0.75, 0.75), 12.25);
  assert.equal(sampleElevation(field, 0, 1), 6);
  assert.equal(sampleElevation(field, 1, 1), 20);
});

test('the regional apron fades to the unchanged world at each cut edge', () => {
  for (const [x, z] of [
    [0, 45],
    [120, 45],
    [60, 0],
    [60, 90],
  ]) {
    assert.equal(apronWeight(x, z, 120, 90), 0);
  }
  assert.equal(apronWeight(60, 45, 120, 90), 1);
  assert.ok(apronWeight(10, 45, 120, 90) > 0);
});
