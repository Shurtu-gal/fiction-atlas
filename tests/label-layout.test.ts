import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collides, pinLeader, regionGap } from '../engine/renderer/label-layout.ts';
test('region captions move around fixed dots and retain their anchor if the view is full', () => {
  const caption = { left: 60, top: 40, right: 140, bottom: 60 };
  const dot = { left: 97, top: 47, right: 103, bottom: 53 };
  const moved = regionGap(100, 50, caption, 200, 100, [dot]);
  assert(!collides(dot, moved));
  assert.equal(moved.right - moved.left, 80);
  assert.equal(
    regionGap(100, 50, caption, 200, 100, [{ left: 0, top: 0, right: 200, bottom: 100 }]),
    caption,
  );
});
test('a displaced pin reserves only the dot and the ink along its diagonal', () => {
  const caption = { left: 70, top: 70, right: 120, bottom: 88 };
  assert.equal(pinLeader(80, 75, caption).length, 1);
  const ink = pinLeader(10, 10, caption);
  assert(ink.some((r) => collides(r, { left: 39, top: 39, right: 41, bottom: 41 })));
  assert(!ink.some((r) => collides(r, { left: 15, top: 60, right: 17, bottom: 62 })));
});
