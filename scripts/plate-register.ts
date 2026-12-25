import { type Reading } from '../engine/reading/reading.ts';
import { fileFor } from '../series/malazan/checkpoints.ts';
// Audit what is actually published. Store the result outside the reader so a
// search in an early volume cannot accidentally import future sheet keys.
import { readFileSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { library } from '../series/malazan/library.ts';
import { geography } from '../series/malazan/geography.ts';
import { platesByBook } from '../series/malazan/plate-index.ts';
import { along } from '../engine/reading/chart-names.ts';
import { chartWater } from '../series/malazan/water-world.ts';
import { worldWaterNoise } from '../series/malazan/water-world-controls.ts';
import { canopyAt } from '../series/malazan/scene/world-art.ts';

const rules: Record<string, string> = {
  '1.1': 'Departure arrows establish bearings. Exclude the campaign key, battles and occupation boundaries.',
  '1.2':
    'Keep keyed sites with story references at sheet precision here. Release their sightings separately. Private holdings remain in the research inventory.',
  '2.1':
    'The regional fit preserves coasts and highlands. Small inland dots lack a reliable local fit. Keep clipped lettering in the notes.',
  '2.2':
    'The coast compresses the lake rim. Keep small settlements, isolated springs and roads on this sheet. Exclude the march line and event symbols.',
  '2.3':
    'Use the hills and sea for registration. Keep ambiguous settlement and side-channel positions textual. Exclude the march and crossings marked as events.',
  '3.1':
    'Recheck the coastline independently of 1.1. The omitted east-coast settlement receives no attribution here. Exclude the war key.',
  '3.2':
    'Fit the roads to the gates and the arch to the square. Exclude camps, named holdings and changing military uses.',
  '4.1':
    'Resolve the highland and sea variants. Preserve unresolved inlets and archipelago lettering. Exclude off-sheet arrows.',
  '4.2':
    'Use the two ports and lake entrances. Minor woods, side branches and crowded crossings lack independent controls. Exclude political subtitles.',
  '4.3':
    'The oasis has a regional host only. The printed league scale cannot register individual landmarks to the continent. Hold back changing sites and camp keys.',
  '5.1':
    'Use the shore and river controls. Several local cuts and settlements lack separate footprints. Exclude forts and tribal boundaries.',
  '5.2':
    'Registered wards and canals share a local frame. The clipped wall lacks a usable outline. Omit residences and story-sensitive institutions.',
  '6.1':
    'The ice and small settlements lack reliable local bounds. Keep them textual. Ignore arrows and campaign state.',
  '6.2': 'Confirm common coast labels against 2.1. Do not restore lettering cropped out of this printing.',
  '6.3':
    'The fork constrains the two walks. Keep ambiguous names and offshore islets at plate precision. Omit keyed residences and the date.',
  '7.1':
    'Separate the island from its continental namesake. The generalised coast cannot resolve every cove and town. Keep political control out of the physical layer.',
  '8.1':
    'Use the same city frame as 1.2. Keep the printed key distinct from revealed character and movement evidence.',
  '8.2':
    'Register the bay and city only. The later wall, tracks and changed districts cannot be projected back onto the earlier plan.',
  '9.1':
    'Check repeated names against this printing. Preserve duplicate citations without multiplying landmarks. Exclude changing political control.',
  '10.1':
    'The province uses its regional anchor. The title, pass and desert do not establish independent positions. Hold back military markers.',
};
let seed = 460917;
const water = chartWater(
  () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296,
  worldWaterNoise,
);
const table: string[] = [],
  sections: string[] = [];
const total = [0, 0, 0, 0, 0];
const sort = (items: string[]) => items.sort((a, b) => a.localeCompare(b, 'en')).join(' · ');
const add = (kind: string, items: string[]) =>
  items.length && sections.push('**' + kind + '**  ', sort(items), '');
for (const [i, book] of library.entries()) {
  const { reading: r }: { reading: Reading } = JSON.parse(
    readFileSync('dist/' + fileFor(book, 'start'), 'utf8'),
  );
  assert.deepEqual(r.plates, platesByBook[i]);
  for (const [j, plate] of r.plates.entries()) {
    const key = i + 1 + '.' + (j + 1);
    const review = [2, 4, 6].includes(i + 1) ? 'north' : [1, 3, 8].includes(i + 1) ? 'east' : 'west';
    const places = plate.places.map((id) => {
      const p = geography.find((g) => g.id === id);
      assert.ok(p, key + ' ' + id);
      return p.name;
    });
    const guides = r.names.filter((n) => n.maps.includes(j + 1));
    const regional = guides.filter((n) => !n.city);
    for (const f of regional) {
      const p = along(f.path, 0.5);
      assert.equal(
        water.shoreDistance(...p) > 0,
        ['river', 'water', 'canal'].includes(f.kind),
        key + ' ' + f.name,
      );
      if (f.kind === 'wood') assert.ok(canopyAt(...p) > 0.15, f.name);
    }
    const local = guides.filter((n) => n.city);
    const names = r.index.filter((n) => n.map === j + 1);
    const aliases = names
      .filter((n) => n.place)
      .map((n) => {
        assert.ok(plate.places.includes(n.place!));
        return n.name + ' → ' + geography.find((g) => g.id === n.place)!.name;
      });
    const unresolved = names.filter((n) => !n.place).map((n) => n.name);
    const counts = [places.length, regional.length, local.length, aliases.length, unresolved.length];
    counts.forEach((n, k) => (total[k] += n));
    assert.ok(rules[key]);
    table.push('| ' + key + ' · ' + plate.title + ' | ' + counts.join(' | ') + ' |');
    sections.push(
      '## ' + key + ' · ' + plate.title,
      '',
      plate.reference +
        ' · [Plate review](review-' +
        review +
        '.md) · [Transcription](labels-' +
        (['1.2', '8.1'].includes(key) ? 'city' : review) +
        '.md)',
      '',
      rules[key],
      '',
    );
    add('World destinations', places);
    add(
      'Regional guides',
      regional.map((n) => n.name),
    );
    add(
      'Local plan',
      local.map((n) => n.name),
    );
    add('Printed aliases', aliases);
    add(
      'Additional lookup forms',
      guides.flatMap((n) => (n.aliases ?? []).map((a) => a + ' → ' + n.name)),
    );
    add('On the sheet only', unresolved);
  }
}
assert.equal(table.length, 20);
const result = [
  '# Opening plate register',
  '',
  'Generated by `node scripts/plate-register.ts` from the built opening checkpoints. [Edition and plate filenames](book-plates.md). Read the linked reviews for ambiguous readings, excluded marks and the limits of each fit. This register contains later book names and stays outside the reader.',
  '',
  'Counts are occurrences across printings. A world destination may be a host region. A local guide belongs to its own city frame. A sheet-only entry opens a source reference. The regional check samples land or water and woodland density at each guide midpoint. It does not verify the full shape or survey accuracy.',
  '',
  '| Sheet | World | Regional | Local | Alias | Sheet only |',
  '|---|---:|---:|---:|---:|---:|',
  ...table,
  '| Total | ' + total.join(' | ') + ' |',
  '',
  ...sections,
]
  .join('\n')
  .replace(/ +$/gm, '');
const path = 'series/malazan/research/plate-register.md';
if (process.argv.includes('--check'))
  assert.ok(result === readFileSync(path, 'utf8'), 'Refresh the register after reviewing the plate changes');
else writeFileSync(path, result);
console.log('20 sheets checked, totals', total);
