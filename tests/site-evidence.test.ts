import test from 'node:test';
import assert from 'node:assert/strict';
import { library } from '../series/malazan/library.ts';
import { compileStory } from '../series/malazan/compile-story.ts';
import { buildSnapshot } from '../engine/reading/snapshots.ts';

test('a published building area is inherited by sightings but not a mention, a rumour or another city', () => {
  const reference = {
    p: 5,
    s: 1,
    site: 'Tehol’s rooftop',
    at: 'letheras',
    text: 'A scene near the roof.',
    seen: ['Observer'],
  };
  const story = compileStory(library[4], {
    'chapter-1': [{ ...reference, at: undefined, seen: [], reports: ['Witness'] }],
    'chapter-2': [{ ...reference, site: 'House across the canal', mentions: ['Mention'] }],
    'chapter-3': [{ ...reference, seen: ['Rooftop witness'] }],
    'chapter-4': [{ ...reference, site: 'Quip’s Bar', seen: ['Elsewhere'] }],
  });
  const build = (ch: number) => buildSnapshot(story.data, 'chapter-' + ch).entries;
  assert.ok(build(2).every((e) => !e.plot));
  const roof = build(3).find((e) => e.name === 'Rooftop witness')!.plot;
  assert.ok(roof && roof.radius && roof.panel === 'letheras' && roof.at[0] > 65 && roof.at[1] > 40);
  assert.match(roof.evidence!, /plan.*5/);
  assert.deepEqual(
    build(3)
      .filter((e) => e.plot)
      .map((e) => e.name)
      .sort(),
    ['Rooftop witness', 'Tehol’s rooftop'],
  );
  assert.equal(build(4).find((e) => e.name === 'Elsewhere')!.plot, undefined);
});

test('numbered district landmarks are available only as disclosed within the selected book', () => {
  const study = {
    p: 52,
    s: 3,
    at: 'darujhistan',
    site: 'Baruk’s study in Darujhistan',
    seen: ['Visitor'],
    text: 'At the study.',
  };
  const story = compileStory(library[7], { 'chapter-3': [study] });
  assert.equal(buildSnapshot(story.data, 'chapter-2').entries.length, 0);
  const here = buildSnapshot(story.data, 'chapter-3').entries.find((e) => e.name === 'Visitor')!;
  assert.deepEqual(here.plot?.at, [89, 55]);
  assert.match(here.plot!.evidence!, /plan.*11/);
});
