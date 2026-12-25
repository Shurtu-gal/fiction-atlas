import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MathUtils, OrthographicCamera, Texture, Vector4 } from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { frameFor } from '../engine/camera/frame.ts';
import { WaterInk } from '../engine/renderer/water-ink.ts';
import { chartScene } from '../engine/terrain/chart.ts';
import { apronWeight } from '../engine/terrain/relief-grid.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { estuary } from './fixtures/estuary/series.ts';

const profile = chartScene(estuary, { water: [], land: '#adbf90', sea: '#357785', highlights: [] });

test('imported river ink overlaps the regional water apron at city and open-ground scale', () => {
  assert.ok(profile.channelCoverage);
  for (const scale of [0.16, 1]) {
    const width = 120 * scale,
      depth = 90 * scale;
    const cut = new Vector4(0, 0, width, depth);
    for (const blend of [0.65, 0.82, 1]) {
      for (const z of [0.1 * depth, depth / 2]) {
        assert.equal(profile.channelCoverage([-1, z], cut, blend), 1);
        for (let step = 0; step <= 50; step++) {
          const x = (depth * 0.4 * step) / 50;
          const ink = profile.channelCoverage([x, z], cut, blend);
          assert.equal(profile.channelCoverage([x, z], cut, blend, Infinity, true), ink);
          const bed = MathUtils.smoothstep(apronWeight(x, z, width, depth) * blend, 0.04, 0.94);
          assert.ok(ink + bed * (1 - ink) > 0.94);
        }
      }
    }
    assert.equal(profile.channelCoverage([width / 2, depth / 2], cut, 1), 0);
  }
});

