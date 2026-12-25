import type { ChartData } from '../importer/model.ts';
import type { ChartRecipe } from '../engine/terrain/chart.ts';
import { chartRelief } from '../engine/terrain/chart-relief.ts';
import { districts, forestClimates } from './land-colour.ts';
import type { Geography } from '../engine/series/atlas-types.ts';
import type { Elevation } from '../engine/series/scene.ts';
import { westlandsTerrain } from './middle-earth/highlands.ts';
import { alagaesiaTerrain } from './inheritance/highlands.ts';
import { iceAndFireTerrain } from './asoiaf/highlands.ts';
import { winterfell } from './asoiaf/winterfell.ts';
import { minasTirith } from './middle-earth/minas-tirith.ts';
import { openCoast, outerCover, outerRanges } from './outer-shores.ts';

// Bind optional terrain to the current edition's public geography. A series
// can supply relief and stone without putting place IDs into the renderer.
export type Geology=(ridges:Elevation,places:readonly Geography[])=>
  {relief:Elevation} & Pick<ChartRecipe,'bedrock'|'confinement'>;
const geology = new Map<string,Geology>([
  ['middle-earth',westlandsTerrain],
  ['inheritance',alagaesiaTerrain],
  ['asoiaf',iceAndFireTerrain],
]);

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
    architecture:id==='asoiaf'?{winterfell}:id==='middle-earth'?{'minas-tirith':minasTirith}:undefined,
    ...terrain,
  };
}
