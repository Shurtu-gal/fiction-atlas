import assert from 'node:assert/strict';
import test from 'node:test';
import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { buildVegetation } from '../engine/renderer/vegetation.ts';

const trees = [0, 1, 2].flatMap(form => [0, .5, 1].map((shade, i) =>
  ({ x: 0, y: 0, z: 0, height: 1, bearing: i * 1.37, form, shade })));
const elevation = (x: number, z: number) => .21 * x - .17 * z;

test('canopy and rooted models fit the scatter exclusion radius at all specimen widths', () => {
  const { object } = buildVegetation(trees, [], elevation);
  const [aerial, close] = object.children;
  const matrix = new Matrix4(), point = new Vector3();
  for (const [i, low] of aerial.children.entries()) {
    const high = close.children[i];
    assert.ok(low instanceof InstancedMesh && high instanceof InstancedMesh);
    assert.equal(low.count, 3);
    assert.equal(high.count, low.count);
    low.geometry.computeBoundingBox();
    high.geometry.computeBoundingBox();
    assert.ok(Math.abs(low.geometry.boundingBox!.max.y - high.geometry.boundingBox!.max.y) < .06);
    assert.ok(high.geometry.boundingBox!.min.y < -.06);
    assert.ok(low.geometry.index!.count / 3 <= 80);
    assert.ok(high.geometry.index!.count / 3 <= 500);
    for (const mesh of [low, high]) {
      const positions = mesh.geometry.getAttribute('position');
      const colors = mesh.geometry.getAttribute('color');
      assert.equal(colors.count, positions.count);
      for (let instance = 0; instance < mesh.count; instance++) {
        mesh.getMatrixAt(instance, matrix);
        for (let vertex = 0; vertex < positions.count; vertex++) {
          point.fromBufferAttribute(positions, vertex).applyMatrix4(matrix);
          assert.ok(Math.hypot(point.x, point.z) <= .39);
        }
      }
    }
  }
});

test('regional forest skips rooted geometry and close understory reuses two instanced meshes', () => {
  const regional = buildVegetation(trees, [], elevation, false);
  regional.update(100, 100);
  assert.equal(regional.object.children[0].visible, true);
  assert.equal(regional.object.children[1].children.length, 0);

  const undergrowth = buildVegetation([], trees, elevation);
  const group = undergrowth.object.children[2];
  assert.equal(group.visible, false);
  undergrowth.update(0, 5);
  assert.equal(group.visible, true);
  assert.equal(group.children.length, 2);
  assert.equal(group.children.reduce((count, mesh) => {
    assert.ok(mesh instanceof InstancedMesh);
    return count + mesh.count;
  }, 0), trees.length);
});
