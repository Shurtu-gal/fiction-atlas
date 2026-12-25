import { strict as assert } from 'node:assert';
import test from 'node:test';
import { Mesh } from 'three';
import { buildCityArt } from '../series/malazan/scene/city-art.ts';
import { along } from '../engine/reading/chart-names.ts';
import { capustanNames, gates, roads } from '../series/malazan/capustan-plan.ts';

test('the four gate openings, concourses and split approach keep the plate orientation', () => {
  const [n, e, s, w] = gates;
  for (const [gate, name] of [
    [n, 'North'],
    [e, 'East'],
    [s, 'South'],
    [w, 'West'],
  ] as const) {
    const guide = capustanNames.find((g) => g.name === name + ' Gate')!;
    assert.deepEqual(guide.sheets, ['3.2']);
    assert.equal(guide.city, 'capustan');
    assert.ok(Math.hypot(...along(guide.path, 0.5).map((v, i) => v - gate[i])) < 0.001);
    assert.ok(roads.some((path) => path.includes(gate)));
  }
  assert.ok(w[0] < n[0] && n[0] < e[0] && s[1] > w[1] && w[1] > n[1]);
  assert.equal(roads.filter((path) => path[0] === s && path[1][1] > s[1]).length, 3);
  assert.equal(capustanNames.length, 17);
});

test('Capustan has an open road through each gate and dry buildings', () => {
  const city = buildCityArt('capustan', (x, z) => (z < 45 + 0.28 * (x - 60) - 2 ? 1 : -1), [], true);
  const body = city.getObjectByName('Walls and rooflines') as Mesh;
  const p = body.geometry.getAttribute('position');
  assert.ok(p.count > 15000);
  for (const [gx, gz] of gates) {
    let arch = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      assert.ok(z < 45 + 0.28 * (x - 60));
      if (Math.hypot(x - gx, z - gz) < 0.52) assert.ok(p.getY(i) > 2.1, 'a gate is blocked at ground level');
      if (Math.hypot(x - gx, z - gz) < 2.4 && p.getY(i) > 3) arch++;
    }
    assert.ok(arch > 30);
  }
});
