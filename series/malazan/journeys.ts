import type { Point, RegionalJourney } from '../../engine/series/atlas-types.ts';
import { line } from './letheras-plan.ts';

// Draw a regional trace only after checking the entire description. A
// mention, intended destination or named town never generates a segment.
// A version-specific key ties every trace to the exact original annotation.
const routes: Record<string, RegionalJourney> = {
  'memories-of-ice/chapter-20/193/Capustan west past the refugee camp': {
    path: [
      [739.72, 234.24],
      [738.78, 233.59],
      [737.65, 232.96],
      [736.5, 232.37],
    ],
    stops: [
      { index: 0, name: 'West of Capustan' },
      { index: 3, name: 'Road north of the river' },
    ],
    note: 'The camp is north of the road. Farther west the plain lies to the riders’ right and river bluffs to their left (¶202–203). The line gives direction only. The camp and its distance from the city are uncharted.',
  },
  'house-of-chains/chapter-21/437/Across the hills between two rivers': {
    path: [
      [469, 115.1],
      [473, 114.6],
      [478, 114.3],
      [482, 113.3],
    ],
    stops: [
      { index: 0, name: 'Western part of the plain' },
      { index: 3, name: 'Across the hills' },
    ],
    note: 'Only the broad eastward crossing of the northern plain is drawn. The line stops short of the ford described next (¶441). Neither river crossing has a fixed position here.',
  },
  'midnight-tides/chapter-20/182/High Fort to the gates of Letheras': {
    path: [
      [114.6, 322.6],
      [113.7, 325.4],
      [113.9, 329.5],
      [112.2, 336.4],
      [113.9, 341.8],
      [111, 350.5],
      [109.85, 359.1],
      [111.65, 363],
      [115, 366],
    ],
    stops: [
      { index: 0, name: 'High Fort area' },
      { index: 6, name: 'Brans Keep area' },
      { index: 8, name: 'Letheras' },
    ],
    note: 'At the gates the rider recalls taking survivors from High Fort to Brans Keep (¶187). The approach and entry are witnessed. The line between the three places is schematic. The gate is unnamed.',
  },
  'dust-of-dreams/chapter-16/182/Downstream on the Gress towards the Dracons Sea': {
    path: [
      [131, 375],
      [131.05, 376.32],
      [131.12, 377.45],
      [131.35, 378.38],
      [131.7, 379.2],
      [131.9, 380.05],
      [131.58, 381.11],
      [130.8, 382.29],
      [129.5, 383.5],
    ],
    stops: [
      { index: 0, name: 'Below the cataracts' },
      { index: 4, name: 'Downstream' },
      { index: 8, name: 'Towards the sea' },
    ],
    note: 'The barges are moving downstream between farmland on the west and grassland on the east. The reach is approximate. The journey is still in progress.',
  },
  'house-of-chains/chapter-3/20/From Silver Lake towards Culvern Crossing': {
    path: [
      [747.9, 150.6],
      [748.4, 151.2],
      [748.6, 152.2],
      [748.1, 153.15],
    ],
    stops: [
      { index: 0, name: 'Silver Lake area' },
      { index: 3, name: 'Towards Culvern Crossing' },
    ],
    note: 'The wagon leaves the lake. Only the direction toward the next crossing is shown here. The bends and the distance still to travel are unknown.',
  },
  'house-of-chains/chapter-3/124/Culvern Crossing to Ninsano Moat': {
    path: [
      [747.95, 154.1],
      [746.6, 155.8],
      [744.3, 157.3],
      [742.1, 158.35],
      [740.2, 158.7],
      [738.05, 158.25],
    ],
    stops: [
      { index: 0, name: 'Culvern Crossing' },
      { index: 5, name: 'Ninsano Moat' },
    ],
    note: 'Two river crossings in order on the wagon road. The interval is schematic and gives no intermediate camps.',
  },
  'house-of-chains/chapter-3/124/Ninsano Moat to Malybridge': {
    path: [
      [738.05, 158.25],
      [736, 158.4],
      [734.3, 157.85],
      [730.75, 157.2],
      [729.5, 158.05],
      [727.15, 158.85],
    ],
    stops: [
      { index: 0, name: 'Ninsano Moat' },
      { index: 5, name: 'Malybridge' },
    ],
    note: 'The enlarged map fixes the two settlements on different rivers. Only their order and relative placement are known.',
  },
  'house-of-chains/chapter-3/124/Malybridge through the gate of Tanys': {
    path: [
      [727.15, 158.85],
      [724, 158.4],
      [721.3, 159.25],
      [718.2, 159.35],
      [715.9, 160.25],
      [713.65, 162.3],
    ],
    stops: [
      { index: 0, name: 'Malybridge' },
      { index: 5, name: 'Tanys' },
    ],
    note: 'Seventeen days to the port on the east shore. The city gate and stopovers have no fixed coordinates.',
  },
  'house-of-chains/chapter-3/125/Across the Malyn Sea from Tanys': {
    path: [
      [712.4, 162.5],
      [711.2, 162.95],
      [709.5, 163.3],
      [707.2, 163.6],
      [705.15, 164.2],
      [703.9, 165.15],
    ],
    stops: [
      { index: 0, name: 'Off Tanys' },
      { index: 3, name: 'Malyn Sea' },
      { index: 5, name: 'Off Malyntaeas' },
    ],
    note: 'Four days and three nights across the sea. The two ports are printed on the map. The line joins the offshore approaches without assuming the ship’s heading.',
  },
  'gardens-of-the-moon/chapter-7/138/Pale to Jatem’s Worry': {
    path: [
      [700, 211],
      [705, 209],
      [710, 209.5],
      [715, 211],
      [719, 214],
      [720.7, 218],
      [721, 224],
      // Meet the eastern road on the registered city plate, outside the wall.
      [719, 229],
      [717.37, 233.34],
      [715.55, 232.92],
      [714.9, 233.03],
    ],
    stops: [
      { index: 0, name: 'Pale' },
      { index: 2, name: 'Southern Rhivi Plain' },
      { index: 8, name: 'Gadrobi Hills' },
      { index: 10, name: 'Jatem’s Worry' },
    ],
    note: 'The chapter gives the order of the crossings. The line east of the lake is schematic. The pass and individual camps are unknown.',
  },
  'gardens-of-the-moon/epilogue/45/Along Lake Azur toward Dhavran': {
    path: [
      [706, 230.8],
      [703, 232.1],
      [701, 230.2],
      [699, 229.2],
      [696.7, 230.1],
      [694, 230.5],
      [691, 228.5],
      [689, 225.8],
      [688, 223.4],
    ],
    stops: [
      { index: 0, name: 'Southern shore' },
      { index: 4, name: 'Along the bays' },
      { index: 8, name: 'Toward Dhavran' },
    ],
    note: 'The curve shows the direction of travel along the southern shore. Both ends are illustrative. The passage gives neither a precise position nor an arrival.',
  },
  'memories-of-ice/chapter-2/255/Darujhistan to Pale through the Divide': {
    path: [
      [714.49, 233.13],
      [715.9, 232.82],
      [719.5, 229.2],
      [722, 225],
      [727, 222],
      [732, 218],
      [727, 213],
      [720, 210.7],
      [709, 209.5],
      [700, 211],
    ],
    stops: [
      { index: 0, name: 'Darujhistan' },
      { index: 5, name: 'The Divide' },
      { index: 9, name: 'Pale' },
    ],
    note: 'A trade connection with a checkpoint at the pass. The endpoints and the pass are supported. Individual bends are illustrative.',
  },
  'the-bonehunters/prologue/1/Malaz Island to Kartool': {
    path: [
      [549.9, 319.4],
      [553, 317],
      [561, 314],
      [565, 311],
      [568, 306.2],
      [570, 302],
      [573, 296],
      [576, 291],
      [578, 289.6],
    ],
    stops: [
      { index: 0, name: 'Off Malaz Island' },
      { index: 4, name: 'Open water' },
      { index: 8, name: 'Kartool' },
    ],
    note: 'The opening identifies the vessel’s origin and port of arrival. The water passage between them is illustrative.',
  },
  'dust-of-dreams/chapter-16/183/East from Letheras across River Lether to the Gress River south of the Bluerose Range':
    {
      path: [
        [115, 366],
        [119, 365.5],
        [123, 364.6],
        [125.2, 364],
        [126.4, 365],
        [129.5, 368],
        [131, 371.5],
        [131, 375],
      ],
      stops: [
        { index: 0, name: 'Letheras' },
        { index: 3, name: 'River Lether crossing' },
        { index: 7, name: 'Gress River area' },
      ],
      note: 'The chapter places the embarkation south of the Bluerose Range, below cataracts. Neither the crossing nor the landing has a precise position. The route ends before the river journey.',
    },
};
export function regionalJourney(volume: string, after: string, paragraph: number, name: string) {
  return routes[[volume, after, paragraph, name].join('/')];
}

