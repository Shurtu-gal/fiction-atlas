import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Local Playwright tool implemented in plain ESM.
import { matchFrames } from '../scripts/scene-study.mjs';

const pose = { x: 5, y: 0, z: 6, yaw: 0.5, distance: 34, pitch: 1, fov: 36, zoom: 1 };
const frame = {
  world: 'sample',
  checkpoint: 'one',
  book: 'volume',
  width: 680,
  height: 800,
  dpr: 1,
  pose,
  layers: 'landscape',
  name: 'bank',
};
const other = { ...frame, name: 'other' };
test('review pairs accept identical controls regardless of timings and file order', () => {
  assert.equal(matchFrames([frame, other], [other, { ...frame, ms: 750 }]).length, 2);
});
test('review rejects a missing frame, a duplicate or a mismatched camera, resolution, layer or bookmark', () => {
  assert.throws(() => matchFrames([frame, other], [other]));
  assert.throws(() => matchFrames([frame, frame], [frame, other]));
  assert.throws(() => matchFrames([frame, other], [frame, frame]));
  for (const diff of [
    { pose: { ...pose, yaw: 0 } },
    { pose: { ...pose, y: 0.1 }, naturalY: 0 },
    { width: 1280 },
    { height: 680 },
    { dpr: 2 },
    { layers: 'reader' },
    { world: 'elsewhere' },
    { checkpoint: 'two' },
    { book: 'other' },
  ]) {
    assert.throws(() => matchFrames([frame], [{ ...frame, ...diff }]));
  }
});
