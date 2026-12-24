import type { Point } from '../series/atlas-types.ts';
import { waterBounds,waterPolygonSampler } from './water.ts';

export interface LandCover {
  kind:'forest'|'desert'|'steppe'|'tundra'|'marsh';
  points:Point[];
  holes?:Point[][];
}

// Positive inside. A narrow transition lets each map soften the uncertain
// edges of a biome without changing the shoreline or the ridge heights.
export function compileCover(areas:readonly LandCover[]){
  const layers=areas.map(({kind,points,holes=[]})=>({kind,bounds:waterBounds(points),distance:waterPolygonSampler([points,...holes],9)}));
  return (x:number,z:number)=>{
    let closest=0,kind:LandCover['kind']|undefined;
    for(const layer of layers){
      const {left,right,top,bottom}=layer.bounds;
      if(x<left-8 || x>right+8 || z<top-8 || z>bottom+8)continue;
      const blend=Math.min(1,.5+layer.distance(x,z)/16);
      if(blend>closest){closest=blend;kind=layer.kind;}
    }
    return {kind,weight:closest};
  };
}

export type CoverField=ReturnType<typeof compileCover>;
