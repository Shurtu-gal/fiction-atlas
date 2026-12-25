import assert from 'node:assert/strict';
import test from 'node:test';
import { landscapeLight, shadowAnchor } from '../engine/renderer/landscape-light.ts';
import { Vector3 } from 'three';

test('chart, local and reversed approaches share a northwest sun and continuous fill', () => {
  const baseline = landscapeLight(0, 0);
  assert.equal(baseline.haze, 0);
  const sun = new Vector3(...baseline.sun);
  assert.ok(sun.x < 0 && sun.y > 0 && sun.z < 0);
  assert.ok(Math.abs(sun.length() - 1) < 1e-10);
  let previous = baseline;
  for (let i = 1; i <= 120; i++) {
    const t = 1 - Math.abs(1 - i / 60),
      light = landscapeLight(65 * t, t);
    assert.deepEqual(light.sun, baseline.sun);
    for (const key of ['haze', 'sky', 'direct'] as const)
      assert.ok(Math.abs(light[key] - previous[key]) < 0.04);
    assert.ok(light.sky > 0 && light.direct > 0);
    if (i === 60) assert.ok(light.haze > 0);
    previous = light;
  }
  assert.deepEqual(previous, baseline);
});

test('overlapping patches move the shadow map only by whole texels in light space', () => {
  const light = new Vector3(...landscapeLight(0, 0).sun);
  const side = new Vector3().crossVectors(new Vector3(0, 1, 0), light).normalize();
  const top = new Vector3().crossVectors(light, side);
  for (const extent of [4.4, 68]) {
    const target = new Vector3(175.36, 2, 258.232);
    const centre = shadowAnchor(target, extent, 2048);
    const texel = (2 * extent) / 2048;
    assert.ok(centre.distanceTo(target) < texel);
    for (const axis of [side, top]) {
      const pixels = centre.dot(axis) / texel;
      assert.ok(Math.abs(Math.round(pixels) - pixels) < 1e-7);
    }
  }
});
