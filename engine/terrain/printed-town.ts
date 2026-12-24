import * as THREE from 'three';
import type { Point } from '../series/atlas-types.ts';
import { signedDistance } from './geometry.ts';

export interface PrintedTown {
  wall: Point[];
  roads: {id:string; name:string; points:Point[]}[];
  sites: {id:string; name:string; at:Point; kind:'gate'|'dome'|'keep'|'arena'; note:string}[];
  shore: Point[];
  // Complete the open printed bank on the water side of the drawing.
  // These extra controls describe the schematic connection to the parent sheet.
  waterReturn?: Point[];
  anchor?: Point;
}

type Height = (x:number, z:number) => number;
type Span = {x:number; z:number; dx:number; dz:number; length:number; start:number};
type Shape = 'box'|'gable'|'round'|'dome'|'cone'|'leaf';
type Ink = string | THREE.Color;
type Piece = {x:number; y:number; z:number; w:number; h:number; d:number; yaw:number; color:Ink};

const palette = {
  road:'#c3a581', roadEdge:'#8c7158', mortar:'#aa9173', coping:'#d4b88e',
  pale:'#d4bd98', shadow:'#5b4338', court:'#bfa583', grass:'#84906c',
  brass:'#dfb96f', copper:'#547f78', slate:'#505e6b',
};

function line(points:readonly Point[], closed = false) {
  const spans:Span[] = [];
  let distance = 0;
  points.forEach(([x,z], i) => {
    const next = points[i+1] ?? (closed ? points[0] : undefined);
    if (!next) return;
    const dx = next[0]-x, dz = next[1]-z;
    const length = Math.hypot(dx,dz);
    if (!length) return;
    spans.push({x,z,dx:dx/length,dz:dz/length,length,start:distance});
    distance += length;
  });
  return {spans, length:distance};
}

function onSpan(span:Span, s:number):Point {
  return [span.x+span.dx*s,span.z+span.dz*s];
}

function nearest(spans:readonly Span[], [x,z]:Point) {
  let distance = Infinity, position = 0, span:Span|undefined;
  for (const part of spans) {
    const t = Math.max(0,Math.min(part.length,(x-part.x)*part.dx+(z-part.z)*part.dz));
    const [a,b] = onSpan(part,t);
    const gap = (x-a)**2+(z-b)**2;
    if (gap >= distance) continue;
    distance = gap;
    position = part.start+t;
    span = part;
  }
  return {distance:Math.sqrt(distance),position,span};
}

function shapeGeometry(shape:Shape) {
  switch (shape) {
    case 'box': return new THREE.BoxGeometry();
    case 'round': return new THREE.CylinderGeometry(.5,.5,1,12);
    case 'dome': return new THREE.SphereGeometry(.5,12,6,0,Math.PI*2,0,Math.PI/2);
    case 'cone': return new THREE.ConeGeometry(.5,1,8);
    case 'leaf': return new THREE.IcosahedronGeometry(.5,1);
    case 'gable': {
      const cross = new THREE.Shape().moveTo(-.5,0).lineTo(.5,0).lineTo(0,1).closePath();
      return new THREE.ExtrudeGeometry(cross,{depth:1,bevelEnabled:false}).translate(0,0,-.5);
    }
  }
}

function paintBatch(group:THREE.Group, label:string, shape:Shape, material:THREE.MeshStandardMaterial, parts:Piece[]) {
  const mesh = new THREE.InstancedMesh(shapeGeometry(shape),material,parts.length);
  mesh.name = label;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  for (const [i,part] of parts.entries()) {
    transform.position.set(part.x,part.y,part.z);
    transform.scale.set(part.w,part.h,part.d);
    transform.rotation.y = part.yaw;
    transform.updateMatrix();
    mesh.setMatrixAt(i,transform.matrix);
    mesh.setColorAt(i,color.set(part.color));
  }
  mesh.computeBoundingSphere();
  group.add(mesh);
}

