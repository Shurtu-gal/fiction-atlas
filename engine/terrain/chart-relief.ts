import type {Point} from '../series/atlas-types.ts';
import {waterBounds,waterLineDistance} from './water.ts';
import {paperNoise} from './chart-art.ts';

export interface Crest {points:Point[];width:number;height:number}

// Disturb the crest and foothills at different scales. The falloff is
// confined to each authored corridor so unrelated valleys stay open.
export function chartRelief(controls:readonly Crest[]){
  const ridges=controls.map(crest=>{
    const b=waterBounds(crest.points), margin=crest.width*3.3;
    return {...crest,left:b.left-margin,right:b.right+margin,top:b.top-margin,bottom:b.bottom+margin};
  });
  return (x:number,z:number)=>{
    let influence=0,warpX=0,warpZ=0,near=false;
    for(const r of ridges){
      if(x<r.left||x>r.right||z<r.top||z>r.bottom)continue;
      if(!near){
        near=true;
        warpX=.48*paperNoise(x/21,z/21)+.18*paperNoise(x/8,z/8);
        warpZ=.48*paperNoise(x/22+45,z/22)+.18*paperNoise(x/8+29,z/8);
      }
      const d=waterLineDistance(r.points,x+warpX*r.width,z+warpZ*r.width)/r.width;
      if(d<3)influence=Math.max(influence,r.height*Math.exp(-Math.pow(d,1.24)));
    }
    if(influence<.015)return 0;
    const low=paperNoise(x/28,z/31);
    const fault=1-2*Math.abs(paperNoise(x/14+low,z/12-low));
    const facets=1-2*Math.abs(paperNoise(x/5.5+fault,z/6.3));
    return influence*(.59+.46*fault*fault+.29*facets+.37*low);
  };
}
