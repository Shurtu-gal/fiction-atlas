import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { buildVegetation, updateForestView, branchingTree } from '../engine/renderer/vegetation.ts';
import { treeForms } from '../assets/vegetation/forms.ts';
import { blackdogTrees } from '../series/malazan/scene/terrain-scene.ts';
import { blackdogBounds, blackdogCanopyAt } from '../series/malazan/scene/world-art.ts';

const trees = [0, 1, 2].flatMap((form) =>
  [0, 0.5, 1].map((shade, i) => ({ x: 0, y: 0, z: 0, height: 1, bearing: i * 1.37, form, shade })),
);
const elevation = (x: number, z: number) => 0.21 * x - 0.17 * z;

test('canopy and rooted models fit the scatter exclusion radius at all specimen widths', () => {
  const { object } = buildVegetation(trees, [], elevation);
  const [aerial, close] = object.children;
  const matrix = new Matrix4(),
    point = new Vector3();
  for (const [i, low] of aerial.children.entries()) {
    const high = close.children[i];
    assert.ok(low instanceof InstancedMesh && high instanceof InstancedMesh);
    assert.equal(low.count, 3);
    assert.equal(high.count, low.count);
    low.geometry.computeBoundingBox();
    high.geometry.computeBoundingBox();
    assert.ok(Math.abs(low.geometry.boundingBox!.max.y - high.geometry.boundingBox!.max.y) < 0.06);
    assert.ok(low.geometry.boundingBox!.min.y < -0.06);
    assert.ok(high.geometry.boundingBox!.min.y < -0.06);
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
          assert.ok(Math.hypot(point.x, point.z) <= 0.39);
        }
      }
    }
  }
});

test('both levels of detail keep a full lower crown and mid-canopy silhouette', () => {
  const { object } = buildVegetation(trees, [], elevation);
  const ray = new Raycaster();
  for (const group of object.children.slice(0, 2)) {
    for (const [form, specimen] of group.children.slice(0, 3).entries()) {
      assert.ok(specimen instanceof InstancedMesh);
      const mesh = new Mesh(specimen.geometry, specimen.material);
      const levels = form === 1 ? [0.37, 0.47, 0.62] : [0.57, 0.68, 0.77];
      for (const y of levels) {
        for (const x of [-0.09, 0.09]) {
          ray.set(new Vector3(x, y, 1), new Vector3(0, 0, -1));
          assert.ok(ray.intersectObject(mesh).length, `${group.name}, form ${form}, x ${x}, y ${y}`);
        }
      }
    }
  }
});

