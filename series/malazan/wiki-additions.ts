import type { AtlasData } from '../../engine/series/atlas-types.ts';

function passage(chapter: number, scene: number, paragraph: number) {
  return {
    after: chapter === 0 ? 'prologue' : 'chapter-' + chapter,
    source: { section: chapter === 0 ? 'Prologue' : 'Chapter ' + chapter, scene, paragraph },
  };
}

export const wikiSubjects: AtlasData['subjects'] = [
  { id: 'seven-cities', kind: 'place' },
  { id: 'yghatan', kind: 'place' },
  { id: 'itko-kan-reef', kind: 'place' },
  { id: 'itko-kan-winding-ascent', kind: 'route' },
  { id: 'seven-hounds', kind: 'character' },
  { id: 'tahlyn-mountains', kind: 'place' },
  { id: 'moons-spawn-departure', kind: 'route' },
  { id: 'rhivi-plain', kind: 'place' },
  { id: 'blackdog-forest', kind: 'place' },
  { id: 'moranth-mountains', kind: 'place' },
  { id: 'lake-azur', kind: 'place' },
  { id: 'gadrobi-district', kind: 'place' },
  { id: 'daru-district', kind: 'place' },
  { id: 'old-kruls-avenue', kind: 'place' },
];

// The wiki suggests passages to check. Each fact here comes from the local EPUB.
// Unplotted entries keep their textual relationships without inventing a point or path.
export const wikiFacts: AtlasData['facts'] = [
  {
    kind: 'name', subject: 'seven-cities', ...passage(0, 1, 16), name: 'Seven Cities',
    text: 'Paran brings up the fighting in Seven Cities while talking to the commander at the Hold.',
  },
  {
    kind: 'name', subject: 'yghatan', ...passage(0, 1, 16), name: 'Y’Ghatan', aliases: ["Y'Ghatan"],
    text: 'Named in the same exchange as Seven Cities. The scene does not locate the city more precisely.',
  },
  {
    kind: 'name', subject: 'seven-hounds', ...passage(1, 1, 46), name: 'Seven Hounds',
  },
  {
    kind: 'sighting', subject: 'seven-hounds', ...passage(1, 1, 46), event: 116101,
    when: '1161 Burn’s Sleep', place: 'coastal-roadside', certainty: 'stated',
    text: 'The fishergirl sees seven Hounds gather by the man in the road.',
  },
  {
    kind: 'name', subject: 'itko-kan-winding-ascent', ...passage(1, 2, 86), name: 'Coast-road approach to the crest',
  },
  {
    kind: 'route', subject: 'itko-kan-winding-ascent', ...passage(1, 2, 86), certainty: 'stated',
    text: 'The riders approach a winding climb with the sea and budding trees on their left. The passage leaves the bends and starting point unresolved.',
  },
  {
    kind: 'route', subject: 'itko-kan-winding-ascent', ...passage(1, 2, 102), certainty: 'stated',
    text: 'The road emerges onto an exposed heather slope with the sea still on their left.',
  },
  {
    kind: 'name', subject: 'itko-kan-reef', ...passage(1, 2, 168), name: 'Reef off the bluff',
    text: 'From the bluff path, Lorn sees waves break on a reef a few hundred yards offshore. Its shape and extent are unresolved.',
  },
  {
    kind: 'name', subject: 'rhivi-plain', ...passage(2, 2, 91), name: 'Rhivi Plain',
    text: 'In Tattersail’s account, the 5th Army had advanced east along the plain’s northern edge.',
  },
  {
    kind: 'name', subject: 'blackdog-forest', ...passage(2, 2, 91), name: 'Blackdog Forest',
    text: 'Tattersail recalls the 5th Army being held up in this forest after its advance along Rhivi Plain.',
  },
  {
    kind: 'name', subject: 'fifth-army', ...passage(2, 2, 91), name: '5th Army',
  },
  {
    kind: 'sighting', subject: 'fifth-army', ...passage(2, 2, 91), event: 116299,
    when: 'In the years before the battle at Pale', place: 'blackdog-forest', certainty: 'stated',
    text: 'Tattersail’s account places the 5th Army in Blackdog Forest before the fighting at Pale.',
  },
  {
    kind: 'name', subject: 'tahlyn-mountains', ...passage(2, 3, 236), name: 'Tahlyn Mountains',
    text: 'The range lies in the distance to the south of Pale from Tattersail’s vantage point.',
  },
  {
    kind: 'name', subject: 'moons-spawn-departure', ...passage(2, 3, 236), name: 'Moon’s Spawn southbound from Pale',
  },
  {
    kind: 'route', subject: 'moons-spawn-departure', ...passage(2, 3, 236), certainty: 'stated',
    text: 'Tattersail sees Moon’s Spawn move past Pale and head south towards the Tahlyn Mountains.',
  },
  {
    kind: 'name', subject: 'moranth-mountains', ...passage(2, 4, 248), name: 'Moranth Mountains',
    text: 'The range lies west of the hills across the plain from Pale.',
  },
  {
    kind: 'name', subject: 'rhivi-plain', ...passage(3, 3, 86), name: 'Rhivi Plain',
    text: 'Bellurdan considers travelling far out on the plain. The scene establishes a possible destination.',
  },
  {
    kind: 'name', subject: 'rhivi-plain', ...passage(3, 5, 130), name: 'Rhivi Plain',
    text: 'From the turret at Pale, Tattersail sees the flat, yellow-grassed plain off to her right.',
  },
  {
    kind: 'name', subject: 'moranth-mountains', ...passage(3, 5, 130), name: 'Moranth Mountains',
    text: 'Seen on Pale’s western horizon. The range reaches north towards Genabaris and meets the Tahlyn Mountains to the south.',
  },
  {
    kind: 'route', subject: 'moons-spawn-departure', ...passage(3, 6, 173), certainty: 'reported',
    text: 'Paran hears that Moon’s Spawn crossed the Tahlyn Mountains to Lake Azur. The route beyond the observed departure remains unresolved.',
  },
  {
    kind: 'name', subject: 'lake-azur', ...passage(3, 6, 173), name: 'Lake Azur',
    text: 'Named in the report Paran hears about Moon’s Spawn. Its arrival remains unconfirmed.',
  },
  {
    kind: 'name', subject: 'seven-hounds', ...passage(4, 1, 45), name: 'Seven Hounds of Shadow',
    text: 'Tattersail gives the pack its full name.',
  },
  {
    kind: 'affiliation', subject: 'seven-hounds', ...passage(4, 1, 45), label: 'High House Shadow',
    text: 'Tattersail recalls that the Hounds serve High House Shadow.',
  },
  {
    kind: 'sighting', subject: 'seven-hounds', ...passage(4, 1, 46), event: 116102,
    when: '1161 Burn’s Sleep', certainty: 'reported',
    text: 'Quick Ben calls the Hounds’ involvement in the attack on the cavalry a guess.',
  },
  {
    kind: 'name', subject: 'gadrobi-district', ...passage(5, 2, 41), name: 'Gadrobi District',
    text: 'One of the stepped neighbourhoods above the wharf on the rise toward Majesty Hill. Its boundaries are unresolved.',
  },
  {
    kind: 'name', subject: 'daru-district', ...passage(5, 2, 41), name: 'Daru District',
    text: 'One of the stepped neighbourhoods above the wharf on the rise toward Majesty Hill. Its boundaries are unresolved.',
  },
  {
    kind: 'name', subject: 'old-kruls-avenue', ...passage(5, 3, 61), name: 'Old K’rul’s Avenue',
    aliases: ["Old K'rul's Avenue"],
    text: 'The avenue climbs the first inner-city hill to a circular court opposite K’rul Temple. The D’Arle estate sits third from the summit.',
  },
  {
    kind: 'name', subject: 'lake-azur', ...passage(5, 3, 65), name: 'Lake Azur',
    text: 'Darujhistan stands on this lake’s shore. The wharf sits below the city’s stepped neighbourhoods.',
  },
];
