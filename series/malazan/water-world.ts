import { compileWater, roundWaterRing, traceWaterPath, type WaterFeature, type WaterPoint } from '../../engine/terrain/water.ts';
import { catlin, catlinHead, maiten } from './daru-water.ts';
import { azurControls, basinControls, campaignChannels } from './genabackis-water.ts';
import { additions, cuts, landforms, shoreline, waterways } from './water-world-controls.ts';

const chartSource = 'research/world-geography.md and research/*-plates.md';
const campaignSource = 'research/book-plates.md, Genabackis campaign plate';
const permanent = { source: chartSource, precision: 'schematic', release: 'permanent' } as const;
const campaign = { ...permanent, source: campaignSource };
const riverIds = ['idryn-river', 'idryn-north-fork', 'lether-river', 'lether-north-watercourse',
  'lether-white-point-west', 'lether-white-point-east', 'seven-cities-west-river', 'fist-west-river',
  'fist-south-river', 'lake-blessing-outlet', 'assail-south-river', 'karas-outlet', 'culvern-head',
  'culvern-river', 'maly-river', 'lether-south-watercourse'] as const;
const cutIds = ['crest-bay', 'silver-lake', 'owndos-sea', 'malyn-sea', 'otataral-sea', 'clatar-sea',
  'karas-sea', 'kokakal-sea', 'white-point-inlet', 'ero-lake', 'lake-seti', 'walk-sea', 'fist-sea',
  'black-water-strait', 'sea-of-gold', 'lake-blessing', 'black-sea', 'ouster-sea', 'dracons-sea',
  'bluerose-sea', 'kolanse-bay'] as const;
const closedBasins = new Set<string>([
  'silver-lake', 'owndos-sea', 'malyn-sea', 'clatar-sea', 'karas-sea', 'ero-lake', 'lake-seti', 'lake-blessing',
]);

function lake(id: string, ring: readonly WaterPoint[], importance: WaterFeature['importance'], anchor?: WaterPoint): WaterFeature {
  return { ...campaign, id, kind: 'lake', importance, anchor, geometry: { type: 'polygon', rings: [ring] } };
}

export const lakeAzurRing = roundWaterRing(azurControls);
export const campaignLakeRings = Object.entries(basinControls).map(([id, controls]) => ({ id, ring: roundWaterRing(controls) }));

// The first branch of the Culvern ends at a vertex of its main stem. The
// inherited Nazca notations for T/Q bends normally need only be sampled once.
const regionalRivers = waterways.map((path, i): WaterFeature => {
  const [points] = traceWaterPath(path);
  const id = riverIds[i];
  const connection = id === 'culvern-river' || id === 'culvern-head'
    ? [{ id: 'culvern-fork', vertex: points.findIndex(([x, z]) => x === 741.6 && z === 164.45) }] : undefined;
  return { ...permanent, id, kind: 'river', importance: id === 'idryn-north-fork' || id === 'lether-south-watercourse'
    ? 'ordinary' : 'major', geometry: { type: 'line', points, width: .68 }, connections: connection };
});

const lakes = [
  lake('lake-azur', lakeAzurRing, 'landmark', [701, 225]),
  ...campaignLakeRings.map(({ id, ring }) => lake(({ lead: 'lead-sea', greenwater: 'greenwater-lake', pilgrim: 'pilgrim-lake' } as Record<string,string>)[id]
    ?? 'campaign-lake-' + id, ring, 'ordinary')),
];

function campaignRiver(id: string, points: readonly WaterPoint[], junction: WaterFeature['connections'] = [], ordinary = false): WaterFeature {
  return { ...campaign, id, kind: 'river', importance: ordinary ? 'ordinary' : 'major',
    geometry: { type: 'line', points, width: .68 }, connections: junction };
}

const campaignRivers: WaterFeature[] = [
  campaignRiver('maiten-river', maiten),
  campaignRiver('catlin-river', catlin, [{ id: 'catlin-fork', vertex: 4 }]),
  campaignRiver('catlin-head', catlinHead, [{ id: 'catlin-fork', vertex: 3 }], true),
  ...Object.entries(campaignChannels).map(([id, points]) => {
    const connections = id === 'sogen' ? [{ id: 'sogen-fork', vertex: 7 }, { id: 'gend-fork', vertex: 13 }]
      : id === 'tributary' ? [{ id: 'sogen-fork', vertex: 0 }]
      : id === 'gend' ? [{ id: 'gend-fork', vertex: 4 }] : [];
    return campaignRiver(id === 'west' ? 'azur-west-inlet' : id + '-river', points, connections, id === 'tributary');
  }),
];

const oceanCuts = cuts.map((path, i): WaterFeature => {
  const id = cutIds[i];
  return { ...permanent, id, kind: closedBasins.has(id) ? 'lake' : 'inlet',
    importance: closedBasins.has(id) ? 'ordinary' : 'major', geometry: { type: 'polygon', rings: traceWaterPath(path) } };
});

const islands = additions.flatMap((path, index) => traceWaterPath(path).map((ring, part): WaterFeature => ({
  ...permanent, id: 'coastal-island-' + (index + 1) + '-' + (part + 1), kind: 'island',
  importance: 'major', geometry: { type: 'polygon', rings: [ring] },
})));

export const legacyRiverIds = riverIds;
export const chartInlandWater = [...lakes, ...oceanCuts, ...regionalRivers, ...campaignRivers, ...islands];

export function chartWater(random: () => number, noise: (x: number, z: number, seed: number) => number) {
  const coasts = landforms.map(({ coast }, i): WaterFeature => ({
    ...permanent, id: 'shore-' + (i + 1), kind: 'coast', importance: 'major',
    geometry: { type: 'polygon', rings: [shoreline(coast, random, noise)] },
  }));
  return compileWater([...coasts, ...chartInlandWater]);
}
