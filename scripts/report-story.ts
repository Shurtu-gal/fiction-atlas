import { type Reading } from '../engine/reading/reading.ts';
import { fileFor } from '../series/malazan/checkpoints.ts';
import { readFile, writeFile } from 'node:fs/promises';
import { library } from '../series/malazan/library.ts';
import { geography } from '../series/malazan/geography.ts';
import type { Snapshot } from '../engine/series/atlas-types.ts';
import { storyCoverage } from '../engine/reading/coverage.ts';

// Only counts, book titles and references go into the public handoff.
// The evidence ledger belongs outside the reader-facing build.
const root = new URL('../', import.meta.url);
const chapters: string[] = [],
  stories: string[] = [],
  maps: string[] = [],
  queue: string[] = [];
let total = 0,
  reviewed = 0,
  pieces = 0,
  people = 0,
  forces = 0,
  journeys = 0,
  paths = 0;
for (const [i, volume] of library.entries()) {
  const end = volume.sections.at(-1)!.id;
  const payload = await readFile(new URL('public/' + fileFor(volume, end), root), 'utf8');
  const { entries, reading, checkpoint } = JSON.parse(payload) as Snapshot & { reading: Reading };
  if (reading.volume !== volume.id || checkpoint !== end)
    throw new Error('Wrong ending snapshot for ' + volume.id);
  const { coverage, plates, index, names } = reading;
  const charted =
    plates.reduce((n, p) => n + p.places.length, 0) +
    names.reduce((n, m) => n + m.maps.length, 0) +
    index.filter((n) => n.place).length;
  const lookup = index.filter((n) => !n.place).length;
  const scope = storyCoverage(volume, end, coverage);
  const range = (status: string) =>
    scope.groups
      .filter((g) => g.status === status)
      .map((g) => g.label)
      .join(', ') || '—';
  const book = i + 1 + '. ' + volume.title;
  chapters.push(
    '| ' +
      [
        book,
        coverage.reviewed.length + '/' + volume.sections.length,
        range('reviewed'),
        range('partial'),
        range('pending'),
      ].join(' | ') +
      ' |',
  );
  total += volume.sections.length;
  reviewed += coverage.reviewed.length;
  pieces += plates.length;
  const actors = entries.filter((e) => e.kind === 'character' || e.kind === 'army');
  const seen = actors.filter((e) => e.lastSeen);
  const units = seen.filter((e) => e.kind === 'army').length;
  const routes = entries.filter((e) => e.kind === 'route');
  const shown = routes.filter((e) => e.route?.points?.length || e.route?.regional);
  const reported = routes.filter((e) => e.route?.certainty === 'reported').length;
  const sites = entries.filter((e) => e.kind === 'place' && e.references.some((r) => !r.mention));
  const placed = sites.filter((e) => e.plot).length;
  const regional = sites.filter((e) => !e.plot && e.area).length;
  const unresolved = sites.filter((e) => !e.plot && !e.area);
  stories.push(
    '| ' +
      [
        book,
        seen.length - units,
        units,
        actors.length - seen.length,
        routes.length,
        reported,
        shown.length,
      ].join(' | ') +
      ' |',
  );
  maps.push(
    '| ' + [book, plates.length, charted, lookup, placed, regional, unresolved.length].join(' | ') + ' |',
  );
  people += seen.length - units;
  forces += units;
  journeys += routes.length;
  paths += shown.length;
  const gap = volume.sections.find((s) => !coverage.reviewed.includes(s.id));
  const candidates = unresolved
    .flatMap((e) => e.references.filter((r) => !r.mention && r.certainty !== 'reported'))
    .sort(
      (a, b) =>
        volume.sections.findIndex((s) => s.id === a.after) -
          volume.sections.findIndex((s) => s.id === b.after) || a.source.paragraph - b.source.paragraph,
    );
  const loc = candidates[0]?.source;
  queue.push(
    '- **' +
      book +
      '** — ' +
      (gap
        ? 'Resume at ' + gap.name
        : loc
          ? 'Recheck placement at ' +
            loc.section +
            ', scene ' +
            loc.scene +
            ', ¶' +
            loc.paragraph +
            (loc.volume ? ' (omnibus)' : ' (standalone)')
          : 'Recheck reported and unplaced sites') +
      '.',
  );
}
const lines = [
  '# Malazan atlas · coverage by volume',
  '',
  'The first pass covers **' +
    reviewed +
    ' of ' +
    total +
    ' reading sections**. The ten opening positions bring the selector to ' +
    (total + 10) +
    ' checkpoints. Counts come from the final snapshot of each volume. No plot details appear here.',
  '',
  'A reviewed section has scene annotations checked against the local edition. A scene can contain several encounters. Section coverage does not certify every name, movement or change of allegiance. Independent checks sample the evidence.',
  '',
  '## Reading progress',
  '',
  '| Volume | Sections | Reviewed | Partial | Pending |',
  '| --- | ---: | --- | --- | --- |',
  ...chapters,
  '',
  '## Who and what can be followed',
  '',
  '| Volume | Characters seen¹ | Forces seen¹ | Mention or report only | Route entries | Reported routes | Drawn courses |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...stories,
  '',
  '¹ Counted once per card with a confirmed sighting in that book. Groups can represent members or remnants. The ten books contain ' +
    people +
    ' such character cards and ' +
    forces +
    ' force cards. Returning figures count again in a new volume. The total includes historical and unresolved sightings.',
  '',
  'Of ' +
    journeys +
    ' route cards, ' +
    paths +
    ' have a drawable course. Reported routes are included in the total. The remaining journeys have textual directions or a broad area only. A reader can follow the evidence without assuming a particular road or arrival.',
  '',
  '## Geography and precision',
  '',
  'The shared physical map has ' +
    geography.length +
    ' world anchors including ' +
    geography.filter((g) => g.kind === 'city').length +
    ' settlements. The ' +
    pieces +
    ' opening maps count two-page spreads once. The same feature printed on two maps counts twice. The table covers safe, transcribed names. Sensitive overprints and illegible marks are excluded.',
  '',
  '| Volume | Maps | Linked map names | Index only | Local sites | Area only | Unplaced sites |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...maps,
  '',
  'Linked names lead to a world feature, label path or local plan. Index-only names have a sheet reference. The final three columns count story setting cards. Local sites include approximate circles and insets. Unplaced sites include reports, unknown settings and places whose map connection still needs checking.',
  '',
  '## Where to resume',
  '',
  'Start with the first unreviewed section in each volume. Where the first pass has reached the end, the reference below points to the earliest non-report setting without a map link. Keep a site unplaced if the evidence only supports a description.',
  '',
  ...queue,
  '',
  'See [review and handoff](REVIEW.md) for test results, independent checks and outstanding work.',
  '',
];
await writeFile(new URL('COVERAGE.md', root), lines.join('\n'));
console.log({ reviewed, total, pieces, people, forces, journeys, paths });
