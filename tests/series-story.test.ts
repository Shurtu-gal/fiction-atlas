import { checkpointsFor } from '../engine/reading/reading.ts';
import { isSnapshot, fileFor } from '../series/malazan/checkpoints.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { library } from '../series/malazan/library.ts';
import { compileStory, type StoryRows } from '../series/malazan/compile-story.ts';
import { buildSnapshot } from '../engine/reading/snapshots.ts';
import { readFileSync } from 'node:fs';
import type { Snapshot } from '../engine/series/atlas-types.ts';

test('two titles are linked in book two on the first explicit confirmation, without a sighting', () => {
  const read = (id: string): Snapshot =>
    JSON.parse(readFileSync('public/' + fileFor(library[1], id), 'utf8'));
  for (const [name, alias] of [
    ['Cotillion', 'Dancer'],
    ['Shadowthrone', 'Kellanved'],
  ]) {
    const before = read('chapter-4').entries.find((e) => e.name === name);
    assert.ok(!before?.aliases.includes(alias));
    const at = read('chapter-5').entries.find((e) => e.name === name);
    assert.ok(at && at.aliases.includes(alias));
    assert.ok(!at.lastSeen && !at.plot);
    const end = read('epilogue').entries;
    assert.equal(end.filter((e) => e.name === alias || e.name === name).length, 1);
    assert.ok(end.find((e) => e.name === name)?.aliases.includes(alias));
  }
});

const rows: StoryRows = {
  prologue: [
    {
      s: 1,
      p: 4,
      end: 11,
      site: 'The quayside',
      at: 'hissar',
      seen: ['Renn'],
      units: ['Town watch'],
      aff: { Renn: 'Pilot' },
      route: 'Stair to quay',
      text: 'Renn comes down to the quay beside the watch.',
    },
  ],
  'chapter-1': [
    {
      s: 1,
      p: 16,
      site: 'A distant farm',
      order: -3,
      when: 'Years earlier',
      seen: ['Renn'],
      rename: { Renn: 'Renn Aral' },
      text: 'A memory of an old farm.',
    },
    {
      s: 2,
      p: 22,
      site: 'Road to a ferry',
      reports: ['Renn Aral'],
      reportedUnits: ['Town watch'],
      text: 'A report reaches the docks.',
    },
  ],
  'chapter-3': [
    {
      s: 1,
      p: 4,
      site: 'An unnamed bay',
      seen: ['Renn Aral'],
      text: 'A boat reaches the bay.',
      partial: true,
    },
  ],
};

test('named destinations stay place references without visits, people or positions', () => {
  const { data, scenes } = compileStory(library[1], {
    prologue: [
      { s: 1, p: 5, site: 'Camp', mentionedPlaces: ['Aren'], text: 'They speak of the city at camp.' },
    ],
  });
  const state = buildSnapshot(data, 'prologue');
  const city = state.entries.find((e) => e.name === 'Aren')!;
  assert.equal(city.kind, 'place');
  assert.equal(city.references[0].mention, true);
  assert.equal(city.area, undefined);
  assert.deepEqual(scenes, []);
  assert.deepEqual(state.panels, []);
  assert.ok(!state.entries.some((e) => e.kind === 'character'));
});

test('hearing news about someone does not place them with the speaker', () => {
  const { data } = compileStory(library[1], {
    prologue: [
      {
        s: 1,
        p: 5,
        site: 'Camp',
        at: 'hissar',
        seen: ['A speaker'],
        reports: ['Traveller'],
        reportedUnits: ['Distant unit'],
        text: 'A speaker in camp recalls the news.',
      },
    ],
  });
  const { entries } = buildSnapshot(data, 'prologue');
  for (const name of ['Traveller', 'Distant unit']) {
    const entry = entries.find((e) => e.name === name)!;
    assert.equal(entry.references[0].sighting, 'reported');
    assert.equal(entry.references[0].place, undefined);
    assert.equal(entry.area, undefined);
  }
  assert.equal(entries.find((e) => e.name === 'A speaker')!.lastSeen?.place, 'Camp');
});

