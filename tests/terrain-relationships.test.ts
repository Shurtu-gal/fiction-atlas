import { daruScale } from '../series/malazan/scene/daru-art.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Raycaster, Texture, Vector3 } from 'three';
import { data } from '../series/malazan/facts.ts';
import type { Panel, Point } from '../engine/series/atlas-types.ts';
import { buildSnapshot } from '../engine/reading/snapshots.ts';
import { buildRegionalTerrain, sceneDepth, sceneWidth } from '../series/malazan/scene/terrain-scene.ts';

function sampleLocalMesh(panel: Panel, scale: number) {
  assert.ok(panel.anchor && panel.relief);
  const [x, z] = panel.anchor.at;
  const [localX, localZ] =
    panel.sightline?.from ?? (panel.profile === 'coast' ? [81, 45] : [sceneWidth / 2, sceneDepth / 2]);
  const origin: Point = [x - localX * scale, z - localZ * scale];
  // A flat parent chart isolates the local relief from the overview illustration.
  const grid = { columns: 321, rows: 193, heights: new Array(321 * 193).fill(0) };
  const { surface, details } = buildRegionalTerrain(panel, origin, scale, grid, new Texture(), false);
  assert.ok(details.children.length > 0);
  assert.ok(surface.morphTargetInfluences);
  surface.morphTargetInfluences[0] = 1;

  // Intersect the actual detailed triangles independently of the route height sampler.
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  return ([east, south]: Point) => {
    ray.ray.origin.set(east, 100, south);
    const [hit] = ray.intersectObject(surface, false);
    assert.ok(hit, 'Missing terrain under the sampled point');
    return hit.point.y;
  };
}

test('coastal trees are whole and stay on the local hillside above the bay', () => {
  const coast = data.panels.find((panel) => panel.profile === 'coast');
  assert.ok(coast?.relief?.details);
  const canopy = coast.relief.details.filter((mesh) => ['567356', '647650', '6d815d'].includes(mesh.color));
  assert.ok(canopy.length);
  for (const part of canopy) {
    // Each tree has two five-sided rings and a single tip. Beyond the
    // hillside the local relief blends down to the regional waterline.
    assert.equal(part.positions.length % 33, 0, 'a clipped crown reached the mesh edge');
    for (let i = 0; i < part.positions.length; i += 3) {
      assert.ok(part.positions[i] <= 108 && part.positions[i + 2] >= 23, 'tree over the blended shoreline');
    }
  }
});

test('the Chapter 1 ride descends from the crest and rises to the bluff above the huts', () => {
  const earlier = buildSnapshot(data, 'prologue');
  assert.ok(!earlier.panels.some((panel) => panel.id === 'itko-kan'));
  assert.ok(!earlier.entries.some((entry) => entry.id === 'crest-walk'));
  const coast = buildSnapshot(data, 'chapter-1');
  const panel = coast.panels.find((item) => item.id === 'itko-kan');
  assert.ok(panel);
  assert.equal(panel.anchor?.certainty, 'approximate');
  const elevation = sampleLocalMesh(panel, 0.44);
  const entries = new Map(coast.entries.map((entry) => [entry.id, entry]));
  const route = entries.get('crest-walk')?.route;
  assert.equal(route?.certainty, 'approximate');
  assert.ok(route?.points);
  const points = route.points;
  const dip = entries.get('dip')?.plot?.at;
  const village = entries.get('fishing-village')?.plot?.at;
  assert.ok(dip && village);
  assert.deepEqual(points[0], entries.get('crest')?.plot?.at);
  assert.deepEqual(points.at(-1), entries.get('promontory')?.plot?.at);
  const dipIndex = points.findIndex(([x, z]) => x === dip[0] && z === dip[1]);
  assert.ok(dipIndex > 0 && dipIndex < points.length - 1);

  // Chapter 1, scene 2, paragraphs 110 and 168–170.
  const profile = points.map(elevation);
  assert.ok(
    profile.every((height) => height > 0),
    'The road must stay above the waterline',
  );
  const bluff = profile[profile.length - 1];
  assert.ok(profile[0] > profile[dipIndex] && profile[dipIndex] < bluff);
  const huts = elevation(village);
  assert.ok(huts > 0 && huts < bluff, 'Huts sit on the shelf below the bluff');
  assert.ok(elevation([dip[0], dip[1] + 18]) < 0, 'The sea lies to the left on the westbound ride');
});

test('Chapter 5 reveals a rising wharf-to-hill sightline while the earlier city stays undetailed', () => {
  const earlier = buildSnapshot(data, 'chapter-4').panels.find((panel) => panel.id === 'darujhistan');
  assert.ok(earlier?.anchor);
  assert.equal(earlier.terrain.length, 0);
  assert.equal(earlier.sightline, undefined);
  assert.equal(earlier.relief, undefined);
  const city = buildSnapshot(data, 'chapter-5');
  const panel = city.panels.find((item) => item.id === 'darujhistan');
  assert.ok(panel?.sightline);
  const { from, to, source } = panel.sightline;
  assert.deepEqual(source, { section: 'Chapter 5', scene: 2, paragraph: 41 });
  const wharf = city.entries.find((entry) => entry.id === 'darujhistan-wharf')?.plot;
  assert.ok(wharf?.radius && wharf.radius > 0, 'The exact wharf position is unresolved');
  assert.deepEqual(from, wharf.at);
  assert.deepEqual(to, city.entries.find((entry) => entry.id === 'majesty-hill')?.plot?.at);
  const elevation = sampleLocalMesh(panel, daruScale);
  const halfway: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const shore = elevation(from);
  const tiers = elevation(halfway);
  assert.ok(elevation([from[0], from[1] - 7]) < 0, 'The lake reaches the wharf from the north');
  assert.ok(shore > 0 && shore < tiers && tiers < elevation(to), 'The districts step uphill from the wharf');
});
