import * as THREE from 'three';
import type { Point } from '../../../engine/series/atlas-types.ts';
import { avenue, bankDistance, corridors, docks as landings, lake, line, markets, quarry, river } from '../letheras-plan.ts';

type Height = (x: number, z: number) => number;
type Vertex = readonly [x: number, y: number, z: number];
type Lot = { x: number; z: number; width: number; depth: number };
type Paint = { walls: string[]; roofs: string[]; stone: string };
type Architecture = (lot: Lot, roof: 'gable' | 'hip' | 'flat' | 'tower', project: (point: Point) => Point,
  height: number, palette: Paint) => void;

const lightStone = new THREE.Color(0xc3b69b);
const darkStone = new THREE.Color(0xa99880);
const paving = new THREE.Color(0xbaa98c);
const wards = { walls: ['d6bb94','beae8e','ddc899'], roofs: ['896044','ab784d','63766d','57675f'], stone: 'baab8d' };
const docks = { walls: ['c9b28a','d9c09a','ab9a7e'], roofs: ['526e63','576663','92704d','876353'], stone: 'b1a68d' };
const southernWards = { walls: ['d3ba94','c2ad8b','d9c39e'], roofs: ['9b6849','aa7858','8d674e','69766b'], stone: 'b4a588' };
const center = (x: number) => 60.48 - .154 * x + .56 * Math.cos(x * .085);
const streetXs = [13,25,39,52,65,80,93,107];
const tiers = [5.5,12.2,19.6,27.1,34.3];

const linear = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const vertex = ([x,z]: Point, y: number): Vertex => [x,y,z];
const ward = ([x, offset]: Point): Point => [x + .49 * Math.sin(offset * .18 + x * .041),
  center(x) + offset + .90 * Math.sin(x * .097 + offset * .046)];

function strip(a: Point, b: Point, width: number): Point[] {
  const length = Math.hypot(b[0] - a[0],b[1] - a[1]);
  const nx = (b[1] - a[1]) * width / (2 * length), nz = (a[0] - b[0]) * width / (2 * length);
  return [[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]];
}

function batch() {
  const positions: number[] = [], colors: number[] = [];
  function face(tint: THREE.Color, ...points: readonly Vertex[]) {
    for (let i = 1; i < points.length - 1; i++) {
      for (const p of [points[0],points[i],points[i+1]]) {
        positions.push(...p);
        colors.push(tint.r,tint.g,tint.b);
      }
    }
  }
  function block(ring: readonly Point[], lower: readonly number[], upper: readonly number[], tint: THREE.Color) {
    const bottom = ring.map((p,i) => vertex(p,lower[i]));
    const top = ring.map((p,i) => vertex(p,upper[i]));
    for (let i = 0; i < ring.length; i++) {
      const j = (i+1) % ring.length;
      face(tint,bottom[i],top[i],top[j],bottom[j]);
    }
    face(tint,...top.toReversed());
  }
  function mesh(name: string, shadow: boolean) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.92 }));
    mesh.name=name;
    mesh.castShadow=shadow;
    mesh.receiveShadow=true;
    return mesh;
  }
  return { face, block, mesh };
}

