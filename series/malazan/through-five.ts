import type { EntryKind, Fact, Panel, Point, SightingScope, SourceRef, Terrain } from '../../engine/series/atlas-types.ts';

type Chapter = 1 | 2 | 3 | 4 | 5;

// Scene boundaries follow blank separators in the local EPUB after its epigraphs.
const sceneStarts: Record<Chapter, readonly number[]> = {
  1: [4, 80, 195, 220, 236, 253, 317, 374, 408],
  2: [4, 77, 190, 243, 278, 305],
  3: [5, 39, 67, 90, 130, 171, 209, 250],
  4: [4, 78, 145, 160, 185, 199, 252, 299, 328, 337, 347],
  5: [4, 41, 61, 76, 84, 87, 90, 92, 95, 99, 125],
};

function locator(chapter: Chapter, paragraph: number): SourceRef {
  return {
    section: 'Chapter ' + chapter,
    scene: Math.max(1, sceneStarts[chapter].filter((start) => start <= paragraph).length),
    paragraph,
  };
}

function claim(subject: string, chapter: Chapter, paragraph: number, text?: string) {
  return { subject, after: 'chapter-' + chapter, source: locator(chapter, paragraph), text };
}

function name(subject: string, chapter: Chapter, paragraph: number, label: string, text?: string): Fact {
  return { ...claim(subject, chapter, paragraph, text), kind: 'name', name: label };
}

function place(subject: string, chapter: Chapter, paragraph: number, panel: string, at: Point, text: string, radius?: number): Fact {
  return { ...claim(subject, chapter, paragraph, text), kind: 'placement', panel, at, radius };
}

function affiliation(subject: string, chapter: Chapter, paragraph: number, label: string): Fact {
  return { ...claim(subject, chapter, paragraph), kind: 'affiliation', label };
}

function sight(
  subject: string, chapter: Chapter, paragraph: number, event: number, site: string | undefined,
  text: string, certainty: 'stated' | 'reported' = 'stated',
  condition?: 'fallen', scope?: SightingScope,
): Fact {
  return { ...claim(subject, chapter, paragraph, text), kind: 'sighting', event, place: site, certainty, condition, scope,
    when: chapter === 5 ? 'Season of Fanderay · 907th year' : '1163 Burn’s Sleep' };
}

function route(
  subject: string, chapter: Chapter, paragraph: number, text: string,
  panel?: string, points?: readonly Point[], disposition: 'stated' | 'reported' = 'stated',
): Fact {
  return { ...claim(subject, chapter, paragraph, text), kind: 'route', panel, points,
    certainty: points ? 'approximate' : disposition };
}

function terrain(
  chapter: Chapter, paragraph: number, tone: Terrain['tone'], shape: readonly Point[], height?: number,
): Terrain {
  return { tone, shape, height, after: 'chapter-' + chapter, source: locator(chapter, paragraph) };
}

function baseTerrain(...args: Parameters<typeof terrain>): Terrain {
  return { ...terrain(...args), permanent: true };
}

