import type { ChartData } from '../engine/series/chart-data.ts';
import type { ChartRecipe } from '../engine/terrain/chart.ts';
import { chartRelief } from '../engine/terrain/chart-relief.ts';
import { districts, forestClimates } from './land-colour.ts';
import { openCoast, outerCover, outerRanges } from './outer-shores.ts';
import type { ChartProfile } from './chart-profile.ts';
import { westlands } from './middle-earth/chart.ts';
import { iceAndFire } from './asoiaf/chart.ts';
import { alagaesia } from './inheritance/chart.ts';

const profiles = new Map<string, ChartProfile>([
  ['middle-earth', westlands],
  ['inheritance', alagaesia],
  ['asoiaf', iceAndFire],
]);

export function chartRecipe(chart: ChartData): ChartRecipe {
  const { id, geography } = chart.source;
  const ridges = chartRelief([...chart.ridges, ...(outerRanges[id] ?? [])]);
  const profile = profiles.get(id);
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
    standing: profile?.standing,
    architecture: profile?.architecture,
    ...(profile?.terrain(ridges, geography) ?? { relief: ridges }),
  };
}
