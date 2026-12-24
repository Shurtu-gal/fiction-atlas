import type {Point} from '../engine/series/atlas-types.ts';

// Interpolate *through* the registered stations. A chord-length limit
// keeps a short headland between longer stretches from overshooting.
// Endpoints, freshwater confluences and the neatline remain fixed.
export function fairWater(points:Point[],closed:boolean):Point[]{
  const n=points.length;
  const result:Point[]=[];
  const span=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(let i=0;i<n;i++){
    const a=points[i],b=points[(i+1)%n];
    result.push(a);
    if(!closed && i===n-1)break;
    const prev=i || closed ? points[(i+n-1)%n]:a;
    const next=i+2<n || closed ? points[(i+2)%n]:b;
    const length=span(a,b);
    if(!length)continue;
    // Small islands and inlets are also viewed at street scale. Preserve
    // their tangent between closely spaced stations at maximum zoom.
    const segments=Math.min(9,Math.max(closed ? 4 : 1,Math.ceil(length/2.5)));
    const s=.86*length/(length+span(a,prev)),e=.86*length/(length+span(b,next));
    for(let k=1;k<segments;k++){
      const t=k/segments,u=1-t;
      const axis=(j:0|1,max:number)=>{
        if(a[j]===b[j] && (a[j]===0 || a[j]===max))return a[j];
        const value=a[j]+(b[j]-a[j])*t*t*(3-2*t)+t*u*(s*u*(b[j]-prev[j])-e*t*(next[j]-a[j]));
        return Math.round(Math.min(max,Math.max(0,value))*1000)/1000;
      };
      result.push([axis(0,1000),axis(1,600)]);
    }
  }
  return result;
}
