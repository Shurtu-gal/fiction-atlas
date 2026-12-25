import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compileWater, type WaterFeature } from '../engine/terrain/water.ts';
import { auditSurfaceSamples, auditWater } from '../scripts/audit-water.ts';

const base = {
  importance: 'major',
  source: 'Reviewed fixture',
  precision: 'registered',
  release: 'permanent',
} as const;
const lake = {
  ...base,
  id: 'lake',
  kind: 'lake',
  geometry: {
    type: 'polygon',
    rings: [
      [
        [0, 0],
        [8, 0],
        [8, 8],
        [0, 8],
      ],
      [
        [2, 2],
        [3, 2],
        [3, 3],
        [2, 3],
      ],
    ],
  },
} as const;
const channel = {
  ...base,
  id: 'channel',
  kind: 'river',
  geometry: {
    type: 'line',
    points: [
      [7, 4],
      [11, 4],
      [15, 4],
    ],
    width: 1,
  },
  connections: [{ id: 'ford', vertex: 1 }],
} as const;
const branch = {
  ...base,
  id: 'branch',
  kind: 'river',
  geometry: {
    type: 'line',
    points: [
      [11, 4],
      [11, 9],
    ],
    width: 0.5,
  },
  connections: [{ id: 'ford', vertex: 0 }],
} as const;
const future = {
  ...lake,
  id: 'future',
  release: 'volume:2/chapter:9',
  transform: { origin: [20, 0], scale: 1 },
} as const;

test('one physical network samples basins, islands, streams and fixed junctions', () => {
  const network = compileWater([lake, channel, branch, future]);
  assert.equal(network.features.length, 3);
  assert.ok(network.shoreDistance(4, 4) > 0);
  assert.ok(network.shoreDistance(2.5, 2.5) < 0);
  assert.ok(network.shoreDistance(10, 4) > 0);
  assert.ok(network.shoreDistance(11, 7) > 0);
  assert.ok(network.shoreDistance(10, 5) < 0);
  assert.ok(network.shoreDistance(24, 4) < 0);
  assert.deepEqual(network.junctions.get('ford'), [11, 4]);
  assert.ok(compileWater([future], (id) => id === future.release).shoreDistance(24, 4) > 0);
});

test('the register rejects duplicate owners and discontinuous connections', () => {
  assert.throws(() => compileWater([lake, lake]), /duplicate/i);
  const badBranch: WaterFeature = {
    ...branch,
    geometry: {
      ...branch.geometry,
      points: [
        [12, 4],
        [11, 9],
      ],
    },
  };
  assert.throws(() => compileWater([channel, badBranch]), /ford/i);
});

test('permanent and local atlases account for their checked water controls', () => {
  const audit = auditWater();
  assert.deepEqual(audit.unassigned, []);
  assert.deepEqual(audit.duplicateOwners, []);
  assert.deepEqual(audit.dryWaterOrWetLand, []);
  assert.deepEqual(audit.release, []);
});

test('the audit detects a label over dry land and a broken channel through a crossing', () => {
  const network = compileWater([
    lake,
    {
      ...channel,
      geometry: {
        ...channel.geometry,
        points: [
          [7, 4],
          [8, 4],
        ],
      },
      connections: [],
    },
  ]);
  assert.deepEqual(
    auditSurfaceSamples(network.shoreDistance, [
      { id: 'wrong label', at: [18, 9], wet: true },
      { id: 'broken bridge reach', at: [11, 4], wet: true },
      { id: 'registered lake label', at: [4, 4], wet: true },
    ]),
    ['wrong label', 'broken bridge reach'],
  );
});
