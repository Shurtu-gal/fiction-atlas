import type { Panel, Point, Terrain } from '../../engine/series/atlas-types.ts';
import field from './art/relief-10.json' with { type: 'json' };
import details from './art/details-10.json' with { type: 'json' };
import blackened from './art/relief-1023.json' with { type: 'json' };
import fragments from './art/details-1023.json' with { type: 'json' };
import riven from './art/relief-1025.json' with { type: 'json' };
import earthworks from './art/details-1025.json' with { type: 'json' };
import valley from './art/relief-3.json' with { type: 'json' };
import outcrops from './art/details-3.json' with { type: 'json' };
import hillside from './art/relief-324.json' with { type: 'json' };
import gate from './art/details-324.json' with { type: 'json' };
import avenueField from './art/relief-220.json' with { type: 'json' };
import cedars from './art/details-220.json' with { type: 'json' };
import laterAvenue from './art/relief-224.json' with { type: 'json' };
import laterVillage from './art/details-224.json' with { type: 'json' };
import dry from './art/relief-424.json' with { type: 'json' };
import grove from './art/details-424.json' with { type: 'json' };
import inundated from './art/relief-426.json' with { type: 'json' };
import coral from './art/details-426.json' with { type: 'json' };

// This registry is only imported by the compiler. A frontispiece can include
// a revealing site that has no place on the reader's neutral physical chart.
const after = 'chapter-5';
const source = { volume: 'the-crippled-god', section: 'Chapter 5', scene: 4, paragraph: 195, end: 207 };
export const neck: Point[] = [
  [0, 0],
  [21, 0],
  [23, 11],
  [31, 22],
  [29, 34],
  [35, 44],
  [41, 45],
  [44, 36],
  [51, 28],
  [56, 25],
  [66, 23],
  [75, 26],
  [81, 33],
  [84, 41],
  [82, 48],
  [85, 56],
  [81, 61],
  [73, 65],
  [63, 67],
  [55, 64],
  [47, 60],
  [42, 52],
  [34, 51],
  [31, 58],
  [37, 70],
  [46, 80],
  [54, 90],
  [0, 90],
];
const rim: Point[] = [
  [45, 44],
  [49, 33],
  [61, 27],
  [74, 30],
  [80, 38],
  [79, 51],
  [73, 60],
  [57, 61],
  [48, 54],
];
function landform(tone: Terrain['tone'], shape: Point[], height?: number): Terrain {
  return { tone, shape, height, source, after };
}
const summit: Panel = {
  id: 'great-spire',
  name: 'The Great Spire',
  period: 'Chapter 5',
  source,
  after,
  profile: 'headland',
  relief: { field, details, after, source },
  anchor: {
    at: [335.45, 391.55],
    radius: 1.2,
    certainty: 'approximate',
    evidence:
      'Opening map 1 places the Spire just east of Kolanse City. The cliff, narrow land bridge and stair are schematic.',
  },
  terrain: [
    landform('water', [
      [0, 0],
      [120, 0],
      [120, 90],
      [0, 90],
    ]),
    landform('land', neck),
    landform('cliff', rim, 14),
    landform(
      'ridge',
      [
        [4, 25],
        [15, 29],
        [25, 43],
        [24, 58],
        [14, 68],
        [6, 59],
      ],
      5,
    ),
  ],
};
const strike = { volume: 'memories-of-ice', section: 'Chapter 15', scene: 1, paragraph: 168, end: 182 };
const range = { ...strike, scene: 8, paragraph: 495, end: 497 };
const basin: Panel = {
  id: 'catlin-plain',
  name: 'Catlin plain',
  period: 'Chapter 15',
  source: strike,
  after: 'chapter-15',
  relief: { field: valley, details: outcrops, source: strike, after: 'chapter-15' },
  terrain: [
    {
      tone: 'land',
      shape: [
        [0, 0],
        [120, 0],
        [120, 90],
        [0, 90],
      ],
      after: 'chapter-15',
      source: strike,
    },
    {
      tone: 'cliff',
      shape: [
        [31, 64],
        [40, 49],
        [49, 50],
        [52, 62],
        [42, 69],
      ],
      height: 15,
      after: 'chapter-15',
      source: strike,
    },
    {
      tone: 'ridge',
      shape: [
        [1, 11],
        [27, 1],
        [87, 0],
        [116, 15],
        [92, 30],
        [71, 24],
        [56, 31],
        [26, 21],
        [8, 29],
      ],
      height: 12,
      after: 'chapter-15',
      source: range,
    },
  ],
};
const entrance = { volume: 'memories-of-ice', section: 'Chapter 24', scene: 2, paragraph: 48, end: 49 };
const highRoad = { ...entrance, scene: 8, paragraph: 310, end: 319 };
const rise = { ...entrance, scene: 14, paragraph: 572, end: 573 };
const approach: Panel = {
  id: 'coral-approach',
  name: 'Northern approach to Coral',
  period: 'Chapter 24',
  profile: 'approach',
  source: entrance,
  after: 'chapter-24',
  anchor: {
    at: [744, 247.535],
    radius: 3.8,
    certainty: 'approximate',
    evidence:
      'North of Coral. The mountain lies west of the road. A single bridge spans the dry ditch. The buildings and distances are illustrative.',
  },
  relief: { field: hillside, details: gate, after: 'chapter-24', source: entrance },
  terrain: [
    {
      tone: 'land',
      shape: [
        [0, 0],
        [120, 0],
        [120, 90],
        [0, 90],
      ],
      after: 'chapter-24',
      source: entrance,
    },
    {
      tone: 'field',
      shape: [
        [41, 45],
        [79, 44],
        [112, 40],
        [108, 62],
        [39, 63],
      ],
      after: 'chapter-24',
      source: entrance,
    },
    {
      tone: 'ridge',
      shape: [
        [36, 34],
        [54, 30],
        [98, 32],
        [96, 39],
        [66, 38],
        [46, 41],
      ],
      height: 3,
      after: 'chapter-24',
      source: highRoad,
    },
    {
      tone: 'ridge',
      shape: [
        [43, 38],
        [51, 36],
        [55, 40],
        [50, 45],
        [43, 43],
      ],
      height: 4,
      after: 'chapter-24',
      source: rise,
    },
  ],
};
const arch = { volume: 'deadhouse-gates', section: 'Chapter 20', scene: 9, paragraph: 378, end: 379 };
const ramp = { ...arch, scene: 10, paragraph: 402, end: 402 };
const towers = { ...arch, scene: 10, paragraph: 437, end: 438 };
const avenue: Panel = {
  id: 'aren-way',
  name: 'Aren Way',
  period: 'Chapter 20',
  source: arch,
  after: 'chapter-20',
  profile: 'avenue',
  anchor: {
    at: [473.22, 154.7],
    radius: 2.6,
    certainty: 'approximate',
    evidence:
      'The opening map places Balahn northwest of Aren. The first third of the road descends. The eastern mounds and twin rows of cedars are schematic. Distances are compressed.',
  },
  relief: { field: avenueField, details: cedars, source: arch, after: 'chapter-20' },
  terrain: [
    {
      tone: 'land',
      shape: [
        [0, 0],
        [120, 0],
        [120, 90],
        [0, 90],
      ],
      source: arch,
      after: 'chapter-20',
    },
    {
      tone: 'road',
      shape: [
        [58, 8],
        [62, 8],
        [62, 78],
        [58, 78],
      ],
      source: arch,
      after: 'chapter-20',
    },
    {
      tone: 'ridge',
      shape: [
        [75, 13],
        [98, 9],
        [101, 32],
        [89, 66],
        [80, 67],
      ],
      height: 5,
      source: ramp,
      after: 'chapter-20',
    },
    {
      tone: 'building',
      shape: [
        [55, 75],
        [65, 75],
        [65, 79],
        [55, 79],
      ],
      source: towers,
      after: 'chapter-20',
    },
  ],
};
const shelf = { volume: 'house-of-chains', section: 'Chapter 24', scene: 1, paragraph: 4, end: 7 };
const water = { volume: 'house-of-chains', section: 'Chapter 26', scene: 18, paragraph: 554, end: 559 };
const island: Terrain = {
  tone: 'ridge',
  height: 7,
  shape: [
    [25, 68],
    [30, 65],
    [48, 71],
    [61, 72],
    [83, 68],
    [90, 65],
    [87, 71],
    [60, 80],
    [34, 76],
  ],
  after: 'chapter-24',
  source: shelf,
};
const oasis: Panel = {
  id: 'oasis-basin',
  name: 'The Basin at Pan’arak',
  period: 'Chapter 24',
  source: shelf,
  after: 'chapter-24',
  relief: { field: dry, details: grove, source: shelf, after: 'chapter-24' },
  terrain: [
    {
      tone: 'land',
      shape: [
        [0, 0],
        [120, 0],
        [120, 90],
        [0, 90],
      ],
      source: shelf,
      after: 'chapter-24',
    },
    island,
  ],
};
const laterBasin: Panel = {
  id: oasis.id,
  name: oasis.name,
  period: 'Chapter 26',
  source: water,
  after: 'chapter-26',
  relief: { field: inundated, details: coral, source: water, after: 'chapter-26' },
  terrain: [
    {
      tone: 'water',
      shape: [
        [24, 19],
        [77, 18],
        [95, 24],
        [93, 70],
        [62, 80],
        [29, 76],
      ],
      source: water,
      after: 'chapter-26',
    },
    island,
  ],
};
const crest = { volume: 'deadhouse-gates', section: 'Chapter 24', scene: 1, paragraph: 34, end: 38 };
const changedAvenue: Panel = {
  ...avenue,
  period: 'Chapter 24',
  source: crest,
  after: 'chapter-24',
  relief: { field: laterAvenue, details: laterVillage, source: crest, after: 'chapter-24' },
};
const burnt = { volume: source.volume, section: 'Chapter 23', scene: 60, paragraph: 1276, end: 1289 };
const afterBattle: Panel = {
  ...summit,
  period: burnt.section,
  source: burnt,
  after: 'chapter-23',
  anchor: {
    ...summit.anchor!,
    evidence:
      'The stone is scorched below the stair. The ice is already melting (scene 52, ¶1130–1132). Its broken edge is illustrative.',
  },
  relief: { field: blackened, details: fragments, source: burnt, after: 'chapter-23' },
};
const memorial = { volume: source.volume, section: 'Epilogue I', scene: 1, paragraph: 92 };
const finalCoast: Panel = {
  ...summit,
  period: memorial.section,
  source: memorial,
  after: 'epilogue-1',
  anchor: {
    ...summit.anchor!,
    evidence:
      'Three larger barrows and a smaller one stand below the fissured rock. Directions are unknown and spacing is compressed. The later extent of the ice is unknown.',
  },
  relief: { field: riven, details: earthworks, source: memorial, after: 'epilogue-1' },
};
export const changes: Panel[] = [laterBasin, changedAvenue, afterBattle, finalCoast];
export const hiddenSites = new Map([summit, basin, approach, avenue, oasis].map((site) => [site.id, site]));
