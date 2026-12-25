import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendCascade } from '../engine/terrain/cascade.ts';

function cascade(drop: number) {
  const data = { positions: [] as number[], dyes: [] as number[], indices: [] as number[] };
  appendCascade(
    [
      [0, 0],
      [5, 0],
      [10, 0],
    ],
    2,
    drop,
    '#8ac6cb',
    (x) => 3 - 0.6 * x,
    data,
  );
  assert.ok(data.positions.every(Number.isFinite));
  assert.equal(data.positions.length, data.dyes.length);
  assert.ok(data.indices.every((i) => i >= 0 && i < data.positions.length / 3));
  return data.positions;
}

test('a cascade stays above the bed and meets its foam at river level', () => {
  for (const h of [0.2, 8]) {
    const p = cascade(h);
    for (let i = 0; i < p.length; i += 3) assert.ok(p[i + 1] >= Math.max(0, 3 - 0.6 * p[i]));
    assert.ok(p[1] >= Math.max(3, h));
    assert.ok(p.some((x, i) => i % 3 === 0 && x > 10 && p[i + 1] < 0.3));
    assert.ok(p.every((x, i) => i % 3 !== 0 || x < 10 || p[i + 1] < 0.5));
  }
});

test('a fine hillside fall tapers along the slope without a splash pool', () => {
  const p = cascade(0);
  assert.ok(p.every((x, i) => i % 3 !== 0 || x <= 10));
  assert.ok(Math.abs(p.at(-1)!) < 0.05);
  assert.ok(Math.abs(p[2]) > 0.5);
});

test('a steep bank next to the landing cannot pull foam into a spike', () => {
  const data = { positions: [] as number[], dyes: [] as number[], indices: [] as number[] };
  appendCascade(
    [
      [0, 0],
      [10, 0],
    ],
    6,
    8,
    '#a1cbd4',
    (x, z) => (x > 10 && z > 1 ? 10 : -1),
    data,
  );
  for (let i = 0; i < data.positions.length; i += 3) {
    if (data.positions[i] > 10) assert.ok(data.positions[i + 1] < 0.5);
  }
});
