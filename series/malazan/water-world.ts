import {
  compileWater,
  roundWaterRing,
  traceWaterPath,
  type WaterFeature,
  type WaterPoint,
} from '../../engine/terrain/water.ts';
import { catlin, catlinHead, maiten } from './daru-water.ts';
import { azurControls, basinControls, campaignChannels } from './genabackis-water.ts';
import { additions, cuts, landforms, shoreline, waterways } from './water-world-controls.ts';

const chartSource = 'research/world-geography.md and research/*-plates.md';
const campaignSource = 'research/book-plates.md, Genabackis campaign plate';
const permanent = { source: chartSource, precision: 'schematic', release: 'permanent' } as const;
const campaign = { ...permanent, source: campaignSource };
const riverIds = [
  'idryn-river',
  'idryn-north-fork',
  'lether-river',
  'lether-north-watercourse',
  'lether-white-point-west',
  'lether-white-point-east',
  'seven-cities-west-river',
  'fist-west-river',
  'fist-south-river',
  'lake-blessing-outlet',
  'assail-south-river',
  'sekala-river',
  'culvern-river',
  'maly-river',
  'fools-river',
  'lether-south-watercourse',
  'patha-river',
  'tep-river',
  'bakun-river',
  'lower-merykh',
  'ero-outlet',
  'wickan-drainage',
  'wickan-south-fork',
  'dal-hon-west-watercourse',
  'upper-lether-river',
  'dracons-east-drainage',
  'akryn-watercourse',
  'hetok-lake-outlet',
  'estobanse-watercourse',
  'pelasiar-east-watercourse',
  'pelasiar-west-watercourse',
  'kolanse-east-watercourse',
  'himatan-north-fork',
  'himatan-south-fork',
  'green-river',
  'black-river',
  'reath-river',
] as const;
const cutIds = [
  'crest-bay',
  'silver-lake',
  'owndos-sea',
  'malyn-sea',
  'otataral-sea',
  'clatar-sea',
  'karas-sea',
  'kokakal-sea',
  'white-point-inlet',
  'ero-lake',
  'lake-seti',
  'walk-sea',
  'fist-sea',
  'black-water-strait',
  'sea-of-gold',
  'lake-blessing',
  'black-sea',
  'ouster-sea',
  'dracons-sea',
  'bluerose-sea',
  'kolanse-bay',
  'bluerose-eastern-arm',
  'hyacinth-passage',
  'hetok-basin',
  'pelasiar-sea',
  'tower-sea',
  'sea-of-chimes',
  'assail-west-bight',
] as const;
const closedBasins = new Set<string>([
  'silver-lake',
  'owndos-sea',
  'malyn-sea',
  'clatar-sea',
  'karas-sea',
  'ero-lake',
  'lake-seti',
  'lake-blessing',
  'hetok-basin',
]);

const tributaries = new Set<string>([
  'idryn-north-fork',
  'lether-south-watercourse',
  'tep-river',
  'bakun-river',
  'lower-merykh',
  'ero-outlet',
  'wickan-south-fork',
  'upper-lether-river',
  'hetok-lake-outlet',
  'himatan-north-fork',
  'himatan-south-fork',
  'black-river',
]);

function lake(
  id: string,
  ring: readonly WaterPoint[],
  importance: WaterFeature['importance'],
  anchor?: WaterPoint,
): WaterFeature {
  return { ...campaign, id, kind: 'lake', importance, anchor, geometry: { type: 'polygon', rings: [ring] } };
}

export const lakeAzurRing = roundWaterRing(azurControls);
export const campaignLakeRings = Object.entries(basinControls).map(([id, controls]) => ({
  id,
  ring: roundWaterRing(controls),
}));

// Exact shared vertices connect a tributary to the channel it feeds.
const riverJunctions: Partial<Record<(typeof riverIds)[number], readonly [string, WaterPoint][]>> = {
  'culvern-river': [['culvern-fork', [741.6, 164.45]]],
  'maly-river': [['culvern-fork', [741.6, 164.45]]],
  'idryn-river': [['ero-confluence', [535, 275]]],
  'ero-outlet': [['ero-confluence', [535, 275]]],
  'wickan-drainage': [['wickan-confluence', [555.4, 262]]],
  'wickan-south-fork': [['wickan-confluence', [555.4, 262]]],
  'lether-river': [['lether-upper-reach', [136, 359]]],
  'upper-lether-river': [['lether-upper-reach', [136, 359]]],
  'fist-west-river': [
    ['himatan-north-confluence', [456, 392]],
    ['himatan-south-confluence', [463.6, 395.9]],
  ],
  'himatan-north-fork': [['himatan-north-confluence', [456, 392]]],
  'himatan-south-fork': [['himatan-south-confluence', [463.6, 395.9]]],
};

