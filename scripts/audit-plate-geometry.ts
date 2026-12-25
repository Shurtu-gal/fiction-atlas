import { fileFor } from '../series/malazan/checkpoints.ts';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { along, type MapName } from '../engine/reading/chart-names.ts';
import type { Reading } from '../engine/reading/reading.ts';
import { waterLineDistance } from '../engine/terrain/water.ts';
import { geography } from '../series/malazan/geography.ts';
import { library } from '../series/malazan/library.ts';
import { canopyAt } from '../series/malazan/scene/world-art.ts';
import { chartWater } from '../series/malazan/water-world.ts';
import { landforms, worldWaterNoise } from '../series/malazan/water-world-controls.ts';

const build = process.argv[2] ?? 'dist';
const places = new Map(geography.map((place) => [place.id, place]));
let seed = 460917;
const water = chartWater(
  () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296,
  worldWaterNoise,
);
const waterFeatures = new Map(water.features.map((feature) => [feature.id, feature]));

// Source-based classification of the three reviewed sheets. Names left over
// from this baseline require manual review after additions to the inventory.
const reviews = {
  '2.1': {
    'Island or coastal names': ['Olen Brae', 'Skara Brae'],
    Terrain: ['Bandiko Desert', 'Path’apur Mountains'],
    'Settlement marks': [
      'Ahel Tapur',
      'Ashok',
      'Asmar',
      'Bakun',
      'Bylan',
      'Caron Tepasi',
      'Dhan',
      'Dobre',
      'Erjo',
      'Gallada',
      'Guran',
      'Halaf',
      'Hatra',
      'Jamdat',
      'Kaliban',
      'Kansu',
      'Kot Ghul',
      'Lato Revae',
      'Longshan',
      'Lothal',
      'Noh',
      'Pan’potsun',
      'Rang',
      'Rutu Jelba',
      'Sarpachiya',
      'Sarsa',
      'Sialk',
      'Tarxian',
      'Taxila',
      'Teppes',
      'Tilil',
    ],
  },
  '2.2': {
    'Watercourses and spring': ['Bakun River', 'Dryj Spring', 'River P’atha', 'Somo', 'Tep River'],
    Roads: ['Bakun Road', 'Old Halaf Road', 'Tapur Road'],
    'Terrain and other sites': [
      'Ca’mon',
      'Gelor Ridge',
      'Gilar Oasis',
      'Irishmon',
      'Ladoron',
      'Neth Oasis',
      'Qual Monastery',
      'Unet Monastery',
      'Vin’til Basin',
    ],
    'Settlement marks': [
      'Asmar',
      'Bakra',
      'Bat’rol',
      'Caron Tepasi',
      'Devral',
      'Ebi',
      'Guran',
      'Halaf',
      'Iara',
      'Keff',
      'Lador',
      'Lenoh',
      'Lod',
      'Manot',
      'Melm',
      'Narthi',
      'Nohl',
      'Pit',
      'Rethar',
      'Sekal',
      'Setren',
      'Sialk',
      'Teppes',
      'Uthor',
      'Vrek',
    ],
  },
  '7.1': {
    Island: ['Ridge Island'],
    'Coastal or water features': [
      'Blueglow Point',
      'Fent Reach',
      'Hyacinth Passage',
      'Hyacinth Reach',
      'Mawkesh Strait',
      'Moon Bay',
      'Peaks Bay',
      'Reach Inlet',
      'Sea Iban',
      'The Preserve',
    ],
    Terrain: ['Akryn Corridor'],
    'Settlement or small site marks': [
      'Beller',
      'Bridle',
      'Deal',
      'Ender',
      'Feint',
      'Fire',
      'Goss',
      'Harness',
      'Karn',
      'Karyx',
      'Korshenn',
      'Krass',
      'Lenth',
      'Mawkesh',
      'Miner Sluice',
      'Obertull',
      'Old Gedure',
      'Old Katter',
      'Olived',
      'Ouster',
      'Pearls',
      'Peck',
      'Port',
      'Rance',
      'Roster',
      'Sadon',
      'Santchur',
      'Stall',
      'Tallis',
      'Truce',
      'Twill',
      'Wend',
    ],
  },
};

function suspectBaseline(guide: MapName) {
  const wet = ['water', 'river', 'canal'].includes(guide.kind);
  if (!wet && !['island', 'wood'].includes(guide.kind)) return false;
  const samples = Array.from({ length: 9 }, (_, i) => along(guide.path, (i + 1) / 10));
  return samples.some(
    (point) =>
      water.shoreDistance(...point) > 0 !== wet || (guide.kind === 'wood' && canopyAt(...point) <= 0.15),
  );
}

