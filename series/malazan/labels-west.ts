import type { ChartName } from '../../engine/reading/chart-names.ts';
import { chartInlandWater } from './water-world.ts';

// Guides follow the physical chart at regional scale. See research/review-west.md.
const western = ['7.1', '9.1'];
const frontier = ['5.1'];
const northwest = [...frontier, ...western];
const kolanse = ['10.1'];

function town(id: string, name: string, x: number, z: number, sheets: readonly string[], note: string): ChartName {
  return { id, name, kind: 'town', path: [[x - 1.5, z], [x, z], [x + 1.5, z]], sheets, note };
}

function riverCourse(id: string): ChartName['path'] {
  const feature = chartInlandWater.find(water => water.id === id);
  if (feature?.geometry.type !== 'line') throw new Error('Missing Lether watercourse ' + id);
  return feature.geometry.points;
}

export const westNames: readonly ChartName[] = [
  { id: 'calash-sea', name: 'Calash Sea', kind: 'water',
    path: [[53,315],[69,306],[88,301],[102,300]], sheets: northwest,
    note: 'Off the northwestern coast of Lether, beyond the islands of Katter Bight.' },
  { id: 'katter-bight', name: 'Katter Bight', kind: 'water',
    path: [[79,323],[86,325],[92,326]], sheets: western,
    note: 'The sheltered water north of Dresh, between the western islands and the river mouths.' },
  { id: 'trate-inlet', name: 'Trate Inlet', kind: 'water',
    path: [[93,326.8],[95.5,326.5],[97.2,326.4]], sheets: ['5.1'],
    note: 'A small inlet at Trate on the eastern side of Katter Bight.' },
  { id: 'lether-the-reach', name: 'The Reach', region: 'Northern Lether', kind: 'island',
    path: [[70.7,321.9],[72.8,322.3],[75,323.6],[77.5,324.6],[79,324.5]], sheets: northwest,
    note: 'The long island on the seaward side of Katter Bight, north of Saltsong’s Reach.' },
  { id: 'saltsongs-reach', name: 'Saltsong’s Reach', kind: 'island',
    path: [[68.5,330],[69.5,331],[69,332]], sheets: northwest,
    note: 'The small outlying island west of Dresh, below the long island that shelters Katter Bight.' },
  { id: 'lether-tundra', name: 'Tundra', region: 'Northern Lether', kind: 'plain',
    path: [[130,309],[139,306.5],[146,306]], sheets: ['5.1'],
    note: 'A strip of tundra on the northern side of the ice fields.' },
  { id: 'lether-ice-fields', name: 'Ice Fields', region: 'Northern Lether', kind: 'plain',
    path: [[123,318],[133,315],[144,314],[155,313]], sheets: ['5.1'],
    note: 'Open country inland from the north coast, above the headwaters of the East Shake.' },
  { id: 'lookout-mountains', name: 'Lookout Mountains', kind: 'range',
    path: [[85,333],[87,330.5],[90,329.4],[92,329.3]], sheets: frontier,
    note: 'A short ridge on the northern side of the Moss River, inland from Dresh.' },
  { id: 'moss-river', name: 'Moss River', kind: 'river',
    path: riverCourse('lether-white-point-west'), sheets: frontier,
    note: 'The river flows west past the Lookout Mountains to the coast at Dresh.' },
  { id: 'east-shake-river', name: 'East Shake River', kind: 'river',
    path: riverCourse('lether-north-watercourse'), sheets: frontier,
    note: 'The northern stretch runs south past White Point, east of the Brous River.' },
  town('catch', 'Catch', 87, 334.5, frontier, 'A coastal settlement between Katter and Dresh.'),
  town('awl-town', 'Awl', 73, 343, northwest, 'On the western shore of Lether, south of Dresh and north of Tulamesh.'),
  town('tulamesh', 'Tulamesh', 71, 350, northwest, 'On the west coast between Awl and Rennis.'),
  town('first-reach', 'First Reach', 105, 342, northwest, 'Inland east of Dresh and upriver of Brous.'),
  town('brous-town', 'Brous', 98, 350, northwest, 'Inland east of Rennis and south of First Reach, on the Brous River.'),
  town('white-point', 'White Point', 118, 355, frontier, 'Beside the eastern bank of the East Shake River.'),
  { id: 'lether-river', name: 'Lether River', kind: 'river',
    path: riverCourse('lether-river'), sheets: western,
    note: 'The river passes through Letheras and bends southwest past Gedry towards the Ouster Sea.' },
  { id: 'bluerose-mountains', name: 'Bluerose Mountains', aliases: ['Bluerose Range'], kind: 'range',
    path: [[130,341],[142,342],[146,347.5],[149,352]], sheets: western,
    note: 'The ridge west of the Bluerose Sea overlooks the headwaters of the Lether River.' },
  { id: 'lekester', name: 'Lekester', kind: 'island',
    path: [[153.5,357.3],[155.2,356.3],[157,355.8]], sheets: western,
    note: 'The island between the town of Bluerose and the eastern shore of the Bluerose Sea.' },
  town('outbound', 'Outbound', 159, 341, western, 'The northernmost named settlement on the western shore of the Bluerose Sea, north of Jasp.'),
  town('jasp', 'Jasp', 154.5, 348, western, 'On the western side of the Bluerose Sea, between Outbound and Bluerose.'),
  town('korasch', 'Korasch', 167, 354.5, western, 'On the eastern side of the Bluerose Sea, southwest of Drene.'),
  { id: 'pockface-islands', name: 'Pockface Islands', kind: 'island',
    path: [[79,400.9],[81.4,400.8],[83.5,400.9],[88,400.6]], sheets: western,
    note: 'An island chain across the western entrance to the Dracons Sea.' },
  { id: 'reef-strait', name: 'Reef Strait', kind: 'water',
    path: [[83.5,402.8],[87,402.6],[91.5,403.2]], sheets: western,
    note: 'One of the narrow passages through the islands at the western opening of the Dracons Sea.' },
  { id: 'east-bay', name: 'East Bay', kind: 'water',
    path: [[93,395],[97,394.2],[101,393.4]], sheets: western,
    note: 'A bay on the northwestern shore of the Dracons Sea, below Deselen.' },
  { id: 'deepwaters', name: 'Deepwaters', kind: 'water',
    path: [[110,396.7],[116,395.1],[123,394.4]], sheets: western,
    note: 'Open water in the northeastern Dracons Sea, southwest of Gress Bay.' },
  { id: 'gress-bay', name: 'Gress Bay', kind: 'water',
    path: [[123.8,393],[127,391.6],[130.1,392.6]], sheets: western,
    note: 'The northeastern bay of the Dracons Sea, below the town of Gress.' },
  town('deselen', 'Deselen', 96, 390, western, 'At the northwestern shore of the Dracons Sea, above East Bay.'),
  town('trails', 'Trails', 112, 388, western, 'On the north shore of the Dracons Sea between Deselen and Gress.'),
  { id: 'pilott-isthmus', name: 'Pilott Isthmus', kind: 'plain',
    path: [[99,417],[109,418],[119,417.5],[129,419]], sheets: western,
    note: 'The strip of land along the southern shore of the Dracons Sea.' },
  { id: 'kryn', name: 'Kryn', kind: 'plain',
    path: [[141,399],[151,394],[160,389]], sheets: western,
    note: 'The narrow river country below the Bluerose mountains, inland of D’rhasilhani. The lettering marks a region, not a border.' },
  { id: 'd-rhasilhani', name: 'D’rhasilhani', kind: 'plain',
    path: [[145,422],[155,417],[163,411],[173,400]], sheets: western,
    note: 'The southern coastal region east of the Dracons Sea and west of Akryn. The river mouths are shown schematically.' },
  { id: 'akryn', name: 'Akryn', kind: 'plain',
    path: [[175,411],[180,403],[185,392],[187,385]], sheets: western,
    note: 'Between D’rhasilhani and the heights north of Bolkando. The sheet distinguishes this region from the narrower corridor to the east.' },
  { id: 'bolkando', name: 'Bolkando', kind: 'plain',
    path: [[187,426],[196,419],[207,415],[213,409]], sheets: western,
    note: 'South of the Akryn Corridor, east of the river dividing the southern coastal regions. The lettering gives a general area.' },
  { id: 'ses-mountains', name: 'Ses Mountains', kind: 'range',
    path: [[292,370.2],[299,373],[310,373.6],[318,374],[324,377]], sheets: ['10.1'],
    note: 'The northern rim of the Estobanse valley runs southeast towards the White Spires Ocean.' },
  { id: 'east-elan-plain', name: 'East Elan Plain', kind: 'plain',
    path: [[278,383],[287,386],[299,388],[307,390]], sheets: ['10.1'],
    note: 'The plain west of Kolanse City lies south of the mountains bordering Estobanse.' },
  { id: 'valley-of-blessed-gift', name: 'Valley of Blessed Gift', kind: 'plain',
    path: [[311,393],[320,394],[328,396]], sheets: ['10.1'],
    note: 'A valley between the ridges southwest of Kolanse City.' },
  town('kolanse-back', 'Back', 327, 377, kolanse, 'In the eastern Estobanse valley, below the Ses Mountains and northwest of Danan.'),
  town('kolanse-danan', 'Danan', 330, 380, kolanse, 'In the eastern Estobanse valley, between Back and Hetok.'),
  town('kolanse-hetok', 'Hetok', 333, 382.5, kolanse, 'Beside the small inland basin north of Trelax, below the Ses Mountains.'),
  town('kolanse-trelax', 'Trelax', 332, 385, kolanse, 'At the southern end of the inland basin, north of Kolanse City.'),
  { id: 'pelasiar-sea', name: 'Pelasiar Sea', kind: 'water',
    path: [[278,432],[291,427],[309,425]], sheets: ['10.1'],
    note: 'South of the inland ranges, on the opposite side of the peninsula from Kolanse Bay.' },
];

