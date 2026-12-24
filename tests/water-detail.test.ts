import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chooseWaterStyle, measureWater, simplifyWaterLine } from '../engine/terrain/water-detail.ts';

const river = { kind: 'channel', importance: 'major', projectedArea: 0, width: 2, visibleLength: 60 } as const;

test('water styling follows apparent CSS dimensions with stable entry and exit', () => {
  let previous: ReturnType<typeof chooseWaterStyle> | undefined;
  const styles = [2, 4.2, 3.8, 4.1, 3.2, 2.8].map(width => {
    previous = chooseWaterStyle({ ...river, width }, previous);
    return previous.mode;
  });
  assert.deepEqual(styles, ['line', 'banks', 'banks', 'banks', 'banks', 'line']);
  const basin = { ...river, kind: 'basin', projectedArea: Math.PI, width: 2 } as const;
  assert.equal(chooseWaterStyle({ ...basin, importance: 'landmark' }).mode, 'symbol');
  assert.equal(chooseWaterStyle({ ...basin, importance: 'ordinary' }).mode, 'hidden');
  const ordinary = (diameter: number) => ({ ...basin, importance: 'ordinary' as const,
    projectedArea: Math.PI * (diameter / 2) ** 2 });
  assert.equal(chooseWaterStyle(ordinary(8)).mode,'hidden');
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
  const reach = [[-10, 5], [50, 5], [150, 5]] as const;
  const sample = measureWater(reach, ([x, z]) => [x, z / 2], { width: 100, height: 50 }, { channelWidth: 6 });
  assert.deepEqual(sample, { projectedArea: 0, width: 3, visibleLength: 100, visible: true });
  const basin = [[-4, 2], [6, 2], [6, 12], [-4, 12]] as const;
  const area = measureWater(basin, point => point, { width: 100, height: 50 }, { closed: true });
  assert.equal(area.projectedArea, 100);
  assert.equal(area.visible, true);
});

test('outline error is bounded independently of visibility and preserves junctions', () => {
  const points = [[0, 0], [1, .1], [2, 0], [3, -.1], [4, 0]] as const;
  assert.deepEqual(simplifyWaterLine(points, [2]), [0, 2, 4]);
  assert.deepEqual(simplifyWaterLine(points, [], .05), [0, 1, 3, 4]);
});

test('the chart renderer gives the same CSS water styles at both pixel densities', async () => {
  const { OrthographicCamera, Vector4 } = await import('three');
  const { WaterInk } = await import('../engine/renderer/water-ink.ts');
  const { compileWater } = await import('../engine/terrain/water.ts');
  const geometry = { type: 'polygon', rings: [[[0, 0], [2, 0], [2, 2], [0, 2]]] } as const;
  const feature = { kind: 'lake', geometry, source: 'fixture', release: 'permanent', precision: 'registered' } as const;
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
  const feature = { kind: 'river', source: 'fixture', release: 'permanent', precision: 'registered', importance: 'major' } as const;
  const ink = new WaterInk(compileWater([
    { ...feature, id: 'narrow', geometry: { type: 'line', width: .4, points: [[-7, -1], [7, -1]] } },
    { ...feature, id: 'wide', geometry: { type: 'line', width: 1, points: [[-7, 1], [7, 1]] } },
  ]), () => 0);
  const camera = new OrthographicCamera(-10, 10, 10, -10, 1, 100);
  camera.position.set(0, 20, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const banks = ink.object.children.find(object => object instanceof LineSegments2 && object.material.worldUnits) as InstanceType<typeof LineSegments2>;
  assert.ok(banks);
  const cut = new Vector4(-4, -5, 6, 5);
  const inspect = (blend: number) => {
    ink.update(camera, 300, 300, cut, blend);
    const parameters = banks.geometry.getAttribute('waterParameters');
    const start = banks.geometry.getAttribute('instanceStart');
    return Array.from({ length: banks.geometry.instanceCount }, (_, index) => ({
      width: parameters.getZ(index), alpha: parameters.getX(index), x: start.getX(index),
    }));
  };
  const paused = inspect(.66);
  const centre = paused.find(reach => reach.x >= -.1 && reach.x <= 1);
  assert.ok(centre && centre.alpha > 0 && centre.alpha < 1);
  assert.deepEqual(inspect(.66), paused);
  assert.deepEqual([...new Set(paused.map(reach => reach.width.toFixed(1)))], ['0.4', '1.0']);
  assert.ok(paused.some(reach => reach.x > -4 && reach.x < -2 && reach.alpha > centre.alpha));
  const settled = inspect(1);
  assert.ok(settled.every(reach => reach.x < -1.6 || reach.x >= 3.6 - 1));
  assert.ok(settled.some(reach => reach.x > -4 && reach.x < -2 && reach.alpha > 0 && reach.alpha < 1));
});

test('a lake intersecting the near clipping plane draws a full outline on first encounter', async () => {
  const { Mesh, OrthographicCamera, Vector4 } = await import('three');
  const { WaterInk } = await import('../engine/renderer/water-ink.ts');
  const { compileWater } = await import('../engine/terrain/water.ts');
  const network = compileWater([{
    id: 'near-shore', kind: 'lake', importance: 'ordinary', source: 'fixture', release: 'permanent', precision: 'registered',
    geometry: { type: 'polygon', rings: [[[0, 0], [9, 0], [9, 2], [0, 2]]] },
  }]);
  const ink = new WaterInk(network, x => x);
  const camera = new OrthographicCamera(-10, 10, 10, -10, 2, 100);
  camera.position.set(0, 10, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  ink.update(camera, 300, 300, new Vector4(), 0);
  const fill = ink.object.children.find(item => item instanceof Mesh);
  assert.ok(fill?.visible);
  assert.equal(fill.geometry.getAttribute('position').count, 4);
});

test('imported basin ink underlays the close water and respects intervening terrain in both town modes', async () => {
  const { Mesh, OrthographicCamera, ShaderMaterial, Vector4 } = await import('three');
  const { WaterInk } = await import('../engine/renderer/water-ink.ts');
  const { compileWater } = await import('../engine/terrain/water.ts');
  const network = compileWater([{
    id: 'lake', kind: 'lake', importance: 'landmark', source: 'fixture', release: 'permanent', precision: 'registered',
    geometry: { type: 'polygon', rings: [[[-8, -8], [8, -8], [8, 8], [-8, 8]]] },
  }]);
  const camera = new OrthographicCamera(-15, 15, 15, -15, 1, 100);
  camera.position.set(0, 20, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const cut = new Vector4(-5, -5, 5, 5);
  const ink = new WaterInk(network, () => .2, () => 1);
  const fill = ink.object.children.find(item => item instanceof Mesh);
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
  const ink = new WaterInk(compileWater([{
    id: 'tiered-lake', kind: 'lake', importance: 'landmark', source: 'fixture', release: 'permanent', precision: 'registered',
    geometry: { type: 'polygon', rings: [[[0, 0], [1, -.15], [2, 0], [3, 0], [3, 2], [0, 2]]] },
  }]), () => 0);
  const camera = new OrthographicCamera(-10, 10, 10, -10, 1, 100);
  camera.position.set(0, 20, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const basin = ink.object.children.find(object => object instanceof Mesh && object.name === '') as InstanceType<typeof Mesh>;
  camera.zoom = .25;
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
