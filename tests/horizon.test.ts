import { test } from 'node:test';
import assert from 'node:assert/strict';
import { worldGeometry } from '../engine/terrain/geometry.ts';
import { horizonGeometry } from '../engine/terrain/horizon.ts';

test('the horizon covers a tall viewport without changing the chart grid or the diagonal under markers', () => {
  const grid = { columns: 6, rows: 4, heights: Array.from({ length: 24 }, (_, i) => Math.cos(i * 0.7) * 4) };
  const sheet = worldGeometry(grid),
    full = horizonGeometry(grid);
  const { position, uv } = full.attributes;
  const stride = full.parameters.widthSegments + 1;
  const h = full.parameters.heightSegments + 1;
  assert.ok(position.getX(0) < -1800 && position.getZ(0) < -1800);
  assert.ok(position.getX(position.count - 1) > 2800 && position.getZ(position.count - 1) > 2400);
  const offset = (stride - grid.columns) / 2;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < stride; i++) {
      const k = j * stride + i;
      if (i) assert.ok(position.getX(k) > position.getX(k - 1));
      if (j) assert.ok(position.getZ(k) > position.getZ(k - stride));
      assert.ok(Math.abs(position.getX(k) - 1000 * uv.getX(k)) < 0.001);
      assert.ok(Math.abs(position.getZ(k) - 600 * (1 - uv.getY(k))) < 0.001);
    }
  const padded = (k: number) =>
    (Math.floor(k / grid.columns) + offset) * stride + offset + (k % grid.columns);
  for (let k = 0; k < sheet.attributes.position.count; k++) {
    for (let c = 0; c < 3; c++)
      assert.ok(
        Math.abs(sheet.attributes.position.getComponent(k, c) - position.getComponent(padded(k), c)) < 0.0001,
      );
  }
  for (let j = 0; j < grid.rows - 1; j++)
    for (let i = 0; i < grid.columns - 1; i++)
      for (let t = 0; t < 6; t++) {
        const idx = sheet.index!.getX((j * (grid.columns - 1) + i) * 6 + t);
        assert.equal(padded(idx), full.index!.getX(((j + offset) * (stride - 1) + i + offset) * 6 + t));
      }
  sheet.dispose();
  full.dispose();
});