// Coordinates within each site are schematic. They express the relative relationships in the cited prose
// and plate. A shared world location belongs to the separately sourced world atlas.
export const laterPanels: readonly Panel[] = [
  {
    id: 'pale', name: 'Pale', period: '1163 Burn’s Sleep', after: 'chapter-2', source: locator(2, 6),
    terrain: [
      baseTerrain(2, 190, 'land', [[4,14],[116,14],[116,77],[4,77]]),
      baseTerrain(2, 191, 'field', [[19,25],[58,19],[84,24],[81,62],[63,72],[23,61],[17,46]]),
      baseTerrain(2, 190, 'ridge', [[55,22],[67,20],[73,25],[75,33],[66,37],[55,34],[52,27]], 3.5),
      baseTerrain(2, 190, 'ridge', [[42,39],[51,36],[58,40],[61,46],[53,52],[43,52],[38,47]], 4.3),
      baseTerrain(2, 190, 'ridge', [[18,48],[29,44],[37,48],[40,56],[34,64],[25,67],[15,61],[14,54]], 5.4),
      terrain(2, 305, 'field', [[5,62],[17,63],[23,68],[20,74],[5,74]]),
      terrain(2, 305, 'building', [[8,64],[12,64],[12,68],[8,68]], .8),
      terrain(2, 305, 'building', [[14,65],[18,66],[17,70],[13,69]], .8),
      baseTerrain(2, 291, 'building', [[83,26],[99,22],[111,28],[113,44],[106,56],[91,59],[83,48]], 1.1),
      baseTerrain(2, 291, 'building', [[81,29],[84,29],[84,40],[81,40]], 2.2),
      baseTerrain(2, 291, 'building', [[81,44],[84,44],[86,50],[84,53],[81,49]], 2.2),
      terrain(3, 171, 'ridge', [[7,23],[17,20],[27,23],[30,30],[23,35],[11,33],[6,29]], 3.2),
      terrain(3, 194, 'road', [[21,29],[33,34],[46,32],[62,40],[82,41],[83,43],[61,42],[46,34],[33,36],[20,31]]),
      terrain(3, 67, 'building', [[91,30],[98,30],[100,34],[99,40],[91,39],[88,34]], 2.5),
      terrain(3, 130, 'building', [[91,23],[96,23],[96,28],[91,28]], 3.3),
      terrain(4, 199, 'building', [[101,34],[105,34],[106,38],[102,39]], 4.1),
      terrain(4, 302, 'building', [[99,34],[109,33],[110,39],[101,41],[98,38]], 3.6),
    ],
  },
  {
    id: 'genabaris', name: 'Genabaris', period: '1163 Burn’s Sleep · Season of Currents',
    after: 'chapter-3', source: locator(3, 39),
    terrain: [
      baseTerrain(3, 39, 'water', [[4,14],[116,14],[116,77],[4,77]]),
      baseTerrain(3, 39, 'land', [[20,-90],[32,-38],[41,-21],[37,-10],[49,5],[50,14],
        [46.6,21.5],[45.9,24],[45.8,27.5],[46.3,30.6],[51,40],[58.8,47],[60,48],[60.25,50],
        [59.5,55.7],[59,57],[57.7,58.2],[49.7,64.45],[48,66],[46.75,69],[46,73],
        [46.7,76],[46.5,77.5],[44.4,79.5],[41,82],[33,84],[27,88],[16,90],[7,96],[-8,100],[-24,113],[-29,159],[215,159],[215,-90]]),
      baseTerrain(3, 39, 'building', [[32,39],[56,39],[57,42],[32,42]], .9),
      baseTerrain(3, 39, 'building', [[38,48],[61,47],[62,50],[39,51]], .9),
      baseTerrain(3, 40, 'field', [[60,37],[76,32],[84,40],[82,51],[64,56],[57,49]]),
      baseTerrain(3, 57, 'building', [[75,26],[88,21],[95,26],[90,30],[77,32]], 1.6),
      baseTerrain(3, 57, 'building', [[79,47],[95,44],[104,48],[103,57],[87,61],[80,53]], 1.8),
      terrain(3, 50, 'road', [[58,41],[70,42],[80,34],[98,33],[100,36],[81,37],[71,44],[58,43]]),
    ],
  },
  {
    id: 'darujhistan', name: 'Darujhistan', period: 'City survey', after: 'chapter-2',
    source: locator(2, 303), profile: 'city',
    sightline: { from: [52, 32], to: [90, 38], after: 'chapter-5', source: locator(5, 41) },
    terrain: [
      baseTerrain(5, 41, 'water', [[4,14],[116,14],[116,77],[4,77]]),
      baseTerrain(5, 41, 'land', [[4,14],[12,14],[15,23],[22,36],[30,43],[38,42],[47,32],[55,29],[65,29],[76,23],[90,19],[103,20],[116,25],[116,77],[4,77]]),
      baseTerrain(5, 8, 'river', [[20,33],[23,33],[24,43],[21,52],[22,59],[18,66],[17,73],[15,77],[12,77],[14,72],[15,65],[19,58],[18,52],[21,43]]),
      baseTerrain(5, 41, 'field', [[31,43],[47,35],[61,35],[76,28],[91,28],[104,34],[114,47],[114,64],[103,70],[79,72],[60,68],[45,62],[34,56]], 1.1),
      baseTerrain(5, 41, 'field', [[39,44],[59,40],[73,34],[88,33],[101,41],[109,52],[106,65],[81,67],[55,59],[37,53]], 2.2),
      baseTerrain(5, 41, 'ridge', [[73,35],[78,29],[88,27],[97,31],[105,39],[102,47],[90,53],[79,49],[74,43]], 3.5),
      baseTerrain(5, 41, 'ridge', [[78,35],[85,31],[95,33],[101,39],[97,45],[89,48],[81,43]], 5),
      baseTerrain(5, 41, 'ridge', [[83,35],[90,34],[96,38],[94,42],[87,44],[82,40]], 6.6),
      baseTerrain(5, 41, 'building', [[86,35],[93,35],[96,38],[93,41],[87,41],[84,38]], 7.8),
      baseTerrain(5, 41, 'building', [[43,30],[49,30],[49,34],[44,34]], 1.2),
      baseTerrain(5, 41, 'building', [[50,31],[57,32],[57,34],[50,34]], 1.1),
      baseTerrain(5, 41, 'building', [[55,37],[61,38],[60,42],[53,42]], 2.1),
      baseTerrain(5, 41, 'building', [[65,33],[71,32],[73,36],[66,38]], 2.1),
      baseTerrain(5, 45, 'building', [[34,43],[39,42],[42,45],[41,48],[34,47]], 2.2),
      baseTerrain(5, 45, 'building', [[44,45],[48,44],[50,48],[47,52],[43,51]], 2.85),
      baseTerrain(5, 45, 'building', [[52,46],[57,45],[59,50],[54,53],[50,50]], 3),
      baseTerrain(5, 45, 'building', [[62,44],[67,42],[69,48],[65,52],[60,49]], 3.3),
      baseTerrain(5, 61, 'ridge', [[91,57],[96,52],[103,51],[110,54],[114,59],[111,65],[104,69],[97,65]], 3.4),
      baseTerrain(5, 61, 'ridge', [[96,57],[100,54],[107,55],[111,59],[107,64],[102,66],[97,62]], 4.6),
      baseTerrain(5, 61, 'building', [[98,61],[102,61],[103,65],[100,67],[97,65]], 5.8),
      baseTerrain(5, 62, 'building', [[106,56],[110,56],[110,60],[106,60]], 7.2),
      baseTerrain(5, 5, 'building', [[24,66],[27,65],[29,68],[27,71],[24,71]], 2.1),
      baseTerrain(5, 8, 'road', [[13,54],[19,57],[23,62],[28,66],[26,69],[21,64],[17,60],[12,57]]),
      baseTerrain(5, 125, 'building', [[77,66],[82,65],[85,67],[83,70],[77,70],[75,68]], 2.6),
    ],
  },
];