// Fit the witnessed part of a journey to the city plate. A route ending
// outside the last identified feature stops there, even after arrival.
interface CityTrace {
  city: string;
  path: Point[];
  note: string;
}
const streets: Record<string, CityTrace> = {
  'gardens-of-the-moon/chapter-7/28/Despot’s Barbican to the pier': {
    city: 'darujhistan',
    path: [
      [101, 48],
      [97.5, 49.25],
      [92.5, 49.55],
      [86, 47.5],
      [82, 42.5],
      [79, 38],
      [75, 31],
      [73.5, 27.2],
    ],
    note: 'The winding descent runs through the Spice Quarter. The plan places the gate and Majesty Hall (keys 7 and 6). The line ends on the approach to the water. The exact pier is uncertain.',
  },
  'reapers-gale/chapter-7/22/River bend to the imperial quays': {
    city: 'letheras',
    path: line(
      [326, 596],
      [350, 563],
      [361, 540],
      [356, 518],
      [382, 506],
      [410, 505],
      [439, 519],
      [474, 536],
      [508, 529],
      [514, 511],
    ),
    note: 'Approximate reach. The northern docks and river bend are on the plan. The fleet’s precise berths are unknown.',
  },
  'reapers-gale/chapter-11/517/Bridge to the alley by the Tolls Repository': {
    city: 'letheras',
    path: line(
      [706, 459],
      [697, 439],
      [688, 419],
      [681, 403],
      [697, 389],
      [680, 376],
      [650, 397],
      [626, 410],
      [604, 425],
    ),
    note: 'The crossing, right turn and cut to the left follow the text. The bridge and alley are schematic. The repository is visible from the alley.',
  },
  'reapers-gale/chapter-11/537/From the repository towards the Eternal Domicile': {
    city: 'letheras',
    path: line([604, 425], [581, 417], [557, 424], [541, 431]),
    note: 'The two landmarks set the direction. The route ends short of the residence.',
  },
  'reapers-gale/chapter-24/870/From Creeper District to the muddy bank': {
    city: 'letheras',
    path: line([603, 245], [616, 261], [610, 275], [621, 291]),
    note: 'An approach from the northern district to the bank. Individual streets are schematic.',
  },
  'toll-the-hounds/chapter-3/139/Past Despot’s Barbican and around High Gallows Hill to Sirik’s estate': {
    city: 'darujhistan',
    path: [
      [105, 46],
      [101, 48],
      [99.7, 50.3],
      [100.4, 53.2],
      [102.6, 56.8],
      [103.45, 59.1],
      [103.9, 62],
    ],
    note: 'The curve shows the approach past keys 7 and 10 on the city plan. The line stops at the hill. The estate gate is unplaced.',
  },
};
export function cityJourney(volume: string, after: string, paragraph: number, name: string, area?: string) {
  const route = streets[[volume, after, paragraph, name].join('/')];
  if (route && route.city !== area) throw new Error('Wrong city for route ' + name);
  return route;
}
