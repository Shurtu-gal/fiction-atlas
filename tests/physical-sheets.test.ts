import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh } from 'three';
import { data } from '../series/malazan/facts.ts';
import { physicalSheets, storyLayers } from '../series/malazan/physical-sheets.ts';
import type { Geography, MapSnapshot, Point } from '../engine/series/atlas-types.ts';
import { buildCityArt } from '../series/malazan/scene/city-art.ts';
import { composeMap } from '../engine/reading/geographic-atlas.ts';
import { buildSnapshot } from '../engine/reading/snapshots.ts';

const places = [
  ['malaz-city', 'Malaz City', [543, 321]],
  ['pale', 'Pale', [700, 211]],
  ['darujhistan', 'Darujhistan', [708, 232]],
  ['fixture-town', 'Sample town', [600, 240]],
] as const satisfies readonly (readonly [string, string, Point])[];

const geography: Geography[] = places.map(([id, name, at]) => ({
  id,
  name,
  at,
  kind: 'city',
  source: 'Fixture chart',
  note: 'Geographic placement',
  approximate: true,
}));
const sheets = physicalSheets(data);

function mapAt(checkpoint: string) {
  return composeMap(geography, sheets, storyLayers(buildSnapshot(data, checkpoint)));
}

function panel(map: MapSnapshot, id: string) {
  const result = map.panels.find((item) => item.id === id);
  assert.ok(result, id + ' is on the map');
  return result;
}

test('the initial geography includes city fabric and no scene records', () => {
  const start = mapAt('start');
  assert.deepEqual(start.entries, []);
  assert.deepEqual(
    start.panels.map(({ id }) => id),
    places.map(([id]) => id),
  );
  for (const id of ['malaz-city', 'pale', 'darujhistan']) {
    const city = panel(start, id);
    assert.equal(city.hasStory, false);
    assert.equal(city.sightline, undefined);
    assert.ok(
      city.terrain.some(({ tone }) => tone === 'building'),
      id + ' has buildings before the Prologue',
    );
  }
  const cityRelief = panel(start, 'darujhistan').relief;
  assert.ok(cityRelief?.field.heights.length);
  assert.equal(cityRelief.details, undefined, 'do not download the retired city blocks');
});

test('neutral sheets and their geometry carry no story fields', () => {
  const allowed = new Set([
    'terrain',
    'shape',
    'tone',
    'height',
    'radius',
    'profile',
    'relief',
    'field',
    'columns',
    'rows',
    'heights',
    'colors',
    'details',
    'color',
    'positions',
    'indices',
  ]);
  for (const sheet of Object.values(sheets)) {
    JSON.stringify(sheet, (key, value) => {
      if (key && !/^\d+$/.test(key))
        assert.ok(allowed.has(key), 'Unexpected field in physical sheet: ' + key);
      return value;
    });
  }
});

test('the Chapter 5 view and its landmarks reveal independently of the city geometry', () => {
  const chapterFour = mapAt('chapter-4');
  const chapterFive = mapAt('chapter-5');
  const earlierCity = panel(chapterFour, 'darujhistan');
  const laterCity = panel(chapterFive, 'darujhistan');
  const sightIds = ['darujhistan-wharf', 'majesty-hill'];
  assert.equal(earlierCity.sightline, undefined);
  assert.deepEqual(laterCity.sightline?.source, { section: 'Chapter 5', scene: 2, paragraph: 41 });
  assert.deepEqual(laterCity.sightline?.from, [52, 32]);
  assert.deepEqual(laterCity.sightline?.to, [90, 38]);
  assert.deepEqual(earlierCity.terrain, laterCity.terrain);
  assert.equal(earlierCity.relief, laterCity.relief);
  assert.equal(chapterFour.entries.filter(({ id }) => sightIds.includes(id)).length, 0);
  assert.equal(chapterFive.entries.filter(({ id }) => sightIds.includes(id)).length, 2);
  assert.deepEqual(mapAt('chapter-4'), chapterFour);
});

test('the Pale camp and army sightings enter and leave with the Chapter 2 layer', () => {
  const chapterOne = mapAt('chapter-1');
  const chapterTwo = mapAt('chapter-2');
  const earlier = panel(chapterOne, 'pale');
  const later = panel(chapterTwo, 'pale');
  const eventTerrain = later.terrain.filter(({ source }) => source?.paragraph === 305);
  const armyIds = ['second-army', 'sixth-army', 'black-moranth'];
  assert.equal(earlier.hasStory, false);
  assert.equal(later.hasStory, true);
  assert.deepEqual(
    eventTerrain.map(({ tone }) => tone),
    ['field', 'building', 'building'],
  );
  assert.equal(
    earlier.terrain.some(({ source }) => source?.paragraph === 305),
    false,
  );
  assert.ok(earlier.terrain.some(({ tone }) => tone === 'building'));
  const armies = chapterTwo.entries.filter(({ id }) => armyIds.includes(id));
  assert.equal(armies.length, armyIds.length);
  assert.ok(armies.every(({ kind, plot }) => kind === 'army' && plot?.panel === 'pale'));
  assert.ok(chapterOne.entries.every(({ id }) => !armyIds.includes(id) && id !== 'pale-camp'));
  assert.deepEqual(mapAt('chapter-1'), chapterOne);
});

test('a city that uses schematic town art has repeatable mesh positions across checkpoints', () => {
  const firstTown = panel(mapAt('start'), 'fixture-town');
  const finalTown = panel(mapAt('chapter-5'), 'fixture-town');
  assert.equal(firstTown.schematicTown, true);
  assert.deepEqual(firstTown, finalTown);
  function positions(id: string) {
    const town = buildCityArt(id, () => 0.55, []);
    return town.children.map((object) => {
      assert.ok(object instanceof Mesh);
      return object.geometry.getAttribute('position').array;
    });
  }
  const meshes = positions(firstTown.id);
  assert.equal(meshes.length, 2);
  assert.deepEqual(meshes, positions(finalTown.id));
  assert.notDeepEqual(meshes, positions('another-town'));
});

test('towns with a confirmed northern bank stay on it even at a river bend', () => {
  const river = (x: number) => 45 + 0.28 * (x - 60);
  for (const id of ['capustan', 'saltoan', 'kurzan', 'ubaryd']) {
    const city = buildCityArt(id, (x, z) => (Math.abs(z - river(x)) < 2 ? -0.5 : 1), []);
    const roofs = city.children.find((item) => item.castShadow);
    assert.ok(roofs instanceof Mesh);
    const points = roofs.geometry.getAttribute('position');
    for (let i = 0; i < points.count; i++) assert.ok(points.getZ(i) < river(points.getX(i)), id);
  }
});
