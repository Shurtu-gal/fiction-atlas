import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group, PlaneGeometry } from 'three';
import { groundCover, plantFootprint } from '../engine/terrain/ground-cover.ts';

test('the courtyard follows the actual rotated plinth and never accumulates twice', () => {
  const mesh = new PlaneGeometry(120, 90, 240, 180);
  const model = new Group();
  const house = { x: 60, z: 45, w: 10, d: 2, yaw: -Math.PI * 0.5, shape: 'block' as const };
  plantFootprint(model, house);
  const at = (x: number, z: number) => z * 2 * 241 + x * 2;
  const tones = groundCover(model, mesh)!;
  assert.equal(tones.getX(at(60, 49)), 1);
  assert.equal(tones.getX(at(64, 45)), 0);
  assert(tones.getY(at(62, 45)) > 0);
  assert.equal(tones.getY(at(65, 45)), 0);
  plantFootprint(model, house);
  assert.deepEqual(groundCover(model, mesh)!.array, tones.array);
  assert.equal(groundCover(new Group(), mesh), undefined);
});

test('trees only darken their own soil and clip at the boundary', () => {
  const model = new Group();
  plantFootprint(model, { x: 0, z: 2, w: 4, d: 4, yaw: 0, shape: 'tree' });
  const mesh = new PlaneGeometry(120, 90, 120, 90);
  const ink = groundCover(model, mesh)!;
  assert.equal(ink.getZ(2 * 121), 1);
  assert.equal(ink.getX(2 * 121), 0);
  assert.equal(ink.getY(2 * 121), 0);
  assert.equal(ink.getZ(2 * 121 - 1), 0);
  assert.equal(ink.count, mesh.attributes.position.count);
});
