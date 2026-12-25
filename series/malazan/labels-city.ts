import { daruRoads } from './daru-roads.ts';
import { fossLocal, tenderAxis } from './daru-water.ts';
import type { ChartName } from '../../engine/reading/chart-names.ts';

// Local sheet coordinates, fitted to the drawn shore and four controls.
// These curves are guides for lettering, never assertions about a journey.
function city(
  id: string,
  name: string,
  kind: ChartName['kind'],
  path: ChartName['path'],
  note: string,
): ChartName {
  return { id, name, kind, path, sheets: ['1.2', '8.1'], city: 'darujhistan', note };
}
export const cityNames: readonly ChartName[] = [
  city(
    'high-gallows-hill',
    'High Gallows Hill',
    'hill',
    [
      [89, 61],
      [96, 60],
      [104, 62],
    ],
    'Hill 10 on the printed plan, southwest of hill 8 in the Estate District. The summit area is approximate.',
  ),
  city(
    'raven-hills',
    'Raven Hills',
    'range',
    [
      [53, 77],
      [69, 81],
      [82, 79],
      [97, 76],
    ],
    'The hills beyond the city’s southern roads. The map does not give surveyed heights.',
  ),
  city(
    'maiten-river',
    'Maiten River',
    'river',
    [
      [15, 68],
      [20, 57],
      [22, 46],
      [21, 34],
    ],
    'The river meets the lake west of the walled districts.',
  ),
  {
    ...city(
      'river-foss',
      'River Foss',
      'river',
      fossLocal.slice(0, -1),
      'The printed plan shows the Foss at Ridge and through the south wall beside the Marsh District. The inner-city reach toward Daru Bay is schematic.',
    ),
    aliases: ['Foss River'],
  },
  {
    ...city(
      'tender-island',
      'Tender Island',
      'island',
      tenderAxis,
      'The narrow island lies offshore beyond the mole, across a strip of water from Worrytown.',
    ),
    aliases: ['Tener', 'Tener Island'],
  },
  city(
    'daru-maiten',
    'Maiten',
    'district',
    [
      [3, 38],
      [9, 38.4],
      [16, 40],
    ],
    'The settlement on the far side of the Maiten River, beside the western approach.',
  ),
  city(
    'daru-cemetery',
    'Cemetery',
    'landmark',
    [
      [18.9, 67.5],
      [20.5, 66],
      [21.6, 64.5],
    ],
    'The burial ground west of Gadrobi Road and just above Cuttertown.',
  ),
  city(
    'daru-ridge',
    'Ridge',
    'landmark',
    [
      [45, 75.3],
      [48.2, 75.5],
      [51, 76],
    ],
    'At the Foss crossing where Foss Road meets Ridge Road.',
  ),
  city(
    'daru-raven',
    'Raven',
    'landmark',
    [
      [66, 77.1],
      [69.5, 77.3],
      [72, 77.4],
    ],
    'The junction where Ridge Road meets Hinter Road below the south wall.',
  ),
  city(
    'daru-urs',
    'Urs',
    'landmark',
    [
      [111, 67],
      [115, 67.1],
      [119, 67.25],
    ],
    'At the eastern fork of Hinter Road, below Gadar Quarry.',
  ),
  city(
    'gadar-quarry',
    'Gadar Quarry',
    'landmark',
    [
      [117, 51],
      [119, 52.4],
      [120, 53.5],
    ],
    'The quarry outside the eastern curtain wall, between Jatem’s Worry and Urs.',
  ),
  city(
    'daru-farms',
    'Farms',
    'plain',
    [
      [79, 87],
      [88, 86],
      [101, 86],
    ],
    'The field country beyond the Raven Hills. Individual plots are illustrative.',
  ),
  city(
    'daru-bay',
    'Daru Bay',
    'water',
    [
      [31, 31],
      [45, 24],
      [61, 19],
    ],
    'The open water between the western bank and the long lakefront.',
  ),
  city(
    'brownrun-bay',
    'Brownrun Bay',
    'water',
    [
      [13, 24],
      [19, 27],
      [26, 30],
    ],
    'The small bay at the Maiten mouth, west of Daru Bay.',
  ),
  city(
    'lakefront-district',
    'Lakefront District',
    'district',
    [
      [40, 42],
      [52, 38],
      [63, 35],
      [74, 32],
    ],
    'The central waterfront between the western districts and the inner tiers.',
  ),
  city(
    'gadrobi-district',
    'Gadrobi District',
    'district',
    [
      [28, 52],
      [36, 50],
      [45, 51],
    ],
    'The western district inside the wall, adjoining the Maiten approach.',
  ),
  city(
    'marsh-district',
    'Marsh District',
    'district',
    [
      [37, 60],
      [44, 62],
      [52, 62],
    ],
    'Inside the southern wall, west of the Daru District.',
  ),
  city(
    'daru-district',
    'Daru District',
    'district',
    [
      [51, 56],
      [60, 55],
      [68, 57],
    ],
    'The central districts inland of the lakefront and south of the second tier.',
  ),
  city(
    'estate-district',
    'Estate District',
    'district',
    [
      [85, 52],
      [94, 50],
      [105, 53],
    ],
    'The eastern district, inside the third tier wall.',
  ),
  city(
    'gadrobi-road',
    'Gadrobi Road',
    'road',
    daruRoads['gadrobi-road'],
    'The western road just outside the walled districts. Its course is schematic.',
  ),
  city(
    'foss-road',
    'Foss Road',
    'road',
    daruRoads['foss-road'],
    'The road below the Marsh District, between the southwestern approaches and Ridge Road.',
  ),
  city(
    'ridge-road',
    'Ridge Road',
    'road',
    daruRoads['ridge-road'],
    'The central outer road between Foss Road and Hinter Road.',
  ),
  city(
    'hinter-road',
    'Hinter Road',
    'road',
    daruRoads['hinter-road'],
    'The outer road following the southern wall toward the eastern districts.',
  ),
  city(
    'borthen-park',
    'Borthen Park',
    'landmark',
    [
      [70, 33],
      [76, 32],
      [83, 32],
    ],
    'The park marked 5 near the northeastern waterfront.',
  ),
  city(
    'worrytown',
    'Worrytown',
    'district',
    [
      [103, 28],
      [110, 26],
      [118, 25],
    ],
    'Outside the city wall along the northeastern shore.',
  ),
  city(
    'daru-mole',
    'Mole',
    'landmark',
    [
      [79, 14.6],
      [84, 17],
      [89, 19.5],
    ],
    'The breakwater projects into Lake Azur from the northeastern end of the lakefront. Its length is schematic.',
  ),
  city(
    'daru-light',
    'Lighthouse',
    'landmark',
    [
      [72, 16],
      [75, 15.8],
      [78, 15],
    ],
    'At the lakeward end of the mole, west of Tender Island.',
  ),
  city(
    'second-tier',
    'Second Tier Wall',
    'landmark',
    [
      [44, 53],
      [51, 56],
      [64, 53],
      [76, 49],
      [82, 42.4],
    ],
    'The curved wall separating the lakefront from the southern tier, turning toward the northeastern shore.',
  ),
  city(
    'third-tier',
    'Third Tier Wall',
    'landmark',
    [
      [82, 42.4],
      [86, 47.5],
      [89, 53],
      [91, 62],
      [96, 71],
    ],
    'The inner wall along the western side of the Estate District.',
  ),
  city(
    'cutter-lake-road',
    'Cutter Lake Road',
    'road',
    daruRoads['cutter-lake-road'],
    'The southwestern approach beside Cuttertown and the western end of Foss Road.',
  ),
  city(
    'jatems-worry-road',
    'Jatem’s Worry',
    'road',
    daruRoads['jatems-worry-road'],
    'The road continuing east beyond the Estate District. Only the city approach is drawn.',
  ),
  city(
    'daru-arms-quarter',
    'Arms Quarter',
    'landmark',
    [
      [49, 57],
      [53, 56],
      [57, 55],
    ],
    'Key 1, beside the Second Tier Wall near the centre of the city.',
  ),
  {
    ...city(
      'daru-warden-barracks',
      'Warden Barracks',
      'landmark',
      [
        [56, 63],
        [61, 63],
        [66, 62],
      ],
      'Key 2, in the Daru District inland of the Second Tier Wall. The exact footprint is unmarked.',
    ),
    aliases: ['City Watch'],
  },
  city(
    'cuttertown',
    'Cuttertown',
    'district',
    [
      [23, 76],
      [33, 79],
      [44, 79],
    ],
    'Outside the wall near the western end of Foss Road.',
  ),
];

export const cityIndex: Record<string, string[]> = Object.fromEntries(
  ['1.2', '8.1'].map((ref) => [
    ref,
    [
      'Maiten',
      'Cemetery',
      'Cutter Lake Road',
      'River Foss',
      'Ridge',
      'Raven',
      'Second Tier Wall',
      'Third Tier Wall',
      'Lighthouse',
      'Mole',
      'Tender Island',
      'Jatem’s Worry',
      'Gadar Quarry',
      'Urs',
      'Farms',
      'Arms Quarter',
      'Warden Barracks',
      'Quip’s Bar',
      'Despot’s Barbican',
    ],
  ]),
);
