import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh, Raycaster, Vector3 } from 'three';
import { architectureSurface as surface } from '../assets/architecture/micro-surfaces.ts';
import { buildKharkanas, kharkanasHeight } from '../series/malazan/scene/kharkanas-art.ts';

type House = Parameters<typeof buildKharkanas>[1];

function site() {
  const lots: Parameters<House>[] = [];
  const city = buildKharkanas(kharkanasHeight, (...house) => lots.push(house));
  return { city, lots };
}

test('Kharkanas uses local relief for the NW–SE river, workshop pools and dry quarry', () => {
  for (const [x, z] of [
    [0, 16],
    [12, 33],
    [25, 38],
    [50, 44.5],
    [71, 51.1],
    [102, 54],
    [119, 64.5],
  ]) {
    assert.ok(kharkanasHeight(x, z) < -0.5);
  }
  for (const [x, z] of [
    [9, 48],
    [22, 76],
    [63, 78],
  ])
    assert.ok(kharkanasHeight(x, z) < -0.5);
  assert.ok(kharkanasHeight(105, 47) > 0);
  assert.ok(kharkanasHeight(105, 47) < kharkanasHeight(105, 43));
  assert.ok(kharkanasHeight(48, 55) > kharkanasHeight(24, 32));
});

test('the center crossing clears water and has grounded stone abutments', () => {
  const { city } = site();
  const bridge = city.getObjectByName('Masonry river crossing');
  assert.ok(bridge instanceof Mesh);
  const start = new Vector3(51.7, 0, 40.9),
    end = new Vector3(48.4, 0, 50.3);
  const across = new Vector3(end.z - start.z, 0, start.x - end.x).normalize();
  const cross = (t: number, y: number) => {
    const origin = start.clone().lerp(end, t).addScaledVector(across, 4);
    origin.y = y;
    return new Raycaster(origin, across.clone().negate(), 0.01, 8).intersectObject(bridge);
  };
  assert.equal(cross(0.5, 0.3).length, 0);
  assert.ok(cross(0.5, 1.5).length > 0);
  assert.ok(cross(0.075, 0.3).length > 0);
  assert.ok(cross(0.925, 0.3).length > 0);
  const middle = start.clone().lerp(end, 0.5);
  middle.y = 5;
  const [deck] = new Raycaster(middle, new Vector3(0, -1, 0), 0.01, 6).intersectObject(bridge);
  assert.ok(deck.point.y > 2);
  assert.equal(bridge.geometry.getAttribute('architecture').getZ(deck.face!.a), surface.paving);
});

test('the plan has dry, oriented building lots and texture attributes for custom stonework', () => {
  const { city, lots } = site();
  assert.ok(lots.length > 300);
  assert.ok(lots.some(([lot, roof, , rise]) => lot.z > 50 && lot.z < 57 && roof === 'tower' && rise > 3));
  assert.ok(lots.some(([lot, roof]) => lot.z > 66 && lot.width > 5 && roof === 'gable'));
  assert.ok(lots.every(([lot]) => kharkanasHeight(lot.x, lot.z) > 0.22));
  assert.ok(lots.every(([lot]) => Math.hypot((lot.x - 97) / 7.8, (lot.z - 30) / 8.9) > 1));
  assert.ok(lots.some(([{ x, z }, , project]) => project([x + 1, z])[1] !== z));
  for (const part of city.children) {
    assert.ok(part instanceof Mesh);
    const positions = part.geometry.getAttribute('position');
    const tags = part.geometry.getAttribute('architecture');
    assert.equal(tags.count, positions.count);
    assert.equal(tags.itemSize, 4);
    assert.ok(tags.array.every(Number.isFinite));
    assert.ok(positions.array.every(Number.isFinite));
    assert.ok(part.geometry.index === null);
  }
});