// A printed name without a reliable guide remains a reference to a sheet.
// Keep political claims, individual residences and story-dependent sites out.
const westernPrint = [
  'Calash Sea', 'Reach Inlet', 'The Reach', 'Fent Reach', 'Saltsong’s Reach', 'Katter Bight',
  'Dresh', 'Awl', 'Tulamesh', 'Rennis', 'First Reach', 'Brous', 'Miner Sluice', 'Old Katter',
  'Bridle', 'Harness', 'Old Gedure', 'Sadon', 'Roster', 'Gedry', 'Lenth',
  'Letheras', 'Lether River', 'Ouster Sea', 'Domain Ocean',
  'Outbound', 'Jasp', 'Bluerose', 'Bluerose Sea', 'Lekester', 'Drene', 'Korasch',
  'Pearls', 'Stall', 'Wend', 'Santchur', 'Olived', 'Ouster', 'Awl’dan',
  'Trails', 'Deselen', 'Gress', 'Gress Bay', 'Deepwaters', 'East Bay', 'Obertull', 'Rance', 'Feint',
  'Beller', 'Truce', 'Tallis', 'Mawkesh', 'Mawkesh Strait', 'Dracons Sea',
  'Pockface Islands', 'The Preserve', 'Ridge Island', 'Reef Strait', 'Karyx',
  'Moon Bay', 'Peaks Bay', 'Blueglow Point', 'Hyacinth Passage', 'Hyacinth Reach',
  'Pilott Isthmus', 'Fire', 'Korshenn', 'Twill', 'Ender', 'Port', 'Karn', 'Goss',
  'Peck', 'Krass', 'Deal', 'Sea Iban', 'Akryn Corridor',
];

