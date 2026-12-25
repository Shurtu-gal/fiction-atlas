import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { frameFor } from '../engine/camera/frame.ts';
import type { MapPanel, Point } from '../engine/series/atlas-types.ts';
import { paintChartPaper } from '../engine/terrain/chart-art.ts';
import { chartScene, type ChartRecipe } from '../engine/terrain/chart.ts';
import { estuary } from './fixtures/estuary/series.ts';

const chartBounds: Point[] = [
  [500, 0],
  [1000, 0],
  [1000, 600],
  [500, 600],
];
const palette = { land: '#a4ad81', sea: '#365967', mountain: '#797565', roof: '#674a36' };
const recipe: ChartRecipe = {
  ...palette,
  highlights: [],
  water: [
    {
      id: 'shore',
      kind: 'coast',
      geometry: { type: 'polygon', rings: [chartBounds.map(frameFor(estuary.bounds).fromChart)] },
      release: 'permanent',
      precision: 'schematic',
      source: 'Fixture',
      importance: 'major',
    },
  ],
};
const texture = new THREE.Texture();
const grid = { columns: 3, rows: 2, heights: [-1.5, 0, 1, -1.5, 0, 1] };
const town: MapPanel = { id: 'quayside', name: 'Quayside', terrain: [], schematicTown: true };

test('an unmarked narrow stream has a continuous wet bed between the coarse chart columns', () => {
  const stream: Point[] = [
    [540 + 1 / 3, 252],
    [540 + 1 / 3, 348],
  ];
  const profile = chartScene(estuary, {
    ...recipe,
    water: [
      ...recipe.water,
      {
        id: 'brook',
        kind: 'river',
        geometry: { type: 'line', points: stream.map(frameFor(estuary.bounds).fromChart), width: 0.54 },
        release: 'permanent',
        precision: 'schematic',
        source: 'Fixture',
        importance: 'ordinary',
      },
    ],
  });
  const patch = profile.buildOpenTerrain(540, 300, grid, texture, () => () => 0);
  const { geometry } = patch.surface;
  const p = geometry.morphAttributes.position![0];
  const { widthSegments: nx, heightSegments: nz } = geometry.parameters;
  for (let row = 30; row < nz - 30; row++) {
    const at = row * (nx + 1) + nx / 2;
    assert.ok(p.getY(at + 1) < 0 || p.getY(at) < 0, 'no dry crossbars');
    assert.ok(p.getY(at - 2) > 0 && p.getY(at + 3) > 0, 'both banks stay dry');
  }
});

function settlementTransforms(patch: ReturnType<ReturnType<typeof chartScene>['buildRegionalTerrain']>) {
  const boxes: THREE.Box3[] = [];
  patch.details.traverse((obj) => {
    if (!(obj instanceof THREE.InstancedMesh)) return;
    const matrix = new THREE.Matrix4();
    obj.geometry.computeBoundingBox();
    for (let i = 0; i < obj.count; i++) {
      obj.getMatrixAt(i, matrix);
      boxes.push(obj.geometry.boundingBox!.clone().applyMatrix4(matrix));
    }
  });
  return boxes;
}

test('a mountain river cuts shoulders into the valley while leaving its high divide intact', () => {
  const stream: Point[] = [
    [512, 300],
    [605, 300],
  ];
  const profile = chartScene(estuary, {
    ...recipe,
    relief: () => 8,
    water: [
      ...recipe.water,
      {
        id: 'river',
        kind: 'river',
        geometry: { type: 'line', points: stream.map(frameFor(estuary.bounds).fromChart), width: 1.35 },
        release: 'permanent',
        precision: 'schematic',
        source: 'Fixture',
        importance: 'major',
      },
    ],
  });
  const patch = profile.buildOpenTerrain(560, 300, grid, texture, () => () => 0);
  assert.ok(patch.height(60, 45) < 0);
  for (const d of [3, 6, 9, 12, 15]) {
    for (const side of [-1, 1]) {
      const shoulder = patch.height(60, 45 + d * side);
      assert.ok(shoulder > 0 && shoulder < d * 0.57, 'bank rises abruptly at ' + d);
    }
  }
  assert.ok(patch.height(60, 69) > 8.5);
});

