import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, InstancedMesh, Matrix4, Mesh, Vector3 } from 'three';
import type { Point } from '../engine/series/atlas-types.ts';
import { buildChartWoods } from '../engine/terrain/chart-woods.ts';
import type { CoverField } from '../engine/terrain/cover.ts';
import { forestClimates } from '../series/land-colour.ts';

const forest: CoverField = () => ({ kind: 'forest', weight: 1 });
const slope = (x: number, z: number) => 3 + 0.06 * x - 0.035 * z;

test('the northern conifer belt and the temperate forest have distinct crowns on the same roots', () => {
  const sample = (id: string) => {
    const stand = buildChartWoods([90, 90], 1, forest, slope, () => Infinity, undefined, forestClimates[id]);
    const plants = trees(stand, [90, 90]);
    const roots = plants.map((t) => [t.x, t.z, t.size].join('/')).sort();
    return { roots, needles: plants.filter((t) => t.form === 1).length / plants.length };
  };
  const cold = sample('asoiaf'),
    temperate = sample('inheritance');
  assert.deepEqual(cold.roots, temperate.roots);
  assert.ok(cold.needles > 0.75 && cold.needles - temperate.needles > 0.32);
});

function trees(woods: Group, origin: Point = [0, 0], scale = 1) {
  const crowns = woods.children[0];
  assert.ok(crowns instanceof Group);
  const matrix = new Matrix4();
  return crowns.children.flatMap((batch, form) => {
    assert.ok(batch instanceof InstancedMesh);
    batch.geometry.computeBoundingBox();
    return Array.from({ length: batch.count }, (_, i) => {
      batch.getMatrixAt(i, matrix);
      const { x, y, z } = new Vector3().setFromMatrixPosition(matrix);
      const size = matrix.elements[5];
      const bottom = y + batch.geometry.boundingBox!.min.y * size;
      return { x: origin[0] + x * scale, z: origin[1] + z * scale, y, bottom, size: size * scale, form };
    });
  });
}

test('chart woodland is batched, has tall and low trees, and leaves openings', () => {
  const woodland = buildChartWoods([70, 84], 1, forest, slope, () => Infinity);
  const plants = trees(woodland);
  assert.ok(plants.length > 300 && plants.length < 1200);
  assert.ok(woodland.children[0].children.length <= 3);
  assert.ok(plants.some((plant) => plant.size < 1.8) && plants.some((plant) => plant.size > 4));
  const counts = new Array<number>(108).fill(0);
  for (const plant of plants) counts[12 * Math.floor(plant.z / 10) + Math.floor(plant.x / 10)]++;
  assert.ok(counts.some((count) => count >= 14));
  assert.ok(counts.some((count) => count <= 3));
  const desert: CoverField = () => ({ kind: 'desert', weight: 1 });
  assert.equal(buildChartWoods([70, 84], 1, desert, slope, () => Infinity).children.length, 0);
});

test('woodland roots follow dry relief and floor shading stays off the wet terrain', () => {
  const dry = (x: number, z: number) => x + 0.1 * z - 57;
  const woodland = buildChartWoods([70, 84], 1, forest, slope, dry);
  const plants = trees(woodland);
  assert.ok(plants.length > 100);
  for (const { x, y, z, bottom, size } of plants) {
    assert.ok(dry(x, z) >= size * 0.39 - 0.00001);
    assert.ok(Math.abs(y - slope(x, z)) < 0.00001);
    assert.ok(bottom < slope(x, z));
  }
  const floor = woodland.children[1];
  assert.ok(floor instanceof Mesh);
  const vertices = floor.geometry.getAttribute('position');
  assert.ok(vertices.count > 0);
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      z = vertices.getZ(i);
    assert.ok(dry(x, z) > 0 && x > 0 && x < 120 && z > 0 && z < 90);
    assert.ok(vertices.getY(i) > slope(x, z));
  }
});

