import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Group, InstancedMesh, Matrix4, Mesh, Raycaster, Vector3 } from 'three';
import type { Point } from '../engine/series/atlas-types.ts';
import { buildWoodlandSite } from '../engine/terrain/woodland-site.ts';

const center: Point = [60, 45];
const height = (x: number, z: number) => 3 + 0.034 * x - 0.019 * z;
const everywhere = () => Infinity;

function trees(woodland: Group) {
  const crowns = woodland.getObjectByName('Pine crowns');
  assert.ok(crowns instanceof Group);
  const matrix = new Matrix4(),
    position = new Vector3();
  return crowns.children.flatMap((batch) => {
    assert.ok(batch instanceof InstancedMesh);
    return Array.from({ length: batch.count }, (_, i) => {
      batch.getMatrixAt(i, matrix);
      position.setFromMatrixPosition(matrix);
      return { x: position.x, y: position.y, z: position.z, transform: matrix.toArray() };
    });
  });
}

test('the approach opens in stages while preserving the surrounding stands', () => {
  const wood = buildWoodlandSite(center, everywhere, height, 'wood');
  const glade = buildWoodlandSite(center, everywhere, height, 'glade');
  const loft = buildWoodlandSite(center, everywhere, height, 'loft');
  const inner = ({ x, z }: { x: number; z: number }) => Math.hypot(x - center[0], z - center[1]) < 8;

  const unrevealed = trees(wood),
    revealed = trees(glade);
  assert.ok(unrevealed.some(inner));
  assert.ok(!revealed.some(inner));
  assert.ok(revealed.length > 350 && unrevealed.length > revealed.length);
  const reused = new Map(unrevealed.map((tree) => [tree.x + ',' + tree.z, tree.transform]));
  for (const tree of revealed) assert.deepEqual(tree.transform, reused.get(tree.x + ',' + tree.z));
  const loftTrees = trees(loft);
  const gladeTrees = new Map(revealed.map((tree) => [tree.x + ',' + tree.z, tree.transform]));
  for (const tree of loftTrees) {
    assert.deepEqual(tree.transform, gladeTrees.get(tree.x + ',' + tree.z));
    gladeTrees.delete(tree.x + ',' + tree.z);
  }
  for (const key of gladeTrees.keys()) {
    const [x, z] = key.split(',').map(Number);
    assert.ok(Math.abs(x - center[0] + 21.5) < 4.6 && z > center[1] - 8.5 && z < center[1] + 10);
  }

  assert.equal(wood.getObjectByName('Flower glade and grown dwellings'), undefined);
  assert.equal(wood.getObjectByName('Crown lodging'), undefined);
  assert.equal(glade.getObjectByName('Crown lodging'), undefined);
  const buildings = glade.getObjectByName('Grown dwellings and woven bower');
  const eyrie = loft.getObjectByName('Crown lodging');
  assert.ok(buildings instanceof Mesh && eyrie instanceof Group);
  const grounds = new Box3().setFromObject(buildings),
    rooms = new Box3().setFromObject(eyrie);
  assert.ok(grounds.max.x - grounds.min.x > 19 && grounds.max.y - grounds.min.y > 8);
  assert.ok(rooms.max.x < grounds.min.x && rooms.max.y > grounds.max.y + 2);
});

test('dry woodland is rooted in relief and its floor shading is draped over the land', () => {
  const shoreline = (x: number, z: number) => x - 0.15 * z - 39;
  const site = buildWoodlandSite(center, shoreline, height, 'loft');
  const canopy = trees(site);
  assert.ok(canopy.length > 200 && canopy.length < 350);
  for (const tree of canopy) {
    assert.ok(shoreline(tree.x, tree.z) > 0);
    assert.ok(Math.abs(tree.y - height(tree.x, tree.z)) < 0.0001);
  }
  assert.equal(site.getObjectByName('Crown lodging'), undefined);
  const floor = site.getObjectByName('Forest floor and paths');
  assert.ok(floor instanceof Mesh);
  const vertices = floor.geometry.getAttribute('position');
  assert.ok(vertices.count > 100);
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      z = vertices.getZ(i),
      y = vertices.getY(i);
    assert.ok(x > 0 && x < 120 && z > 0 && z < 90 && shoreline(x, z) > 0);
    assert.ok(y > height(x, z) && y < height(x, z) + 0.16);
  }
});

test('the full woodland uses a bounded number of batched meshes and triangles', () => {
  const site = buildWoodlandSite(center, everywhere, height, 'loft');
  let meshes = 0,
    triangles = 0;
  site.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    meshes++;
    const { geometry } = node;
    const count = node instanceof InstancedMesh ? node.count : 1;
    triangles += (count * (geometry.index?.count ?? geometry.getAttribute('position').count)) / 3;
    const normals = geometry.getAttribute('normal');
    if (normals) assert.ok(normals.array.every(Number.isFinite));
  });
  assert.ok(meshes <= 12);
  assert.ok(triangles < 150_000, `${triangles} triangles`);
});