export function buildLetheras(height: Height, house: Architecture) {
  // Regional view. Sample the coarser bank, before the city canals resolve.
  function channel(point: (offset: number) => Point) {
    let middle = 0;
    if (height(...point(0)) >= -.05) {
      for (let offset=.25;offset<5;offset+=.25) {
        if (height(...point(-offset))<-.05) { middle=-offset; break; }
        if (height(...point(offset))<-.05) { middle=offset; break; }
      }
    }
    if (height(...point(middle))>=-.05) return;
    let from=middle,to=middle;
    while (from>-12 && height(...point(from))<.20) from-=.25;
    while (to<12 && height(...point(to))<.20) to+=.25;
    return [from,to] as const;
  }
  const samples = new Map<number, ReturnType<typeof channel>>();
  function banks(x: number) {
    if (!samples.has(x)) samples.set(x,channel(offset=>[x,center(x)+offset]));
    return samples.get(x);
  }
  if (!banks(41) || !banks(86)) return;

  const streets=batch(), stonework=batch(), bridges=batch();
  function lane(points: readonly Point[], width: number, lift: number) {
    for (let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i];
      const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.84);
      for (let step=0;step<count;step++) {
        const tile=strip(linear(a,b,step/count),linear(a,b,(step+1)/count),width);
        if (tile.some(p=>height(...p)<.12)) continue;
        const tint=paving.clone().multiplyScalar(.95+.08*Math.sin(i*3.17+step)**2);
        streets.face(tint,...tile.toReversed().map(p=>vertex(p,height(...p)+lift)));
      }
    }
  }

  for (const side of [-1,1]) {
    function edge(x:number) {
      const sample=banks(x)?.[side<0?0:1];
      if (sample!==undefined && Math.abs(sample)<10) return center(x)+sample+side*.27;
    }
    for (let x=13;x<107;x+=.94) {
      const a=edge(x),b=edge(x+.94);
      if (a===undefined || b===undefined || Math.abs(b-a)>2.85) continue;
      const start=side<0?a-1.85:a-.60;
      const end=side<0?a+.60:a+1.85;
      const ring:Point[]=[[x,start],[x+.94,start+b-a],[x+.94,end+b-a],[x,end]];
      const from=height(x,a+side*1.20),to=height(x+.94,b+side*1.20);
      const top=[from,to,to,from].map(h=>Math.max(.26,h+.05));
      stonework.block(ring,ring.map(p=>Math.min(-.26,height(...p)-.09)),top,
        lightStone.clone().multiplyScalar(.92+.09*Math.sin(x*1.87)**2));
      lane([[x,a+side*2.22],[x+.94,b+side*2.22]],1.70,.09);
    }
  }

  function bridge(a:Point,b:Point,width:number) {
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (length<3 || length>12 || height(...a)<.12 || height(...b)<.12 || height(...linear(a,b,.5))>=-.10) return;
    const start=height(...a),end=height(...b);
    const top=(t:number)=>start+(end-start)*t+.09+.86*Math.sin(Math.PI*t);
    const count=Math.ceil(length/.48);
    for (let i=0;i<count;i++) {
      const tile=strip(linear(a,b,i/count),linear(a,b,(i+1)/count),width);
      const level=[top(i/count),top((i+1)/count),top((i+1)/count),top(i/count)];
      bridges.block(tile,level.map(y=>y-.35),level,darkStone);
      for (const [from,to] of [[0,1],[3,2]]) {
        const rail=[level[from],level[to],level[to],level[from]];
        bridges.block(strip(tile[from],tile[to],.25),rail,rail.map(y=>y+.30),lightStone);
      }
    }
  }
  for (const x of [39,80,93]) {
    const cut=banks(x);
    if (!cut) continue;
    const a:Point=[x,center(x)+cut[0]-.77],b:Point=[x,center(x)+cut[1]+.77];
    bridge(a,b,x===80?2.25:1.81);
    lane([a,ward([x,-12.2])],1.70,.095);
    lane([b,ward([x,12.2])],1.70,.095);
  }

  for (const side of [-1,1]) {
    for (const offset of tiers) {
      const path=streetXs.map(x=>ward([x,offset*side]));
      lane(path,offset===12.2?1.62:1.02,.071);
      if (side>0 || offset<12.2 || offset>27.1) continue;
      for (let i=1;i<path.length;i++) {
        const a=path[i-1],b=path[i];
        if (height(...a)<.24 || height(...b)<.24 || height(...linear(a,b,.5))>=-.12) continue;
        const along=(value:number)=>linear(a,b,.5+value/(b[0]-a[0]));
        const cut=channel(along);
        if (cut) bridge(along(cut[0]-.55),along(cut[1]+.55),1.45);
      }
    }
    for (const x of streetXs) lane(tiers.map(offset=>ward([x,offset*side])),x===80?1.62:1.08,.054);
    for (let col=1;col<streetXs.length;col++) {
      const start=streetXs[col-1],end=streetXs[col];
      const count=Math.floor((end-start-1.55)/2.64);
      for (let row=1;row<tiers.length;row++) {
        for (let i=0;i<count;i++) {
          for (const edge of [0,1]) {
            const grain=Math.sin(side*73+col*19.91+row*52.55+i*27.14+edge*9.13)*2773.714;
            const variation=grain-Math.floor(grain);
            const x=start+(i+.5)/count*(end-start)+(variation-.5)*.39;
            const z=(tiers[row-1]+(edge===0?1.92:5.25)+(variation-.5)*.43)*side;
            const spread=Math.hypot((x-61)/61,z/(side<0?42:35));
            if (spread>1.06 || (spread>.73 && variation<.15)) continue;
            if (x>84 && x<88.5 && Math.abs(z)>12 && Math.abs(z)<20) continue;
            house({x,z,width:2.04+variation*.55,depth:1.87+variation*.60},
              variation>.97?'tower':variation>.66?'hip':variation>.11?'gable':'flat',ward,
              variation>.97?3.06:1.07+variation*.75,Math.abs(z)<13?docks:side<0?wards:southernWards);
          }
        }
      }
    }
  }

  for (const side of [-1,1]) {
    for (let dx=-1.6;dx<1.6;dx+=.8) {
      for (let dz=13.7;dz<18.5;dz+=.8) {
        const path: Point[] = [[86+dx,dz*side],[86+dx,(dz+.8)*side]];
        lane(path.map(ward),.81,.065);
      }
    }
    lane([ward([86,12.2*side]),ward([86,19.6*side])],1.12,.074);
  }

  for (const x of [18,22.5,28,34.2,44,49,74.5,86,98]) {
    const edges=banks(x);
    if (!edges || edges[0]<-9) continue;
    const z=center(x)+edges[0]-3.17;
    house({x,z,width:3.75,depth:2.23},'hip',p=>p,1.54,docks);
  }
  const group=new THREE.Group();
  group.name='Letheras river quarters';
  group.add(streets.mesh('Letheras streets',false),stonework.mesh('Letheras quays',true),bridges.mesh('River crossings',true));
  return group;
}

