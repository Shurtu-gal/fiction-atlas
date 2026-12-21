import assert from 'node:assert/strict';
import test from 'node:test';
import { sampleElevation, apronWeight } from '../src/relief-grid.ts';

const field = { columns: 2, rows: 2, heights: [0, 3, 6, 20] };

test('a stitched vertex samples the same triangle surface as the world mesh', () => {
  assert.equal(sampleElevation(field, 0.25, 0.25), 2.25);
  assert.equal(sampleElevation(field, 0.75, 0.75), 12.25);
  assert.equal(sampleElevation(field, 0, 1), 6);
  assert.equal(sampleElevation(field, 1, 1), 20);
});

test('the regional apron fades to the unchanged world at each cut edge', () => {
  for (const [x, z] of [[0, 45], [120, 45], [60, 0], [60, 90]]) {
    assert.equal(apronWeight(x, z, 120, 90), 0);
  }
  assert.equal(apronWeight(60, 45, 120, 90), 1);
  assert.ok(apronWeight(10, 45, 120, 90) > 0);
});
