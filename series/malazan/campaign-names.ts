import { campaignChannels, rhiviTrail } from './genabackis-water.ts';
import type { ChartName } from '../../engine/reading/chart-names.ts';

const sheets = ['1.1', '3.1'];
function river(key: keyof typeof campaignChannels, name: string, note: string): ChartName {
  return {
    id: key + '-river',
    name: name + ' River',
    kind: 'river',
    sheets,
    path: campaignChannels[key],
    note,
    aliases: ['River ' + name, 'R. ' + name],
  };
}

// A ring marks the vicinity of the printed settlement. Avoid making a
// schematic neighbourhood or claiming a city footprint from a single dot.
const northWesternTowns = new Set(['Oraz', 'Bettrys', 'Greydog', 'Blued', 'Owndos', 'Prospect']);
function town(name: string, x: number, z: number, note: string, aliases?: string[]): ChartName {
  const id = 'campaign-' + name.replace('’', '').replaceAll(' ', '-').toLowerCase();
  const refs = northWesternTowns.has(name) ? [...sheets, '4.2'] : name === 'Tulip’s' ? ['1.1'] : sheets;
  return {
    id,
    name,
    kind: 'town',
    sheets: refs,
    path: [
      [x - 2, z],
      [x, z],
      [x + 2, z],
    ],
    note,
    aliases,
  };
}

