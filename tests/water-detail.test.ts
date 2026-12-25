import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BufferAttribute, PlaneGeometry } from 'three';
import {
  chooseWaterStyle,
  measureWater,
  simplifyWaterLine,
  waterSurfaceField,
} from '../engine/terrain/water-detail.ts';
import { drawWater } from '../engine/renderer/water-surface.ts';
import { compileWater, shoreBand } from '../engine/terrain/water.ts';

test('a bounded long channel preserves both banks, bends and end caps', () => {
  const points = Array.from({ length: 124 }, (_, i) => [i * 0.69 - 13, 6 * Math.sin(i / 8)] as const);
  const water = compileWater([
    {
      id: 'rill',
      kind: 'river',
      source: 'fixture',
      release: 'permanent',
      precision: 'registered',
      importance: 'ordinary',
      geometry: { type: 'line', points, width: 0.74 },
    },
  ]);
  for (const band of [0.25, 3.8, 11]) {
    const distance = shoreBand(water, band);
    for (let x = -16; x < 77; x += 0.57)
      for (let z = -15; z <= 15; z += 0.87) {
        const expected = Math.max(-band, Math.min(band, water.shoreDistance(x, z)));
        assert.ok(Math.abs(distance(x, z) - expected) < 1e-9);
      }
  }
});

const river = {
  kind: 'channel',
  importance: 'major',
  projectedArea: 0,
  width: 2,
  visibleLength: 60,
} as const;

test('water styling follows apparent CSS dimensions with stable entry and exit', () => {
  let previous: ReturnType<typeof chooseWaterStyle> | undefined;
  const styles = [2, 4.2, 3.8, 4.1, 3.2, 2.8].map((width) => {
    previous = chooseWaterStyle({ ...river, width }, previous);
    return previous.mode;
  });
  assert.deepEqual(styles, ['line', 'banks', 'banks', 'banks', 'banks', 'line']);
  const basin = { ...river, kind: 'basin', projectedArea: Math.PI, width: 2 } as const;
  assert.equal(chooseWaterStyle({ ...basin, importance: 'landmark' }).mode, 'symbol');
  assert.equal(chooseWaterStyle({ ...basin, importance: 'ordinary' }).mode, 'hidden');
  const ordinary = (diameter: number) => ({
    ...basin,
    importance: 'ordinary' as const,
    projectedArea: Math.PI * (diameter / 2) ** 2,
  });
  assert.equal(chooseWaterStyle(ordinary(8)).mode, 'hidden');
  const filled = chooseWaterStyle(ordinary(13));
  assert.equal(filled.mode, 'fill');
  assert.equal(chooseWaterStyle(ordinary(10), filled).mode, 'fill');
  assert.equal(chooseWaterStyle(ordinary(9), filled).mode, 'hidden');
  assert.equal(chooseWaterStyle({ ...river, importance: 'ordinary', attached: false }).mode, 'hidden');
  const tributary = { ...river, importance: 'ordinary', attached: true } as const;
  assert.equal(chooseWaterStyle({ ...tributary, visibleLength: 23 }).mode, 'hidden');
  const connected = chooseWaterStyle({ ...tributary, visibleLength: 25 });
  assert.equal(connected.mode, 'line');
  assert.equal(chooseWaterStyle({ ...tributary, visibleLength: 19 }, connected).mode, 'line');
  assert.equal(chooseWaterStyle({ ...tributary, visibleLength: 17 }, connected).mode, 'hidden');
  assert.equal(chooseWaterStyle({ ...tributary, projectedArea: 20, visibleLength: 90 }).mode, 'line');
  assert.equal(chooseWaterStyle({ ...river, eligible: false }, connected).mode, 'hidden');
});

test('measurements project across the local stream normal and clip visible length', () => {
  const reach = [
    [-10, 5],
    [50, 5],
    [150, 5],
  ] as const;
  const sample = measureWater(reach, ([x, z]) => [x, z / 2], { width: 100, height: 50 }, { channelWidth: 6 });
  assert.deepEqual(sample, { projectedArea: 0, width: 3, visibleLength: 100, visible: true });
  const basin = [
    [-4, 2],
    [6, 2],
    [6, 12],
    [-4, 12],
  ] as const;
  const area = measureWater(basin, (point) => point, { width: 100, height: 50 }, { closed: true });
  assert.equal(area.projectedArea, 100);
  assert.equal(area.visible, true);
});