const subjectKinds: readonly (readonly [string, EntryKind])[] = [
  ['genabackis', 'place'], ['pale-city', 'place'], ['pale-third-hill', 'place'], ['pale-first-hill', 'place'],
  ['pale-centre-hill', 'place'], ['pale-plain', 'place'], ['pale-west-gate', 'place'], ['pale-camp', 'place'],
  ['moons-spawn', 'place'], ['darujhistan-city', 'place'], ['genabaris-pier', 'place'],
  ['imperial-trireme', 'place'], ['pale-plateau', 'place'], ['pale-headquarters', 'place'],
  ['pale-approach-road', 'place'], ['pale-hill-slope', 'place'],
  ['pale-west-wall', 'place'], ['knobbs-inn', 'place'], ['pale-barracks-alley', 'place'],
  ['pale-east-turret', 'place'], ['pale-palace-terrace', 'place'], ['tattersail-quarters', 'place'],
  ['darujhistan-wharf', 'place'], ['majesty-hill', 'place'], ['two-ox-gate', 'place'],
  ['maiten-bridge', 'place'], ['darle-estate', 'place'], ['old-krul-hill', 'place'], ['krul-belfry', 'place'],
  ['phoenix-inn', 'place'], ['mammot-apartment', 'place'],
  ['tattersail', 'character'], ['calot', 'character'], ['hairlock', 'character'], ['tayschrenn', 'character'],
  ['whiskeyjack', 'character'], ['quick-ben', 'character'], ['kalam', 'character'], ['dujek', 'character'],
  ['anomander-rake', 'character'], ['toc-the-younger', 'character'], ['bellurdan', 'character'],
  ['nightchill', 'character'], ['akaronys', 'character'],
  ['fiddler', 'character'], ['hedge', 'character'], ['mallet', 'character'], ['trotts', 'character'],
  ['gear', 'character'], ['kruppe', 'character'], ['crokus', 'character'], ['talo-krafar', 'character'],
  ['mammot', 'character'], ['sulty', 'character'],
  ['second-army', 'army'], ['sixth-army', 'army'], ['fifth-army', 'army'], ['black-moranth', 'army'],
  ['ninth-squad', 'army'], ['pale-hill-descent', 'route'], ['pale-plateau-approach', 'route'],
  ['genabaris-transfer', 'route'], ['ninth-departure', 'route'], ['monkey-road', 'route'],
];

export const laterSubjects: readonly { id: string; kind: EntryKind }[] =
  subjectKinds.map(([id, kind]) => ({ id, kind }));