export const campaignNames: readonly ChartName[] = [
  {
    id: 'lead-sea',
    name: 'Lead Sea',
    kind: 'water',
    sheets,
    path: [
      [730.5, 201.1],
      [735.4, 200.7],
      [741.35, 200.3],
    ],
    note: 'The inland sea below the Old King Plateau, bordered on the south by the Lead Steppes. Lead stands on the northwestern shore.',
  },
  {
    id: 'greenwater-lake',
    name: 'Greenwater Lake',
    kind: 'water',
    sheets,
    path: [
      [685.7, 205.4],
      [687.7, 205.5],
      [690.55, 205.55],
    ],
    note: 'The forked lake inland of the Moranth Forest, north of Cloud Forest and west of the Rhivi Trail.',
  },
  {
    id: 'pilgrim-lake',
    name: 'Pilgrim Lake',
    kind: 'water',
    sheets,
    path: [
      [727.7, 257.35],
      [732.5, 258],
      [737.2, 258.8],
    ],
    note: 'South of the Gods Walk Mountains, between the Stem and Heath rivers. Outlook sits near its southeastern shore.',
  },
  {
    id: 'lake-blued',
    name: 'Lake Blued',
    aliases: ['L. Blued'],
    kind: 'water',
    sheets,
    path: [
      [731, 181],
      [737, 182.6],
      [744.2, 182.1],
    ],
    note: 'The inland water between Blued and Owndos. Three channels meet its northern shore.',
  },
  {
    id: 'crest-bay',
    name: 'Crest Bay',
    kind: 'water',
    sheets,
    path: [
      [765.1, 178.8],
      [769, 175.55],
      [772, 170.4],
    ],
    note: 'The narrow inlet on the western side of the Harbinger Peninsula.',
  },
  {
    id: 'harbinger-peninsula',
    name: 'Harbinger Peninsula',
    kind: 'plain',
    sheets,
    path: [
      [775.6, 184.3],
      [782, 181.5],
      [790, 179.1],
    ],
    note: 'The eastward arm of Genabackis, beyond Crest Bay and northwest of Fall Isle.',
  },
  {
    id: 'lead-steppes',
    name: 'Lead Steppes',
    kind: 'plain',
    sheets,
    path: [
      [722.75, 203],
      [728.2, 204.7],
      [736.9, 205.8],
    ],
    note: 'Open uplands below the southwestern shore of the Lead Sea, west of the Sephal Mountains.',
  },
  {
    id: 'the-twins',
    name: 'The Twins',
    kind: 'landmark',
    sheets,
    path: [
      [678.2, 261],
      [681.8, 262.7],
      [685, 261.5],
    ],
    note: 'A pair of coastal features west of Callows. Their precise form is unclear on the campaign maps.',
  },
  {
    id: 'rhivi-trail',
    name: 'Rhivi Trail',
    kind: 'road',
    sheets,
    path: rhiviTrail,
    note: 'The dotted track across the plain from Pale toward Patch. The route between the two settlements is approximate.',
  },
  river(
    'gan',
    'Gan',
    'The northeastern river past Ganiss and Hoop, on the north side of the Free City Plain.',
  ),
  river('gend', 'Gend', 'From the mountains across the Free City Plain, joining the Sogen above Apple.'),
  river('sogen', 'Sogen', 'The river near Sogena, running to the eastern coast north of Apple.'),
  river('toe', 'Toe', 'The watercourse north of Cruk and south of the Stannis Plain.'),
  river('letor', 'Letor', 'East of the Lead Sea, reaching the coast at Anklos.'),
  river(
    'maurik',
    'Maurik',
    'From the lowlands south of the Vision Mountains past Setta toward Maurik on the eastern coast.',
  ),
  river(
    'eryn',
    'Eryn',
    'The river west of the Maurik runs from the Vision Mountains toward Coral Bay. The estuary is approximate.',
  ),
  river('stem', 'Stem', 'The channel north of Pilgrim Lake, running east to the coast below Coral.'),
  river(
    'heath',
    'Heath',
    'The river extends south from Pilgrim Lake past Heath and west of the Palat Forest.',
  ),

  town('Hoop', 762, 128.4, 'On the Gan west of Evinor, north of the Free City Plain.', ['Hope']),
  town('Evinor', 770.55, 131.1, 'On the eastern coast beyond Hoop, opposite Horan.'),
  town('Horan', 785.4, 118.9, 'On the island off the northeastern coast, east of the Gan.'),
  town('Ganiss', 744.9, 132.7, 'Beside the upper Gan at the edge of the mountains.'),
  town('Genalle', 753.45, 145.4, 'On the Gend above its meeting with the Sogen.'),
  town('Cajale', 741.4, 151.7, 'Southwest of the upper Gend on the Free City Plain.'),
  town('Ostarn', 747.6, 166.7, 'Inland, between Owndos and Sogena.'),
  town('Sogena', 751.35, 170.4, 'Near the Sogen, northeast of One Eye Cat.'),
  town('Bettrys', 719, 170.9, 'Between the Malyn basin and Lake Blued, northeast of Mott.'),
  town('Blued', 728.8, 181, 'By the western end of Lake Blued.'),
  town('Owndos', 746.6, 182.6, 'At the eastern end of Lake Blued.'),
  town('Prospect', 689.3, 180.1, 'On the west coast south of Genabaris and north of Nathilog.'),
  town('Ayjhan', 679.6, 187.3, 'The western port just southwest of Nathilog.', ['Ayihan']),
  town('Oraz', 707.2, 179.5, 'West of Mott at the northern edge of Blackdog Forest.', ['Ortnal']),
  town('Greydog', 722.05, 178.4, 'At the small lake east of Mott, above Blackdog Forest.'),
  town('Abor', 743.45, 187.15, 'On the upper river southwest of Sogena.'),
  town('Bodd', 724.65, 185, 'Inland west of Abor, north of Yend.'),
  town('Yend', 727.65, 191.3, 'Just west of One Eye Cat by the narrow lake.'),
  town('Tulip’s', 765.65, 167, 'On the eastern coast below Apple, above Crest Bay.', ['Tulips']),
  town('Crest', 774.15, 176.8, 'On the eastern shore of Crest Bay.'),
  town('Shand', 785.7, 190.6, 'On the southern shore of the Harbinger Peninsula.', ['Stand']),
  town('Bear', 718.5, 193.55, 'Beside the small lake west of Cat, north of Patch.'),
  town('Patch', 718.7, 198.75, 'At the upper end of the Rhivi Trail, across the small lake from Bear.'),
  town('Cat', 727.35, 195.45, 'On the Old King Plateau northwest of Lead, south of One Eye Cat.'),
  town('Lead', 729.84, 197.81, 'On the northwestern shore of the Lead Sea, southeast of Cat.'),
  town('Cruk', 742.25, 195.6, 'Between the Lead Sea and the smaller lake on the Toe.'),
  town('Anklos', 775.4, 201.05, 'At the eastern end of the Letor, north of Taph.'),
  town('Taph', 771.6, 210.6, 'On the eastern shore below Anklos, west of Fall Isle.'),
  town('Kurl', 684.65, 235, 'Southwest of Lake Azur, west of the Maiten.'),
  town('Lest', 742.75, 238.75, 'On the coast below Capustan, northeast of Setta.'),
  town('Setta', 738.65, 241.3, 'Southwest of Lest, east of the Vision Mountains.'),
  town('Maurik', 744.75, 245.65, 'On the coast between Setta and Coral.'),
  town('Sarn', 721.25, 257.35, 'East of Bastion, near the small lake west of Pilgrim Lake.'),
  town('Ket Tor', 726.4, 259.8, 'Between Sarn and Heath, southwest of Pilgrim Lake.', ['Kel Tor']),
  town('Heath', 734.95, 262.15, 'South of Pilgrim Lake, across the river from Outlook.'),
  town('Outlook', 737.85, 260.45, 'By the southeastern shore of Pilgrim Lake, east of the Heath.'),
];