test('outline error is bounded independently of visibility and preserves junctions', () => {
  const points = [
    [0, 0],
    [1, 0.1],
    [2, 0],
    [3, -0.1],
    [4, 0],
  ] as const;
  assert.deepEqual(simplifyWaterLine(points, [2]), [0, 2, 4]);
  assert.deepEqual(simplifyWaterLine(points, [], 0.05), [0, 1, 3, 4]);
});

test('the chart renderer gives the same CSS water styles at both pixel densities', async () => {
  const { OrthographicCamera, Vector4 } = await import('three');
  const { WaterInk } = await import('../engine/renderer/water-ink.ts');
  const { compileWater } = await import('../engine/terrain/water.ts');
  const geometry = {
    type: 'polygon',
    rings: [
      [
        [0, 0],
        [2, 0],
        [2, 2],
        [0, 2],
      ],
    ],
  } as const;
  const feature = {
    kind: 'lake',
    geometry,
    source: 'fixture',
    release: 'permanent',
    precision: 'registered',
  } as const;
  const network = compileWater([
    { ...feature, id: 'pond', importance: 'ordinary' },
    { ...feature, id: 'landmark', importance: 'landmark', anchor: [1, 1] },
  ]);
  const renderer = new WaterInk(network, () => 0);
  const camera = new OrthographicCamera(-50, 50, 50, -50, 1, 500);
  camera.position.set(0, 70, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  for (const density of [1, 2]) {
    renderer.update(camera, 100, 100, new Vector4(), 0, density);
    assert.equal(renderer.visibleMode('landmark'), 'symbol');
    assert.equal(renderer.visibleMode('pond'), 'hidden');
  }
  camera.zoom = 7;
  camera.updateProjectionMatrix();
  renderer.update(camera, 100, 100, new Vector4(), 0, 1);
  assert.equal(renderer.visibleMode('landmark'), 'fill');
  assert.equal(renderer.visibleMode('pond'), 'fill');
});

test('paused chart-to-sheet handoff feathers the seam and keeps distinct bank widths', async () => {
  const { OrthographicCamera, Vector4 } = await import('three');
  const { LineSegments2 } = await import('three/addons/lines/LineSegments2.js');
  const { WaterInk } = await import('../engine/renderer/water-ink.ts');
  const { compileWater } = await import('../engine/terrain/water.ts');
  const feature = {
    kind: 'river',
    source: 'fixture',
    release: 'permanent',
    precision: 'registered',
    importance: 'major',
  } as const;
  const ink = new WaterInk(
    compileWater([
      {
        ...feature,
        id: 'narrow',
        geometry: {
          type: 'line',
          width: 0.4,
          points: [
            [-7, -1],
            [7, -1],
          ],
        },
      },
      {
        ...feature,
        id: 'wide',
        geometry: {
          type: 'line',
          width: 1,
          points: [
            [-7, 1],
            [7, 1],
          ],
        },
      },
    ]),
    () => 0,
  );
  const camera = new OrthographicCamera(-10, 10, 10, -10, 1, 100);
  camera.position.set(0, 20, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const banks = ink.object.children.find(
    (object) => object instanceof LineSegments2 && object.material.worldUnits,
  ) as InstanceType<typeof LineSegments2>;
  assert.ok(banks);
  const cut = new Vector4(-4, -5, 6, 5);
  const inspect = (blend: number) => {
    ink.update(camera, 300, 300, cut, blend);
    const parameters = banks.geometry.getAttribute('waterParameters');
    const start = banks.geometry.getAttribute('instanceStart');
    return Array.from({ length: banks.geometry.instanceCount }, (_, index) => ({
      width: parameters.getZ(index),
      alpha: parameters.getX(index),
      x: start.getX(index),
    }));
  };
  const paused = inspect(0.66);
  const centre = paused.find((reach) => reach.x >= -0.1 && reach.x <= 1);
  assert.ok(centre && centre.alpha > 0 && centre.alpha < 1);
  assert.deepEqual(inspect(0.66), paused);
  assert.deepEqual([...new Set(paused.map((reach) => reach.width.toFixed(1)))], ['0.4', '1.0']);
  assert.ok(paused.some((reach) => reach.x > -4 && reach.x < -2 && reach.alpha > centre.alpha));
  const settled = inspect(1);
  assert.ok(settled.every((reach) => reach.x < -1.6 || reach.x >= 3.6 - 1));
  assert.ok(settled.some((reach) => reach.x > -4 && reach.x < -2 && reach.alpha > 0 && reach.alpha < 1));
});

test('a lake intersecting the near clipping plane draws a full outline on first encounter', async () => {
  const { Mesh, OrthographicCamera, Vector4 } = await import('three');
  const { WaterInk } = await import('../engine/renderer/water-ink.ts');
  const { compileWater } = await import('../engine/terrain/water.ts');
  const network = compileWater([
    {
      id: 'near-shore',
      kind: 'lake',
      importance: 'ordinary',
      source: 'fixture',
      release: 'permanent',
      precision: 'registered',
      geometry: {
        type: 'polygon',
        rings: [
          [
            [0, 0],
            [9, 0],
            [9, 2],
            [0, 2],
          ],
        ],
      },
    },
  ]);
  const ink = new WaterInk(network, (x) => x);
  const camera = new OrthographicCamera(-10, 10, 10, -10, 2, 100);
  camera.position.set(0, 10, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  ink.update(camera, 300, 300, new Vector4(), 0);
  const fill = ink.object.children.find((item) => item instanceof Mesh);
  assert.ok(fill?.visible);
  assert.equal(fill.geometry.getAttribute('position').count, 4);
});

test('imported basin ink underlays the close water and respects intervening terrain in both town modes', async () => {
  const { Mesh, OrthographicCamera, ShaderMaterial, Vector4 } = await import('three');
  const { WaterInk } = await import('../engine/renderer/water-ink.ts');
  const { compileWater } = await import('../engine/terrain/water.ts');
  const network = compileWater([
    {
      id: 'lake',
      kind: 'lake',
      importance: 'landmark',
      source: 'fixture',
      release: 'permanent',
      precision: 'registered',
      geometry: {
        type: 'polygon',
        rings: [
          [
            [-8, -8],
            [8, -8],
            [8, 8],
            [-8, 8],
          ],
        ],
      },
    },
  ]);
  const camera = new OrthographicCamera(-15, 15, 15, -15, 1, 100);
  camera.position.set(0, 20, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const cut = new Vector4(-5, -5, 5, 5);
  const ink = new WaterInk(
    network,
    () => 0.2,
    () => 1,
  );
  const fill = ink.object.children.find((item) => item instanceof Mesh);
  assert.ok(fill instanceof Mesh && fill.material instanceof ShaderMaterial);
  assert.equal(fill.material.defines.BASIN_UNDERLAY, '');
  assert.match(fill.material.fragmentShader, /#ifdef BASIN_UNDERLAY\s+float alpha = 1\.0;/);
  assert.ok(fill.renderOrder < 1, 'the regional water surface draws over the fill');
  assert.equal(fill.material.depthWrite, false);
  for (const localBank of [false, true]) {
    ink.update(camera, 300, 300, cut, 1, 1, localBank, () => 0);
    assert.ok(fill.visible);
    assert.equal(fill.material.depthTest, true, 'roofs and raised ground can hide the fill');
    assert.equal(fill.material.uniforms.basinSurfaceBlend.value, 1);
  }
  ink.update(camera, 300, 300, cut, 0);
  assert.equal(fill.material.depthTest, false);
  assert.equal(fill.material.uniforms.basinSurfaceBlend.value, 0);
});

test('water teardown releases cached outlines that the scene no longer owns', async () => {
  const { Mesh, OrthographicCamera, Vector4 } = await import('three');
  const { WaterInk } = await import('../engine/renderer/water-ink.ts');
  const { compileWater } = await import('../engine/terrain/water.ts');
  const ink = new WaterInk(
    compileWater([
      {
        id: 'tiered-lake',
        kind: 'lake',
        importance: 'landmark',
        source: 'fixture',
        release: 'permanent',
        precision: 'registered',
        geometry: {
          type: 'polygon',
          rings: [
            [
              [0, 0],
              [1, -0.15],
              [2, 0],
              [3, 0],
              [3, 2],
              [0, 2],
            ],
          ],
        },
      },
    ]),
    () => 0,
  );
  const camera = new OrthographicCamera(-10, 10, 10, -10, 1, 100);
  camera.position.set(0, 20, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const basin = ink.object.children.find(
    (object) => object instanceof Mesh && object.name === '',
  ) as InstanceType<typeof Mesh>;
  camera.zoom = 0.25;
  camera.updateProjectionMatrix();
  ink.update(camera, 300, 300, new Vector4(), 0);
  const coarse = basin.geometry;
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  ink.update(camera, 300, 300, new Vector4(), 0);
  assert.notEqual(basin.geometry, coarse);
  let released = 0;
  let currentReleased = 0;
  coarse.addEventListener('dispose', () => released++);
  basin.geometry.addEventListener('dispose', () => currentReleased++);
  ink.dispose();
  assert.equal(released, 1);
  assert.equal(currentReleased, 0);
});

test('confluence current interpolates across reversed courses and weakens where branches turn', () => {
  const feature = {
    kind: 'river',
    importance: 'major',
    source: 'fixture',
    release: 'permanent',
    precision: 'registered',
  } as const;
  const field = waterSurfaceField(
    compileWater([
      {
        ...feature,
        id: 'west',
        geometry: {
          type: 'line',
          points: [
            [-5, 0],
            [0, 0],
          ],
          width: 1,
        },
      },
      {
        ...feature,
        id: 'east',
        geometry: {
          type: 'line',
          points: [
            [5, 0],
            [0, 0],
          ],
          width: 1,
        },
      },
      {
        ...feature,
        id: 'tributary',
        geometry: {
          type: 'line',
          points: [
            [0, 0],
            [2, 2],
          ],
          width: 0.6,
        },
      },
    ]),
  );
  assert.equal(field(-1, 0).currentX, 1);
  assert.equal(field(1, 0).currentX, 1);
  assert.equal(field(1, 1).currentZ, 1);
  assert.ok(field(0, 0).currentX > 0.6 && field(0, 0).currentZ > 0.3);
  assert.deepEqual(field(1, -0.8), { currentX: 0, currentZ: 0, shelter: 0 });
  assert.ok(Math.abs(field(-0.001, 0).currentZ - field(0.001, 0).currentZ) < 0.001);
});

test('the basin field stills the lake interior while leaving islands, sea and river mouths separate', () => {
  const feature = {
    importance: 'major',
    source: 'fixture',
    release: 'permanent',
    precision: 'registered',
  } as const;
  const field = waterSurfaceField(
    compileWater([
      {
        ...feature,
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
              [3, 3],
              [3, 5],
              [5, 5],
              [5, 3],
            ],
          ],
        },
      },
      {
        ...feature,
        id: 'river',
        kind: 'river',
        geometry: {
          type: 'line',
          width: 1,
          points: [
            [-5, 1],
            [1, 1],
          ],
        },
      },
    ]),
  );
  assert.deepEqual(field(6, 6), { currentX: 0, currentZ: 0, shelter: 1 });
  assert.deepEqual(field(1, 1), field(6, 6));
  assert.deepEqual(field(4, 4), { currentX: 0, currentZ: 0, shelter: 0 });
  assert.deepEqual(field(8.2, 4), field(4, 4));
  assert.deepEqual(field(-0.1, 1), { currentX: 1, currentZ: 0, shelter: 0 });
  assert.ok(field(0.1, 1).currentX > 0 && field(0.1, 1).currentX < 1);
});

test('the water mesh retains the shared bed, coverage and open joins during a partial morph', () => {
  const surface = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const chart = surface.getAttribute('position');
  const local = chart.clone();
  const pigment = new BufferAttribute(
    new Float32Array([0, 0, 0, 0.4, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]),
    4,
  );
  surface.setAttribute('terrainPigment', pigment);
  surface.morphAttributes.position = [local];
  chart.setY(0, 0.5);
  local.setY(0, -1);
  chart.setY(1, 0.9);
  local.setY(1, 1);
  const blend = { value: 0.62 };
  const water = drawWater(surface, blend, {
    origin: [48, 32],
    scale: 0.25,
    channelInk: new Float32Array([1, 0, 0, 0.3]),
  });
  const bed = water.geometry.getAttribute('bed');
  assert.equal(water.geometry.index, surface.index);
  assert.equal(water.geometry.getAttribute('terrainPigment'), pigment);
  assert.equal(water.material.uniforms.detailBlend, blend);
  assert.deepEqual(water.material.uniforms.chartOrigin.value.toArray(), [48, 32]);
  assert.equal(water.material.uniforms.chartScale.value, 0.25);
  assert.deepEqual([bed.getX(0), bed.getY(0), bed.getZ(0).toFixed(2), bed.getW(0)], [0.5, -1, '0.40', 0]);
  assert.ok(bed.getX(1) > 0 && bed.getY(1) > 0);
  assert.equal(bed.getW(1), 1);
});
