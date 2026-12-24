import * as THREE from 'three';
import type { Point } from '../series/atlas-types.ts';

type Height=(x:number,z:number)=>number;
type Buffer={positions:number[];dyes:number[];indices:number[]};
const {smoothstep,lerp}=THREE.MathUtils;

// One continuous stroke along the full fall. The substrate may descend
// beneath the river surface. The illustrated water must stay above it.
export function appendCascade(path:Point[],width:number,drop:number,tint:string,height:Height,buffer:Buffer){
  const {positions,dyes,indices}=buffer;
  const track=new THREE.CatmullRomCurve3(path.map(([x,z])=>new THREE.Vector3(x,0,z)));
  const span=track.getLength(),across=12,steps=Math.max(24,Math.ceil(span/.18));
  const free=drop>1,thread=drop===0;
  const top=Math.max(0,height(...path[0]));
  const base=Math.max(0,height(...path[path.length-1]));
  const lip=Math.max(top,base+drop);
  const clear=new THREE.Color(tint),foam=new THREE.Color('#f0fbf9');
  const deep=new THREE.Color('#52858d'),ink=new THREE.Color();
  for(let i=0;i<=steps;i++){
    const t=i/steps,p=track.getPointAt(t),dir=track.getTangentAt(t);
    const plunge=smoothstep(t,.64,1);
    const widthFactor=thread ? .86*(1-.98*smoothstep(t,.7,1))
      : free ? .76+.26*t+.23*plunge : .59+.48*t+.27*plunge;
    const curl=Math.sin(t*9)*Math.sin(Math.PI*t);
    for(let j=0;j<=across;j++){
      const u=j/across-.5;
      const v=width*(widthFactor*u*(1+.04*Math.sin(16*t+3*u))+.055*curl);
      const x=p.x-dir.z*v,z=p.z+dir.x*v;
      const bed=Math.max(0,height(x,z));
      // Keep a short run over the sill before the unsupported sheet
      // accelerates over the brink. Rills cling to the sampled slope.
      const fall=Math.max(0,(t-.46)/.54);
      const sheet=free ? Math.max(bed,lerp(lip,base,fall*fall)) : bed;
      const ripple=.5+.5*Math.sin(j*3.92+t*7+.38*Math.sin(t*21+j));
      const crest=Math.sin(Math.PI*t);
      const y=sheet+.115+crest*(.052+.13*ripple);
      const vein=Math.max(0,Math.sin(26*u+1.4*curl+1.1*t));
      const light=(thread ? .62 : .16)+.28*ripple+.21*vein+.13*plunge;
      ink.copy(deep).lerp(clear,Math.min(1,light)).lerp(foam,.28*vein+.23*plunge);
      if(!thread && (j===0||j===across))ink.multiplyScalar(.57);
      const index=positions.length/3;
      positions.push(x,y,z);
      dyes.push(ink.r,ink.g,ink.b);
      if(i && j){
        const k=index-across-2;
        indices.push(k,k+1,index,k,index,index-1);
      }
    }
  }
  if(thread)return;
  // Flattened flecks fan out at the foot in the direction of flow.
  // Keep all facets in the same geometry and draw call as the water.
  const end=track.getPointAt(1),dir=track.getTangentAt(1);
  for(let i=0;i<34;i++){
    const side=Math.sin(i*11.37)*.59*width,run=(.5+.5*Math.cos(i*3.8))*.52*width;
    const radius=width*(.032+.032*(1+Math.cos(i*1.9)));
    const x=end.x+dir.x*run-dir.z*side,z=end.z+dir.z*run+dir.x*side;
    // The bank can climb several metres within a single fleck. Keep the
    // splash on the landing plane and let real terrain occlude its rim.
    if(height(x,z)>base+.1)continue;
    const start=positions.length/3;
    const lift=.13+.045*Math.sin(i*2.5);
    for(let j=-1;j<7;j++){
      const a=j*Math.PI/3,r=j<0?0:radius;
      const px=x+r*Math.cos(a),pz=z+r*Math.sin(a);
      positions.push(px,base+lift+(j<0?radius*.32:0),pz);
      ink.copy(clear).lerp(foam,j<0 ? .96 : .25+.18*Math.sin(i));
      dyes.push(ink.r,ink.g,ink.b);
      if(j>0)indices.push(start,start+j+1,start+j);
    }
  }
}
