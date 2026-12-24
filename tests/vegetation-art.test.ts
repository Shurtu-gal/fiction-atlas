import assert from 'node:assert/strict';
import test from 'node:test';
import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { buildVegetation } from '../engine/renderer/vegetation.ts';
import { blackdogTrees } from '../series/malazan/scene/terrain-scene.ts';
import { blackdogBounds, blackdogCanopyAt } from '../series/malazan/scene/world-art.ts';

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
    assert.ok(low.geometry.boundingBox!.min.y < -.06);
    assert.ok(high.geometry.boundingBox!.min.y < -.06);
    assert.ok(low.geometry.index!.count / 3 <= 90);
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

test('Blackdog has connected stands, small glades and a thinning edge', () => {
  for (let x = 688; x <= 715; x += .25) {
    let densest = 0;
    for (let z = 183; z <= 190; z += .25) densest = Math.max(densest,blackdogCanopyAt(x,z));
    assert.ok(densest > .55, `canopy break at ${x}`);
  }
  assert.ok(blackdogCanopyAt(701.8,185.35) < .2);
  assert.ok(blackdogCanopyAt(701.8,186.9) > .62);
  assert.ok(blackdogCanopyAt(702,193) < .05);
  assert.equal(blackdogCanopyAt(707.2,179.5),0);
});

test('Blackdog crown and understory positions are stable across moving terrain and respect clearance', () => {
  const excludes = (x: number, z: number, radius: number) => Math.hypot(x-703,z-185) < 1+radius;
  const all = blackdogTrees(blackdogBounds,elevation,excludes);
  const partial = blackdogTrees({ left:693,top:180,right:707,bottom:190 },elevation,excludes);
  assert.deepEqual(partial,all.filter(({x,z})=>x>=693 && x<707 && z>=180 && z<190));
  assert.ok(all.every(({x,z,height})=>!excludes(x,z,height*.39)));
  assert.ok(all.filter(({height})=>height<.62).length > 500);
  assert.ok(all.filter(({height})=>height>1.12).length > 500);
  assert.ok(all.length < 3200);
});
