import type { ChartData } from '../importer/model.ts';
import type { ChartRecipe } from '../engine/terrain/chart.ts';
import { chartRelief } from '../engine/terrain/chart-relief.ts';
import { districts, forestClimates } from './land-colour.ts';
import { mordorTerrain } from './middle-earth/mordor.ts';
import { openCoast, outerCover, outerRanges } from './outer-shores.ts';

// Bind optional terrain to the current edition's public geography. A series
// can supply relief and stone without putting place IDs into the renderer.
const geology = new Map([['middle-earth', mordorTerrain]]);

export function chartRecipe(chart:ChartData):ChartRecipe {
  const {id,geography}=chart.source;
  const ridges=chartRelief([...chart.ridges,...(outerRanges[id]??[])]);
  const terrain=geology.get(id)?.(ridges,geography) ?? {relief:ridges};
  return {
    ...chart.palette,water:chart.water.map(openCoast),
    cover:[...(chart.cover??[]),...(outerCover[id]??[])],
    districts:districts[id],forestClimate:forestClimates[id],
    survey:chart.survey,strokes:chart.strokes,northernEdge:chart.northernEdge,
    southernEdges:chart.southernEdges,
    highlights:chart.overview??geography.map(p=>p.id),
    ...terrain,
  };
}