test('roof pigment enables deterministic dry-land city batches only', () => {
  const scene = chartScene(estuary, recipe);
  const build = (panel: MapPanel) => scene.buildRegionalTerrain(panel, [440, 255], 1, grid, texture, false);
  const patch = build(town);
  const boxes = settlementTransforms(patch);
  assert.ok(boxes.length >= 12);
  assert.deepEqual(boxes, settlementTransforms(build(town)));
  assert.ok(
    boxes.every((box) => box.min.x > 60),
    'every transformed build lies east of the shore',
  );
  const ground = patch.details.getObjectByName('Ground paths');
  assert.ok(ground instanceof THREE.Mesh);
  const positions = ground.geometry.getAttribute('position');
  assert.ok(positions.count > 100, 'the coastal patch includes the track and planted ground');
  for (let i = 0; i < positions.count; i++)
    assert.ok(positions.getX(i) > 60, 'ground paint stays east of the shore');
  const trees = patch.details.getObjectByName('Rooted trees');
  assert.ok(
    trees && trees.children.some((obj) => obj instanceof THREE.InstancedMesh && obj.count > 0),
    'the village includes planted tree groups',
  );
  assert.equal(settlementTransforms(build({ ...town, schematicTown: false })).length, 0);
  const plain = chartScene(estuary, { ...recipe, mountain: undefined, roof: undefined });
  const plainTown = plain.buildRegionalTerrain(town, [440, 255], 1, grid, texture, false);
  assert.equal(settlementTransforms(plainTown).length, 0);
  assert.equal(plainTown.surface.material.map, null);
});

test('a detailed apron shares its source color and geometry at the chart edge', () => {
  const patch = chartScene(estuary, { ...recipe, relief: () => 4 }).buildOpenTerrain(
    600,
    300,
    grid,
    texture,
    () => () => 0,
  );
  const { geometry, material } = patch.surface;
  const uv = geometry.getAttribute('uv');
  const coverage = geometry.getAttribute('terrainPigment');
  const base = geometry.getAttribute('position');
  const target = geometry.morphAttributes.position?.[0];
  assert.ok(target);
  assert.equal(material.map, texture);
  assert.ok(Math.abs(uv.getX(0) - 0.54) < 1e-7 && Math.abs(uv.getY(0) - 0.575) < 1e-7);
  assert.equal(coverage.getW(0), 0);
  assert.equal(target.getY(0), base.getY(0));
  const center = 68 * 181 + 90;
  assert.equal(coverage.getW(center), 1);
  assert.ok(target.getY(center) > base.getY(center));
  const normals = geometry.getAttribute('normal'),
    detail = geometry.morphAttributes.normal?.[0];
  assert.ok(detail);
  for (let i = 0; i < coverage.count; i++)
    if (coverage.getW(i) === 0) {
      for (let c = 0; c < 3; c++) assert.equal(normals.getComponent(i, c), detail.getComponent(i, c));
    }
});

test('open ground accepts regional journeys in chart space across the patch boundary', () => {
  const scene = chartScene(estuary, { ...recipe, relief: () => 4 });
  const patch = scene.buildOpenTerrain(600, 300, grid, texture, () => () => 0);
  const local = new THREE.Group();
  local.position.set(52, 3, 27);
  patch.details.add(local);
  const innerHeight = patch.height(60, 45);
  scene.populateLandscape(patch, [], { grid, texture, roads: [], redraw: () => {} });
  const waypoint = new THREE.Group();
  waypoint.position.set(700, 4, 350);
  patch.details.add(waypoint);
  assert.deepEqual(local.getWorldPosition(new THREE.Vector3()).toArray(), [592, 3, 282]);
  assert.deepEqual(waypoint.getWorldPosition(new THREE.Vector3()).toArray(), [700, 4, 350]);
  assert.equal(patch.height(600, 300), innerHeight);
  assert.equal(patch.height(750, 300), 0.5);
});

test('paper ink is deterministic and confines relief to painted land', () => {
  const width = 250,
    height = 150;
  const paint = (relief: (x: number, z: number) => number) => {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        data.set(x < width / 2 ? [54, 89, 103, 255] : [164, 173, 129, 255], 4 * (y * width + x));
      }
    const fake = { canvas: { width, height }, getImageData: () => ({ data }), putImageData: () => {} };
    paintChartPaper(fake as unknown as CanvasRenderingContext2D, palette, relief);
    return data;
  };
  const baseline = paint(() => 0),
    ridge = (x: number) => Math.max(0, 12 - Math.abs(570 - x) * 0.3);
  const illustrated = paint(ridge);
  assert.deepEqual(illustrated, paint(ridge));
  const pixel = (x: number, z: number) => 4 * (z * width + x);
  assert.equal(illustrated[pixel(120, 70)], baseline[pixel(120, 70)]);
  assert.ok(illustrated[pixel(147, 70)] < baseline[pixel(147, 70)] - 12);
});