function streetMesh(paths:ReturnType<typeof line>[], height:Height) {
  const vertices:number[] = [], colors:number[] = [];
  const widths = [-.74,-.52,.52,.74];
  const edge = new THREE.Color(palette.roadEdge), road = new THREE.Color(palette.road);
  for (const {spans} of paths) {
    // Share transverse strips at bends so the painted edges meet cleanly.
    const stations:{at:Point; nx:number; nz:number}[] = [];
    for (const [i,span] of spans.entries()) {
      const count = Math.ceil(span.length/.85);
      for (let j=0; j<count; j++) {
        const before = j===0 ? spans[i-1] : undefined;
        const nx = -span.dz-(before?.dz ?? span.dz);
        const nz = span.dx+(before?.dx ?? span.dx);
        const extent = Math.max(.7*Math.hypot(nx,nz),nx*-span.dz+nz*span.dx);
        stations.push({at:onSpan(span,span.length*j/count),
          nx:extent>1e-8 ? nx/extent : -span.dz,nz:extent>1e-8 ? nz/extent : span.dx});
      }
    }
    const last = spans.at(-1);
    if (!last) continue;
    stations.push({at:onSpan(last,last.length),nx:-last.dz,nz:last.dx});
    const rows = stations.map(({at:[x,z],nx,nz}) => widths.map((w):Point => [x+w*nx,z+w*nz]));
    for (let i=1; i<rows.length; i++) {
      for (let j=0; j<widths.length-1; j++) {
        const a=rows[i-1][j], b=rows[i-1][j+1], c=rows[i][j+1], d=rows[i][j];
        const color = j===1 ? road : edge;
        for (const [x,z] of [a,b,c,a,c,d]) {
          vertices.push(x,height(x,z)+.07,z);
          colors.push(color.r,color.g,color.b);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const mesh = new THREE.Mesh(geometry,material);
  mesh.name = 'Printed streets';
  mesh.receiveShadow = true;
  return mesh;
}

export function buildPrintedTown(plan:PrintedTown, roofColor:string, height:Height):THREE.Group {
  const town = new THREE.Group();
  town.name = 'Printed town';
  const batches = new Map<string,{shape:Shape; parts:Piece[]}>();
  const piece = (label:string, shape:Shape, at:Point, y:number, w:number, h:number, d:number, color:Ink, yaw=0) => {
    let batch = batches.get(label);
    if (!batch) {
      batch = {shape,parts:[]};
      batches.set(label,batch);
    }
    batch.parts.push({x:at[0],y,z:at[1],w,h,d,yaw,color});
  };
  const block = (label:string, at:Point, bottom:number, w:number, h:number, d:number, color:Ink, yaw=0) =>
    piece(label,'box',at,bottom+h/2,w,h,d,color,yaw);
  const cylinder = (label:string, at:Point, bottom:number, width:number, h:number, color:Ink, depth=width) =>
    piece(label,'round',at,bottom+h/2,width,h,depth,color);

  const wall = line(plan.wall,true);
  const shoreline = line(plan.shore).spans;
  const roads = plan.roads.map(({points})=>line(points)).filter(({length})=>length>0);
  const roadSpans = roads.flatMap(({spans})=>spans);
  if (roads.length) town.add(streetMesh(roads,height));

  const gates = plan.sites.filter(({kind})=>kind==='gate')
    .map(({at})=>nearest(wall.spans,at)).filter(({distance})=>distance<=2);
  const gateRange = 1.35;
  const ringDistance = (a:number,b:number) => Math.min(Math.abs(a-b),wall.length-Math.abs(a-b));
  const inGate = (s:number,margin=0) => gates.some(({position})=>ringDistance(position,s)<gateRange+margin);
  const walk = (s:number) => {
    const t = ((s%wall.length)+wall.length)%wall.length;
    const span = wall.spans.find(({start,length})=>t>=start && t<start+length)!;
    return onSpan(span,t-span.start);
  };
  const tower = (at:Point, size:number, tall:number, gate=false) => {
    const ground = height(...at)-.15;
    cylinder('Rampart towers',at,ground,size,tall,palette.mortar);
    cylinder('Rampart towers',at,ground+tall-.16,size*1.15,.26,palette.coping);
    cylinder('Rampart towers',at,ground+tall+.1,size*.81,.13,palette.shadow);
    for (let n=0; n<6; n++) {
      const a = n*Math.PI/3;
      const tooth:Point = [at[0]+Math.cos(a)*size*.43,at[1]+Math.sin(a)*size*.43];
      block('Rampart stone',tooth,ground+tall+.11,.23,.31,.28,palette.coping,-a);
    }
    if (gate) piece('Gatehouse roofs','cone',at,ground+tall+.69,size*1.06,1.04,size*1.06,palette.slate);
  };
  if (wall.length) {
    const gaps = gates.flatMap(({position})=>[position-gateRange,position+gateRange])
      .map(s=>((s%wall.length)+wall.length)%wall.length);
    for (const span of wall.spans) {
      const end = span.start+span.length;
      const breaks = [span.start,...gaps.filter(s=>s>span.start && s<end).sort((a,b)=>a-b),end];
      const yaw = -Math.atan2(span.dz,span.dx);
      for (let i=1; i<breaks.length; i++) {
        const from=breaks[i-1], to=breaks[i], middle=(from+to)/2;
        if (inGate(middle)) continue;
        const count = Math.ceil((to-from)/1.75);
        const width = (to-from)/count;
        for (let j=0; j<count; j++) {
          const s=from+j*width-span.start;
          const a=onSpan(span,s), b=onSpan(span,s+width), at=onSpan(span,s+width/2);
          const bottom=Math.min(height(...a),height(...b),height(...at))-.22;
          const top=Math.max(height(...a),height(...b),height(...at))+1.42;
          block('Rampart stone',at,bottom,width+.06,top-bottom,.75,palette.mortar,yaw);
          block('Rampart stone',at,top,width+.08,.18,.96,palette.coping,yaw);
        }
      }
    }
    for (let s=.4; s<wall.length; s+=.86) {
      if (inGate(s,.22)) continue;
      const t = wall.spans.find(({start,length})=>s>=start && s<start+length)!;
      const at=onSpan(t,s-t.start);
      block('Rampart stone',at,height(...at)+1.57,.37,.36,.72,palette.pale,-Math.atan2(t.dz,t.dx));
    }
    const towerCount = Math.max(1,Math.round(wall.length/7));
    for (let i=0; i<towerCount; i++) {
      const s = i*wall.length/towerCount;
      if (!inGate(s,1.5)) tower(walk(s),1.31,2.27);
    }
    for (const {position} of gates) {
      tower(walk(position-gateRange-.48),1.45,2.67,true);
      tower(walk(position+gateRange+.48),1.45,2.67,true);
    }
  }

  const landmarks = plan.sites.filter(({kind})=>kind!=='gate').map(site=>({
    ...site, radius:site.kind==='keep' ? 4.55 : site.kind==='arena' ? 3.95 : 3.45,
  }));
  for (const {at,kind,radius} of landmarks) {
    const [x,z]=at;
    const ground = height(x,z);
    const foundation = Math.min(ground,...Array.from({length:8},(_,i)=>{
      const a=i*Math.PI/4;
      return height(x+Math.cos(a)*radius,z+Math.sin(a)*radius);
    }))-.21;
    const base = ground+.12;
    cylinder('Courts and civic masonry',at,foundation,radius*2,base-foundation,palette.court);

    if (kind==='dome') {
      block('Civic walls',at,base,4.6,.51,3.85,palette.pale);
      block('Civic walls',at,base+.51,3.82,.72,3.18,palette.mortar);
      cylinder('Courts and civic masonry',at,base+1.1,3.08,1.12,palette.pale);
      cylinder('Courts and civic masonry',at,base+2.08,3.32,.23,palette.brass);
      piece('Domed roof','dome',at,base+2.31,3.18,3.05,3.18,palette.copper);
      cylinder('Courts and civic masonry',at,base+3.8,.26,.42,palette.brass);
      for (const offset of [-1,1]) {
        const aisle:Point=[x+offset*1.92,z];
        block('Civic walls',aisle,base+.35,.65,1.35,2.78,palette.pale);
        piece('Tiled roofs','gable',aisle,base+1.7,.82,.61,2.98,palette.slate);
      }
      for (let n=0; n<8; n++) {
        const a=n*Math.PI/4;
        const window:Point=[x+Math.cos(a)*1.5,z+Math.sin(a)*1.5];
        block('Doors and shutters',window,base+1.38,.14,.46,.34,palette.shadow,-a);
      }
    } else if (kind==='keep') {
      block('Civic walls',at,base,5.7,1.05,4.75,palette.mortar);
      block('Civic walls',at,base+1.05,4.17,1.36,3.22,palette.pale);
      piece('Tiled roofs','gable',at,base+2.41,3.43,1.08,4.42,roofColor,Math.PI/2);
      for (const dx of [-2.58,2.58]) for (const dz of [-2.15,2.15]) {
        const corner:Point=[x+dx,z+dz];
        const top=2.75+(dz>0?.46:0);
        cylinder('Courts and civic masonry',corner,base,1.62,top,palette.mortar);
        cylinder('Courts and civic masonry',corner,base+top-.13,1.86,.29,palette.pale);
        for (let i=0; i<6; i++) {
          const a=i*Math.PI/3;
          block('Civic walls',[corner[0]+Math.cos(a)*.72,corner[1]+Math.sin(a)*.72],base+top+.16,
            .28,.34,.34,palette.pale,-a);
        }
      }
    } else {
      // Open arena with a smaller footprint for its floor than for the outer tier.
      cylinder('Courts and civic masonry',at,base,5.25,.13,'#b89572',3.62);
      for (let i=0; i<24; i++) {
        const a = i*Math.PI/12;
        const yaw = -Math.atan2(Math.cos(a)*2.54,-Math.sin(a)*3.34);
        const stone:Point=[x+Math.cos(a)*3.34,z+Math.sin(a)*2.54];
        const step:Point=[x+Math.cos(a)*2.88,z+Math.sin(a)*2.08];
        const entry=i===0 || i===12;
        block('Civic walls',step,base,.84,entry?.18:.52,.64,i%2 ? palette.pale : palette.coping,yaw);
        if (entry) continue;
        block('Civic walls',stone,base,.92,.97,.61,palette.mortar,yaw);
        block('Civic walls',stone,base+.97,.94,.17,.71,palette.coping,yaw);
      }
    }
  }

  let seed = 6359;
  const random = () => {
    seed = (Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  };
  const terracotta = new THREE.Color('#ae6848').lerp(new THREE.Color(roofColor),.55);
  const slate = new THREE.Color('#596878');
  const plaster = ['#c4a987','#d4bda1','#ba9978','#dbbf91','#ab9482'];
  const lots:{at:Point; radius:number}[] = [];
  const vegetation:{at:Point; radius:number}[] = [];
  const inside = (at:Point, radius:number) => signedDistance(plan.wall,...at)>radius+.83
    && nearest(shoreline,at).distance>radius
    && nearest(roadSpans,at).distance>radius+.81
    && landmarks.every(site=>Math.hypot(site.at[0]-at[0],site.at[1]-at[1])>radius+site.radius+.42)
    && lots.every(lot=>Math.hypot(lot.at[0]-at[0],lot.at[1]-at[1])>radius+lot.radius)
    && vegetation.every(tree=>Math.hypot(tree.at[0]-at[0],tree.at[1]-at[1])>radius+tree.radius);
  function house(at:Point, yaw:number, tone:number) {
    const width=1.14+random()*.84, depth=1.04+random()*.84;
    const radius=Math.hypot(width,depth)*.49;
    if (!inside(at,radius)) return;
    const [x,z]=at, cos=Math.cos(yaw), sin=Math.sin(yaw);
    const local = (a:number,b:number):Point => [x+a*cos+b*sin,z-a*sin+b*cos];
    const corners = [-1,1].flatMap(a=>[-1,1].map(b=>height(...local(a*width/2,b*depth/2))));
    const bottom=Math.min(...corners)-.12, ground=Math.max(...corners);
    if (ground-bottom>1.8) return;
    const eave=ground+.89+random()*.83;
    const wallColor=plaster[Math.floor(random()*plaster.length)];
    const pitch=.53+random()*.49;
    const roof=(random()<tone ? slate : terracotta).clone().offsetHSL((random()-.5)*.025,0,(random()-.5)*.13);
    lots.push({at,radius});
    block('House plaster',at,bottom,width,eave-bottom,depth,wallColor,yaw);
    block('House plaster',at,bottom,width+.06,.21,depth+.06,palette.mortar,yaw);
    block('Eaves and timber',at,eave-.09,width+.14,.12,depth+.16,palette.shadow,yaw);
    piece('Tiled roofs','gable',at,eave,width+.16,pitch,depth+.18,roof,yaw);
    for (const side of [-1,1]) {
      block('Doors and shutters',local(width*.22,side*(depth*.5+.015)),eave-.49,.20,.28,.07,palette.shadow,yaw);
      block('Doors and shutters',local(-width*.21,side*(depth*.5+.016)),eave-.49,.18,.25,.07,'#73593f',yaw);
    }
    block('Doors and shutters',local(0,depth*.5+.02),ground+.04,.22,.44,.07,palette.shadow,yaw);
    if (random()<.34) block('Eaves and timber',local(width*.2,-depth*.31),eave+.1,.2,pitch*.87,.22,palette.mortar,yaw);
  }
  // Frontage houses follow the printed streets. Smaller rear lots give the blocks a second grain.
  if (wall.length) {
    for (const path of roads) {
      for (let s=1.15; s<path.length; s+=1.98) {
        const part=path.spans.find(({start,length})=>s>=start && s<start+length)!;
        const [x,z]=onSpan(part,s-part.start);
        for (const side of [-1,1]) {
          const setback=side*(2.01+random()*.56);
          house([x-part.dz*setback,z+part.dx*setback],
            -Math.atan2(part.dz,part.dx)+(random()-.5)*.13,(Math.sin(x*.18)+1)*.32+.12);
        }
      }
    }
    const xs=plan.wall.map(([x])=>x), zs=plan.wall.map(([,z])=>z);
    const minX=Math.min(...xs), maxX=Math.max(...xs), minZ=Math.min(...zs), maxZ=Math.max(...zs);
    for (let z=minZ+1.3; z<maxZ; z+=2.31) {
      for (let x=minX+1.3; x<maxX; x+=2.33) {
        const at:Point=[x+(random()-.5)*1.45,z+(random()-.5)*1.52];
        const {distance,span}=nearest(roadSpans,at);
        // Pockets of wider space punctuate the roofs between the principal roads.
        const garden=Math.sin(x*.38+z*.24)*Math.cos(z*.32-x*.08)>.62;
        if (garden && distance>3.3 && inside(at,.67)) {
          vegetation.push({at,radius:.59+random()*.34});
          continue;
        }
        if (random()<.17) continue;
        const yaw=span ? -Math.atan2(span.dz,span.dx) : 0;
        house(at,yaw+(random()-.5)*.51,(Math.sin(x*.17+z*.13)+1)*.33+.11);
      }
    }
  }
  for (const {at,radius} of vegetation) {
    const y=height(...at);
    block('Eaves and timber',at,y-.02,.12,.83,.12,palette.shadow);
    piece('Court greenery','leaf',at,y+.81,radius*1.52,radius*1.96,radius*1.59,palette.grass);
  }

  const material = new THREE.MeshStandardMaterial({roughness:.92});
  for (const [label,{shape,parts}] of batches) paintBatch(town,label,shape,material,parts);
  return town;
}
