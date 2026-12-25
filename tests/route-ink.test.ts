import test from 'node:test';
import assert from 'node:assert/strict';
import { Line2 } from 'three/addons/lines/Line2.js';
import type { AtlasEntry } from '../engine/series/atlas-types.ts';
import { drawRoute } from '../engine/renderer/route-ink.ts';

const entry: AtlasEntry = {
  id: 'walk',
  name: 'Walk',
  kind: 'route',
  aliases: [],
  references: [],
  route: {
    points: [
      [0, 0],
      [2, 0],
      [2, 0],
      [2, 1],
    ],
    certainty: 'approximate',
  },
};

test('street strokes share a narrow, depth-tested dashed line following the paving', () => {
  const paving = (x: number, z: number) => 1 + Math.sin(x * 2) * 0.4 + z;
  const { children } = drawRoute(entry, paving, true);
  assert.equal(children.length, 2);
  const [edge, ink] = children;
  assert.ok(edge instanceof Line2 && ink instanceof Line2);
  assert.equal(edge.geometry, ink.geometry);
  assert.ok(edge.renderOrder < ink.renderOrder);
  assert.ok(edge.material.linewidth > ink.material.linewidth && edge.material.linewidth <= 5);
  for (const line of [edge, ink]) {
    assert.ok(line.material.depthTest && !line.material.depthWrite);
    assert.ok(line.material.dashed && !line.material.worldUnits);
  }
  const { instanceStart: from, instanceEnd: to, instanceDistanceEnd: distance } = ink.geometry.attributes;
  assert.equal(distance.count, from.count);
  for (let i = 0; i < from.count; i++) {
    const x = to.getX(i),
      z = to.getZ(i);
    const step = Math.hypot(x - from.getX(i), z - from.getZ(i));
    assert.ok(step > 0 && step <= 0.15);
    assert.ok(x === 2 || z === 0, 'retain the right-angle turn');
    assert.ok(to.getY(i) > paving(x, z) && to.getY(i) < paving(x, z) + 0.1);
  }
  assert.equal(to.getZ(to.count - 1), 1);
});

test('a stated regional course stays solid and follows the water surface across a basin', () => {
  const regional = {
    path: [
      [5, 4],
      [6, 4],
    ] as [number, number][],
    stops: [],
    note: '',
  };
  const { children } = drawRoute({ ...entry, route: { regional, certainty: 'stated' } }, () => -2);
  assert.equal(children.length, 2);
  for (const line of children) {
    assert.ok(line instanceof Line2 && !line.material.dashed);
    const start = line.geometry.getAttribute('instanceStart');
    assert.equal(start.getX(0), 5);
    assert.ok(start.getY(0) > 0 && start.getY(0) < 0.1);
  }
});
