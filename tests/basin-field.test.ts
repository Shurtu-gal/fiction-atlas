import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileWater, type WaterFeature } from '../engine/terrain/water.ts';
import { basinField } from '../engine/terrain/basin-field.ts';

test('depth penwork stays inside the correct shore, even in adjoining tiles', () => {
  const box = (x: number, size: number): [number, number][] => [
    [x, x],
    [x + size, x],
    [x + size, x + size],
    [x, x + size],
  ];
  const make = (id: string, offset: number): WaterFeature => ({
    id,
    kind: 'lake',
    importance: 'major',
    precision: 'schematic',
    release: 'permanent',
    source: 'test',
    geometry: { type: 'polygon', rings: [box(offset, 100), box(offset + 40, 20)] },
  });
  const a = make('first', 0),
    b = make('second', 140);
  const field = basinField(compileWater([a, b]).features, 103);
  const water = (x: number, y: number) => field.data[(y + 1) * field.width + x + 1];
  for (const dx of [0, 103]) {
    assert.equal(water(dx, 45), 16, 'edge');
    assert.ok(water(dx + 20, 45) > 90, 'water');
    assert.equal(water(dx + 40, 45), 16, 'island edge');
    assert.equal(water(dx + 50, 45), 0, 'island interior');
    assert.ok(water(dx + 20, 45) < 16 + 470 * 0.2, 'contours soften at narrow channels');
  }
});