test('the glade walk joins the upper house to a five-level climb supported by three trunks', () => {
  const early = buildWoodlandSite(center, everywhere, () => 0, 'wood');
  const glade = buildWoodlandSite(center, everywhere, () => 0, 'glade');
  const loft = buildWoodlandSite(center, everywhere, () => 0, 'loft');
  const buildings = glade.getObjectByName('Grown dwellings and woven bower');
  assert.ok(buildings instanceof Mesh);
  assert.equal(early.getObjectByName(buildings.name), undefined);
  const after = loft.getObjectByName(buildings.name);
  assert.ok(after instanceof Mesh);
  assert.deepEqual(
    buildings.geometry.getAttribute('position').array,
    after.geometry.getAttribute('position').array,
  );

  // Probe actual deck triangles, branch attachments and headroom.
  const surface = (x: number, z: number, y: number, margin: number) => {
    const ray = new Raycaster(
      new Vector3(center[0] + x, y + margin, center[1] + z),
      new Vector3(0, -1, 0),
      0,
      2 * margin,
    );
    return ray.intersectObject(buildings, false).some((hit) => Math.abs(hit.face!.normal.y) > 0.68);
  };
  for (const [x, z, y] of [
    [12, -4, 1.35],
    [4, -4, 3.45],
    [12, -4, 5.55],
    [4, -4, 7.65],
    [11, -4, 9.75],
  ]) {
    assert.ok(surface(x, z, y, 0.09), 'missing landing at ' + [x, z, y]);
  }
  for (const [x, z] of [
    [3.16, -7.24],
    [10.27, -8.48],
    [14.74, -3.87],
  ]) {
    const ray = new Raycaster(new Vector3(center[0] + x, 8, center[1] + z), new Vector3(0, -1, 0), 0, 5);
    assert.ok(ray.intersectObject(buildings, false).length, 'no support reaches pine at ' + [x, z]);
  }
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const x = -3.55 + 5.5 * t,
      z = -3.45 + 0.65 * t,
      y = 3.32 + 0.13 * t + 0.75 * Math.sin(t * Math.PI);
    assert.ok(surface(x, z, y, 0.15), 'gap in crossing at ' + t);
    const ray = new Raycaster(
      new Vector3(center[0] + x, y + 0.15, center[1] + z),
      new Vector3(0, 1, 0),
      0,
      1.3,
    );
    assert.equal(ray.intersectObject(buildings, false).length, 0, 'obstruction at ' + t);
  }
  const trunks = glade.getObjectByName('Mature trunks and roots');
  assert.ok(trunks instanceof Mesh);
  for (const [x, z, y] of [
    [-7.5, -0.8, 0.3],
    [7.84, -6.04, 4.73],
    [8.67, -0.47, 0.26],
  ]) {
    const ray = new Raycaster(new Vector3(center[0] + x, y, center[1] + z), new Vector3(0, 1, 0), 0, 1.26);
    assert.equal(ray.intersectObjects([buildings, trunks], false).length, 0, 'blocked path at ' + [x, z, y]);
  }
});

test('the same broad boughs frame the dwelling before and after its release', () => {
  const wood = buildWoodlandSite(center, everywhere, () => 0, 'wood');
  const glade = buildWoodlandSite(center, everywhere, () => 0, 'glade');
  const loft = buildWoodlandSite(center, everywhere, () => 0, 'loft');
  const crowns = [wood, glade, loft].map((site) => {
    const sprays = site.getObjectByName('High sprays of needles');
    assert.ok(sprays instanceof Mesh);
    return sprays.geometry.getAttribute('position').array;
  });
  assert.deepEqual(crowns[0], crowns[1]);
  assert.deepEqual(crowns[1], crowns[2]);

  const trunk = glade.getObjectByName('Mature trunks and roots');
  assert.ok(trunk instanceof Mesh);
  // Probe through the westward and eastward limbs, clear of the central
  // shaft and below the first whorl of the pine crown.
  for (const [x, y] of [
    [-11, 12],
    [-4, 14],
  ]) {
    const ray = new Raycaster(
      new Vector3(center[0] + x, y - 1.15, center[1] + 0.5),
      new Vector3(0, 0, -1),
      0,
      8,
    );
    const limb = Array.from({ length: 24 }, (_, i) => {
      ray.ray.origin.y = y - 1.15 + i * 0.1;
      return ray.intersectObject(trunk, false).length > 0;
    });
    assert.ok(limb.filter(Boolean).length >= 3, 'missing load-bearing limb at ' + [x, y]);
  }
});
