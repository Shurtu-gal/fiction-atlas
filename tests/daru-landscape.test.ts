import assert from 'node:assert/strict';
import test from 'node:test';
import { Raycaster, Texture, Vector3 } from 'three';
import {
  basinBounds,
  campaignLakes,
  basinField,
  basinRivers,
  lakeDistance,
  lakeOutline,
} from '../series/malazan/scene/lake-azur.ts';
import { fossLocal, tenderAxis } from '../series/malazan/daru-water.ts';
import { data } from '../series/malazan/facts.ts';
import { physicalSheets, storyLayers } from '../series/malazan/physical-sheets.ts';
import { geography } from '../series/malazan/geography.ts';
import { daruScale, daruWharf } from '../series/malazan/scene/daru-art.ts';
import { composeMap } from '../engine/reading/geographic-atlas.ts';
import { buildSnapshot } from '../engine/reading/snapshots.ts';
import { buildOpenTerrain, populateLandscape } from '../series/malazan/scene/terrain-scene.ts';

test('a free pan or regional route across Lake Azur uses the real city and shoreline, never a generic town', () => {
  const panel = composeMap(
    geography,
    physicalSheets(data),
    storyLayers(buildSnapshot(data, 'start')),
  ).panels.find((p) => p.id === 'darujhistan')!;
  const grid = { columns: 321, rows: 193, heights: Array(321 * 193).fill(0.45) };
  const texture = new Texture();
  const region = buildOpenTerrain(701, 225, grid, texture, () => () => 0.45);
  populateLandscape(region, [panel], { grid, texture, roads: [] });
  const patch = region.lake;
  assert.ok(patch, 'free terrain must include the Darujhistan sheet');
  assert.ok(patch.details.userData.houses > 200);
  assert.equal(
    region.details.children.filter((c) => c.name !== 'Illustrative woodland').length,
    0,
    'no fallback houses or duplicate city at the old anchor',
  );
  const [wx, wz] = panel.anchor!.at;
  const sample = (x: number, z: number) =>
    region.height(wx + (x - daruWharf[0]) * daruScale, wz + (z - daruWharf[1]) * daruScale);
  assert.ok(sample(52, 25) < 0 && sample(52, 32) > 0, 'water north of the wharf');
  assert.ok(sample(90, 38) > sample(52, 32) + 0.6, 'hilltop above the waterfront');
  assert.ok(sample(9, 38) > 0, 'the town on the west bank stays dry');
  assert.ok(sample(...tenderAxis[1]) > 0, 'Tender Island has physical relief');
  for (let i = 0; i < 24; i++) {
    const t = (i * Math.PI) / 12;
    assert.ok(
      sample(103 + 7 * Math.cos(t) + 1.15 * Math.sin(t), 5.8 - 2.8 * Math.cos(t) + 3 * Math.sin(t)) < 0,
      'open channel around the island',
    );
  }
  patch.surface.morphTargetInfluences![0] = 1;
  const [sourceX, sourceZ] = fossLocal[0];
  assert.ok(
    sample(sourceX, sourceZ - 3) < 0 && sample(sourceX + 3, sourceZ) < 0,
    'the Foss starts in open Lake Azur',
  );
  for (let i = 1; i < fossLocal.length - 1; i++) {
    const [x, z] = fossLocal[i - 1],
      [u, v] = fossLocal[i];
    for (let t = 0; t < 1; t += 0.0625)
      assert.ok(sample(x + t * (u - x), z + t * (v - z)) < 0, 'dry gap downstream of ' + x + ',' + z);
  }
  for (const [x, z] of fossLocal.slice(0, -1)) {
    const ray = new Raycaster(new Vector3(x, 20, z), new Vector3(0, -1, 0));
    const bed = ray.intersectObject(patch.surface, false)[0].point.y;
    const water = ray.intersectObject(patch.water, false)[0].point.y;
    assert.ok(bed < water, 'continuous Foss at ' + x + ',' + z);
    assert.ok(water <= 0.001, 'the Foss must not climb uphill from Lake Azur');
  }
  for (const z of [32.4, 54.18, 68.4, 73]) {
    const through = new Raycaster(
      new Vector3(z < 40 ? 46.7 : 46, 0.12, z - 1.6),
      new Vector3(0, 0, 1),
      0,
      3.2,
    );
    assert.equal(
      through.intersectObject(patch.details, true).length,
      0,
      'water passage under crossing at ' + z,
    );
  }
  assert.ok(sample(43, 73) > 0 && sample(49, 73) > 0, 'both banks of the Foss crossing stay dry');
  assert.ok(region.height(701, 225) < 0, 'the lake bed replaces the coarse parent');
  assert.equal(region.water.geometry.index, region.surface.geometry.index);
  const index = region.surface.geometry.index!;
  const v = region.surface.geometry.getAttribute('position');
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2);
    const x = (v.getX(a) + v.getX(b) + v.getX(c)) / 3;
    const z = (v.getZ(a) + v.getZ(b) + v.getZ(c)) / 3;
    if (x > patch.cut.x && x < patch.cut.z && z > patch.cut.y && z < patch.cut.w)
      assert.fail('overlapping low-resolution land or water');
  }
});