// The close view uses the same authored centre lines as the terrain cut.
// Blocks are illustrative. Their axes follow the canals and the river bend.
export function buildCentralLetheras(height:Height,house:Architecture) {
  const group = new THREE.Group();
  group.name='Central Letheras';
  const stone=batch(), roads=batch(), footbridges=batch(), platforms=batch(), cloth=batch(), trees=batch();
  const timber=new THREE.Color(0x855335), boards=new THREE.Color(0xbf8756);
  const canvas=[0xab4428,0x427a7e,0xe8bf74,0xa65835,0xf4dcaa].map(c=>new THREE.Color(c));
  const square=(x:number,z:number,w:number,d:number):Point[]=>[
    [x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2],
  ];
  function solid(layer:ReturnType<typeof batch>, shape:Point[],bottom:number,top:number,color:THREE.Color) {
    layer.block(shape,shape.map(()=>bottom),shape.map(()=>top),color);
  }
  const rand = (a:number,b:number)=>{
    const seed=Math.sin(19.371*a+64.5*b)*12413.137;
    return seed-Math.floor(seed);
  };
  function bankWalk(path:readonly Point[],radius:number) {
    for (let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i];
      const dx=b[0]-a[0],dz=b[1]-a[1], length=Math.hypot(dx,dz);
      const n=Math.ceil(length/.98);
      for(const side of [-1,1]) {
        const at=(t:number, offset:number):Point=>[a[0]+dx*t-side*offset*dz/length,a[1]+dz*t+side*offset*dx/length];
        for(let j=0;j<n;j++) {
          const mid=at((j+.5)/n,radius+.2);
          if(mid[0]<10||mid[0]>109||mid[1]>71||height(...mid)<.03) continue;
          const points=[at(j/n,radius-.04),at((j+1)/n,radius-.04),at((j+1)/n,radius+.6),at(j/n,radius+.6)];
          if(points.some(p=>bankDistance(...p)<-.13)) continue;
          const cap=points.map(p=>Math.max(.26,height(...p)+.045));
          stone.block(points,points.map(()=>-.14),cap,j%4?lightStone:darkStone);
        }
      }
    }
  }
  for (const {points,radius} of corridors) bankWalk(points,radius);

  const lanes=[
    line([710,470],[676,392],[666,368],[667,340]),
    line([574,445],[604,425],[626,410],[650,397],[680,376],[701,362],[728,332]),
    line([641,437],[681,403],[697,389],[720,371]),
    line([665,360],[697,389],[718,405]),
    avenue,quarry,line([295,75],[317,122],[411,220],[445,273],[530,320],[577,447],[547,494]),
    line([151,275],[251,286],[281,317],[257,420],[233,543],[241,617]),
    line([392,68],[474,178],[548,219],[562,290],[568,366],[617,455]),
    line([153,430],[263,451],[365,477],[433,444],[546,413],[608,380],[658,343],[717,309],[795,277]),
    line([108,479],[174,500],[273,514],[349,509]),
    line([439,520],[456,496],[540,466],[579,456],[641,398],[703,348]),
    line([742,391],[838,449],[880,512],[909,580]),
    line([811,324],[736,439],[687,500],[674,536]),
    line([329,660],[436,553],[457,546],[500,558],[592,546],[685,568],[772,604],[835,619]),
    line([391,573],[447,639],[515,662],[649,672],[793,624]),
    line([436,701],[497,657],[564,602],[569,548]),
    line([630,718],[646,631],[653,563]),
    line([209,561],[311,550],[336,535]),
    line([490,219],[534,268],[642,245],[684,223],[698,205],[744,109]),
    line([221,305],[315,345],[413,378],[484,342],[563,305],[609,299]),
  ];
  // Mark reserved street space before fitting the roofs.
  const occupied = new Set<number>();
  const key=(x:number,z:number)=>Math.round(x*2)+Math.round(z*2)*512;
  function occupy([x,z]:Point,r:number) {
    for(let i=-Math.ceil(r*2);i<=Math.ceil(r*2);i++) for(let j=-Math.ceil(r*2);j<=Math.ceil(r*2);j++)
      if(i*i+j*j<=4*r*r) occupied.add(key(x+i/2,z+j/2));
  }
  function pave(path:Point[],width:number) {
    for(let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i];
      const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.74);
      for(let j=0;j<n;j++) {
        const p=linear(a,b,j/n),q=linear(a,b,(j+1)/n);
        occupy(p,width*.5+1.0);
        const tile=strip(p,q,width);
        if(tile.some(v=>height(...v)<.10))continue;
        roads.face(paving,...tile.toReversed().map(v=>vertex(v,height(...v)+.055)));
      }
    }
  }
  for (const lane of lanes) pave(lane,lane===avenue||lane===quarry?1.16:.74);
  // Crossings sit on the drawn canal grid. The arches and paving are schematic.
  for (const [a,b] of [
    line([187,294],[233,317]),line([268,392],[250,455]),line([402,201],[426,264]),
    line([540,177],[553,248]),line([625,181],[636,247]),line([405,279],[489,304]),
    line([367,407],[426,421]),line([462,328],[481,389]),line([676,392],[706,459]),
    line([744,276],[823,268]),line([676,460],[658,539]),line([744,488],[722,550]),
    line([381,479],[409,534]),line([362,448],[413,489]),line([804,462],[783,537]),
  ]) {
    const intervals=32;
    let start=-1,end=0;
    for(let i=0;i<=intervals;i++){
      if (height(...linear(a,b,i/intervals))<.08){if(start<0)start=i;end=i;}
    }
    if(start<4||end>intervals-4) continue;
    const from=linear(a,b,(start-4)/intervals),to=linear(a,b,(end+4)/intervals);
    const groundA=height(...from),groundB=height(...to);
    const level=(t:number)=>groundA*(1-t)+groundB*t+.065+.52*Math.sin(t*Math.PI);
    for(let j=0;j<9;j++){
      const p=linear(from,to,j/9),q=linear(from,to,(j+1)/9);
      const tile=strip(p,q,.92);
      const cap=[level(j/9),level((j+1)/9),level((j+1)/9),level(j/9)];
      footbridges.block(tile,cap.map(y=>y-.24),cap,j%2?lightStone:paving);
      occupy(p,1.35);
    }
  }
  // Two groups of landing stages and a wider shipyard to the west.
  const northMark = (x:number) => {
    for (let i=1;i<river.length;i++) {
      const a=river[i-1],b=river[i];
      if(a[0]<=x && b[0]>x)return linear(a,b,(x-a[0])/(b[0]-a[0]))[1]-1.84;
    }
    return 0;
  };
  for (const [lo,hi,count] of [[21.1,30.6,4],...landings.map(path=>[path[0][0],path.at(-1)![0],5])]) {
    for(let i=0;i<count;i++) {
      const x=lo+(hi-lo)*i/(count-1), edge=northMark(x), w=count===4?1.27:.78;
      const z=edge-.12;
      const length=count===4?3.68:2.69;
      occupy([x,edge-1.2],1.75);
      for(let j=0;j<10;j++) {
        const tile=square(x,z+length*((j+.5)/10-.5),w,length*.098);
        solid(platforms,tile,.34,.48,j%3?boards:timber);
      }
      for(const offset of [-.38,.38]) for(const s of [-.46,.46])
        solid(platforms,square(x+offset*w,z+s*length,.17,.17),-.42,.65,timber);
    }
  }
  for (const [k,[x,z]] of markets.entries()) {
    for(let i=-2;i<=2;i++) for(const j of [-1,1]) {
      const px=x+i*1.42,pz=z+j*1.21+.2*i,site=square(px,pz,1.24,1.12);
      if(site.some(p=>height(...p)<.22))continue;
      const y=height(px,pz);
      occupy([px,pz],1.85);
      solid(roads,square(px,pz,1.48,1.58),y-.12,y+.046,lightStone);
      solid(cloth,square(px,pz,1.06,.62),y+.05,y+.61,timber);
      for(const dx of [-.52,.52]) for(const dz of [-.5,.5])
        solid(cloth,square(px+dx,pz+dz,.09,.09),y,y+1.01,timber);
      const ridge: Vertex[]=[[px-.71,y+1.24,pz],[px+.71,y+1.24,pz]];
      const pigment=canvas[(i+2+2*k+(j>0?1:0))%canvas.length];
      for(const side of [-1,1]) cloth.face(pigment,[px-.71,y+.89,pz+side*.68],
        [px+.71,y+.89,pz+side*.68],ridge[1],ridge[0]);
    }
  }
  // Different lot axes on the two banks keep the development parallel to
  // each street. Reserve space around the markets and the lake.
  const areas: [Point[],number,Paint][]=[
    [line([148,193],[277,78],[735,82],[788,194],[332,237]),-.13,wards],
    [line([101,560],[252,257],[484,231],[357,497],[313,594],[129,620]),.27,docks],
    [line([352,506],[506,212],[771,208],[795,290],[681,413],[566,505],[441,488]),-.33,wards],
    [line([619,513],[792,340],[888,453],[966,485],[983,551],[840,574],[726,552]),.37,docks],
    [line([297,653],[440,547],[606,545],[792,615],[831,710],[473,722]),.12,southernWards],
  ];
  function inside([x,z]:Point, boundary:Point[]){
    let result=false;
    for(let i=0,j=boundary.length-1;i<boundary.length;j=i++){
      const [a,b]=boundary[i],[c,d]=boundary[j];
      if((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a) result=!result;
    }
    return result;
  }
  for (const [area,angle,paint] of areas) {
    const c=Math.cos(angle),s=Math.sin(angle);
    const project=([a,b]:Point):Point=>[c*a-s*b,s*a+c*b];
    for(let row=-22;row<=52;row++)for(let col=-18;col<=57;col++) {
      const n=rand(col,row),m=rand(row+213,col-8);
      const a=col*2.32+.52*Math.floor(col/4)+n*.21;
      const b=row*2.30+.66*Math.floor(row/3)+m*.26;
      const [x,z]=project([a,b]);
      if(!inside([x,z],area)||occupied.has(key(x,z))||height(x,z)<.39||Math.hypot(x-lake[0],z-lake[1])<3.8) continue;
      const roof=n>.955?'tower':n>.56?'hip':n>.09?'gable':'flat';
      house({x:a,z:b,width:1.64+n*.41,depth:1.54+m*.45},roof,project,
        roof==='tower'?2.47+m*.93:.86+m*.84,paint);
      occupy([x,z],1.98);
    }
  }
  const leaf=[0x50784c,0x42634b,0x739058,0x637845].map(color=>new THREE.Color(color));
  // Group trees on the lake walk and on the less built-up fringes.
  for(let i=0;i<520;i++) {
    const angle=i*2.39996;
    const r=i<28?3.3+rand(i,4)*.49:1;
    const x=i<28?lake[0]+r*Math.sin(angle):9+100*rand(i,23);
    const z=i<28?lake[1]+r*Math.cos(angle):5+72*rand(i,34);
    if(occupied.has(key(x,z))||height(x,z)<.52|| (i>=28 && z>20 && z<62 && rand(i,6)>.28)) continue;
    const y=height(x,z),size=.43+rand(i,9)*.52;
    const peak:Vertex=[x,y+size*2.3,z],trunk:Vertex=[x,y-.08,z];
    for(let j=0;j<6;j++){
      const ring=(k:number):Vertex=>[x+Math.cos(k*Math.PI/3)*size,y+size*.94,z+Math.sin(k*Math.PI/3)*size];
      trees.face(leaf[i%4],peak,ring(j+1),ring(j));
      trees.face(leaf[(i+1)%4],trunk,ring(j),ring(j+1));
    }
    occupy([x,z],.94);
  }
  group.add(roads.mesh('Letheras streets',false),stone.mesh('Stone embankments',true),
    footbridges.mesh('Canal bridges',true),platforms.mesh('Timber piers',true),
    cloth.mesh('Market awnings',true),trees.mesh('Lake walk and groves',true));
  return group;
}
