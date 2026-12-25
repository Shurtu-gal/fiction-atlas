import test from 'node:test';
import assert from 'node:assert/strict';
import { shelfField, shorelineCoverage } from '../engine/terrain/coastal-ink.ts';

test('shelf distances have no plate seams, inland rings or spurious frame bands', () => {
  const width = 161,
    height = 83;
  const mask = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) if (i % width < 60) mask[i * 4 + 3] = 255;
  const d = shelfField(mask, width, height, 4);
  const row = d.slice(0, width);
  assert.equal(d[36 * width + 12], 0);
  assert.equal(row[160], 255);
  for (let i = 1; i < width; i++) assert.ok(row[i] >= row[i - 1]);
  for (let y = 0; y < height; y++) assert.deepEqual(d.slice(y * width, (y + 1) * width), row);
  assert.ok(Math.abs((row[71] * 12) / 255 - 2.875) < 0.15);
});
test('sea rings wrap a small island symmetrically and close up across narrow water', () => {
  const w = 101,
    mid = 50 * w + 50;
  const mask = new Uint8ClampedArray(w * w * 4);
  mask[mid * 4 + 3] = 255;
  const d = shelfField(mask, w, w, 3);
  for (let k = 0; k < 36; k++) {
    assert.equal(d[mid - k], d[mid + k]);
    assert.equal(d[mid - k * w], d[mid + k * w]);
    assert.equal(d[mid - k * w], d[mid + k]);
  }
  assert.ok(Math.abs(d[mid + 10 * w + 10] - d[mid + 14]) <= 5);
  assert.equal(d[mid], 0);
  mask[(mid + 5) * 4 + 3] = 255;
  const narrow = shelfField(mask, w, w, 3);
  assert.ok(narrow[mid + 2] < 22);
});

test('fractional shores cross at the painted edge with no row wrap or border frame', () => {
  const w = 32,
    h = 12,
    mask = new Uint8ClampedArray(4 * w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) mask[(y * w + x) * 4 + 3] = x < 10 ? 255 : x === 10 ? 128 : 0;
  const coverage = shorelineCoverage(mask, w, h);
  assert.equal(coverage[0], 255);
  assert.equal(coverage[w - 1], 0);
  assert.ok(Math.abs(coverage[10] - 127.5) < 1);
  assert.ok(coverage[9] > coverage[10] && coverage[11] < coverage[10]);
  for (let y = 0; y < h; y++) assert.deepEqual(coverage.slice(y * w, y * w + w), coverage.slice(0, w));
  assert.throws(() => shorelineCoverage(mask, w + 1, h));
});
