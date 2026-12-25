import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, InstancedMesh, Matrix4, Mesh, Vector3 } from 'three';
import type { Point } from '../engine/series/atlas-types.ts';
import { buildOuterCanopy } from '../engine/terrain/outer-canopy.ts';
import { buildWoodlandSite } from '../engine/terrain/woodland-site.ts';
import type { CoverField } from '../engine/terrain/cover.ts';

const forest: CoverField = () => ({ kind: 'forest', weight: 1 });
const grade = (x: number, z: number) => 3 + 0.03 * x - 0.017 * z;
const land = () => Infinity;
const origin: Point = [400, 300];

function plants(root: Group) {
  const matrix = new Matrix4(),
    position = new Vector3();
  const trees: { x: number; y: number; z: number; height: number }[] = [];
  root.traverse((batch) => {
    if (!(batch instanceof InstancedMesh)) return;
    for (let i = 0; i < batch.count; i++) {
      batch.getMatrixAt(i, matrix);
      position.setFromMatrixPosition(matrix);
      trees.push({ x: position.x, y: position.y, z: position.z, height: matrix.elements[5] });
    }
  });
  return trees;
}

test('outer crowns bridge the square tile on all sides without duplicating standing trees', () => {
  const ring = buildOuterCanopy(forest, origin, 0.085, grade, land);
  const outskirts = plants(ring);
  const center = plants(buildWoodlandSite([60, 45], land, grade, 'wood'));
  const innerTrees = new Set(center.map(({ x, z }) => x + ',' + z));
  assert.ok(outskirts.every(({ x, z }) => !innerTrees.has(x + ',' + z)));

  assert.ok(outskirts.some(({ x, z }) => x < 0 && x > -6 && z > 5 && z < 85));
  assert.ok(outskirts.some(({ x, z }) => x > 120 && x < 126 && z > 5 && z < 85));
  assert.ok(outskirts.some(({ x, z }) => z < 0 && z > -6 && x > 5 && x < 115));
  assert.ok(outskirts.some(({ x, z }) => z > 90 && z < 96 && x > 5 && x < 115));
  assert.ok(outskirts.some(({ x, z }) => x >= 0 && x <= 120 && z >= 0 && z <= 90));

  const sceneRadius = ({ x, z }: { x: number; z: number }) => Math.hypot((x - 60) / 146, (z - 45) / 112);
  const seam = outskirts.filter((tree) => sceneRadius(tree) < 0.59);
  const edge = outskirts.filter((tree) => sceneRadius(tree) > 0.87);
  const averageHeight = (trees: ReturnType<typeof plants>) =>
    trees.reduce((total, tree) => total + tree.height, 0) / trees.length;
  assert.ok(seam.length > edge.length * 2);
  assert.ok(averageHeight(edge) < averageHeight(seam) * 0.63);
  assert.deepEqual(outskirts, plants(buildOuterCanopy(forest, origin, 0.085, grade, land)));
});

test('forest cover uses chart coordinates and crowns and soft shade follow dry relief', () => {
  const scale = 0.4;
  const threshold = origin[1] + 33 * scale;
  const cover: CoverField = (_east, south) =>
    south < threshold ? { kind: 'forest', weight: 1 } : { kind: 'steppe', weight: 1 };
  const shore = (x: number, z: number) => x + 0.12 * z - 28;
  const grove = buildOuterCanopy(cover, origin, scale, grade, shore);
  const trees = plants(grove);
  assert.ok(trees.length > 100);
  for (const { x, y, z, height } of trees) {
    assert.ok(z < 33);
    assert.ok(shore(x, z) >= height * 0.39 * 1.32 - 0.001);
    assert.ok(Math.abs(y - grade(x, z)) < 0.001);
  }
  const floor = grove.getObjectByName('Outer woodland shade');
  assert.ok(floor instanceof Mesh);
  const vertices = floor.geometry.getAttribute('position');
  assert.ok(vertices.count > 0);
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      z = vertices.getZ(i),
      y = vertices.getY(i);
    assert.ok(shore(x, z) > 0);
    assert.ok(Math.abs(y - grade(x, z) - 0.093) < 0.001);
  }
  const open: CoverField = () => ({ kind: 'steppe', weight: 1 });
  assert.equal(buildOuterCanopy(open, origin, scale, grade, shore).children.length, 0);
});

test('the full transition remains in a few batches within the requested triangle budget', () => {
  const ring = buildOuterCanopy(forest, origin, 0.085, grade, land);
  let meshes = 0,
    triangles = 0;
  ring.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    meshes++;
    const geometry = node.geometry;
    const copies = node instanceof InstancedMesh ? node.count : 1;
    triangles += (copies * (geometry.index?.count ?? geometry.getAttribute('position').count)) / 3;
  });
  assert.ok(meshes <= 4);
  assert.ok(triangles < 120_000);
});
