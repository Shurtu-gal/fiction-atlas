import { isSnapshot } from '../series/malazan/checkpoints.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSnapshot } from '../engine/reading/snapshots.ts';
import type { AtlasData, SourceRef } from '../engine/series/atlas-types.ts';

const prologue: SourceRef = { section: 'Prologue', scene: 1, paragraph: 5 };
const chapter: SourceRef = { section: 'Chapter 1', scene: 2, paragraph: 20 };
const data: AtlasData = {
  checkpointIds: ['start', 'prologue', 'chapter-1'],
  panels: [
    { id: 'coast', name: 'The coast', period: 'Day one', after: 'prologue', source: prologue, terrain: [] },
    { id: 'hills', name: 'The hills', period: 'Day two', after: 'chapter-1', source: chapter, terrain: [] },
    {
      id: 'city',
      name: 'A known city',
      period: 'Day one',
      after: 'prologue',
      source: prologue,
      relief: { after: 'chapter-1', source: chapter, field: { columns: 2, rows: 2, heights: [-1, 0, 3, 4] } },
      sightline: { from: [1, 1], to: [2, 2], after: 'chapter-1', source: chapter },
      terrain: [
        {
          tone: 'building',
          shape: [
            [1, 1],
            [2, 1],
            [2, 2],
          ],
          height: 3,
          after: 'chapter-1',
          source: chapter,
        },
      ],
    },
  ],
  subjects: [
    { id: 'harbour', kind: 'place' },
    { id: 'ridge', kind: 'place' },
    { id: 'traveller', kind: 'character' },
    { id: 'walk', kind: 'route' },
  ],
  facts: [
    { kind: 'name', subject: 'harbour', after: 'prologue', source: prologue, name: 'Harbour' },
    {
      kind: 'placement',
      subject: 'harbour',
      after: 'prologue',
      source: prologue,
      panel: 'coast',
      at: [8, 8],
    },
    { kind: 'name', subject: 'ridge', after: 'chapter-1', source: chapter, name: 'Hidden Ridge' },
    {
      kind: 'placement',
      subject: 'ridge',
      after: 'chapter-1',
      source: chapter,
      panel: 'hills',
      at: [12, 12],
    },
    { kind: 'name', subject: 'traveller', after: 'prologue', source: prologue, name: 'Traveller' },
    { kind: 'name', subject: 'traveller', after: 'chapter-1', source: chapter, name: 'New Name' },
    {
      kind: 'affiliation',
      subject: 'traveller',
      after: 'chapter-1',
      source: chapter,
      label: 'New affiliation',
    },
    {
      kind: 'sighting',
      subject: 'traveller',
      after: 'prologue',
      source: prologue,
      event: 20,
      when: 'Later that day',
      place: 'harbour',
      certainty: 'stated',
      text: 'Seen by the water.',
    },
    {
      kind: 'sighting',
      subject: 'traveller',
      after: 'chapter-1',
      source: chapter,
      event: 10,
      when: 'Earlier that day',
      place: 'ridge',
      certainty: 'stated',
      text: 'A flashback.',
    },
    {
      kind: 'sighting',
      subject: 'traveller',
      after: 'chapter-1',
      source: chapter,
      event: 30,
      when: 'Night',
      place: 'ridge',
      certainty: 'reported',
      text: 'A report.',
    },
    { kind: 'name', subject: 'walk', after: 'chapter-1', source: chapter, name: 'Ridge path' },
    {
      kind: 'route',
      subject: 'walk',
      after: 'chapter-1',
      source: chapter,
      panel: 'hills',
      points: [
        [10, 11],
        [12, 12],
      ],
      certainty: 'approximate',
      text: 'The path is described.',
    },
  ],
};

test('only completed sections contribute text, terrain, names, and routes', () => {
  assert.deepEqual(buildSnapshot(data, 'start'), { checkpoint: 'start', panels: [], entries: [] });
  const earlier = buildSnapshot(data, 'prologue');
  assert.deepEqual(
    earlier.panels.map((panel) => panel.id),
    ['coast', 'city'],
  );
  assert.equal(earlier.panels.find((panel) => panel.id === 'city')?.terrain.length, 0);
  assert.equal(earlier.panels.find((panel) => panel.id === 'city')?.sightline, undefined);
  assert.equal(earlier.panels.find((panel) => panel.id === 'city')?.relief, undefined);
  assert.deepEqual(
    earlier.entries.map((entry) => entry.name),
    ['Harbour', 'Traveller'],
  );
  assert.doesNotMatch(JSON.stringify(earlier), /Hidden Ridge|New Name|New affiliation|Ridge path|hills/);
  const later = buildSnapshot(data, 'chapter-1');
  assert.equal(later.panels.find((panel) => panel.id === 'city')?.terrain.length, 1);
  assert.deepEqual(later.panels.find((panel) => panel.id === 'city')?.sightline?.to, [2, 2]);
  assert.deepEqual(later.panels.find((panel) => panel.id === 'city')?.relief?.field.heights, [-1, 0, 3, 4]);
  assert.equal(later.entries.find((entry) => entry.id === 'traveller')?.affiliation, 'New affiliation');
  assert.equal(later.entries.find((entry) => entry.id === 'walk')?.route?.certainty, 'approximate');
});

test('reports and newly disclosed older events leave the last confirmed marker in place', () => {
  const subject = buildSnapshot(data, 'chapter-1').entries.find((entry) => entry.id === 'traveller');
  assert.equal(subject?.name, 'New Name');
  assert.deepEqual(subject?.plot, { panel: 'coast', at: [8, 8] });
  assert.equal(subject?.lastSeen?.place, 'Harbour');
  assert.ok(subject?.references.some((reference) => reference.text === 'A flashback.'));
  assert.ok(subject?.references.some((reference) => reference.certainty === 'reported'));
  assert.deepEqual(
    subject?.references.filter((r) => r.sighting).map((r) => [r.sighting, r.place, r.after]),
    [
      ['last', 'Harbour', 'prologue'],
      ['reported', 'Hidden Ridge', 'chapter-1'],
      ['earlier', 'Hidden Ridge', 'chapter-1'],
    ],
  );
});

test('a later name cannot appear in a report before it is learned', () => {
  const delayed: AtlasData = {
    ...data,
    facts: [
      ...data.facts,
      {
        kind: 'sighting',
        subject: 'traveller',
        after: 'prologue',
        source: prologue,
        event: 30,
        place: 'ridge',
        when: 'Night',
        certainty: 'reported',
      },
    ],
  };
  const early = buildSnapshot(delayed, 'prologue');
  const report = early.entries
    .find((e) => e.id === 'traveller')!
    .references.find((r) => r.sighting === 'reported');
  assert.ok(report);
  assert.equal(report.place, undefined);
  assert.doesNotMatch(JSON.stringify(early), /Hidden Ridge/);
});

test('reject references that predate their source or treat a report as a confirmed sighting', () => {
  const positions = [
    { id: 'start', completed: 'Not started' },
    { id: 'prologue', completed: 'Prologue' },
    { id: 'chapter-1', completed: 'Chapter 1' },
  ];
  const raw = buildSnapshot(data, 'chapter-1');
  const report = raw.entries
    .find((e) => e.id === 'traveller')!
    .references.find((r) => r.certainty === 'reported')!;
  assert.ok(isSnapshot(raw, 'chapter-1', positions));
  report.after = 'prologue';
  assert.equal(isSnapshot(raw, 'chapter-1', positions), false);
  report.after = 'chapter-1';
  report.sighting = 'last';
  assert.equal(isSnapshot(raw, 'chapter-1', positions), false);
});