test('rooted trees cast a fading contact wash that follows sloped terrain', () => {
  const tree = { ...trees[0], x: 12, z: -8, y: elevation(12, -8) };
  const { object } = buildVegetation([tree], [], elevation);
  const wash = object.children[1].children[1];
  assert.ok(wash instanceof Mesh && !(wash instanceof InstancedMesh));
  const positions = wash.geometry.getAttribute('position');
  const alpha = wash.geometry.getAttribute('shadowAlpha');
  assert.equal(positions.count, 17);
  assert.equal(wash.geometry.index!.count / 3, 24);
  for (let i = 0; i < positions.count; i++) {
    const y = elevation(positions.getX(i), positions.getZ(i));
    assert.ok(Math.abs(positions.getY(i) - y - 0.018) < 1e-5);
    const opacity = alpha.getX(i);
    if (i === 0) assert.ok(opacity > 0.3);
    else if (i <= 8) assert.ok(opacity > 0 && opacity < alpha.getX(0) / 2);
    else assert.equal(opacity, 0);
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
  assert.equal(
    group.children.reduce((count, mesh) => {
      assert.ok(mesh instanceof InstancedMesh);
      return count + mesh.count;
    }, 0),
    trees.length,
  );
});

test('Blackdog has connected stands, small glades and a thinning edge', () => {
  for (let x = 688; x <= 715; x += 0.25) {
    let densest = 0;
    for (let z = 183; z <= 190; z += 0.25) densest = Math.max(densest, blackdogCanopyAt(x, z));
    assert.ok(densest > 0.55, `canopy break at ${x}`);
  }
  assert.ok(blackdogCanopyAt(701.8, 185.35) < 0.2);
  assert.ok(blackdogCanopyAt(701.8, 186.9) > 0.62);
  assert.ok(blackdogCanopyAt(702, 193) < 0.05);
  assert.equal(blackdogCanopyAt(707.2, 179.5), 0);
});

test('Blackdog crown and understory positions are stable across moving terrain and respect clearance', () => {
  const excludes = (x: number, z: number, radius: number) => Math.hypot(x - 703, z - 185) < 1 + radius;
  const all = blackdogTrees(blackdogBounds, elevation, excludes);
  const partial = blackdogTrees({ left: 693, top: 180, right: 707, bottom: 190 }, elevation, excludes);
  assert.deepEqual(
    partial,
    all.filter(({ x, z }) => x >= 693 && x < 707 && z >= 180 && z < 190),
  );
  assert.ok(all.every(({ x, z, height }) => !excludes(x, z, height * 0.39)));
  assert.ok(all.filter(({ height }) => height < 0.62).length > 500);
  assert.ok(all.filter(({ height }) => height > 1.12).length > 500);
  assert.ok(all.length < 3200);
});

test('pierced boughs keep a supported crown and fit the original tree footprint', () => {
  for (const form of treeForms)
    for (const near of [false, true]) {
      const geometry = branchingTree(form, 0, near);
      const n = geometry.index!.count / 3;
      assert.ok(near ? n > 1000 && n < 2300 : n > 300 && n < 550);
      const positions = geometry.getAttribute('position'),
        uv = geometry.getAttribute('uv');
      geometry.computeBoundingBox();
      assert.ok(geometry.boundingBox!.min.y < -0.06);
      assert.ok(Math.abs(geometry.boundingBox!.max.y - 1) < 0.055);
      let wood = 0,
        leaves = 0;
      for (let i = 0; i < positions.count; i++) {
        assert.ok(Math.hypot(positions.getX(i), positions.getZ(i)) * 1.09 < 0.39);
        if (uv.getX(i) < 0.06) wood++;
        else leaves++;
      }
      assert.ok(wood > 30 && leaves > wood);
    }
});

test('viewer promotes only visible trees and keeps one draw per root through a return', () => {
  const specimens = [0, 1, 2, 3].map((i) => ({
    ...trees[0],
    x: i === 3 ? 1000 : 0,
    z: -[7, 31, 110, 1][i],
    shade: 0.55,
  }));
  const { object } = buildVegetation(specimens, [], () => 0, false, { spread: 0.8 });
  const root = new Group();
  root.add(object);
  const camera = new PerspectiveCamera(45, 1, 0.01, 1000);
  const visible = () => {
    updateForestView(root, camera, 800);
    const seen: number[] = [];
    object.traverseVisible((batch) => {
      if (!(batch instanceof InstancedMesh)) return;
      if (batch.name === 'Branching broadleaf') {
        assert.ok(batch.material.map && batch.material.alphaTest > 0 && batch.castShadow);
        const pixels = batch.material.map.image.data as Uint8Array;
        const solid = pixels.filter((v, i) => i % 4 === 3 && v > 0).length;
        assert.ok(solid > pixels.length * 0.04 && solid < pixels.length * 0.14);
      }
      for (let i = 0; i < batch.count; i++) seen.push(batch.instanceMatrix.array[i * 16 + 14]);
    });
    return seen.sort((a, b) => a - b);
  };
  assert.deepEqual(visible(), [-110, -31, -7]);
  const near = root.getObjectByName('Branching broadleaf');
  const region = root.getObjectByName('Regional broadleaf');
  assert.ok(near instanceof InstancedMesh && region instanceof InstancedMesh);
  assert.equal(near.count, 1);
  assert.equal(region.count, 1);
  camera.position.z = 150;
  assert.deepEqual(visible(), [-110, -31, -7]);
  assert.equal(near.count + region.count, 0);
  camera.position.z = 0;
  assert.deepEqual(visible(), [-110, -31, -7]);
  assert.equal(near.count, 1);
  camera.rotation.y = Math.PI;
  assert.deepEqual(visible(), []);
});