test('overlapping charts keep tree positions, forms and size across scales', () => {
  const wideAt: Point = [70, 84],
    closeAt: Point = [96, 101];
  const wide = trees(
    buildChartWoods(wideAt, 1, forest, slope, () => Infinity),
    wideAt,
  );
  const close = trees(
    buildChartWoods(closeAt, 0.5, forest, slope, () => Infinity),
    closeAt,
    0.5,
  );
  const order = (a: (typeof wide)[number], b: (typeof wide)[number]) => a.x - b.x || a.z - b.z;
  const inOverlap = (tree: (typeof wide)[number]) =>
    tree.x > 99 && tree.x < 153 && tree.z > 104 && tree.z < 143;
  const a = wide.filter(inOverlap).sort(order),
    b = close.filter(inOverlap).sort(order);
  assert.ok(a.length > 100);
  assert.equal(a.length, b.length);
  for (const [i, tree] of a.entries()) {
    assert.ok(Math.abs(tree.x - b[i].x) < 0.00001);
    assert.ok(Math.abs(tree.z - b[i].z) < 0.00001);
    assert.equal(tree.size, b[i].size);
    assert.equal(tree.form, b[i].form);
  }
});

test('the surface field controls open meadow, marsh and dry grass without a tree layer', () => {
  const cover: CoverField = (x) => ({ kind: x < 60 ? 'marsh' : 'steppe', weight: 1 });
  const patch = buildChartWoods(
    [0, 0],
    1,
    cover,
    () => 1,
    (x) => Math.abs(x - 60) - 4,
    (_x, z) => (z < 35 ? 1 : 0),
  );
  const tufts = patch.getObjectByName('Grass tufts');
  assert.ok(tufts && !patch.getObjectByName('Aerial crowns'));
  assert.equal(tufts.children.length, 2);
  const matrix = new Matrix4();
  for (const batch of tufts.children) {
    assert.ok(batch instanceof InstancedMesh && batch.count > 100);
    batch.geometry.computeBoundingBox();
    const reeds = batch.geometry.boundingBox!.max.y > 1;
    for (let i = 0; i < batch.count; i++) {
      batch.getMatrixAt(i, matrix);
      const { x, y, z } = new Vector3().setFromMatrixPosition(matrix);
      assert.ok(y === 1 && z < 35);
      assert.ok(reeds ? x < 56 : x > 64);
    }
  }
});

test('the winter tree line leaves the patrol strip open and frosts every stand on approach', async () => {
  const { hauntedForest } = await import('../series/asoiaf/haunted-forest.ts');
  const { compileCover } = await import('../engine/terrain/cover.ts');
  const { PerspectiveCamera } = await import('three');
  const { updateForestView } = await import('../engine/renderer/vegetation.ts');
  const zone = compileCover([], hauntedForest);
  for (let x = 171; x <= 199; x++) assert.equal(zone(x, 80).winter, 0);
  assert.ok(zone(181, 65).winter! > 0.65);
  assert.equal(zone(181, 114).winter, undefined);
  assert.equal(zone(183, 88).winter, 0);
  const woods = buildChartWoods(
    [175, 60],
    0.1,
    zone,
    () => 1,
    () => Infinity,
    undefined,
    undefined,
    0,
    hauntedForest,
  );
  const stand = woods.children[0];
  assert.equal(stand.children.length, 1);
  const fromAbove = stand.children[0] as InstancedMesh;
  assert.ok(fromAbove.count > 60);
  const camera = new PerspectiveCamera(48, 1.6, 0.1, 1000);
  camera.position.set(60, 56, 94);
  camera.lookAt(60, 3, 43);
  camera.updateMatrixWorld();
  updateForestView(woods, camera, 900);
  assert.ok(stand.children.some((child) => child.name.startsWith('Branching ')));
  for (const batch of stand.children) {
    assert.ok(batch instanceof InstancedMesh);
    assert.match(batch.material.customProgramCacheKey(), /snow-tips/);
  }
});
