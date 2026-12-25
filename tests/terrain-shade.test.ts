import test from 'node:test';
import assert from 'node:assert/strict';
import { PlaneGeometry } from 'three';
import { terrainShade } from '../engine/terrain/terrain-shade.ts';

test('hollows and lee slopes are occluded, flat ground, spines and water stay clear', () => {
  const mesh = new PlaneGeometry(48, 48, 48, 48).rotateX(-Math.PI / 2);
  const p = mesh.getAttribute('position');
  const id = (x: number, z: number) => z * 49 + x;
  const positions = p.array.slice();
  for (let n = 0; n < p.count; n++) p.setY(n, 1);
  assert.ok(terrainShade(mesh).array.every((v) => v === 0));
  for (let z = 0; z < 49; z++) p.setY(id(20, z), 12);
  p.setY(id(21, 27), -1);
  const original = p.array.slice();
  const shade = terrainShade(mesh);
  assert.deepEqual(p.array, original);
  assert.notDeepEqual(original, positions);
  assert.equal(shade.getX(id(20, 24)), 0);
  assert.equal(shade.getX(id(21, 27)), 0);
  assert.ok(shade.getX(id(24, 24)) > 0.24);
  assert.ok(shade.getX(id(16, 24)) < shade.getX(id(24, 24)));
  assert.ok(shade.getX(id(21, 24)) > shade.getX(id(36, 24)));
  assert.ok(shade.normalized && shade.itemSize === 1);
  mesh.dispose();
});
