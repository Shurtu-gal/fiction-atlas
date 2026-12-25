import type { Point } from '../../engine/series/atlas-types.ts';
import { local } from './letheras-plan.ts';

// These rules run on the private, cited scene labels only. No lookup from
// free text or a character name. Auto-placement must never follow a report.
type Site = [RegExp, number, Point, number];
const daru: Site[] = [
  [/^(?:back room (?:at|of) |inside |the )?quip's bar(?: in darujhistan)?$/, 3, [71, 39], 3],
  [
    /^(?:the |coll's room at the |upper room of the |roof of the |taproom of the |the common room of the )?phoenix inn(?: in darujhistan| attic| steps)?$/,
    4,
    [80, 68],
    2.4,
  ],
  [/^majesty hall$/, 6, [90, 38], 3],
  [/^despot's barbican$/, 7, [101, 48], 3],
  [/^(?:outer wall of |sky above )?k'rul temple(?: belfry)?$/, 8, [108, 58], 4],
  [
    /^(?:the )?(?:fireplace at |lower chambers of |broken garden wall at )?baruk's (?:study|estate|map table|home)(?: in darujhistan)?$/,
    11,
    [89, 55],
    2.8,
  ],
  [
    /^(?:the window and fireplace of baruk's study|a chamber forty-seven steps under baruk's home in darujhistan)$/,
    11,
    [89, 55],
    3.2,
  ],
  [
    /^(?:(?:garden edge|glade|main chamber|gates|woods|terrace) (?:at|of) )?simtal(?:'s)? estate$/,
    12,
    [83, 57],
    3.4,
  ],
  [/^(?:azath house|growing block) in simtal's garden$/, 12, [83, 57], 3.4],
  [/^(?:garden of |terrace at )?hinter's tower$/, 13, [81, 61], 3],
];

// Coordinates on the enlarged clockwise-rotated plate, carried through the
// same transform as streets and canals. A key number never implies a floor.
const lether: Site[] = [
  [
    /^(?:(?:throne|throne room|corridor|flooded tunnels|grand entrance) of the )?eternal domicile(?: throne room)?$/,
    1,
    local([524, 453]),
    3.3,
  ],
  [
    /^(?:chamber beneath the old palace|old palace(?: complex)?|the cedance below letheras's old palace)$/,
    2,
    local([447, 462]),
    3,
  ],
  [
    /^(?:(?:below the|yard of the dead|barrow in the|ruined|damaged barrow in the|steps of the former|wall of the|the dead|the old) )?azath(?: (?:yard|tower|grounds|entrance|gateway|barrow))?(?: and barrow[s]?| grounds| behind the old palace)?(?: in letheras)?$/,
    3,
    local([439, 491]),
    3.2,
  ],
  [
    /^(?:tehol's (?:house|rooftop|roof|rooms|quarters|front room|doorway)(?: overlooking the canal)?|roof above tehol's rooms)$/,
    5,
    local([656, 464]),
    2.4,
  ],
  [/^shand's office$/, 7, local([691, 430]), 2.6],
  [/^(?:the )?tolls repository$/, 8, local([574, 430]), 2.6],
  [/^(?:the )?rat catchers'? guild$/, 9, local([749, 388]), 2.6],
];
export function cityEvidence(city: string | undefined, site: string) {
  const data = city === 'letheras' ? lether : city === 'darujhistan' ? daru : undefined;
  const match = data?.find(([pattern]) => pattern.test(site.toLowerCase().replaceAll('’', "'")));
  if (!match) return;
  const [, key, point, radius] = match;
  const name = city === 'letheras' ? 'Central Letheras' : 'Darujhistan';
  return { at: point, radius, evidence: name + ' city plan · key ' + key + ' · Building or grounds only.' };
}