test('the imported chart passes the seam opacity to both ends of each river reach', () => {
  const network = compileWater([
    {
      id: 'river',
      kind: 'river',
      source: 'Fixture',
      release: 'permanent',
      importance: 'major',
      precision: 'schematic',
      geometry: {
        type: 'line',
        width: 1,
        points: [
          [-5, 0],
          [25, 0],
        ],
      },
    },
  ]);
  const ink = new WaterInk(network, () => 0, profile.channelCoverage);
  const camera = new OrthographicCamera(-20, 20, 15, -15, 1, 100);
  camera.position.set(10, 20, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(10, 0, 0);
  camera.updateMatrixWorld();
  const cut = new Vector4(0, -7.2, 19.2, 7.2);
  ink.update(camera, 600, 450, cut, 1);
  const bank = ink.object.children.find((item) => item instanceof LineSegments2 && !item.material.worldUnits);
  assert.ok(bank instanceof LineSegments2);
  assert.match(bank.material.vertexShader, /clamp\(projectedWidth, linewidth, 6\.0\)/);
  assert.equal(bank.material.alphaToCoverage, false);
  assert.equal(bank.material.defines.WATER_SOFT_EDGE, '');
  const parameters = bank.geometry.getAttribute('waterParameters');
  const starts = bank.geometry.getAttribute('instanceStart');
  const ends = bank.geometry.getAttribute('instanceEnd');
  let translucent = 0;
  for (let i = 0; i < bank.geometry.instanceCount; i++) {
    assert.equal(parameters.getZ(i), 1);
    if (parameters.getX(i) > 0 && parameters.getX(i) < 1) translucent++;
    if (i > 0 && ends.getX(i - 1) === starts.getX(i)) {
      assert.equal(parameters.getY(i - 1), parameters.getX(i));
    }
  }
  assert.ok(translucent > 0, 'the reach opacity interpolates at the sheet boundary');
  assert.equal(bank.material.depthTest, false);
  ink.update(camera, 600, 450, cut, 1, 1, false, () => 0.3);
  let grounded = 0;
  for (let i = 0; i < bank.geometry.instanceCount; i++) {
    const inside = starts.getX(i) > cut.x && starts.getX(i) < cut.z;
    assert.ok(Math.abs(starts.getY(i) - (inside ? 0.36 : 0.06)) < 1e-6);
    if (inside) grounded++;
  }
  assert.ok(grounded > 0, 'the chart pen follows the close ground as it fades');
  assert.equal(bank.material.depthTest, true, 'ordinary settlement roofs can hide distant ink');
  ink.update(camera, 600, 450, cut, 0.8, 1, false, () => 0.3);
  assert.equal(bank.material.depthTest, false, 'the chart still draws a full course during approach');
  ink.update(camera, 600, 450, cut, 1, 1, true);
  assert.equal(bank.material.depthTest, true, 'a foreground shelf can hide distant chart ink');
  ink.update(camera, 600, 450, cut, 0);
  assert.equal(bank.material.depthTest, false, 'returning to the chart restores the full course');
});

test('narrow brooks stay inked until both banks are resolved by the local grid', () => {
  assert.ok(profile.channelCoverage);
  assert.equal(profile.channelCoverage([60, 45], new Vector4(0, 0, 120, 90), 1, 0.135), 1);
  assert.equal(profile.channelCoverage([60, 45], new Vector4(0, 0, 120, 90), 1, 1.35, false, 360), 0);
  assert.equal(profile.channelCoverage([3, 2], new Vector4(0, 0, 6, 4.5), 1, 0.135), 0);
});

test('an ordinary settlement lowers the registered river bed quickly after a raised parent seam', () => {
  const { fromChart } = frameFor(estuary.bounds);
  const scene = chartScene(estuary, {
    water: [
      {
        id: 'brook',
        kind: 'river',
        source: 'Fixture',
        release: 'permanent',
        importance: 'major',
        precision: 'schematic',
        geometry: { type: 'line', width: 1.2, points: [fromChart([95, 103.5]), fromChart([116, 103.5])] },
      },
    ],
    land: '#adbf90',
    sea: '#357785',
    mountain: '#8b8d75',
    roof: '#875d44',
    highlights: [],
  });
  const geography = estuary.geography.find((place) => place.id === 'chalk-ford');
  const patch = scene.buildRegionalTerrain(
    { id: 'ford', name: 'Ford', geography, profile: 'city', terrain: [] },
    [100, 100],
    0.1,
    { columns: 2, rows: 2, heights: [0.15, 0.15, 0.15, 0.15] },
    new Texture(),
    false,
  );
  assert.ok(patch.details.getObjectByName('Illustrated settlement'));
  const bed = patch.water.geometry.getAttribute('bed');
  const at = (x: number, z: number) => Math.round(z * 2.4) * 289 + Math.round(x * 2.4);
  for (const edge of [0, 120]) {
    const inward = edge === 0 ? 1 : -1;
    assert.equal(bed.getY(at(edge, 35)), 1.5, 'terrain still meets the parent height');
    assert.ok(bed.getY(at(edge + 6 * inward, 35)) < 0, 'the bed submerges within the apron');
    assert.ok(bed.getY(at(edge + 6 * inward, 27)) > 0, 'the adjacent bank stays dry');
    assert.equal(bed.getW(at(edge + 6 * inward, 35)), 0, 'no foam crosses the incoming course');
    assert.equal(bed.getW(at(edge + 22 * inward, 35)), 1);
  }
});

test('a local river widens from the chart stroke and leaves dry islands intact', async () => {
  const { siteChannelBank, siteChannels } = await import('../engine/terrain/site-relief.ts');
  const network = compileWater([
    {
      id: 'headwater',
      kind: 'river',
      source: 'Fixture',
      release: 'permanent',
      importance: 'major',
      precision: 'schematic',
      geometry: {
        type: 'line',
        points: [
          [5, 10],
          [25, 10],
        ],
        width: 1.2,
      },
    },
  ]);
  const trace = siteChannels(network, [6, 6], 0.1, (x, z) => (x === 10 ? 1 : Math.abs(z - 40) - 6), 120, 90);
  assert.ok(trace);
  assert.equal(trace(0, 40), 1);
  assert.equal(trace(0, 42), 0);
  assert.equal(trace(10, 40), 0);
  assert.ok(trace(12, 44) > 0.9);
  assert.ok(trace(16, 44) > 0 && trace(16, 44) < trace(12, 44));
  assert.equal(trace(30, 40), 0);
  assert.equal(
    siteChannels(network, [40, 6], 0.1, () => -1, 120, 90),
    undefined,
  );
  for (let i = 0; i <= 23; i++) if (i !== 10) assert(trace(i, 40) + apronWeight(i, 40, 120, 90) > 0.93);

  const chartBank = (x: number, z: number) => -network.shoreDistance(6 + x * 0.1, 6 + z * 0.1) / 0.1;
  const shaped = siteChannelBank(network, [6, 6], 0.1, chartBank, (_x, z) => Math.abs(z - 37) - 1, 120, 90);
  assert.ok(shaped(0, 40) < 0, 'the course stays wet');
  assert.ok(shaped(0, 43) > 0, 'the shoulder narrows at the seam');
  assert.ok(shaped(0, 37) < 0, 'intersecting basin water stays wet');
  assert.equal(shaped(22, 43), chartBank(22, 43), 'the full bed returns inside the site');
});

test('inked water fades into relief without drawing a shoreline across the channel', async () => {
  const { drawWater } = await import('../engine/renderer/water-surface.ts');
  const { PlaneGeometry, BufferAttribute } = await import('three');
  const base = new PlaneGeometry(1, 1);
  base.morphAttributes.position = [base.getAttribute('position').clone()];
  base.setAttribute('terrainPigment', new BufferAttribute(new Float32Array(16).fill(1), 4));
  const water = drawWater(base, { value: 1 }, { channelInk: new Float32Array([0, 0.25, 0.5, 1]) });
  const bed = water.geometry.getAttribute('bed');
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => bed.getW(i)),
    [1, 0.75, 0.5, 0],
  );
  const lake = drawWater(base, { value: 1 }, { sheltered: true });
  assert.equal(lake.geometry.getAttribute('bed').itemSize, 3);
  for (const mesh of [water, lake]) {
    mesh.material.dispose();
    mesh.geometry.dispose();
  }
  base.dispose();
});

