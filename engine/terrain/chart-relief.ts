import type {Point} from '../series/atlas-types.ts';
import {waterBounds,waterLineDistance} from './water.ts';
import {paperNoise} from './chart-art.ts';

export interface Crest {points:Point[];width:number;height:number}

// A ridge is an authored watershed. Distort its spine by less than a third
// of its breadth, then split the slopes into tributary ridges. Always use
// chart coordinates so a zoomed patch samples the same folds as the paper.
export function chartRelief(controls:readonly Crest[]){
  const ridges=controls.map(crest=>{
    const b=waterBounds(crest.points), margin=crest.width*3.3;
    return {...crest,left:b.left-margin,right:b.right+margin,top:b.top-margin,bottom:b.bottom+margin};
  });
  // Most of an atlas is open ground. Keep the same candidate order in each bin.
  const margin=5, stride=32+margin*2, rows=19+margin*2;
  const bins=Array.from({length:stride*rows},()=>[] as typeof ridges);
  for(const r of ridges){
    for(let j=Math.max(0,(r.top>>5)+margin);j<=Math.min(rows-1,(r.bottom>>5)+margin);j++)
      for(let i=Math.max(0,(r.left>>5)+margin);i<=Math.min(stride-1,(r.right>>5)+margin);i++)bins[i+j*stride].push(r);
  }
  return (x:number,z:number)=>{
    let influence=0,warpX=0,warpZ=0,near=false;
    const col=(x>>5)+margin,row=(z>>5)+margin;
    const local=col>=0&&col<stride&&row>=0&&row<rows?bins[col+row*stride]:ridges;
    for(const r of local){
      if(x<r.left||x>r.right||z<r.top||z>r.bottom)continue;
      if(!near){
        near=true;
        warpX=.4*paperNoise(x/21,z/21)+.19*paperNoise(x/7,z/8)+.095*paperNoise(x/3+19,z/3);
        warpZ=.4*paperNoise(x/22+45,z/22)+.19*paperNoise(x/8+29,z/8)+.095*paperNoise(x/3,z/3+9);
      }
      const d=waterLineDistance(r.points,x+warpX*r.width,z+warpZ*r.width)/r.width;
      if(d>=3)continue;
      // Narrow arête over a broad foot. The skirt dies away before the
      // next valley, including where the ends of two spines meet.
      const mass=r.height*(.35*Math.exp(-2.7*d)+.65*Math.exp(-d*d*.83));
      influence=Math.max(influence,mass);
    }
    if(influence<.003)return 0;
    const a=x+.53*z+warpX*12, b=z-.53*x+warpZ*12;
    const shoulder=paperNoise(a/20,b/22);
    const cleft=Math.abs(paperNoise(b/10+shoulder*.77,a/8+shoulder));
    const ledge=Math.abs(paperNoise((.6*a+.8*b)/4+cleft,(.6*b-.8*a)/5));
    const spurs=paperNoise((a-b*.5)/12,(b+a*.5)/15);
    return influence*Math.max(.32,1.15+.57*shoulder+.20*spurs-.93*cleft-.51*ledge);
  };
}
