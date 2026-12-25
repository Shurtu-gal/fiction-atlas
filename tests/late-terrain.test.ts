import test from 'node:test';
import assert from 'node:assert/strict';
import { library } from '../series/malazan/library.ts';
import { compileStory } from '../series/malazan/compile-story.ts';
import { buildSnapshot } from '../engine/reading/snapshots.ts';
import { composeMap } from '../engine/reading/geographic-atlas.ts';
import { geography } from '../series/malazan/geography.ts';
import { isReliefGrid, isTerrainMesh, sampleElevation } from '../engine/terrain/relief-grid.ts';

const first = {
  s: 4,
  p: 195,
  end: 207,
  at: 'great-spire',
  site: 'The seaward stair',
  seen: ['Reverence'],
  text: 'The climb follows the cliff above the bay.',
};
test('later changes to a coastal site are isolated from its first view and from each other', () => {
  const burnt = { s: 60, p: 1276, end: 1289, at: first.at, site: 'At the base', text: 'Blackened bedrock.' };
  const later = {
    s: 1,
    p: 92,
    at: first.at,
    site: 'Below the rim',
    text: 'Earthworks below the fissured stone.',
  };
  const { data } = compileStory(library[9], {
    'chapter-5': [first],
    'chapter-23': [burnt],
    'epilogue-1': [later],
  });
  const at = (id: string) => buildSnapshot(data, id).panels.find((p) => p.id === first.at)!;
  const start = at('chapter-5'),
    changed = at('chapter-23'),
    end = at('epilogue-1');
  assert.equal(changed.relief!.source.paragraph, 1276);
  assert.equal(end.relief!.source.paragraph, 92);
  assert.equal(start.relief!.source.paragraph, 195);
  assert.deepEqual(start.anchor!.at, end.anchor!.at);
  assert.deepEqual(start.relief!.field.heights, changed.relief!.field.heights);
  assert.notDeepEqual(start.relief!.details, changed.relief!.details);
  assert.notDeepEqual(end.relief!.details, changed.relief!.details);
  assert.ok(!JSON.stringify(start).includes('chapter-23'));
  assert.ok(!JSON.stringify(changed).includes('epilogue-1'));
  assert.deepEqual(at('epilogue-2'), end);
  assert.deepEqual(at('chapter-24'), changed);
  assert.deepEqual(at('chapter-22'), start);
  assert.equal(at('chapter-4'), undefined);
});
test('an unplaced basin changes in place only after Chapter 26, reverting on rewind', () => {
  const row = {
    s: 1,
    p: 4,
    end: 6,
    at: 'oasis-basin',
    site: 'The coral heights',
    text: 'The high islands lie above the sand.',
  };
  const altered = {
    s: 18,
    p: 554,
    end: 559,
    at: 'oasis-basin',
    site: 'The changed basin',
    text: 'Water reaches the basin.',
  };
  const { data } = compileStory(library[3], { 'chapter-24': [row], 'chapter-26': [altered] });
  const at = (n: string) => buildSnapshot(data, n).panels.find((p) => p.id === 'oasis-basin');
  assert.equal(at('chapter-23'), undefined);
  const dry = at('chapter-25')!,
    wet = at('chapter-26')!;
  assert.ok(!dry.anchor && !wet.anchor);
  assert.equal(dry.relief!.source.paragraph, 4);
  assert.equal(wet.relief!.source.paragraph, 554);
  assert.ok(!JSON.stringify(dry).includes('chapter-26'));
  const h = (field: typeof wet, x: number, z: number) =>
    sampleElevation(field.relief!.field, x / 120, z / 90);
  for (const [x, z] of [
    [55, 30],
    [53, 39],
    [61, 66],
  ])
    assert.ok(h(dry, x, z) > 0 && h(wet, x, z) < 0);
  for (const [x, z] of [
    [30, 69],
    [58, 77],
    [82, 71],
  ])
    assert.ok(h(dry, x, z) > 6 && h(wet, x, z) > 1);
  assert.deepEqual(at('chapter-25'), dry);
  assert.deepEqual(at('epilogue'), wet);
});
test('the later northern gateway and village replace only their earlier illustration', () => {
  const row = {
    s: 9,
    p: 378,
    end: 379,
    at: 'aren-way',
    site: 'Balahn',
    text: 'The road begins at the village arch.',
  };
  const later = {
    s: 1,
    p: 34,
    end: 38,
    at: 'aren-way',
    site: 'The crest',
    text: 'The village and the gateway seen from the crest.',
  };
  const { data } = compileStory(library[1], { 'chapter-20': [row], 'chapter-24': [later] });
  const read = (chapter: string) => buildSnapshot(data, chapter).panels.find((p) => p.id === 'aren-way')!;
  const early = read('chapter-23'),
    late = read('chapter-24');
  assert.equal(early.relief!.source.paragraph, 378);
  assert.equal(late.relief!.source.paragraph, 34);
  assert.deepEqual(late.anchor, early.anchor);
  assert.deepEqual(late.relief!.field.heights, early.relief!.field.heights);
  assert.notDeepEqual(early.relief!.details, late.relief!.details);
  assert.ok(!JSON.stringify(early).includes('chapter-24'));
  assert.deepEqual(read('chapter-22'), early);
  assert.deepEqual(read('epilogue'), late);
});
test('the planted avenue descends on its first third with flanking ditches and all mounds to the east', () => {
  const row = {
    s: 9,
    p: 378,
    end: 379,
    at: 'aren-way',
    site: 'Balahn',
    text: 'The road begins at the village arch.',
  };
  const { data } = compileStory(library[1], { 'chapter-20': [row] });
  assert.deepEqual(buildSnapshot(data, 'chapter-19').panels, []);
  const site = buildSnapshot(data, 'chapter-20').panels[0];
  assert.ok(site.anchor && site.anchor.at[1] < geography.find((g) => g.id === 'aren')!.at[1]);
  const h = (x: number, z: number) => sampleElevation(site.relief!.field, x / 120, z / 90);
  assert.ok(h(60, 11) > h(60, 31) + 4 && Math.abs(h(60, 33) - h(60, 68)) < 0.12);
  for (const side of [-1, 1]) {
    assert.ok(h(60 + 4 * side, 45) < h(60, 45) - 2);
    assert.ok(h(60 + 4 * side, 45) < h(60 + 7 * side, 45) - 2);
  }
  assert.ok(h(85, 64) > h(35, 64) + 4);
  assert.ok(site.relief!.details?.every(isTerrainMesh));
});
test('the mountain stands west of the open approach and a dry ditch separates it from the gate', () => {
  const row = {
    s: 2,
    p: 48,
    end: 49,
    at: 'coral-approach',
    site: 'Gate',
    text: 'A road approaches from the north.',
  };
  const { data } = compileStory(library[2], { 'chapter-24': [row] });
  assert.equal(buildSnapshot(data, 'chapter-23').panels.length, 0);
  const site = buildSnapshot(data, 'chapter-24').panels[0];
  assert.ok(site.anchor && site.anchor.at[1] < geography.find((g) => g.id === 'coral')!.at[1]);
  const h = (x: number, z: number) => sampleElevation(site.relief!.field, x / 120, z / 90);
  assert.ok(h(16, 53) > h(33, 52) && h(33, 52) > h(59, 52));
  assert.ok(h(49, 40) > h(60, 40) && h(61, 35) > h(61, 56));
  assert.ok(h(70, 68) > 0 && h(70, 68) < h(70, 61) && h(70, 68) < h(70, 74));
  assert.equal(site.terrain.filter((t) => t.tone === 'water' || t.tone === 'river').length, 0);
  assert.ok(site.relief!.details?.every(isTerrainMesh));
});
test('a changed valley is explorable without giving it an unsupported world anchor', () => {
  const row = {
    s: 1,
    p: 168,
    end: 182,
    at: 'catlin-plain',
    site: 'Mesa',
    seen: ['Whiskeyjack'],
    text: 'The cliff.',
  };
  assert.throws(() => compileStory(library[2], { 'chapter-14': [row] }));
  const { data } = compileStory(library[2], { 'chapter-15': [row] });
  assert.doesNotMatch(JSON.stringify(buildSnapshot(data, 'chapter-14')), /catlin|mesa/i);
  const inset = buildSnapshot(data, 'chapter-15').panels[0];
  assert.equal(inset.id, row.at);
  assert.equal(inset.anchor, undefined);
  assert.ok(inset.terrain.some((t) => t.tone === 'cliff' && t.source?.paragraph === 168));
  assert.ok(inset.terrain.some((t) => t.tone === 'ridge' && t.source?.paragraph === 495));
  assert.ok(inset.relief && isReliefGrid(inset.relief.field) && inset.relief.details?.every(isTerrainMesh));
  const elevation = (x: number, z: number) => sampleElevation(inset.relief!.field, x / 120, z / 90);
  // The fractured top is above the scree, and the cut continues across the northern range.
  assert.ok(elevation(41, 59) > elevation(52, 49) + 6);
  assert.ok(elevation(74, 20) > elevation(74, 43) + 3);
  assert.ok(elevation(53, 15) < elevation(44, 15) && elevation(53, 15) < elevation(57, 15));
});