test('a volume starts alone, keeps regional sightings broad and handles out-of-order reports', () => {
  const volume = library[1];
  const { data, scenes, coverage } = compileStory(volume, rows);
  const start = buildSnapshot(data, 'start');
  assert.deepEqual([start.entries, start.panels], [[], []]);
  const opening = buildSnapshot(data, 'prologue');
  const first = opening.entries.find((e) => e.name === 'Renn')!;
  assert.equal(first.area, 'hissar');
  assert.equal(first.plot, undefined);
  assert.equal(first.lastSeen?.place, 'The quayside');
  assert.equal(first.references[0].source.end, 11);
  assert.equal(first.references[0].source.volume, volume.id);
  assert.equal(opening.entries.find((e) => e.kind === 'army')!.lastSeen?.scope, 'members');
  assert.doesNotMatch(JSON.stringify(opening), /Aral|distant farm|unnamed bay/);
  assert.deepEqual(scenes, [{ section: 'prologue', scene: 1, paragraph: 4, place: 'hissar' }]);
  assert.deepEqual(coverage, { reviewed: ['prologue', 'chapter-1'], partial: ['chapter-3'] });
  const later = buildSnapshot(data, 'chapter-1');
  assert.ok(isSnapshot(later, 'chapter-1', checkpointsFor(volume), volume.id));
  assert.equal(isSnapshot(later, 'chapter-1', checkpointsFor(library[2]), library[2].id), false);
  const person = later.entries.find((e) => e.id === first.id)!;
  assert.equal(person.name, 'Renn Aral');
  assert.equal(person.lastSeen?.place, 'The quayside');
  assert.equal(person.references[0].after, 'prologue');
  assert.ok(person.references.some((r) => r.place === 'Road to a ferry' && r.sighting === 'reported'));
  const newest = buildSnapshot(data, 'chapter-3').entries.find((e) => e.id === first.id)!;
  assert.equal(newest.area, undefined);
  assert.equal(newest.lastSeen?.place, 'An unnamed bay');
});

test('two previously known identities join only after the confirming scene and split again on rewind', () => {
  const { data } = compileStory(library[1], {
    prologue: [
      { s: 1, p: 1, site: 'Tower', seen: ['Renn'], text: 'Renn comes to the tower.' },
      { s: 2, p: 12, site: 'Harbour', seen: ['The Pilot'], text: 'The Pilot boards a boat.' },
    ],
    'chapter-1': [
      {
        s: 1,
        p: 16,
        site: 'Office',
        mentions: ['Renn'],
        link: { Renn: 'The Pilot' },
        text: 'The letter identifies the Pilot as Renn.',
      },
    ],
    'chapter-2': [{ s: 2, p: 7, site: 'Farm', seen: ['The Pilot'], text: 'The Pilot goes home.' }],
  });
  const people = (at: string) => buildSnapshot(data, at).entries.filter((e) => e.kind === 'character');
  const opening = people('prologue');
  assert.deepEqual(
    opening.map((p) => [p.name, p.aliases]),
    [
      ['Renn', []],
      ['The Pilot', []],
    ],
  );
  const after = people('chapter-1');
  assert.equal(after.length, 1);
  assert.equal(after[0].name, 'Renn');
  assert.deepEqual(after[0].aliases, ['The Pilot']);
  assert.equal(after[0].lastSeen?.place, 'Harbour');
  assert.equal(people('chapter-2')[0].lastSeen?.place, 'Farm');
  assert.deepEqual(people('prologue'), opening);
});

test('an area named along a map feature can orient a scene without giving anyone a point location', () => {
  const { data } = compileStory(library[7], {
    prologue: [
      {
        s: 1,
        p: 7,
        site: 'Track on the plain',
        at: 'plain-of-lamatath',
        seen: ['Renn'],
        text: 'Crossing open country.',
      },
    ],
  });
  const snapshot = buildSnapshot(data, 'prologue');
  const panel = snapshot.panels[0];
  assert.equal(panel.name, 'Plain of Lamatath');
  assert.equal(panel.anchor?.certainty, 'approximate');
  assert.ok(panel.anchor && panel.anchor.radius! > 10);
  const renn = snapshot.entries.find((e) => e.name === 'Renn')!;
  assert.equal(renn.area, panel.id);
  assert.equal(renn.plot, undefined);
});

test('a disclosed identity can introduce a new name as well as resolve an existing card', () => {
  const { data } = compileStory(library[1], {
    prologue: [{ s: 1, p: 7, site: 'Harbour', seen: ['The Pilot'], text: 'The Pilot is waiting.' }],
    'chapter-1': [
      {
        s: 1,
        p: 17,
        site: 'Quay',
        seen: ['The Pilot'],
        link: { 'The Pilot': 'Renn' },
        text: 'The Pilot is Renn.',
      },
    ],
    'chapter-2': [{ s: 1, p: 19, site: 'Court', seen: ['Renn'], text: 'Renn is at court.' }],
  });
  assert.doesNotMatch(JSON.stringify(buildSnapshot(data, 'prologue')), /Renn/);
  const people = buildSnapshot(data, 'chapter-2').entries.filter((e) => e.kind === 'character');
  assert.equal(people.length, 1);
  assert.deepEqual(people[0].aliases, ['Renn']);
  assert.equal(people[0].lastSeen?.place, 'Court');
});

test('invalid references, false visits, unsupported coordinates and unknown chapters fail the build', () => {
  const initial = rows.prologue[0];
  for (const change of [
    { s: 0 },
    { p: 0 },
    { end: 1 },
    { at: 'not-a-place' },
    { seen: [], units: [], reports: ['Renn'] },
    { pin: [-2, 200, 2] },
    { site: '' },
  ]) {
    assert.throws(() => compileStory(library[1], { prologue: [{ ...initial, ...change }] } as StoryRows));
  }
  assert.throws(() => compileStory(library[1], { 'chapter-1234': [initial] }));
});
