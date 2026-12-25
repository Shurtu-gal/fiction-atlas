import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveStyle, type StyleProfile } from '../engine/series/style.ts';

test('construction rules inherit from the region, city and released landmark in order', () => {
  const style: StyleProfile = {
    id: 'coastal',
    base: { roofPitch: 28 },
    regions: { south: { roofPitch: 30 } },
    cities: { ford: { stoneTint: '#eeeeee', roofPitch: 33 } },
    landmarks: { gate: { roofPitch: 42 } },
  };
  assert.equal(resolveStyle(style, {}).roofPitch, 28);
  assert.equal(resolveStyle(style, { region: 'south' }).roofPitch, 30);
  const context = { region: 'south', city: 'ford', landmark: 'gate' };
  assert.equal(resolveStyle(style, context).roofPitch, 33);
  const released = resolveStyle(style, { ...context, released: new Set(['gate']) });
  assert.equal(released.roofPitch, 42);
  assert.equal(released.stoneTint, '#eeeeee');
  assert.throws(() =>
    resolveStyle({ ...style, base: { roles: { 'wall.stone': 'other:private/wall' } } }, {}),
  );
  assert.throws(() =>
    resolveStyle({ ...style, base: { roles: { 'roof.tile': 'shared:shader/water' } } }, {}),
  );
  assert.throws(() => resolveStyle({ ...style, base: { roofPitch: 100 } }, {}));
});