export const laterFacts: readonly Fact[] = [
  name('genabackis', 1, 224, 'Genabackis', 'The recruiter thinks of the campaign while receiving recruits in Kan.'),
  name('moons-spawn', 1, 59, 'Moon’s Spawn', 'Named in conversation on the Itko Kan roadside. No location is given there.'),
  name('dujek', 1, 231, 'High Fist Dujek Onearm', 'Named in a request for a posting.'),

  name('pale-city', 2, 6, 'Pale'),
  place('pale-city', 2, 190, 'pale', [96,44], 'A walled city seen across the plain from the three hill positions.'),
  name('pale-third-hill', 2, 6, 'Third hill'),
  place('pale-third-hill', 2, 190, 'pale', [27,54], 'The most distant hill from the city and the position of Tattersail’s group.'),
  name('pale-first-hill', 2, 190, 'First hill'),
  place('pale-first-hill', 2, 190, 'pale', [64,28], 'The closest of the three positions to the city.'),
  name('pale-centre-hill', 2, 223, 'Centre hill'),
  place('pale-centre-hill', 2, 223, 'pale', [49,44], 'The prose places a third position between the two end hills.'),
  name('pale-plain', 2, 191, 'Plain outside Pale'),
  place('pale-plain', 2, 191, 'pale', [68,48], 'The ground on which the army ranks assemble below the hills.'),
  name('pale-west-gate', 2, 291, 'West Gate of Pale'),
  place('pale-west-gate', 2, 291, 'pale', [82,42], 'The gate arch is visible from the third hill.'),
  name('pale-camp', 2, 305, 'Malazan camp near Pale'),
  place('pale-camp', 2, 305, 'pale', [13,66], 'The camp lies beyond the final crest, across the plain from the city.'),
  name('darujhistan-city', 2, 303, 'Darujhistan', 'Named as a destination. The chapter describes no arrival there.'),

  name('tattersail', 2, 6, 'Tattersail'),
  affiliation('tattersail', 2, 7, 'Commander of the 2nd Army’s wizard cadre'),
  sight('tattersail', 2, 190, 116300, 'pale-third-hill', 'In the account of the earlier fighting, Tattersail stands with her cadre on the third hill.'),
  sight('tattersail', 2, 305, 116303, 'pale-camp', 'She returns to the camp after leaving the hill.'),
  name('hairlock', 2, 13, 'Hairlock'),
  sight('hairlock', 2, 13, 116301, 'pale-third-hill', 'Tattersail finds Hairlock among the armour on the third hill.'),
  sight('hairlock', 2, 320, 116303, 'pale-camp', 'Tattersail encounters Hairlock again inside her tent.'),
  name('calot', 2, 77, 'Calot'),
  sight('calot', 2, 194, 116300, 'pale-third-hill', 'Calot stands alongside Tattersail during the recollected battle.'),
  // These losses fall between the remembered deployment and the chapter’s opening aftermath.
  sight('calot', 2, 231, 116300.5, 'pale-third-hill', 'Calot falls while protecting Tattersail on the third hill.', 'stated', 'fallen'),
  name('tayschrenn', 2, 186, 'High Mage Tayschrenn'),
  sight('tayschrenn', 2, 190, 116300, 'pale-first-hill', 'Tayschrenn holds the first hill in the earlier battle account.'),
  name('whiskeyjack', 2, 39, 'Sergeant Whiskeyjack'),
  affiliation('whiskeyjack', 2, 39, 'Bridgeburners · Ninth Squad'),
  sight('whiskeyjack', 2, 44, 116301, 'pale-third-hill', 'Tattersail meets the sergeant on the hill after the fighting.'),
  name('quick-ben', 2, 48, 'Quick Ben'),
  affiliation('quick-ben', 2, 48, 'Bridgeburners · Ninth Squad'),
  sight('quick-ben', 2, 278, 116302, 'pale-third-hill', 'Quick Ben is with Whiskeyjack when the sergeant looks down from the hill.'),
  name('kalam', 2, 270, 'Kalam'),
  affiliation('kalam', 2, 270, 'Bridgeburners · Ninth Squad'),
  sight('kalam', 2, 270, 116301, 'pale-third-hill', 'Kalam speaks with Tattersail on the hill.'),
  sight('sorry', 2, 274, 116301, 'pale-third-hill', 'The young soldier gives this name to Tattersail on the hill.'),
  affiliation('sorry', 2, 280, 'Serving with Ninth Squad'),
  sight('dujek', 2, 187, 116300, 'pale-camp', 'Dujek is present during the cadre’s briefing before the battle.'),
  name('bellurdan', 2, 190, 'Bellurdan'),
  name('nightchill', 2, 190, 'Nightchill'),
  sight('nightchill', 2, 190, 116300, 'pale-centre-hill', 'Tattersail sees Nightchill with the group on the centre hill in the earlier account.'),
  sight('nightchill', 2, 233, 116300.5, 'pale-centre-hill', 'Nightchill falls on the centre hill during the battle.', 'stated', 'fallen'),
  name('akaronys', 2, 190, 'A’Karonys'),
  sight('akaronys', 2, 190, 116300, 'pale-centre-hill', 'A’Karonys stands with the group on the centre hill in the earlier account.'),
  sight('akaronys', 2, 234, 116300.5, 'pale-centre-hill', 'A’Karonys falls at his position on the centre hill.', 'stated', 'fallen'),
  sight('bellurdan', 2, 239, 116300.75, 'pale-centre-hill', 'Tattersail sees Bellurdan on the centre hill during the battle account.'),
  name('anomander-rake', 2, 221, 'Anomander Rake'),
  sight('anomander-rake', 2, 220, 116300, 'moons-spawn', 'Seen on the ledge of Moon’s Spawn during the earlier battle at Pale.'),

  name('second-army', 2, 191, '2nd Army'),
  sight('second-army', 2, 191, 116300, 'pale-plain', 'The army is seen in ranks on the plain before the fighting.'),
  name('sixth-army', 2, 191, '6th Army'),
  sight('sixth-army', 2, 191, 116300, 'pale-plain', 'The 6th forms ranks alongside the 2nd before the fighting.'),
  sight('onearms-host', 2, 240, 116300, undefined, 'The account attributes casualties to Onearm’s Host. The force’s own position is unresolved.', 'reported'),
  name('black-moranth', 2, 9, 'Black Moranth'),
  sight('black-moranth', 2, 291, 116302, 'pale-west-gate', 'The last legion of the observed column passes beneath the West Gate.', 'stated', undefined, 'members'),
  name('ninth-squad', 2, 38, 'Ninth Squad'),
  affiliation('ninth-squad', 2, 39, 'Bridgeburners · 2nd Army'),
  sight('ninth-squad', 2, 39, 116301, 'pale-third-hill', 'Members of the Ninth meet Tattersail on the third hill.', 'stated', undefined, 'members'),
  affiliation('bridgeburners', 2, 38, 'The observed Ninth Squad serves in the 2nd Army'),
  sight('bridgeburners', 2, 39, 116301, 'pale-third-hill', 'Members of the Ninth identify themselves here.', 'stated', undefined, 'members'),
  name('pale-hill-descent', 2, 273, 'Third hill to the Malazan camp'),
  route('pale-hill-descent', 2, 284, 'Tattersail goes down the slope, crosses the plain, and approaches the camp beyond the last crest.',
    'pale', [[27,54],[33,59],[37,65],[24,70],[13,66]]),

  name('imperial-trireme', 3, 5, 'Imperial trireme at sea', 'The scene begins at sea with land still out of view.'),
  name('genabaris-pier', 3, 39, 'Genabaris harbour'),
  place('genabaris-pier', 3, 41, 'genabaris', [45,40], 'The harbour scene takes place on a pier beside transports and supply yards.'),
  name('pale-plateau', 3, 171, 'Western plateau outside Pale'),
  place('pale-plateau', 3, 171, 'pale', [19,28], 'Paran looks east from the plateau towards Pale, across a wide plain.'),
  name('pale-headquarters', 3, 67, 'Empire headquarters at Pale'),
  place('pale-headquarters', 3, 67, 'pale', [95,35], 'Tattersail crosses a guarded compound inside the city. Its footprint is schematic.'),
  name('pale-approach-road', 3, 96, 'Road approaching Pale',
    'The wagons follow the road below the hill into Pale. The passage leaves the gate and exact stretch of road unnamed.'),
  name('pale-hill-slope', 3, 126, 'Third hill slope'),
  place('pale-hill-slope', 3, 134, 'pale', [34,52],
    'Tattersail recognizes riders descending the familiar hill. The area indicates the slope, whose precise track is unknown.', 6.5),
  name('pale-west-wall', 3, 130, 'Turret overlooking the plain'),
  place('pale-west-wall', 3, 130, 'pale', [93,26], 'Tattersail and Tayschrenn look towards the Moranth Mountains on the western horizon.'),
  name('knobbs-inn', 3, 250, 'Knobb’s Inn', 'A meeting place in Pale. The chapter describes the route into the alley but provides no survey.'),
  name('pale-barracks-alley', 3, 276, 'Barracks alley in Pale', 'The side entrance to the barracks opens onto this alley.'),
  name('pale-plateau-approach', 3, 171, 'Western approach to Pale'),
  route('pale-plateau-approach', 3, 197, 'Paran rides eastward from the plateau and into Pale with his escort. The line ends on the approach since this passage leaves the gate unnamed.',
    'pale', [[19,28],[33,35],[46,33],[63,41],[79,42]]),
  name('genabaris-transfer', 3, 50, 'Genabaris transfer towards Pale'),
  route('genabaris-transfer', 3, 171, 'The agent describes a two-stage air transfer via the Cloud Forest. The next observed arrival is on the plateau outside Pale.',
    undefined, undefined, 'reported'),
  sight('paran', 3, 5, 116305, 'imperial-trireme', 'Paran is in his cabin aboard the trireme.'),
  sight('paran', 3, 176, 116306, 'genabaris-pier', 'Paran recalls the agent who met him at Genabaris after leaving the ship.'),
  sight('paran', 3, 171, 116308, 'pale-plateau', 'Paran watches the Moranth party disappear over the crest.'),
  affiliation('paran', 3, 255, 'Captain · assigned to the Bridgeburners'),
  sight('paran', 3, 276, 116311, 'pale-barracks-alley', 'Paran enters the side alley after leaving Knobb’s Inn.'),
  sight('topper', 3, 7, 116305, 'imperial-trireme', 'Topper comes through the Imperial Warren into Paran’s cabin.'),
  sight('tattersail', 3, 130, 116309, 'pale-west-wall', 'Tattersail joins Tayschrenn on the wall while wagons enter the city.'),
  sight('tayschrenn', 3, 130, 116309, 'pale-west-wall', 'The High Mage watches the approach from the wall.'),
  sight('bellurdan', 3, 81, 116307, 'pale-headquarters', 'Tattersail speaks with Bellurdan inside the guarded compound.'),
  sight('whiskeyjack', 3, 91, 116308, 'pale-third-hill', 'Whiskeyjack and his companions are back on the hill overlooking Pale.'),
  sight('quick-ben', 3, 93, 116308, 'pale-third-hill', 'Quick Ben stands near the crest.'),
  sight('kalam', 3, 90, 116308, 'pale-third-hill', 'Kalam speaks with Whiskeyjack on the hill.'),
  sight('fiddler', 3, 126, 116308, 'pale-hill-slope', 'Whiskeyjack sees Fiddler and Sorry approaching on horseback. Their precise position below the crest is uncertain.'),
  sight('sorry', 3, 126, 116308, 'pale-hill-slope', 'Sorry rides with Fiddler to meet the others on the hill.'),
  ...['quick-ben', 'kalam', 'whiskeyjack', 'sorry'].map(id => sight(id, 3, 134, 116309, 'pale-hill-slope',
    'From the wall, Tattersail recognizes Quick Ben, Kalam, Whiskeyjack and Sorry riding down the hill.')),
  sight('ninth-squad', 3, 135, 116309, 'pale-hill-slope', 'Tayschrenn identifies the descending riders as members of Whiskeyjack’s squad.', 'stated', undefined, 'members'),
  sight('bridgeburners', 3, 133, 116309, 'pale-hill-slope', 'Tayschrenn points out a party of Bridgeburners riding down the hill.', 'stated', undefined, 'members'),
  sight('black-moranth', 3, 171, 116308, 'pale-plateau', 'A Black Moranth squad reaches the plateau crest after Paran’s arrival.', 'stated', undefined, 'members'),
  name('toc-the-younger', 3, 203, 'Toc the Younger'),
  sight('toc-the-younger', 3, 207, 116309, 'pale-city', 'The escort introduces himself before turning down an unspecified side street.'),
  name('hedge', 2, 71, 'Hedge', 'Named in a report from the siege hill.'),
  sight('hedge', 3, 257, 116310, 'knobbs-inn', 'Hedge introduces himself at the table with other squad members.'),
  name('mallet', 3, 257, 'Mallet'),
  affiliation('mallet', 3, 257, 'Healer · Ninth Squad'),
  sight('mallet', 3, 257, 116310, 'knobbs-inn', 'Mallet sits at the inn table with Hedge and Trotts.'),
  name('trotts', 3, 257, 'Trotts'),
  sight('trotts', 3, 257, 116310, 'knobbs-inn', 'Trotts is named while dealing at the inn.'),
  name('fifth-army', 3, 96, '5th Army'),
  ...['fifth-army', 'sixth-army'].flatMap(id => [
    sight(id, 3, 96, 116308, 'pale-approach-road', 'Troop wagons carry remnants of the Fifth and Sixth along the road below the hill.', 'stated', undefined, 'remnants'),
    sight(id, 3, 126, 116309, 'pale-approach-road', 'Whiskeyjack watches the wagons entering Pale. Their route inside the walls is unknown.', 'stated', undefined, 'remnants'),
  ]),
  sight('second-army', 3, 250, 116310, 'knobbs-inn', 'Paran sees soldiers of the 2nd Army among the crowd at the inn.', 'stated', undefined, 'members'),
  sight('bridgeburners', 3, 251, 116310, 'knobbs-inn', 'Paran sees Bridgeburners playing cards at the inn.', 'stated', undefined, 'members'),
  sight('ninth-squad', 3, 257, 116310, 'knobbs-inn', 'Hedge, Mallet and Trotts are at the table. Whiskeyjack and the others are away.', 'stated', undefined, 'members'),
  sight('moons-spawn', 3, 173, 116308, undefined, 'Paran has heard that Moon’s Spawn retreated south. Its current position stays unresolved.', 'reported'),
  sight('ammanas', 3, 286, 116311, 'pale-barracks-alley', 'Paran hears the name used in a conversation in the alley. The voice, rather than a visual identification, supplies this location.', 'reported'),
  sight('cotillion', 3, 287, 116311, 'pale-barracks-alley', 'Paran hears the name used in the alley conversation. The scene does not give a clear sighting.', 'reported'),

  name('pale-east-turret', 4, 199, 'East turret of Pale’s palace'),
  place('pale-east-turret', 4, 199, 'pale', [103,36], 'The sergeant looks out from the roof of the palace’s east turret.'),
  name('pale-palace-terrace', 4, 302, 'Palace turret rooftop'),
  place('pale-palace-terrace', 4, 302, 'pale', [104,38], 'The riders land on the turret rooftop where the waiting party stands.'),
  name('tattersail-quarters', 4, 160, 'Tattersail’s quarters in Pale',
    'The guarded estate is described as two blocks from the old palace, without a bearing. Its position remains schematic.'),
  name('fiddler', 2, 71, 'Fiddler', 'Named as one of the soldiers working on the tunnels.'),
  sight('fiddler', 4, 200, 116313, 'pale-east-turret', 'Fiddler stands on the palace turret with Whiskeyjack.'),
  sight('whiskeyjack', 4, 199, 116313, 'pale-east-turret', 'Whiskeyjack keeps watch on the palace turret.'),
  sight('whiskeyjack', 4, 304, 116316, 'pale-palace-terrace', 'Whiskeyjack meets the Moranth party on the turret roof.'),
  sight('dujek', 4, 326, 116316, 'pale-palace-terrace', 'The High Fist gives the order to mount at the point of departure.'),
  ...['second-army', 'fifth-army', 'sixth-army'].map(id => sight(id, 4, 241, 116313, undefined,
    'Dujek reports an order to merge the Second with the Fifth and Sixth. The order supplies no new observed position.', 'reported')),
  sight('quick-ben', 4, 252, 116314, 'tattersail-quarters', 'Quick Ben is with Tattersail and Kalam before the squad prepares to leave.'),
  sight('kalam', 4, 254, 116314, 'tattersail-quarters', 'Tattersail watches Kalam pace across the room.'),
  sight('mallet', 4, 271, 116314, 'tattersail-quarters', 'Mallet comes through the bedroom door and speaks to Tattersail.'),
  sight('hedge', 4, 282, 116314, 'tattersail-quarters', 'Mallet says Hedge is keeping watch over Paran.', 'reported'),
  sight('fiddler', 4, 318, 116316, 'pale-palace-terrace', 'Fiddler emerges with the squad and its travelling gear.'),
  sight('hedge', 4, 318, 116316, 'pale-palace-terrace', 'Hedge is with the group on the departure terrace.'),
  sight('trotts', 4, 318, 116316, 'pale-palace-terrace', 'Trotts is seen with the emerging squad.'),
  sight('black-moranth', 4, 302, 116316, 'pale-palace-terrace', 'A group of Black Moranth riders lands on the turret roof.', 'stated', undefined, 'members'),
  sight('ninth-squad', 4, 318, 116316, 'pale-palace-terrace', 'Members of the Ninth gather to mount. The chapter gives no confirmed arrival at their destination.', 'stated', undefined, 'members'),
  sight('bridgeburners', 4, 318, 116316, 'pale-palace-terrace', 'The marker refers to the departing members observed with the Ninth.', 'stated', undefined, 'members'),
  name('ninth-departure', 4, 299, 'Ninth Squad departure from Pale'),
  route('ninth-departure', 4, 326, 'The group is told to mount after the riders reach the roof. A destination is discussed, while its course and arrival remain unresolved.'),
  sight('sorry', 4, 318, 116316, 'pale-palace-terrace', 'Sorry emerges with the squad, between Quick Ben and Kalam.'),
  sight('quick-ben', 4, 318, 116316, 'pale-palace-terrace', 'Quick Ben emerges with the squad and its travelling gear.'),
  sight('kalam', 4, 318, 116316, 'pale-palace-terrace', 'Kalam emerges with the squad and its travelling gear.'),
  sight('tattersail', 4, 347, 116318, 'tattersail-quarters', 'The closing scene returns to Tattersail’s quarters.'),
  sight('paran', 4, 375, 116319, 'tattersail-quarters', 'Paran appears at the inner bedroom door. This is a later sighting than the remembered events earlier in the chapter.'),
  sight('hairlock', 4, 377, 116319, 'tattersail-quarters', 'Hairlock is seen in the room with Tattersail and Paran.'),
  name('gear', 4, 331, 'Gear'),
  sight('gear', 4, 379, 116319, 'tattersail-quarters', 'Gear is seen in the room before passing through a rift. His destination is unresolved.'),

  place('darujhistan-city', 5, 41, 'darujhistan', [62,48], 'The narrated view takes in the waterfront, stepped districts and the summit of Majesty Hill.'),
  name('darujhistan-wharf', 5, 41, 'Darujhistan wharf'),
  place('darujhistan-wharf', 5, 41, 'darujhistan', [52,32], 'The wharf sprawls along the lake below the city’s tiers. The map shows a representative segment of shore.', 3.6),
  name('majesty-hill', 5, 41, 'Majesty Hill'),
  place('majesty-hill', 5, 41, 'darujhistan', [90,38], 'The Council’s summit rises above the wharf and stepped districts. The slope is schematic.'),
  name('two-ox-gate', 5, 5, 'Two Ox Gate',
    'Named in Kruppe’s dream and independently marked on the printed city plate.'),
  place('two-ox-gate', 5, 5, 'darujhistan', [27,48.5], 'The city plate places the gate on the west side below Brownrun Bay, by the Maiten approach. Kruppe passes this way in his dream.'),
  name('maiten-bridge', 5, 8, 'Maiten River bridge'),
  place('maiten-bridge', 5, 8, 'darujhistan', [22,45], 'The river approach crosses the Maiten northwest of the gate. Kruppe’s crossing is a dream.'),
  name('darle-estate', 5, 48, 'D’Arle estate'),
  place('darle-estate', 5, 61, 'darujhistan', [100,64], 'The text places the estate third from the summit of Old K’rul’s Avenue. Its position on the slope is schematic.'),
  name('old-krul-hill', 5, 61, 'K’rul’s Hill', 'The printed city plan names this rise at key 8 on opening map 2. The scene describes the approach along the avenue.'),
  place('old-krul-hill', 5, 61, 'darujhistan', [103,58], 'An avenue climbs the inner-city hill to a court near K’rul Temple. The printed map places the hill southeast of Majesty Hill.'),
  name('krul-belfry', 5, 62, 'K’rul Temple belfry'),
  place('krul-belfry', 5, 62, 'darujhistan', [108,58], 'The temple’s elevated square belfry looks down on nearby flat roofs. Its location within the hilltop sketch is approximate.', 3),
  name('phoenix-inn', 5, 125, 'Phoenix Inn'),
  place('phoenix-inn', 5, 125, 'darujhistan', [80,68], 'The printed city plate places the inn roughly south of Majesty Hill. The end of the chapter looks towards it from nearby.'),
  name('mammot-apartment', 5, 114, 'Mammot’s apartment', 'Crokus passes through the apartment. Its location relative to the surveyable streets is unresolved.'),
  name('kruppe', 5, 10, 'Kruppe',
    'The chapter introduces Kruppe in a dream. It does not establish his waking position.'),
  name('crokus', 5, 76, 'Crokus'),
  sight('crokus', 5, 76, 116321, 'darle-estate', 'Crokus is seen inside the estate and on the nearby roofs.'),
  sight('crokus', 5, 125, 116324, 'phoenix-inn', 'He is last observed passing into the inn.'),
  name('talo-krafar', 5, 64, 'Talo Krafar'),
  sight('talo-krafar', 5, 63, 116321, 'old-krul-hill', 'Seen on a rooftop in the belfry’s shadow. The marker denotes the hill area.'),
  sight('talo-krafar', 5, 92, 116322, 'krul-belfry', 'Last seen in the encounter at the belfry. The exact position within the temple is unresolved.'),
  name('mammot', 5, 114, 'Mammot'),
  sight('mammot', 5, 114, 116323, 'mammot-apartment', 'Mammot is in the room as Crokus passes through.'),
  name('sulty', 5, 122, 'Sulty'),
  sight('sulty', 5, 122, 116324, 'phoenix-inn', 'Sulty hands Crokus a mug at the inn.'),
  name('monkey-road', 5, 104, 'Monkey Road'),
  route('monkey-road', 5, 104, 'The name refers to ropes and wired crossings between roofs. Crokus uses one crossing, whose exact position stays unresolved.'),
];
