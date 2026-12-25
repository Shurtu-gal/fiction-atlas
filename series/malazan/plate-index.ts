// Geography only. These are the points printed on each opening map that also
// exist in geography.ts. See research/book-plates.md for the edition and key.
import type { BookPlate } from '../../engine/series/manifest.ts';
export type { BookPlate } from '../../engine/series/manifest.ts';

// Several books print different editions of the same base map. These lists
// contain the shared geographic labels, without the changing overprints.
const genabackis = [
  'genabackis',
  'pale',
  'darujhistan',
  'lake-azur',
  'genabaris',
  'nathilog',
  'mott',
  'apple',
  'one-eye-cat',
  'oach',
  'mengal',
  'gredfallan',
  'saltoan',
  'capustan',
  'coral',
  'callows',
  'hudd-sea',
  'seekers-deep',
  'rust-ocean',
  'rhivi-plain',
  'blackdog-forest',
  'gadrobi-hills',
  'bastion',
  'dhavran',
  'malyn-sea',
  'malyntaeas',
] as const;

const darujhistan = ['darujhistan', 'lake-azur'] as const;

const sevenCities = [
  'seven-cities',
  'aren',
  'hissar',
  'ehrlitan',
  'yghatan',
  'yath-alban',
  'arath-forest',
  'ugarat',
  'mersin',
  'ubaryd',
  'karashimesh',
  'karakarang',
  'dosin-pali',
  'nahal',
  'geleen',
  'sepik',
  'dhebel',
  'olyphara',
  'jhag-odhan',
  'vathar-forest',
  'clatar-sea',
  'otataral-sea',
  'dryjna-ocean',
  'seekers-deep',
  'raraku',
  'kokakal-sea',
] as const;

const westernLether = [
  'letheras',
  'lether',
  'dresh',
  'rennis',
  'gedry',
  'drene',
  'gress',
  'bluerose-sea',
  'dracons-sea',
  'ouster-sea',
  'domain-ocean',
  'bluerose-city',
  'awldan',
] as const;

// In main-series order. A two-page spread counts as one map. Every entry
// has at least one destination, with a representative place listed first.
export const platesByBook: readonly (readonly BookPlate[])[] = [
  [
    { title: 'Genabackis', reference: 'Gardens of the Moon · Opening map 1', places: genabackis },
    { title: 'Darujhistan', reference: 'Gardens of the Moon · Opening map 2', places: darujhistan },
  ],
  [
    { title: 'Seven Cities', reference: 'Deadhouse Gates · Opening map 1', places: sevenCities },
    {
      title: 'The Karas Sea and the eastern coast',
      reference: 'Deadhouse Gates · Opening map 2',
      places: ['karas-sea', 'karashimesh', 'hissar', 'ubaryd', 'vathar-forest'],
    },
    {
      title: 'The Clatar Sea and Aren',
      reference: 'Deadhouse Gates · Opening map 3',
      places: ['clatar-sea', 'aren', 'nahal', 'geleen', 'jhag-odhan', 'vathar-forest'],
    },
  ],
  [
    { title: 'Genabackis', reference: 'Memories of Ice · Opening map 1', places: genabackis },
    { title: 'Capustan', reference: 'Memories of Ice · Opening map 2', places: ['capustan'] },
  ],
  [
    {
      title: 'Quon Tali and Falar',
      reference: 'House of Chains · Opening map 1',
      places: [
        'quon-tali',
        'falar',
        'quon-tali-city',
        'li-heng',
        'cawn',
        'unta',
        'malaz-city',
        'falair',
        'belade',
        'cabil',
        'walk',
        'belid',
        'strike',
        'delans',
        'walk-sea',
        'strom-sea',
        'bay-of-nap',
        'sea-of-storms',
        'seven-cities',
      ],
    },
    {
      title: 'Northwestern Genabackis',
      reference: 'House of Chains · Opening map 2',
      places: [
        'genabaris',
        'mott',
        'genabackis',
        'seekers-deep',
        'malyn-sea',
        'malyntaeas',
        'tanys',
        'malybridge',
        'ninsano-moat',
        'culvern',
        'silver-lake',
        'owndos-sea',
      ],
    },
    {
      title: 'Pan’arak Oasis · Raraku region',
      reference: 'House of Chains · Opening map 3',
      places: ['raraku'],
    },
  ],
  [
    {
      title: 'Northern Lether',
      reference: 'Midnight Tides · Opening map 1',
      places: ['dresh', 'rennis', 'lether', 'trate'],
    },
    { title: 'Central Letheras', reference: 'Midnight Tides · Opening map 2', places: ['letheras'] },
  ],
  [
    {
      title: 'Quon Tali',
      reference: 'The Bonehunters · Opening map 1',
      places: [
        'quon-tali',
        'quon-tali-city',
        'li-heng',
        'cawn',
        'unta',
        'gris',
        'itko-kan',
        'kartool',
        'malaz-city',
        'lake-seti',
        'ero-lake',
        'bay-of-nap',
        'horn-ocean',
        'reachers-ocean',
        'wickan-plains',
      ],
    },
    { title: 'Seven Cities', reference: 'The Bonehunters · Opening map 2', places: sevenCities },
    { title: 'Malaz City', reference: 'The Bonehunters · Opening map 3', places: ['malaz-city'] },
  ],
  [{ title: 'Western Lether', reference: 'Reaper’s Gale · Opening map 1', places: westernLether }],
  [
    { title: 'Darujhistan', reference: 'Toll the Hounds · Opening map 1', places: darujhistan },
    { title: 'Coral and its surroundings', reference: 'Toll the Hounds · Opening map 2', places: ['coral'] },
  ],
  [{ title: 'Western Lether', reference: 'Dust of Dreams · Opening map 1', places: westernLether }],
  [
    {
      title: 'Kolanse',
      reference: 'The Crippled God · Opening map 1',
      places: ['kolanse-city', 'kolanse-bay', 'white-spires-ocean', 'estobanse'],
    },
  ],
];