test('a revealing feature on the last plate belongs to a single volume and disclosure', () => {
  assert.ok(!geography.some((p) => p.id === first.at));
  assert.throws(() => compileStory(library[0], { 'chapter-5': [first] }));
  assert.throws(() => compileStory(library[9], { 'chapter-4': [first] }));
  const story = compileStory(library[9], { 'chapter-5': [first] });
  const early = buildSnapshot(story.data, 'chapter-4');
  assert.doesNotMatch(JSON.stringify(early), /great-spire|Reverence|cliff/);
  const later = composeMap(geography, {}, buildSnapshot(story.data, 'chapter-5'));
  const site = later.panels.find((p) => p.id === first.at);
  assert.ok(site?.anchor && site.hasStory);
  assert.ok(site.anchor.at[0] > geography.find((p) => p.id === 'kolanse-city')!.at[0]);
  assert.ok(site.anchor.at[0] < geography.find((p) => p.id === 'kolanse-bay')!.at[0]);
  assert.ok(site.terrain.some((t) => t.tone === 'water') && site.terrain.some((t) => t.tone === 'cliff'));
  assert.ok(
    site.terrain.every((t) => t.after === 'chapter-5' && t.source?.paragraph === 195 && t.source.scene === 4),
  );
  const field = site.relief!.field;
  assert.ok(isReliefGrid(field) && site.relief?.details?.every(isTerrainMesh));
  const h = (x: number, z: number) => sampleElevation(field, x / 120, z / 90);
  assert.ok(h(45, 48) < h(58, 59) && h(58, 59) < h(77, 48) && h(77, 48) < h(74, 36));
  assert.ok(h(38, 48) > 0 && h(38, 39) < 0 && h(38, 57) < 0);
  assert.ok(h(88, 48) < 0 && h(64, 44) < h(64, 59));
  assert.deepEqual(early, buildSnapshot(story.data, 'chapter-4'));
});
