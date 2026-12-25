import type { Point } from '../../engine/series/atlas-types.ts';
import type { ChartName } from '../../engine/reading/chart-names.ts';

// 3.2, OPS/map2.jpg, quarter turn clockwise. The normalized 860×596
// drawing frame preserves the compass, wall facets and street relationships.
// The sheet supplies neither a survey scale nor the distance to the Catlin.
export const projectCapustan = ([x, z]: Point): Point => [60 + (x - 350) * 0.092, 23 + (z - 240) * 0.092];
const p = (x: number, z: number) => projectCapustan([x, z]);
const north = p(355, 77),
  east = p(562, 235),
  south = p(330, 396),
  west = p(148, 269);
export const gates = [north, east, south, west] as const;
export const circuit: Point[] = [
  north,
  p(450, 88),
  p(501, 150),
  p(534, 154),
  east,
  p(582, 319),
  p(523, 388),
  p(475, 390),
  p(450, 414),
  p(371, 410),
  p(362, 392),
  south,
  p(300, 394),
  p(285, 411),
  p(238, 410),
  p(149, 386),
  west,
  p(147, 227),
  p(185, 139),
  p(275, 101),
];
const square = p(331, 327),
  green = p(200, 155);
const fort = [east, p(596, 225), p(638, 217)];
const westCaravan = [west, p(93, 273), p(39, 282)];
const southCaravan = [south, p(301, 431), p(220, 469), p(163, 510)];
const coast = [south, p(369, 427), p(427, 457), p(481, 503)];
export const roads: Point[][] = [
  fort,
  westCaravan,
  southCaravan,
  coast,
  [south, p(330, 438), p(334, 520)],
  [north, p(355, 135), p(335, 192), p(293, 230), p(273, 278), square],
  [
    west,
    p(193, 272),
    p(256, 279),
    p(280, 304),
    square,
    p(390, 342),
    p(448, 320),
    p(484, 279),
    p(517, 260),
    east,
  ],
  [south, p(330, 362), square],
  [p(193, 272), p(207, 211), green],
  [p(215, 206), p(282, 215), p(335, 192), p(409, 179), p(464, 205), p(484, 279)],
  [p(252, 360), p(282, 346), square, p(360, 307), p(407, 285), p(484, 279)],
  [p(293, 230), p(352, 218), p(420, 200)],
  [p(273, 278), p(318, 246), p(410, 221)],
];
export const drums: Point[] = [
  p(190, 236),
  p(200, 321),
  p(250, 326),
  p(325, 298),
  p(326, 164),
  p(439, 227),
  p(468, 201),
  p(493, 188),
  p(514, 214),
  p(466, 170),
  p(468, 142),
  p(508, 324),
  p(488, 299),
  p(450, 342),
  p(528, 284),
  p(255, 237),
  p(234, 156),
];
export const insideTowers = [p(250, 364), p(365, 358)];
export const arch = p(361, 307);
export const cemeteries = [p(460, 274), p(462, 312)];
function guide(id: string, name: string, kind: ChartName['kind'], path: Point[], note: string): ChartName {
  return { id: 'capustan-' + id, name, kind, city: 'capustan', sheets: ['3.2'], path, note };
}
const span = ([x, z]: Point, r = 2.2): Point[] => [
  [x - r, z],
  [x + r, z],
];
export const capustanNames: ChartName[] = [
  ...['North', 'East', 'South', 'West'].map((side, i) =>
    guide(
      side.toLowerCase() + '-gate',
      side + ' Gate',
      'landmark',
      span(gates[i]),
      [
        'The entrance above the northern market.',
        'Fort Road leaves the eastern wall here.',
        'Several roads fan out from this entrance.',
        'West Caravan Road leads into the western market.',
      ][i],
    ),
  ),
  guide(
    'north-market',
    'New North Market Concourse',
    'district',
    span(p(355, 129), 5),
    'Below North Gate in the central part of the northern ward.',
  ),
  guide(
    'west-market',
    'New West Market Concourse',
    'district',
    span(p(191, 274), 3.8),
    'Immediately inside West Gate.',
  ),
  guide(
    'east-market',
    'New East Market Concourse',
    'district',
    span(p(518, 259), 3.7),
    'The eastern market meets the road from East Gate.',
  ),
  guide('green', 'The Green', 'district', span(green), 'A green space against the northwestern wall.'),
  guide(
    'square',
    'Inner Square',
    'district',
    span(square, 3.4),
    'The central open space north of South Gate.',
  ),
  guide('fort', 'Fort Road', 'road', fort, 'The short approach east of East Gate.'),
  guide(
    'west-road',
    'West Caravan Road',
    'road',
    [...westCaravan].reverse(),
    'The westward approach from West Gate.',
  ),
  guide(
    'south-road',
    'South Caravan Road',
    'road',
    [...southCaravan].reverse(),
    'The southwestern branch beyond South Gate.',
  ),
  guide('coast', 'Coast Road', 'road', coast, 'The road runs southeast from South Gate.'),
  guide(
    'west-tower',
    'West Inside Tower',
    'landmark',
    span(insideTowers[0]),
    'The western of two inside towers above the southern wall.',
  ),
  guide(
    'east-tower',
    'East Inside Tower',
    'landmark',
    span(insideTowers[1]),
    'The eastern inside tower stands northeast of South Gate.',
  ),
  guide(
    'cemeteries',
    'Cemeteries',
    'district',
    cemeteries,
    'Two adjacent sites on the east side of the central streets.',
  ),
  guide('arch', 'Arch', 'landmark', span(arch), 'The arch beside Inner Square.'),
];
