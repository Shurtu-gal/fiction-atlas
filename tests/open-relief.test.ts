import assert from 'node:assert/strict';
import test from 'node:test';
import { Texture } from 'three';
import { buildOpenTerrain } from '../series/malazan/scene/terrain-scene.ts';

const base = { columns: 321, rows: 193, heights: Array(321 * 193).fill(0.54) };
const range = (x: number, z: number) => (x < 400 ? -1 : 0.6 + Math.max(0, 9 - Math.abs(z - 250) * 2));
function windowAt(x: number) {
  return buildOpenTerrain(x, 250, base, new Texture(), (left, top, step, count) => {
    return (i, j) => {
      assert.ok(i >= 0 && i < count && j >= 0 && j < count);
      return range(left + i * step, top + j * step);
    };
  });
}

test('free exploration keeps the same ridge and shoreline while the detail window advances', () => {
  const first = windowAt(400);
  const second = windowAt(425);
  assert.ok(first.cut.x < second.cut.x);
  for (const region of [first, second]) {
    assert.ok(region.height(396, 250) < 0);
    assert.ok(region.height(415, 250) > 8);
    assert.ok(region.height(415, 250) > region.height(415, 252));
    const points = region.surface.geometry.morphAttributes.position![0];
    const coarse = region.surface.geometry.getAttribute('position');
    const bed = region.water.geometry.getAttribute('bed');
    let checks = 0;
    for (let i = 0; i < points.count; i += 139) {
      assert.ok(Math.abs(points.getY(i) - bed.getY(i)) < 0.0001);
      assert.equal(coarse.getY(i), bed.getX(i));
      if (Math.abs(points.getX(i) - 412) < 25 && Math.abs(points.getZ(i) - 250) < 40) {
        assert.ok(Math.abs(points.getY(i) - range(points.getX(i), points.getZ(i))) < 0.0001);
        checks++;
      }
    }
    assert.ok(checks > 10);
    assert.ok(Math.abs(points.getY(0) - 0.54) < 0.001);
  }
});
