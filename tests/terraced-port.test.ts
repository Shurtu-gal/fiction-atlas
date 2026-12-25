import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import type { Point } from '../engine/series/atlas-types.ts';
import { buildTerracedPort } from '../engine/terrain/terraced-port.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const center: Point = [60, 45];
const anchor: Point = [757.232, 412];
const scale = 0.108;
const review = read<Review>('series/asoiaf/review.json');
assert.deepEqual(review.places.find((place) => place.id === 'meereen')!.at, anchor);
const chart = compileReview(review).get('worlds/asoiaf.json') as ChartData;
const water = compileWater(chart.water);
const dry = (x: number, z: number) =>
  -water.shoreDistance(anchor[0] + (x - center[0]) * scale, anchor[1] + (z - center[1]) * scale) / scale;
const height = (x: number, z: number) => 1 + 0.1 * (x - 44) + 0.034 * (z - 30);

function batch(model: THREE.Group, name: string) {
  const object = model.getObjectByName(name);
  assert.ok(object instanceof THREE.InstancedMesh, name);
  return object;
}

function matrices(mesh: THREE.InstancedMesh) {
  return Array.from({ length: mesh.count }, (_, i) => {
    const transform = new THREE.Matrix4();
    mesh.getMatrixAt(i, transform);
    return transform;
  });
}

test('the walled port occupies the dry south side of the registered river mouth', () => {
  assert.ok(dry(60, 7) > 0 && dry(60, 20) < 0 && dry(60, 40) > 0);
  assert.ok(dry(30, 40) < 0);
  const model = buildTerracedPort(center, dry, height, 'citadel');
  const towers = matrices(batch(model, 'Wall bastions')).map((m) =>
    new THREE.Vector3().setFromMatrixPosition(m),
  );
  assert.ok(towers.some((p) => p.z < 36 && p.x < 52));
  assert.ok(towers.some((p) => p.x > 95 && p.z > 37));
  assert.ok(towers.some((p) => p.z > 69));

  for (const object of model.children) {
    if (object instanceof THREE.InstancedMesh) {
      object.geometry.computeBoundingBox();
      const bounds = object.geometry.boundingBox!;
      for (const m of matrices(object)) {
        for (const x of [bounds.min.x, 0, bounds.max.x])
          for (const z of [bounds.min.z, 0, bounds.max.z]) {
            const p = new THREE.Vector3(x, 0, z).applyMatrix4(m);
            assert.ok(p.z > 27 && dry(p.x, p.z) > 0, `${object.name} at ${p.x}, ${p.z}`);
          }
      }
    } else if (object instanceof THREE.Mesh) {
      const vertices = object.geometry.getAttribute('position');
      for (let i = 0; i < vertices.count; i++) {
        const x = vertices.getX(i),
          z = vertices.getZ(i);
        assert.ok(dry(x, z) > 0);
        assert.ok(Math.abs(vertices.getY(i) - height(x, z) - 0.055) < 0.00001);
      }
    }
  }
  assert.equal(buildTerracedPort(center, () => -1, height, 'terraces').children.length, 0);
});

test('later stepped forms and planting strengthen one dominant silhouette within the draw budget', () => {
  const early = buildTerracedPort(center, dry, height, 'citadel');
  const later = buildTerracedPort(center, dry, height, 'terraces');
  for (const model of [early, later]) {
    assert.ok(model.children.length <= 7);
    const bricks = batch(model, 'Brick masonry');
    assert.ok(bricks.count >= 200 && bricks.instanceColor);
    assert.ok(batch(model, 'Rounded roofs').count > 2);
    const peak = new THREE.Box3().setFromObject(batch(model, 'Terraced pyramids')).max.y;
    const rampart = new THREE.Box3().setFromObject(batch(model, 'Wall bastions')).max.y;
    assert.ok(peak - rampart > 5);
  }
  assert.ok(batch(later, 'Terraced pyramids').count > batch(early, 'Terraced pyramids').count);
  assert.ok(batch(later, 'Terrace gardens').count > batch(early, 'Terrace gardens').count);
});

test('the riverbank form is released independently of the map and retained across all five books', () => {
  const files = compileReview(review);
  let expected: string | undefined;
  let positions = 0;
  assert.doesNotMatch(JSON.stringify(files.get('worlds/asoiaf.json')), /"approaches"/);
  for (const volume of review.volumes)
    for (const id of ['start', ...volume.sections.map((s) => s.id)]) {
      if (volume.id === 'a-storm-of-swords' && id === 'chapter-57') expected = 'citadel';
      if (volume.id === 'a-dance-with-dragons' && id === 'chapter-2') expected = 'terraces';
      const { reading } = files.get('checkpoints/asoiaf/' + volume.id + '/' + id + '.json') as {
        reading: import('../engine/reading/reading.ts').Reading;
      };
      const site = reading.approaches?.find((s) => s.place === 'meereen');
      assert.equal(site?.form, expected);
      positions++;
    }
  assert.equal(positions, 349);
});
