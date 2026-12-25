import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compileMapSpaces, resolveMapSpace, type MapSpaceReview } from '../engine/series/map-spaces.ts';
import { estuary } from './fixtures/estuary/series.ts';

const opening = { volume: 'tides', checkpoint: 'start' };
const first = { volume: 'tides', checkpoint: 'chapter-1' };
const second = { volume: 'tides', checkpoint: 'chapter-2' };
const storms = { volume: 'storms', checkpoint: 'start' };
const account = { volume: 'storms', checkpoint: 'chapter-1' };
const newSurvey = { volume: 'storms', checkpoint: 'chapter-2' };

const tale = {
  defaultSpace: 'banks',
  spaces: [
    {
      id: 'banks',
      name: 'Banks',
      bounds: [-40, -40, 40, 40],
      after: opening,
      source: 'Opening chart',
      periods: [
        {
          id: 'dry',
          label: 'Before the flood',
          order: 20,
          surface: 'dry-banks',
          after: opening,
          source: 'Opening chart',
          features: [
            {
              id: 'span',
              name: 'Alder Bridge',
              at: [4, 5],
              access: 'open',
              terrain: {
                tone: 'road',
                shape: [
                  [3, 5],
                  [4, 5],
                  [5, 5],
                ],
              },
            },
          ],
        },
        {
          id: 'flood',
          label: 'Flood season',
          order: 30,
          surface: 'flood-banks',
          after: second,
          source: { volume: 'tides', section: 'Chapter 2', scene: 1, paragraph: 5 },
          features: [
            {
              id: 'span',
              name: 'Washout',
              at: [4, 5],
              access: 'closed',
              terrain: {
                tone: 'river',
                shape: [
                  [4, 4],
                  [4, 5],
                  [4, 6],
                ],
              },
            },
          ],
        },
        {
          id: 'ferry',
          label: 'Ferry days',
          order: 10,
          surface: 'ferry-banks',
          after: account,
          source: { volume: 'storms', section: 'Chapter 1', scene: 2, paragraph: 3 },
          features: [{ id: 'ferry-landing', name: 'Ferry Landing', at: [3, 5] }],
        },
      ],
      surveys: [
        {
          period: 'dry',
          surface: 'surveyed-banks',
          after: newSurvey,
          source: 'Later survey of the dry banks',
        },
      ],
    },
    {
      id: 'hollows',
      name: 'Chalk Hollows',
      bounds: [0, 0, 12, 20],
      after: second,
      source: 'Chalk Hollows sheet',
      periods: [
        {
          id: 'dry',
          label: 'Chalk Hollows sheet',
          order: 1,
          surface: 'chalk-hollows',
          after: second,
          source: 'Chalk Hollows sheet',
          features: [{ id: 'span', name: 'White Shelf', at: [4, 5] }],
        },
      ],
    },
  ],
  passages: [
    {
      id: 'crack',
      name: 'Crack in the chalk',
      certainty: 'stated',
      after: second,
      source: { volume: 'tides', section: 'Chapter 2', scene: 2, paragraph: 2 },
      legs: [
        {
          space: 'banks',
          period: 'flood',
          points: [
            [2, 5],
            [4, 5],
          ],
        },
        {
          space: 'hollows',
          period: 'dry',
          points: [
            [4, 5],
            [7, 5],
          ],
        },
      ],
    },
    {
      id: 'rumour',
      name: 'Rumoured passage',
      certainty: 'reported',
      after: first,
      source: { volume: 'tides', section: 'Chapter 1', scene: 1, paragraph: 3 },
      legs: [
        {
          space: 'banks',
          period: 'dry',
          points: [
            [2, 6],
            [4, 6],
          ],
        },
        {
          space: 'hollows',
          period: 'dry',
          points: [
            [4, 6],
            [7, 6],
          ],
        },
      ],
    },
  ],
} satisfies MapSpaceReview;

const snapshotAt = (position: typeof first) => compileMapSpaces(estuary, tale, position);
const banks = (period: string) => ({ series: estuary.id, space: 'banks', period });
const hollows = { series: estuary.id, space: 'hollows', period: 'dry' };