const regionalRivers = waterways.map((path, i): WaterFeature => {
  const [points] = traceWaterPath(path);
  const id = riverIds[i];
  const connections = riverJunctions[id]?.map(([junction, [east, south]]) => ({
    id: junction,
    vertex: points.findIndex(([x, z]) => x === east && z === south),
  }));
  const tributary = tributaries.has(id);
  return {
    ...permanent,
    id,
    kind: 'river',
    importance: tributary ? 'ordinary' : 'major',
    geometry: { type: 'line', points, width: 0.68 },
    connections,
  };
});

// Share the channel used for the relief with the lettering. Anonymous
// upstream stretches can be cropped by the caller at a named junction.
export function channelGuide(id: (typeof riverIds)[number]) {
  const course = regionalRivers.find((r) => r.id === id)?.geometry;
  if (!course || course.type !== 'line') throw Error('Missing river ' + id);
  return course.points;
}

const lakes = [
  lake('lake-azur', lakeAzurRing, 'landmark', [701, 225]),
  ...campaignLakeRings.map(({ id, ring }) =>
    lake(
      (
        { lead: 'lead-sea', greenwater: 'greenwater-lake', pilgrim: 'pilgrim-lake' } as Record<string, string>
      )[id] ?? 'campaign-lake-' + id,
      ring,
      'ordinary',
    ),
  ),
];

function campaignRiver(
  id: string,
  points: readonly WaterPoint[],
  junction: WaterFeature['connections'] = [],
  ordinary = false,
): WaterFeature {
  return {
    ...campaign,
    id,
    kind: 'river',
    importance: ordinary ? 'ordinary' : 'major',
    geometry: { type: 'line', points, width: 0.68 },
    connections: junction,
  };
}

const campaignRivers: WaterFeature[] = [
  campaignRiver('maiten-river', maiten),
  campaignRiver('catlin-river', catlin, [{ id: 'catlin-fork', vertex: 4 }]),
  campaignRiver('catlin-head', catlinHead, [{ id: 'catlin-fork', vertex: 3 }], true),
  ...Object.entries(campaignChannels).map(([id, points]) => {
    const connections =
      id === 'sogen'
        ? [
            { id: 'sogen-fork', vertex: 7 },
            { id: 'gend-fork', vertex: 13 },
          ]
        : id === 'tributary'
          ? [{ id: 'sogen-fork', vertex: 0 }]
          : id === 'gend'
            ? [{ id: 'gend-fork', vertex: 4 }]
            : [];
    return campaignRiver(
      id === 'west' ? 'azur-west-inlet' : id + '-river',
      points,
      connections,
      id === 'tributary',
    );
  }),
];

// Draw the westward recess under Coral. Follow the two campaign
// sheets for the coastal opening, without importing the later city plan.
const coralBay: WaterFeature = {
  ...campaign,
  id: 'coral-bay',
  kind: 'inlet',
  importance: 'major',
  geometry: {
    type: 'polygon',
    rings: [
      roundWaterRing([
        [751.6, 248.7],
        [748, 249.55],
        [746, 250.45],
        [743.8, 250.8],
        [741.3, 249.6],
        [739, 249.32],
        [736.5, 249.9],
        [734.2, 251.2],
        [731.9, 252.7],
        [735, 252.5],
        [739.4, 251.5],
        [741.5, 251.6],
        [744.3, 252.6],
        [749, 253.25],
        [752, 254.4],
      ]),
    ],
  },
};

const oceanCuts = cuts.map((path, i): WaterFeature => {
  const id = cutIds[i];
  const rings = traceWaterPath(path);
  return {
    ...permanent,
    id,
    kind: closedBasins.has(id) ? 'lake' : 'inlet',
    importance: closedBasins.has(id) ? 'ordinary' : 'major',
    geometry: {
      type: 'polygon',
      rings: id === 'clatar-sea' || id === 'karas-sea' ? rings.map((ring) => roundWaterRing(ring, 5)) : rings,
    },
  };
});

const islands = additions.flatMap((path, index) =>
  traceWaterPath(path).map(
    (ring, part): WaterFeature => ({
      ...permanent,
      id: 'coastal-island-' + (index + 1) + '-' + (part + 1),
      kind: 'island',
      importance: 'major',
      geometry: {
        type: 'polygon',
        rings: [index >= 14 || (index >= 5 && index <= 11) ? roundWaterRing(ring, 4) : ring],
      },
    }),
  ),
);

export const legacyRiverIds = riverIds;
export const chartInlandWater = [
  ...lakes,
  coralBay,
  ...oceanCuts,
  ...regionalRivers,
  ...campaignRivers,
  ...islands,
];

export function chartWater(random: () => number, noise: (x: number, z: number, seed: number) => number) {
  const coasts = landforms.map(
    ({ coast }, i): WaterFeature => ({
      ...permanent,
      id: 'shore-' + (i + 1),
      kind: 'coast',
      importance: 'major',
      geometry: { type: 'polygon', rings: [shoreline(coast, random, noise)] },
    }),
  );
  return compileWater([...coasts, ...chartInlandWater]);
}