const output: string[] = [];
const sheetRows: string[] = [];
for (const [i, book] of library.entries()) {
  const { reading }: { reading: Reading } = JSON.parse(
    readFileSync(build + '/' + fileFor(book, 'start'), 'utf8'),
  );
  assert.equal(reading.volume, book.id);
  assert.equal(reading.checkpoint, 'start');
  for (const [j, plate] of reading.plates.entries()) {
    const sheet = `${i + 1}.${j + 1}`;
    const guides = reading.names.filter((name) => name.maps.includes(j + 1));
    const regional = guides.filter((name) => !name.city);
    const sheetOnly = reading.index
      .filter((entry) => entry.map === j + 1 && !entry.place)
      .map((entry) => entry.name);
    const cities = plate.places.filter((id) => places.get(id)?.kind === 'city').length;
    const towns = regional.filter((guide) => guide.kind === 'town').length;
    const flags = regional.filter(suspectBaseline);
    sheetRows.push(
      `| ${sheet} ${plate.title} | ${plate.places.length} | ${regional.length} | ${guides.length - regional.length} | ${cities} | ${towns} | ${sheetOnly.length} | ${flags.length} |`,
    );

    if (!(sheet in reviews)) continue;
    const review = reviews[sheet as keyof typeof reviews];
    const reviewed = Object.values(review).flat();
    assert.equal(new Set(reviewed).size, reviewed.length, sheet);
    output.push(`${sheet} sheet-only breakdown`);
    for (const [category, names] of Object.entries(review)) {
      output.push(`  ${category}: ${sheetOnly.filter((name) => names.includes(name)).length}`);
    }
    const unclassified = sheetOnly.filter((name) => !reviewed.includes(name));
    if (unclassified.length) output.push(`  Unclassified: ${unclassified.join(', ')}`);
    const reclassified = reviewed.filter((name) => !sheetOnly.includes(name));
    if (reclassified.length) output.push(`  Recheck former sheet-only entries: ${reclassified.join(', ')}`);
    if (flags.length) output.push(`  Baseline flags: ${flags.map((guide) => guide.name).join(', ')}`);

    if (sheet === '2.1') {
      const forest = places.get('arath-forest')!;
      const [x, z] = forest.at;
      const radius = Math.ceil(forest.radius ?? 0);
      let vegetationSamples = 0;
      let canopySamples = 0;
      for (let row = -radius; row <= radius; row++) {
        for (let column = -radius; column <= radius; column++) {
          if (Math.hypot(row, column) > radius) continue;
          vegetationSamples++;
          if (canopyAt(x + column, z + row) > 0.15) canopySamples++;
        }
      }
      output.push(
        `  ${forest.name} canopy at anchor: ${canopyAt(x, z).toFixed(2)}, nearby canopy: ${canopySamples}/${vegetationSamples}`,
      );
      const ridges = landforms[1].ranges ?? [];
      for (const guide of regional.filter((guide) => guide.kind === 'range')) {
        const point = along(guide.path, 0.5);
        const distances = ridges.map((ridge) => waterLineDistance(ridge, ...point));
        const nearest = Math.min(...distances);
        output.push(
          `  ${guide.name}: ${nearest.toFixed(1)} units from mainland spine ${distances.indexOf(nearest) + 1}`,
        );
      }
      for (const id of ['sepik', 'dhebel', 'otataral-island', 'clatar-sea', 'kokakal-sea']) {
        output.push(`  ${id} anchor: ${water.shoreDistance(...places.get(id)!.at) > 0 ? 'water' : 'land'}`);
      }
    }
    if (sheet === '2.2') {
      for (const id of ['sekala-river', 'seven-cities-west-river']) {
        const geometry = waterFeatures.get(id)?.geometry;
        if (geometry?.type !== 'line') continue;
        const length = geometry.points
          .slice(1)
          .reduce(
            (sum, [x, z], k) => sum + Math.hypot(x - geometry.points[k][0], z - geometry.points[k][1]),
            0,
          );
        output.push(`  ${id} authored centreline: ${length.toFixed(1)} chart units`);
      }
    }
  }
}

assert.equal(sheetRows.length, 20);
console.log('| Sheet | World | Regional | Local | City pins | Town rings | Sheet only | Baseline flags |');
console.log('|---|---:|---:|---:|---:|---:|---:|---:|');
console.log([...sheetRows, '', ...output].join('\n'));
