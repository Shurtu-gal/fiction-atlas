import * as THREE from 'three';
import {chartWidth,chartDepth} from '../camera/frame.ts';
import type {ReliefGrid} from '../series/atlas-types.ts';

// Keep every survey vertex in its original position, including the diagonal
// sampled by the camera. The last few rows grow geometrically to fill wide
// or rotated viewports without a second render pass or a duplicate world.
const rows=[3.125,6.25,10,16,24,36,55,84,128,190,270,420,750,1500,3000,5200];
export function horizonGeometry(grid:ReliefGrid){
  const n=rows.length, nx=grid.columns+2*n,nz=grid.rows+2*n;
  const geometry=new THREE.PlaneGeometry(1,1,nx-1,nz-1);
  const {position,uv}=geometry.attributes;
  function station(i:number,limit:number,count:number){
    if(i<0)return -rows[-i-1];
    if(i>=count)return limit+rows[i-count];
    return i*limit/(count-1);
  }
  for(let j=0,k=0;j<nz;j++){
    const z=station(j-n,chartDepth,grid.rows);
    const row=THREE.MathUtils.clamp(j-n,0,grid.rows-1);
    for(let i=0;i<nx;i++,k++){
      const x=station(i-n,chartWidth,grid.columns);
      const col=THREE.MathUtils.clamp(i-n,0,grid.columns-1);
      const far=Math.max(-x,x-chartWidth,-z,z-chartDepth);
      const h=THREE.MathUtils.lerp(grid.heights[row*grid.columns+col],-1.5,THREE.MathUtils.smoothstep(far,0,39));
      position.setXYZ(k,x,h,z);
      uv.setXY(k,x/chartWidth,1-z/chartDepth);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}