test('compile strips undisclosed sheets, periods, features and passages before view selection', () => {
  const early = snapshotAt(first);
  assert.deepEqual(
    early.spaces.map((space) => space.id),
    ['banks'],
  );
  assert.deepEqual(
    early.spaces[0].periods.map((period) => period.id),
    ['dry'],
  );
  assert.deepEqual(early.passages, []);
  assert.doesNotMatch(
    JSON.stringify(early),
    /Chalk|Washout|flood-banks|Ferry|Crack|surveyed-banks|Rumoured|"order"/,
  );
  for (const choice of [hollows, banks('flood')]) {
    const view = resolveMapSpace(early, choice)!;
    assert.equal(view.space.id, 'banks');
    assert.equal(view.view.surface, 'dry-banks');
    assert.equal(view.view.features[0].access, 'open');
    assert.deepEqual(view.passages, []);
  }
});

test('a known passage connects two local legs and keeps equal coordinates scoped to their own map', () => {
  const later = snapshotAt(second);
  const river = resolveMapSpace(later)!;
  const chalk = resolveMapSpace(later, hollows)!;
  assert.notDeepEqual(river.space.bounds, chalk.space.bounds);
  assert.equal(river.view.features[0].id, chalk.view.features[0].id);
  assert.deepEqual(river.view.features[0].at, chalk.view.features[0].at);
  assert.equal(river.view.features[0].name, 'Washout');
  assert.equal(chalk.view.features[0].name, 'White Shelf');
  assert.equal(chalk.view.features[0].access, undefined);
  assert.deepEqual(chalk.passages, [tale.passages[0]]);
  assert.deepEqual(river.passages, [tale.passages[0]]);
  assert.deepEqual(resolveMapSpace(later, banks('dry'))!.passages, []);
  assert.equal(resolveMapSpace(later, { ...hollows, series: 'another-series' })!.space.id, 'banks');
});

test('a later account inserts an earlier view without replacing the latest known state', () => {
  const early = snapshotAt(first);
  const before = snapshotAt(storms);
  assert.deepEqual(
    resolveMapSpace(before)!.space.periods.map((period) => period.id),
    ['dry', 'flood'],
  );
  const after = snapshotAt(account);
  assert.deepEqual(
    resolveMapSpace(after)!.space.periods.map((period) => period.id),
    ['ferry', 'dry', 'flood'],
  );
  assert.equal(resolveMapSpace(after)!.view.id, 'flood');
  assert.equal(resolveMapSpace(after)!.view.features[0].terrain?.tone, 'river');
  assert.equal(resolveMapSpace(after, banks('dry'))!.view.features[0].terrain?.tone, 'road');
  assert.deepEqual(resolveMapSpace(after, banks('ferry'))!.view.after, account);
  assert.equal(resolveMapSpace(after, banks('ferry'))!.view.features[0].name, 'Ferry Landing');
  assert.deepEqual(after.position, account);
  assert.equal(resolveMapSpace(before, banks('ferry'))!.view.id, 'flood');
  assert.deepEqual(snapshotAt(first), early);
});

test('a better survey changes surface and records its own source without adding a history stop', () => {
  const before = resolveMapSpace(snapshotAt(account), banks('dry'))!;
  const after = resolveMapSpace(snapshotAt(newSurvey), banks('dry'))!;
  assert.equal(before.view.surface, 'dry-banks');
  assert.equal(after.view.surface, 'surveyed-banks');
  assert.deepEqual(after.view.survey, { after: newSurvey, source: 'Later survey of the dry banks' });
  assert.equal(after.view.source, before.view.source);
  assert.deepEqual(after.view.features, before.view.features);
  assert.deepEqual(
    after.space.periods.map((period) => period.id),
    before.space.periods.map((period) => period.id),
  );
});

test('a later release or out-of-bounds endpoint cannot register a crossing', () => {
  const witnessed = tale.passages[0];
  const missingEndpoint: MapSpaceReview = {
    ...tale,
    passages: [
      { ...witnessed, after: first },
      {
        ...witnessed,
        id: 'outside',
        legs: [
          witnessed.legs[0],
          {
            ...witnessed.legs[1],
            points: [
              [4, 5],
              [20, 5],
            ],
          },
        ],
      },
    ],
  };
  assert.deepEqual(compileMapSpaces(estuary, missingEndpoint, first).passages, []);
  assert.deepEqual(
    compileMapSpaces(estuary, missingEndpoint, second).passages.map((passage) => passage.id),
    ['crack'],
  );
  assert.throws(() => snapshotAt({ ...first, checkpoint: 'chapter-404' }), /Unknown reading position/);
});
