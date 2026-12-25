import assert from 'node:assert/strict';
import test from 'node:test';
import { Raycaster, Vector3 } from 'three';
import { Facades } from '../assets/architecture/facades.ts';
import { daruRoadHeight as maitenRoadHeight } from '../series/malazan/scene/daru-crossing.ts';
import { daruRoadHeight, drawOuterRoads, nearOuterRoad } from '../series/malazan/scene/daru-roads.ts';

const ground = (x: number, z: number) => {
  const d = Math.abs(x - 46);
  const grade = 0.8 + 0.09 * Math.sin(x * 0.47 + z * 0.38);
  return d >= 1.7 ? grade : -0.65 + (grade + 0.65) * (d / 1.7) ** 2;
};
const stone = new Facades('Limestone'),
  paving = new Facades('Paving');
drawOuterRoads(stone, paving, ground, () => {});
const surface = paving.draw(),
  masonry = stone.draw();
const down = (x: number, z: number) => new Raycaster(new Vector3(x, 20, z), new Vector3(0, -1, 0));

test('exterior paving follows the grade and has one surface through the shared roads and junctions', () => {
  for (const [x, z] of [
    [11.47, 82.99],
    [22.54, 66.42],
    [24.99, 69.81],
    [25.24, 71.67],
    [25.32, 72.12],
    [31.38, 71.68],
    [53.38, 72.91],
    [56.31, 73.13],
    [60.91, 74.45],
    [66.87, 75.49],
    [67.45, 75.58],
    [76.77, 75.35],
    [109.3, 70.11],
    [114.77, 67.25],
    [114.74, 43.79],
  ]) {
    const hits = down(x, z).intersectObject(surface);
    assert.equal(hits.length, 1, `paving surfaces at ${x}, ${z}`);
    assert.ok(Math.abs(hits[0].point.y - ground(x, z) - 0.082) < 0.02, `grade at ${x}, ${z}`);
    assert.ok(nearOuterRoad(x, z, 0.04));
  }
  assert.equal(nearOuterRoad(57.5, 70, 1.2), false);
});

test('the Foss span carries Ridge Road between the banks with the waterway open', () => {
  for (let i = -11; i <= 11; i++) {
    const x = 46 + i * 0.207,
      z = 73.13;
    const [hit] = down(x, z).intersectObject(surface);
    assert.ok(hit, `deck at ${x}`);
    assert.ok(Math.abs(hit.point.y - daruRoadHeight(ground, x, z)) < 0.02);
    assert.ok(hit.point.y > ground(x, z));
  }
  assert.ok(daruRoadHeight(ground, 46, 73) > 0.9);
  const channel = new Raycaster(new Vector3(46, 0.3, 71.9), new Vector3(0, 0, 1), 0, 2.2);
  assert.equal(channel.intersectObjects([masonry, surface]).length, 0);
  assert.equal(daruRoadHeight(ground, 22, 45), maitenRoadHeight(ground, 22, 45));
});
