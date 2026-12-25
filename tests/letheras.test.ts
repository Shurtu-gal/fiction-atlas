import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh } from 'three';
import { buildCityArt } from '../series/malazan/scene/city-art.ts';
import { corridors, lake, local, wardHeight } from '../series/malazan/letheras-plan.ts';
import { letherasNames } from '../series/malazan/labels-letheras.ts';

const mainRiver = (x: number) => 60.48 - 0.154 * x + 0.56 * Math.cos(x * 0.085);
const height = (x: number, z: number) => {
  const main = Math.abs(z - mainRiver(x)) - 2.4;
  const canal = z < mainRiver(x) ? Math.abs(x - 49 - 0.39 * z) - 2.1 : Infinity;
  return Math.min(1.4, Math.min(main, canal) * 0.38);
};

test('Letheras roofs use both banks and only the crossings join them over water', () => {
  const city = buildCityArt('letheras', height, []);
  function vertices(name: string) {
    const item = city.getObjectByName(name);
    assert.ok(item instanceof Mesh);
    const position = item.geometry.getAttribute('position');
    return Array.from(
      { length: position.count },
      (_, i) => [position.getX(i), position.getY(i), position.getZ(i)] as const,
    );
  }
  const roofs = vertices('Walls and rooflines');
  assert.ok(roofs.filter(([x, , z]) => z < mainRiver(x)).length > 7000);
  assert.ok(roofs.filter(([x, , z]) => z > mainRiver(x)).length > 7000);
  assert.ok(roofs.every(([x, , z]) => height(x, z) > 0));
  assert.ok(vertices('Letheras streets').every(([x, , z]) => height(x, z) > 0));
  const bridge = vertices('River crossings');
  assert.ok(bridge.some(([x, y, z]) => height(x, z) < -0.25 && y > 0.4));
  assert.ok(bridge.some(([x, , z]) => z < mainRiver(x) && height(x, z) > 0.2));
  assert.ok(bridge.some(([x, , z]) => z > mainRiver(x) && height(x, z) > 0.2));
});

test('the local sheet keeps Settle Lake enclosed and carries water along each named canal', () => {
  assert.ok(wardHeight(...lake) < -0.9);
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18;
    assert.ok(wardHeight(lake[0] + 3.1 * Math.cos(a), lake[1] + 3.1 * Math.sin(a)) > 0);
  }
  for (const { points } of corridors)
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [u, v] = points[i];
      for (let t = 0; t <= 1; t += 0.05) assert.ok(wardHeight(x + (u - x) * t, z + (v - z) * t) < -0.2);
    }
  assert.ok(wardHeight(...local([997, 536])) > 0, 'narrow land strip before the river at Great Drain');
  for (const feature of letherasNames) {
    assert.equal(feature.city, 'letheras');
    assert.deepEqual(feature.sheets, ['5.2']);
    if (['river', 'canal'].includes(feature.kind)) assert.ok(feature.path.every((p) => wardHeight(...p) < 0));
  }
});

test('the close model has two dry markets, wood piers on the north bank and actual canal crossings', () => {
  const city = buildCityArt('letheras', wardHeight, [], true);
  const positions = (name: string) => {
    const mesh = city.getObjectByName(name);
    assert.ok(mesh instanceof Mesh, name);
    const p = mesh.geometry.getAttribute('position');
    return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)] as const);
  };
  const roofs = positions('Walls and rooflines');
  assert.ok(roofs.length > 14000);
  assert.ok(roofs.every(([x, , z]) => wardHeight(x, z) > 0));
  assert.ok(roofs.filter(([, , z]) => z > 64).length > 500);
  const stalls = positions('Market awnings');
  assert.ok(stalls.some(([x]) => x < 31) && stalls.some(([x]) => x > 80));
  assert.ok(stalls.every(([x, , z]) => wardHeight(x, z) > 0));
  const timber = positions('Timber piers');
  for (const [west, east] of [
    [21, 32],
    [49, 59],
    [64, 71],
  ]) {
    const group = timber.filter(([x]) => x >= west && x <= east);
    assert.ok(group.some(([x, , z]) => wardHeight(x, z) < 0));
    assert.ok(group.some(([x, , z]) => wardHeight(x, z) > 0));
  }
  assert.ok(positions('Canal bridges').some(([x, y, z]) => wardHeight(x, z) < -0.2 && y > 0.45));
});