export const westIndex: Record<string, string[]> = {
  '5.1': [
    'Calash Sea', 'Breed Bay', 'Reach Inlet', 'The Reach', 'Fent Reach', 'Trate Inlet',
    'Saltsong’s Reach', 'Katter River', 'Moss River', 'Brous River', 'East Shake River',
    'Lookout Mountains', 'Tundra', 'Ice Fields', 'Tun', 'Trate', 'Katter', 'Catch',
    'Dresh', 'Awl', 'Tulamesh', 'Rennis', 'First Reach', 'Lan', 'Cargo', 'Brous', 'Almas',
    'The Manse', 'Five Points', 'White Point',
  ],
  '5.2': [
    'Far Reaches District', 'Creeper Canal', 'Creeper District', 'Main Avenue',
    'Main Canal', 'Up Markets', 'North Tiers District', 'Quarry Road', 'Drownings District',
    'Quillas Canal', 'Down Markets', 'The Great Drain', 'Sludge Canal', 'Docks',
    'Shipyards', 'Lether River', 'South Tiers District', 'Peaks District', 'Settle Lake', 'Wall',
  ],
  '7.1': [...westernPrint],
  '9.1': [...westernPrint],
  '10.1': [
    'Kolanse', 'White Spires Ocean', 'Ses Mountains', 'Estobanse Province', 'Back', 'Danan',
    'Hetok', 'Trelax', 'Gest Pass', 'East Elan Plain', 'Kolanse City', 'Kolanse Bay',
    'Valley of Blessed Gift', 'Glass Desert', 'Pelasiar Sea',
  ],
};
