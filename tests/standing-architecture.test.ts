import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { read } from '../importer/files.ts';
import type { ChartData } from '../engine/series/chart-data.ts';
import { chartRecipe } from '../series/chart-recipe.ts';
import { chartScene } from '../engine/terrain/chart.ts';
import type { MapPanel } from '../engine/series/atlas-types.ts';
import { defineSeries } from '../engine/series/pack.ts';
import { SurfaceCache, surfaceRepeat } from '../engine/materials/catalog.ts';
import { facadeMaterial } from '../assets/architecture/facades.ts';

const world = read<ChartData>('public/worlds/asoiaf.json');
const recipe = chartRecipe(world);
const grid = { columns: 2, rows: 2, heights: [0, 0, 0, 0] };
const texture = new THREE.Texture();
function marker(id: string): MapPanel {
  const geography = world.source.geography.find((p) => p.id === id)!;
  return {
    id,
    name: geography.name,
    terrain: [],
    geography,
    anchor: { at: geography.at, certainty: 'approximate', evidence: geography.source },
  };
}
const scene = chartScene(defineSeries(world.source), recipe);

test('a physical stronghold only appears at an actual marker and keeps the surrounding chart intact', () => {
  const panel = marker('highgarden');
  const [x, z] = panel.anchor!.at,
    s = 0.108;
  const patch = (p: MapPanel) =>
    scene.buildRegionalTerrain(p, [x - 60 * s, z - 45 * s], s, grid, texture, false);
  const early = patch({ ...panel, geography: undefined });
  assert(!early.details.getObjectByName('Illustrated settlement'));
  const view = patch(panel);
  const model = view.details.getObjectByName('Illustrated settlement')!;
  assert.equal(model.getObjectByName('Ground inlays')?.userData.surfaceId, 'shared:material/lawn');
  assert(view.height(62, 52) > 0);
  const bounds = new THREE.Box3().setFromObject(model);
  assert(bounds.max.y > view.height(62, 52) + 11);
  assert.equal(view.height(0, 0), early.height(0, 0));
});

test('the island fortress keeps the same position on recentered open landscape sheets', () => {
  const panel = marker('dragonstone');
  const [x, z] = panel.anchor!.at;
  function build(dx: number, panels: MapPanel[]) {
    const patch = scene.buildOpenTerrain(x + dx, z, grid, texture, () => () => 0);
    scene.populateLandscape(patch, panels, { grid, texture, roads: [], redraw() {} });
    return patch.details.getObjectByName('Illustrated settlement');
  }
  assert.equal(build(0, []), undefined);
  assert.equal(build(135, [panel]), undefined);
  const a = build(0, [panel])!,
    b = build(14, [panel])!;
  assert(a && b && a.children.length > 2);
  const point = new THREE.Vector3(60, 0, 45);
  assert(a.localToWorld(point.clone()).distanceTo(new THREE.Vector3(x, 0, z)) < 1e-5);
  assert(a.localToWorld(point.clone()).distanceTo(b.localToWorld(point.clone())) < 1e-6);
  for (const item of a.children)
    if (item instanceof THREE.InstancedMesh) {
      assert(Array.from(item.instanceMatrix.array).every(Number.isFinite));
    }
});

test('all new architectural finishes release every texture and make no overview requests', () => {
  for (const type of ['thatch', 'roof-slate', 'castle-stone', 'lawn']) {
    const id = 'shared:material/' + type;
    const urls: string[] = [];
    let disposed = 0;
    const cache = new SurfaceCache((url, accept) => {
      urls.push(url);
      const map = new THREE.Texture();
      map.addEventListener('dispose', () => disposed++);
      accept(map);
    }, 0);
    const make = (tier: 'overview' | 'close') =>
      facadeMaterial('Limestone', undefined, { surfaceId: id, cache, tier });
    make('overview').dispose();
    assert.equal(urls.length, 0);
    const a = make('close'),
      b = make('close');
    assert(surfaceRepeat(id) > 1);
    assert.equal(urls.length, type === 'lawn' ? 2 : 3);
    assert(a.map && a.normalMap && a.map === b.map);
    a.dispose();
    assert.equal(disposed, 0);
    b.dispose();
    assert.equal(disposed, urls.length);
  }
});