test('a tilted brook samples the bank between coarse controls and disappears into a filled lake', () => {
  const network = compileWater([
    {
      id: 'stream',
      kind: 'river',
      source: 'Fixture',
      release: 'permanent',
      importance: 'major',
      precision: 'schematic',
      geometry: {
        type: 'line',
        width: 0.25,
        points: [
          [0, 0],
          [1.8, 0],
        ],
      },
    },
    {
      id: 'pool',
      kind: 'lake',
      source: 'Fixture',
      release: 'permanent',
      importance: 'major',
      precision: 'schematic',
      geometry: {
        type: 'polygon',
        rings: [
          [
            [1, -1],
            [3, -1],
            [3, 1],
            [1, 1],
          ],
        ],
      },
    },
  ]);
  const ink = new WaterInk(
    network,
    () => 0,
    () => 1,
  );
  const camera = new OrthographicCamera(-3, 3, 2, -2, 1, 100);
  camera.position.set(0, 20, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const cut = new Vector4(-1, -1, 2, 1);
  const slope = (x: number) => 0.38 * Math.sin((x * Math.PI) / 0.9) ** 2;
  ink.update(camera, 900, 600, cut, 1, 1, true, slope);
  const river = ink.object.children.find((o) => o instanceof LineSegments2 && !o.material.worldUnits);
  const lake = ink.object.children.find((o) => !(o instanceof LineSegments2));
  assert.ok(river instanceof LineSegments2 && lake && river.renderOrder < lake.renderOrder);
  const starts = river.geometry.getAttribute('instanceStart'),
    ends = river.geometry.getAttribute('instanceEnd');
  for (let i = 0; i < river.geometry.instanceCount; i++) {
    const x = (starts.getX(i) + ends.getX(i)) * 0.5;
    assert.ok((starts.getY(i) + ends.getY(i)) * 0.5 > slope(x), 'no reach disappears beneath a crest');
    if (i) assert.equal(starts.getY(i), ends.getY(i - 1));
  }
  ink.update(camera, 900, 600, cut, 0);
  assert.equal(river.geometry.instanceCount, 2, 'overview uses the original compact course');
});
