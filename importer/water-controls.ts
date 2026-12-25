import type {Point} from '../engine/series/atlas-types.ts';
import {waterSegmentDistanceSq} from '../engine/terrain/water.ts';
import type {Review} from './model.ts';

// Cartographic corrections in source coordinates, before the sheet is
// stretched. Keep the original trace for comparisons. Both the name path
// and the incised channel must use the same stations.
export function riverControls(review:Review):Review{
  if(review.id!=='asoiaf' && review.id!=='middle-earth')return review;
  const water=review.water.map(line=>{
    const stations=line.points;
    if(review.id==='asoiaf' && line.id==='white-knife-east-branch'){
      // Drain the western side of the divide, clear of both King's River
      // forks. Retain the registered confluence on the White Knife.
      const points:Point[]=[[274.8,164.1],[271.9,163.7],[268.7,161.8],[265.1,162.2],
        [261.7,160.7],[258.2,161.5],[256.6,162.7],[251.8,162.4],stations.at(-1)!];
      return {...line,points:fairWater(points,false,undefined,[],.72)};
    }
    if(review.id==='middle-earth' && line.id==='brandywine'){
      // The lower floodplain below Sarn Ford has long straight chords.
      // Fit bends between the stations, retaining the ford and the mouth.
      const bends=new Map<number,Point[]>([
        [288.322,[[281.83,205.37],[279.06,208.8],[273.31,210.55]]],
        [269.163,[[264.51,214.19],[261.68,216.62],[257.02,216.97],[254.43,216.16],
          [252.38,216.76],[249.43,220.8],[245.51,221.6]]],
        [242.706,[[242.28,227.46],[240.46,230.1],[241.52,234.94]]],
        [239.057,[[235.42,239.06],[232.04,242.06],[226.66,242.72]]],
        [223.548,[[219.2,245.71],[214.56,243.46],[211.58,243.23],[207.45,244.37],[203.47,241.83]]],
        [199.828,[[196.85,245.14],[196.57,249.93],[194.42,252.78],[195.8,258.19]]],
      ]);
      const ford=stations.findIndex(([x,z])=>x===288.322 && z===202.006);
      if(ford<0)throw Error('Missing lower Brandywine control');
      const downstream=stations.slice(ford).flatMap(p=>[p,...(bends.get(p[0])??[])]);
      return {...line,points:[...stations.slice(0,ford),...fairWater(downstream,false,undefined,[],.72)]};
    }
    return line;
  });
  return {...review,water};
}

// Interpolate *through* the registered stations. A chord-length limit
// keeps a short headland between longer stretches from overshooting.
// Endpoints, freshwater confluences and the neatline remain fixed.
export function fairWater(points:Point[],closed:boolean,shoreControls?:readonly Point[],islands:readonly Point[]=[],spacing=2.5):Point[]{
  const n=points.length;
  const result:Point[]=[];
  const span=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  // Two stretches meeting at a narrow cape can overlap near the tip
  // even when every other control point is far away from the cape.
  const tightTurn=(a:Point,b:Point,c:Point)=>
    (b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])<0;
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
    const edge=(a[0]===b[0]&&(a[0]===0||a[0]===1000)) || (a[1]===b[1]&&(a[1]===0||a[1]===600));
    const rough=shoreControls && !edge && length>2.2 &&
      !tightTurn(prev,a,b) && !tightTurn(a,b,next) &&
      !points.some(p=>p!==a && p!==b && waterSegmentDistanceSq(p[0],p[1],a,b)<6.25) &&
      !shoreControls.some(p=>waterSegmentDistanceSq(p[0],p[1],a,b)<144) &&
      !islands.some(p=>waterSegmentDistanceSq(p[0],p[1],a,b)<36);
    const segments=rough ? Math.min(48,Math.max(4,Math.ceil(length/1.35))) :
      Math.min(9,Math.max(closed ? 4 : 1,Math.ceil(length/spacing)));
    const s=.86*length/(length+span(a,prev)),e=.86*length/(length+span(b,next));
    for(let k=1;k<segments;k++){
      const t=k/segments,u=1-t;
      // Small illustrative scallops between stations. The envelope vanishes
      // at both ends so that estuaries, piers and atlas joins stay fixed.
      const phase=(a[0]*13.73+a[1]*7.31)%53;
      const swell=rough ? Math.min(.135,1.9/length)*4*t*u*(
        .58*Math.sin(phase+k*.91)+.41*Math.sin(phase*7+k*2.37)+.33*Math.cos(phase*5+k*.43)):0;
      const axis=(j:0|1,max:number)=>{
        if(a[j]===b[j] && (a[j]===0 || a[j]===max))return a[j];
        const value=a[j]+(b[j]-a[j])*t*t*(3-2*t)+t*u*(s*u*(b[j]-prev[j])-e*t*(next[j]-a[j]))
          +swell*(j===0?a[1]-b[1]:b[0]-a[0]);
        return Math.round(Math.min(max,Math.max(0,value))*1000)/1000;
      };
      result.push([axis(0,1000),axis(1,600)]);
    }
  }
  return result;
}