test('campaign contours use the same shoreline and rivers as the relief', () => {
  const { data, width, height } = basinField().image;
  const sample = ([x, z]: readonly number[], channel: number) =>
    data![
      2 *
        (Math.floor(((z - basinBounds.north) * height) / basinBounds.depth) * width +
          Math.floor(((x - basinBounds.west) * width) / basinBounds.width)) +
        channel
    ];
  for (const { id, ring } of campaignLakes) {
    for (const p of ring) assert.ok(Math.abs(sample(p, 0) - 127.5) < 4, id + ' has a drifting shoreline');
  }
  for (const p of lakeOutline) {
    assert.ok(Math.abs(lakeDistance(...p)) < 1e-6);
    assert.ok(Math.abs(sample(p, 0) - 127.5) < 4, 'coarse and detailed banks agree');
  }
  for (const path of basinRivers)
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [a, b] = path[i];
      for (let j = 0; j <= 12; j++)
        assert.ok(sample([x + ((a - x) * j) / 12, z + ((b - z) * j) / 12], 1) < 7);
    }
});

test('western inlet has a wet, painted bed through both sides of the regional join', () => {
  const city = composeMap(
    geography,
    physicalSheets(data),
    storyLayers(buildSnapshot(data, 'start')),
  ).panels.find((p) => p.id === 'darujhistan')!;
  const grid = { columns: 321, rows: 193, heights: Array(321 * 193).fill(0.45) };
  const texture = new Texture();
  const region = buildOpenTerrain(701, 225, grid, texture, (left, top, step) => (i, j) => {
    const x = left + i * step,
      z = top + j * step;
    return Math.abs(z - (220.85 - ((x - 682.4) * 0.21) / 5.15)) - 0.52;
  });
  populateLandscape(region, [city], { grid, texture, roads: [] });
  const lake = region.lake!;
  // A narrow dry shoulder above both banks prevents the enclosing hills
  // from forming a dam across a tilted view of the inlet.
  for (const x of [683.5, 684, 684.5]) {
    const z = 220.85 - ((x - 682.4) * 0.21) / 5.15;
    for (const side of [-1, 1]) {
      const h = region.height(x, z + 0.7 * side);
      assert.ok(h > 0 && h < 0.18, 'bank step at ' + x + ', ' + z + ' height ' + h);
    }
  }
  for (const patch of [region, lake]) {
    const vertices = patch.water.geometry.getAttribute('position'),
      bed = patch.water.geometry.getAttribute('bed');
    let samples = 0;
    for (let i = 0; i < vertices.count; i++) {
      const x = patch === lake ? (vertices.getX(i) - daruWharf[0]) * daruScale + 708 : vertices.getX(i);
      const z = patch === lake ? (vertices.getZ(i) - daruWharf[1]) * daruScale + 232 : vertices.getZ(i);
      if (
        x < lake.cut.x - 2.25 ||
        x > 686 ||
        (patch !== lake && x > lake.cut.x) ||
        Math.abs(z - (220.85 - ((x - 682.4) * 0.21) / 5.15)) > 0.18
      )
        continue;
      samples++;
      assert.ok(bed.getY(i) < 0 && bed.getZ(i) > 0.85, 'dry or invisible inlet at ' + x + ',' + z);
    }
    assert.ok(samples > 2);
  }
});
