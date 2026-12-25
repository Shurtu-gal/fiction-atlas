import type { ChartData } from '../engine/series/chart-data.ts';
import type { ChartRecipe } from '../engine/terrain/chart.ts';
import { chartRelief } from '../engine/terrain/chart-relief.ts';
import { districts, forestClimates } from './land-colour.ts';
import type { Geography } from '../engine/series/atlas-types.ts';
import type { Elevation } from '../engine/series/scene.ts';
import { westlandsTerrain } from './middle-earth/highlands.ts';
import { alagaesiaTerrain } from './inheritance/highlands.ts';
import { iceAndFireTerrain } from './asoiaf/highlands.ts';
import { winterfell } from './asoiaf/winterfell.ts';
import { castleBlack } from './asoiaf/night-watch.ts';
import { braavos } from './asoiaf/braavos.ts';
import { teirm } from './inheritance/teirm.ts';
import { highgarden } from './asoiaf/garden-courts.ts';
import { kingsLanding, sunspear } from './asoiaf/court-cities.ts';
import { stormsEnd, casterlyRock, dragonstone } from './asoiaf/sea-forts.ts';
import { eyrie, twins, riverrun, pyke } from './asoiaf/river-keeps.ts';
import { carvahall } from './inheritance/carvahall.ts';
import { uruBaen } from './inheritance/uru-baen.ts';
import { rivendell } from './middle-earth/rivendell.ts';
import { edoras } from './middle-earth/edoras.ts';
import { bree } from './middle-earth/bree.ts';
import { minasTirith } from './middle-earth/minas-tirith.ts';
import { openCoast, outerCover, outerRanges } from './outer-shores.ts';
import type { SiteArchitecture } from '../assets/architecture/structure.ts';

const north = (plan: SiteArchitecture): SiteArchitecture => ({
  ...plan,
  finishes: { wall: 'castle-stone', roof: 'roof-slate' },
});
const castles = {
  winterfell: north(winterfell),
  'the-eyrie': { ...eyrie, finishes: { roof: 'roof-slate' } },
  'the-twins': north(twins),
  riverrun: north(riverrun),
  pyke: north(pyke),
  'castle-black': castleBlack,
  braavos,
} satisfies Record<string, SiteArchitecture>;

// Bind optional terrain to the current edition's public geography. A series
// can supply relief and stone without putting place IDs into the renderer.
export type Geology = (
  ridges: Elevation,
  places: readonly Geography[],
) => { relief: Elevation } & Pick<ChartRecipe, 'bedrock' | 'confinement' | 'winterStand'>;
const geology = new Map<string, Geology>([
  ['middle-earth', westlandsTerrain],
  ['inheritance', alagaesiaTerrain],
  ['asoiaf', iceAndFireTerrain],
]);

export function chartRecipe(chart: ChartData): ChartRecipe {
  const { id, geography } = chart.source;
  const ridges = chartRelief([...chart.ridges, ...(outerRanges[id] ?? [])]);
  const terrain = geology.get(id)?.(ridges, geography) ?? { relief: ridges };
  return {
    ...chart.palette,
    water: chart.water.map(openCoast),
    cover: [...(chart.cover ?? []), ...(outerCover[id] ?? [])],
    districts: districts[id],
    forestClimate: forestClimates[id],
    survey: chart.survey,
    strokes: chart.strokes,
    northernEdge: chart.northernEdge,
    southernEdges: chart.southernEdges,
    highlights: chart.overview ?? geography.map((p) => p.id),
    standing:
      id === 'asoiaf'
        ? {
            highgarden,
            'kings-landing': kingsLanding,
            sunspear,
            'storms-end': stormsEnd,
            'casterly-rock': { ...casterlyRock, finishes: { ...casterlyRock.finishes, ground: 'rock-face' } },
            dragonstone: {
              ...dragonstone,
              finishes: { wall: 'castle-stone', roof: 'roof-slate', ground: 'rock-face' },
            },
          }
        : undefined,
    architecture:
      id === 'asoiaf'
        ? castles
        : id === 'inheritance'
          ? {
              'uru-baen': uruBaen,
              teirm,
              carvahall: { ...carvahall, finishes: { roof: 'roof-slate', hip: 'thatch' } },
            }
          : id === 'middle-earth'
            ? {
                'minas-tirith': minasTirith,
                edoras,
                bree,
                rivendell: { ...rivendell, finishes: { roof: 'roof-slate' } },
              }
            : undefined,
    ...terrain,
  };
}
