import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inciseSlopes } from '../engine/terrain/drainage.ts';
import { compileWater, shoreBand, type WaterFeature } from '../engine/terrain/water.ts';

test('slope incisions descend to the valleys while leaving divides, flats and water intact', () => {
  const grid = Float32Array.from([8, 8, 8, 8, 8, 8, 7, 6, 7, 8, 8, 6, 4, 6, 8, 8, 3, 2, 3, 8, 0, 0, 0, 0, 0]);
  const original = grid.slice();
  inciseSlopes(grid, 5, 5);
  assert.ok(grid[12] < 4 && grid[17] < 2);
  assert.equal(grid[6], 7);
  assert.ok(grid.every((v, i) => v >= 0 && v <= original[i]));
  const flat = new Float32Array(25).fill(2);
  inciseSlopes(flat, 5, 5);
  assert.ok(flat.every((v) => v === 2));
  assert.throws(() => inciseSlopes(flat, 4, 3));
});

test('fast terrain distances equal the clipped full survey across holes, inlets and riverbanks', () => {
  const base = {
    precision: 'schematic',
    release: 'permanent',
    importance: 'major',
    source: 'fixture',
  } as const;
  const features: WaterFeature[] = [
    {
      ...base,
      id: 'headland',
      kind: 'coast',
      geometry: {
        type: 'polygon',
        rings: [
          [
            [0, 0],
            [30, 0],
            [30, 50],
            [0, 50],
          ],
        ],
      },
    },
    {
      ...base,
      id: 'cut',
      kind: 'inlet',
      geometry: {
        type: 'polygon',
        rings: [
          [
            [20, 20],
            [40, 20],
            [40, 30],
            [20, 30],
          ],
        ],
      },
    },
    {
      ...base,
      id: 'isle',
      kind: 'island',
      geometry: {
        type: 'polygon',
        rings: [
          [
            [24, 23],
            [27, 23],
            [27, 27],
            [24, 27],
          ],
        ],
      },
    },
    {
      ...base,
      id: 'river',
      kind: 'river',
      geometry: {
        type: 'line',
        points: [
          [2, 6],
          [17, 39],
          [23, 40],
        ],
        width: 1.3,
      },
    },
    {
      ...base,
      id: 'pond',
      kind: 'lake',
      geometry: {
        type: 'polygon',
        rings: [
          [
            [8, 5],
            [18, 7],
            [18, 17],
            [9, 17],
          ],
          [
            [12, 10],
            [15, 10],
            [15, 13],
            [12, 13],
          ],
        ],
      },
    },
  ];
  const network = compileWater(features),
    near = shoreBand(network, 3);
  // An empty block of a coastal survey is sea. An empty block of the
  // same inland-only survey has no water. Visit a distant block first.
  const inland = compileWater(
    features.slice(1).concat({
      ...base,
      id: 'oxbow',
      kind: 'lake',
      geometry: {
        type: 'polygon',
        rings: [
          [
            [129, 1],
            [132, 1],
            [132, 4],
            [129, 4],
          ],
        ],
      },
    }),
  );
  const rivers = shoreBand(inland, 3);
  assert.equal(near(320, 320), 3);
  assert.equal(rivers(320, 320), -3);
  assert.equal(rivers(128, 2), -1);
  assert.equal(rivers(127, 2), -2);
  for (let x = -8; x < 54; x += 0.41)
    for (let z = -7; z < 62; z += 0.75) {
      assert.ok(Math.abs(near(x, z) - Math.min(3, Math.max(-3, network.shoreDistance(x, z)))) < 1e-6);
      assert.ok(Math.abs(rivers(x, z) - Math.min(3, Math.max(-3, inland.shoreDistance(x, z)))) < 1e-6);
    }
});
