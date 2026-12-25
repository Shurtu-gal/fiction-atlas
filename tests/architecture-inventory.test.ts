import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { geography } from '../series/malazan/geography.ts';
import { citySites } from '../series/malazan/city-sites.ts';
import type { Review } from '../importer/model.ts';

const root = new URL('../', import.meta.url);
const scratch = mkdtempSync(join(tmpdir(), 'atlas-architecture-'));
after(() => rmSync(scratch, { recursive: true }));
const output = join(scratch, 'nested', 'sites.json');

interface Release {
  checkpoint: string;
  edition: string;
  form: string;
  source: string;
  documentedRelationships: string[];
  inferredParts: string[];
  terrainSetting: string;
  silhouette: string;
  remainingDefects: string[];
  approachPath: { localPaths: unknown[]; description: string };
  camera: { sheetSize: [number, number]; fit?: number; focus?: [number, number] };
}

interface World {
  places: Record<
    string,
    {
      kind: string;
      inCatalogue: boolean;
      editions: Record<string, { releases: Record<string, Release> }>;
    }
  >;
  referenceOnly: { id: string; place: string; source: string }[];
}

let worlds: Record<string, World> | undefined;
function inventory(): Record<string, World> {
  if (worlds) return worlds;
  execFileSync(process.execPath, ['scripts/architecture-inventory.mjs', output], { cwd: root });
  return (worlds = JSON.parse(readFileSync(output, 'utf8')).worlds);
}

test('inventories every catalogue city and every published approach', () => {
  const worlds = inventory();
  assert.deepEqual(Object.keys(worlds).sort(), ['asoiaf', 'inheritance', 'malazan', 'middle-earth']);
  for (const [world, count] of [
    ['inheritance', 38],
    ['middle-earth', 12],
    ['asoiaf', 45],
  ] as const) {
    const review: Review = JSON.parse(readFileSync(new URL(`series/${world}/review.json`, root), 'utf8'));
    const sites = worlds[world].places;
    assert.equal(Object.values(sites).filter((p) => p.inCatalogue && p.kind === 'city').length, count);
    for (const place of review.places) assert.ok(sites[place.id], world + '/' + place.id);
    for (const approach of review.approaches ?? []) {
      if (!('volume' in approach)) continue;
      const row = sites[approach.place].editions[approach.volume].releases[approach.section];
      assert.equal(row.form, approach.form);
      assert.ok(row.source.includes('¶'));
      if (approach.focus) assert.deepEqual(row.camera.focus, approach.focus);
      if (approach.fit !== undefined) assert.equal(row.camera.fit, approach.fit);
    }
  }
  for (const place of geography) assert.ok(worlds.malazan.places[place.id], place.id);
  for (const id of Object.keys(citySites)) {
    assert.equal(
      worlds.malazan.places[id].editions['gardens-of-the-moon'].releases.start.terrainSetting,
      citySites[id],
      id,
    );
  }
  for (const world of Object.values(worlds)) {
    for (const reference of world.referenceOnly)
      assert.ok(reference.id && reference.place && reference.source);
    if (existsSync(new URL('research/inventory.json', root))) assert.ok(world.referenceOnly.length > 0);
    for (const [id, place] of Object.entries(world.places)) {
      assert.ok(Object.keys(place.editions).length, id);
      for (const [edition, { releases }] of Object.entries(place.editions)) {
        for (const [checkpoint, row] of Object.entries(releases)) {
          assert.equal(row.edition, edition);
          assert.equal(row.checkpoint, checkpoint);
          assert.ok(row.source && row.terrainSetting && row.silhouette && row.approachPath.description, id);
          assert.ok(row.documentedRelationships.length || row.inferredParts.length, id);
          assert.ok(row.remainingDefects.length, id);
          assert.deepEqual(row.camera.sheetSize, [120, 90]);
        }
      }
    }
  }
});

test('keeps physical views, chapter additions and printed editions distinct', () => {
  const worlds = inventory();
  const releases = (world: string, place: string, edition: string) =>
    worlds[world].places[place].editions[edition]?.releases;
  assert.equal(releases('inheritance', 'ellesmera', 'eldest').start.form, 'wood');
  assert.equal(releases('inheritance', 'ellesmera', 'eldest')['chapter-26'].form, 'glade');
  assert.doesNotMatch(JSON.stringify(releases('inheritance', 'ellesmera', 'eldest')['chapter-26']), /eyrie/i);
  assert.equal(releases('inheritance', 'ellesmera', 'eldest')['chapter-27'].form, 'loft');

  const winterfell = releases('asoiaf', 'winterfell', 'a-game-of-thrones');
  assert.doesNotMatch(JSON.stringify(winterfell['chapter-8']), /winter town/i);
  assert.match(JSON.stringify(winterfell['chapter-24']), /winter town/i);
  assert.equal(releases('asoiaf', 'kings-landing', 'a-game-of-thrones').start.form, 'schematic-town');
  assert.equal(releases('asoiaf', 'kings-landing', 'a-clash-of-kings').start.form, 'printed-town');
  assert.equal(
    releases('middle-earth', 'minas-tirith', 'return-of-the-king')['book-5-chapter-1'].form,
    'site',
  );
  const nested = winterfell['chapter-8'].approachPath.localPaths[0] as {
    geometry: string;
    points: number[][];
  };
  assert.equal(nested.geometry, 'centreline');
  assert.ok(nested.points.every((point) => point.length === 2 && point.every(Number.isFinite)));

  const daru = releases('malazan', 'darujhistan', 'gardens-of-the-moon');
  assert.ok(daru.start.approachPath.localPaths.length);
  assert.match(daru['chapter-5'].source, /Chapter 5/);

  const before = releases('malazan', 'unta', 'gardens-of-the-moon');
  const later = releases('malazan', 'unta', 'deadhouse-gates');
  assert.match(before['chapter-1'].source, /Gardens of the Moon/);
  assert.doesNotMatch(JSON.stringify(before['chapter-1']), /painted spires|domes/i);
  assert.match(later.prologue.source, /Deadhouse Gates/);
});
