import * as THREE from 'three';
import { buildVegetation, plantSample, scatterVegetation, type PlantInstance } from '../renderer/vegetation.ts';
import type { Point } from '../series/atlas-types.ts';
import { paperNoise } from './chart-art.ts';

type Sample = (x: number, z: number) => number;
type Point3 = readonly [number, number, number];
type Ring = readonly [height: number, width: number, depth: number];
type Stage = 'wood' | 'glade' | 'loft';
type Ink = readonly [shadow: string, light: string];
type Pine = { at: Point; tall: number; lean: Point; radius: number; reach: number };

const tau = Math.PI * 2;
const bark: Ink = ['#3c302b', '#927155'];
const sapwood: Ink = ['#77624e', '#e2bc88'];
const woven: Ink = ['#715644', '#c89c70'];
const thatch: Ink = ['#394e43', '#91a475'];
const needle: Ink = ['#203e39', '#698756'];
const moss: Ink = ['#5d713f', '#bec879'];
const amber: Ink = ['#ae7d52', '#edd8a9'];
const recess: Ink = ['#211e1b', '#413328'];
const color = (ink: Ink, shade: number) => new THREE.Color(ink[0]).lerp(new THREE.Color(ink[1]), shade);
const pick = (seed: number, index: number, channel: number) => plantSample(seed, index, 81, channel);
const v = (p: Point3) => new THREE.Vector3(...p);

class Sculpture {
  private positions: number[] = [];
  private tints: number[] = [];
  private faces: number[] = [];

  vertex(p: Point3, ink: Ink, shade: number) {
    const tint = color(ink, shade);
    const i = this.positions.length / 3;
    this.positions.push(...p);
    this.tints.push(tint.r, tint.g, tint.b);
    return i;
  }

  face(a: number, b: number, c: number) {
    this.faces.push(a, b, c);
  }

  // Curved stems retain a local frame along their length, including at bends.
  branch(points: readonly Point3[], radii: readonly number[], ink = bark, sides = 7, seed = 0) {
    const axis = new THREE.Vector3(1, 0, 0);
    const brush = points.map((p, i) => {
      const tangent = v(points[Math.min(i + 1, points.length - 1)]).sub(v(points[Math.max(0, i - 1)])).normalize();
      if (Math.abs(axis.dot(tangent)) > .96) {
        if (Math.abs(tangent.x) < .8) axis.set(1, 0, 0);
        else axis.set(0, 0, 1);
      }
      axis.addScaledVector(tangent, -axis.dot(tangent)).normalize();
      const cross = tangent.clone().cross(axis);
      return Array.from({ length: sides }, (_, j) => {
        const angle = j * tau / sides;
        const texture = pick(seed, j, 0);
        const radius = radii[i] * (.84 + .26 * texture);
        const pos = v(p).addScaledVector(axis, radius * Math.cos(angle)).addScaledVector(cross, radius * Math.sin(angle));
        return this.vertex(pos.toArray(), ink, .22 + .44 * texture + .18 * Math.cos(angle + .8));
      });
    });
    for (let i = 1; i < brush.length; i++) for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      this.face(brush[i - 1][j], brush[i - 1][k], brush[i][j]);
      this.face(brush[i - 1][k], brush[i][k], brush[i][j]);
    }
    const last = brush[brush.length - 1];
    for (let j = 1; j < sides - 1; j++) this.face(last[0], last[j], last[j + 1]);
  }

  // An incomplete ring leaves a real opening between the last two ribs.
  shell(at: Point3, profile: readonly Ring[], sides: number, yaw: number, ink: Ink, seed: number, roughness = .05, panels = sides) {
    const rings = profile.map(([h, width, depth], i) => Array.from({ length: sides }, (_, j) => {
      const angle = yaw + j * tau / sides;
      const plait = pick(seed, j, 1);
      const shape = 1 + roughness * (2 * plait - 1);
      return this.vertex([at[0] + width * shape * Math.cos(angle), at[1] + h, at[2] + depth * shape * Math.sin(angle)],
        ink, .20 + .28 * plait + .32 * i / (profile.length - 1) + .10 * pick(seed + i, j, 2));
    }));
    for (let i = 1; i < rings.length; i++) for (let j = 0; j < panels; j++) {
      const k = (j + 1) % sides;
      this.face(rings[i - 1][j], rings[i][j], rings[i - 1][k]);
      this.face(rings[i - 1][k], rings[i][j], rings[i][k]);
    }
    return rings;
  }

  strip(a: readonly Point3[], b: readonly Point3[], ink: Ink, shade: number) {
    const left = a.map(p=>this.vertex(p,ink,shade));
    const right = b.map(p=>this.vertex(p,ink,shade+.07));
    for (let i=1;i<a.length;i++) {
      this.face(left[i-1],left[i],right[i-1]);
      this.face(right[i-1],left[i],right[i]);
    }
  }

  floor(outline: readonly Point3[], center: Point3) {
    const middle = this.vertex(center,sapwood,.58);
    const edge = outline.map(p=>this.vertex(p,sapwood,.44));
    for (let i=0;i<outline.length;i++) this.face(middle,edge[(i+1)%outline.length],edge[i]);
  }

  leaf(a: Point3, b: Point3, width: number, ink: Ink, shade: number) {
    const dx = b[0] - a[0], dz = b[2] - a[2], reach = Math.max(.01, Math.hypot(dx, dz));
    const mid: Point3 = [(a[0] + b[0]) * .5, (a[1] + b[1]) * .5, (a[2] + b[2]) * .5];
    const fold = this.vertex([mid[0], mid[1] + width * .35, mid[2]], ink, shade + .14);
    const root = this.vertex(a, ink, shade * .7), tip = this.vertex(b, ink, shade + .1);
    const left = this.vertex([mid[0] - dz * width / reach, mid[1], mid[2] + dx * width / reach], ink, shade);
    const right = this.vertex([mid[0] + dz * width / reach, mid[1], mid[2] - dx * width / reach], ink, shade * .78);
    this.face(root, left, fold);
    this.face(left, tip, fold);
    this.face(tip, right, fold);
    this.face(right, root, fold);
  }

  attach(group: THREE.Group, material: THREE.Material, name: string) {
    if (!this.faces.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.tints, 3));
    geometry.setIndex(this.faces);
    geometry.computeVertexNormals();
    const surface = new THREE.Mesh(geometry, material);
    surface.name = name;
    surface.castShadow = surface.receiveShadow = true;
    group.add(surface);
  }
}

function groundPaint(group: THREE.Group, height: Sample, dry: Sample) {
  const positions: number[] = [], tints: number[] = [];

  function triangle([a, b, c]: readonly Point[], colors: readonly THREE.Color[], alpha: readonly number[], lift: number) {
    if ([a,b,c].some(p => dry(...p) < .06)) return;
    for (const [i, [x, z]] of [a,b,c].entries()) {
      const ink = colors[i];
      positions.push(x, height(x, z) + lift, z);
      tints.push(ink.r, ink.g, ink.b, alpha[i]);
    }
  }

  function wash(at: Point, rx: number, rz: number, ink: Ink, opacity: number, seed: number, lift = .10) {
    const sides = rx < 4 ? 9 : 16, rings = rx < 4 ? 2 : 4;
    const paint = color(ink, .13), light = color(ink, .78);
    const ripple = Array.from({ length: sides }, (_, i) => .82 + .25 * pick(seed, i, 3));
    const ring = (r: number, i: number): Point =>
      [at[0] + rx * r * ripple[i] * Math.cos(i * tau / sides), at[1] + rz * r * ripple[i] * Math.sin(i * tau / sides)];
    const pigment = ([x, z]: Point) => paint.clone().lerp(light, .58 + paperNoise(x * .27, z * .27) * .8);
    for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides;
      const a = ring(j / rings, i), b = ring((j + 1) / rings, i), c = ring((j + 1) / rings, k), d = ring(j / rings, k);
      const near = opacity * (1 - j / rings) ** .8, far = opacity * (1 - (j + 1) / rings) ** .8;
      triangle([a,c,b], [pigment(a),pigment(c),pigment(b)], [near,far,far], lift);
      if (j) triangle([a,d,c], [pigment(a),pigment(d),pigment(c)], [near,near,far], lift);
    }
  }

  function trail(points: readonly Point[], halfWidth: number) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x,z]) => new THREE.Vector3(x, 0, z)));
    const length = curve.getLength(), steps = Math.ceil(length / .6);
    const edges = [-1, -.56, .03, .57, 1], density = [0, .43, .65, .46, 0];
    const tints = edges.map(t => color(['#776349', '#cbb47a'], .64 - Math.abs(t) * .45));
    let previous: Point[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, point = curve.getPointAt(t), tangent = curve.getTangentAt(t);
      const width = halfWidth * (1 + .47 * paperNoise(point.x * .31, point.z * .31));
      const current = edges.map((d): Point => [point.x + tangent.z * d * width, point.z - tangent.x * d * width]);
      if (i) for (let j = 1; j < edges.length; j++) {
        const fade = THREE.MathUtils.smoothstep(i - 1, 0, 6), nextFade = THREE.MathUtils.smoothstep(i, 0, 6);
        triangle([previous[j-1],current[j-1],previous[j]], [tints[j-1],tints[j-1],tints[j]],
          [density[j-1]*fade,density[j-1]*nextFade,density[j]*fade], .126);
        triangle([previous[j],current[j-1],current[j]], [tints[j],tints[j-1],tints[j]],
          [density[j]*fade,density[j-1]*nextFade,density[j]*nextFade], .126);
      }
      previous = current;
    }
  }

  function finish() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(tints, 4));
    const material = new THREE.MeshBasicMaterial({
      side: THREE.DoubleSide, vertexColors: true, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const soil = new THREE.Mesh(geometry, material);
    soil.name = 'Forest floor and paths';
    group.add(soil);
  }
  return { wash, trail, finish };
}

function stem(tree: Pine, base: number, t: number): Point3 {
  const bow = Math.sin(t*tau)*tree.radius*.46;
  return [tree.at[0]+tree.lean[0]*t**1.3+bow,base+tree.tall*t,tree.at[1]+tree.lean[1]*t**1.3-.47*bow];
}

function oldPine(wood: Sculpture, leaves: Sculpture, tree: Pine, base: number, seed: number, height: Sample, dry: Sample, housed: boolean) {
  const { at:[x,z], radius, reach:crown } = tree;
  const shaft = (t: number) => stem(tree,base,t);
  wood.branch([[x,base-.36,z],...[.055,.14,.26,.43,.57,.68,.79,.89,1.02].map(shaft)],
    [1.92,1.34,1.08,.97,.8,.69,.59,.47,.31,.028].map(r=>radius*r),bark,16,seed);
  // When the trunk forms a house, its buttresses replace the exposed roots.
  if (!housed) for (let i = 0; i < 8; i++) {
    const angle = i*tau/8+.22*pick(seed,i,3), span = radius*(2.8+1.9*pick(seed,i,2));
    const roots = [.17,.46,.75,1].map((t,j): Point3=>{
      const a=angle+.19*Math.sin(Math.PI*t);
      const tx=x+Math.cos(a)*span*t, tz=z+Math.sin(a)*span*t;
      return [tx,height(tx,tz)+radius*[1.76,.56,.15,-.14][j],tz];
    });
    if(roots.every(([x,,z])=>dry(x,z)>.1)) wood.branch(roots,[radius*.68,radius*.43,radius*.22,.045],bark,7,seed+i);
  }
  for (let tier = 0; tier < 5; tier++) {
    const t = .735 + tier * .057, [a,y,b] = shaft(t), span = crown * (1 - tier * .17);
    for (let i = 0; i < 7; i++) {
      const angle = i * tau / 7 + tier * .39 + pick(seed + tier, i, 0) * .34;
      const reach = span * (.73 + pick(seed + tier, i, 1) * .35);
      const dx = Math.cos(angle) * reach, dz = Math.sin(angle) * reach;
      wood.branch([[a,y-.24,b],[a+dx*.55,y+.09,b+dz*.55],[a+dx,y+.49,b+dz]], [.15*(1-tier*.13),.073,.013], bark, 5, seed+i);
      leaves.leaf([a+dx*.13,y-.16,b+dz*.13],[a+dx*1.08,y+.38,b+dz*1.08],reach*.26,needle,.37+tier*.054);
      leaves.leaf([a+dx*.31,y+.35,b+dz*.31],[a+dx*.89,y+.78,b+dz*.89],reach*.22,needle,.45+tier*.066);
      for (let j = 0; j < 4; j++) {
        const step = .29 + j * .18, skew = (j % 2 ? 1 : -1) * (.53 - step * .29);
        const start: Point3 = [a+dx*step,y+.36+step*.18,b+dz*step];
        const end: Point3 = [start[0]+dx*.27-dz*skew,start[1]+.39+pick(seed+i,j,5)*.6,start[2]+dz*.27+dx*skew];
        const shade = .20 + tier * .07 + pick(seed + i, j, 2) * .37;
        leaves.leaf(start,end,reach*(.165 - tier * .013),needle,shade);
        leaves.leaf([start[0],start[1]-.38,start[2]],[end[0]+.15,end[1]-.54,end[2]],reach*.127,needle,shade*.71);
      }
    }
  }
}

const move = ([x,y,z]: Point3, dx: number, dy: number, dz: number): Point3 => [x+dx,y+dy,z+dz];
const blend = (a: Point3,b: Point3,t: number): Point3 => [
  a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,
];

// The tread, its two stringers and both rails use the same cross-sections.
// Keeping the section explicit also lets the stair wrap a leaning trunk.
type Section = (offset: number, lift: number) => Point3;

function walk(mesh: Sculpture, sections: Section[], width: number, stairs: boolean, outerOnly = false) {
  const ends = [-width,width];
  for (let i=1;i<sections.length;i++) {
    const a = sections[i-1], b = sections[i];
    const rise = stairs ? b(0,0)[1]-a(0,0)[1] : 0;
    const tread = (s: Section,h: number) => ends.map(d => s(d,h));
    const bottom = tread(a,-.18), top = tread(b,-.18);
    const start = tread(a,rise), finish = tread(b,0);
    if (stairs) mesh.strip(tread(a,0),start,woven,.36);
    mesh.strip(start,finish,sapwood,.56+.09*pick(14,i,0));
    mesh.strip(top,bottom,bark,.25);
    for (const j of [0,1]) {
      mesh.strip([bottom[j],top[j]],[start[j],finish[j]],woven,.52);
    }
  }
  for (const d of outerOnly ? [width] : ends) {
    const rail = sections.map(s=>s(d,.72));
    const edge = sections.map(s=>s(d,-.13));
    mesh.branch(edge,edge.map(()=>.092),bark,5,187);
    mesh.branch(rail,rail.map(()=>.049),sapwood,5,185);
    for (let j=0;j<sections.length;j+=3) {
      const a=sections[j], b=sections[Math.min(j+3,sections.length-1)];
      mesh.branch([a(d,-.1),a(d*1.12,.32),rail[j]],[.068,.044,.038],woven,4,181);
      if (a===b || outerOnly) continue;
      const curl = [a(d,.12),blend(a(d,.46),b(d,.46),.23),blend(a(d,.64),b(d,.64),.64),b(d,.32),b(d,.02)];
      mesh.branch(curl,[.046,.039,.034,.037,.049],sapwood,4,183);
    }
  }
}

function crossing(mesh: Sculpture, a: Point3, b: Point3, bend: number, arch = 0) {
  const steps = arch ? 18 : Math.max(6,Math.ceil((b[1]-a[1])/.54)*3);
  const line = (t: number): Point3 => {
    const point=blend(a,b,t);
    // Turn into the first south landing squarely to keep its rail clear.
    if (bend===0) return [a[0]+(b[0]-a[0])*Math.sin(t*Math.PI/2),point[1],a[2]+(b[2]-a[2])*t*t];
    return move(point,0,arch*Math.sin(Math.PI*t),bend*Math.sin(Math.PI*t)**2);
  };
  const sections = Array.from({length:steps+1},(_,i): Section => {
    const t=i/steps, point=line(t), tangent=v(line(t+.001)).sub(v(line(t-.001)));
    tangent.y=0;
    tangent.normalize();
    return (d,h)=>move(point,-tangent.z*d,h,tangent.x*d);
  });
  walk(mesh,sections,.54,!arch);
}

function fork(mesh: Sculpture, tree: Pine, height: Sample, end: Point3) {
  const grade=height(...tree.at), rise=end[1]-grade;
  const start=stem(tree,grade,Math.max(.015,(rise-3.2)/tree.tall));
  const length=Math.hypot(end[0]-start[0],end[2]-start[2]);
  const bow=Math.min(1.2,rise*.33);
  const limb=Array.from({length:8},(_,i): Point3=>{
    const t=i/7;
    return move(blend(start,end,t),0,bow*Math.sin(Math.PI*t)*(1-t*1.1),0);
  });
  mesh.branch(limb,[.52,.46,.39,.32,.27,.22,.19,.16],bark,8,162);
  if (length<1.1) return;
  const side=v(end).sub(v(start));
  for(const sign of [-1,1]) {
    const tip=move(end,sign*side.z/length*1.12,0,-sign*side.x/length*1.12);
    mesh.branch([limb[2],move(blend(limb[2],tip,.36),0,-.22,0),move(blend(limb[2],tip,.73),0,-.14,0),tip],
      [.25,.19,.135,.095],woven,6,169);
  }
}

// Facets are open between the roots. A recessed window sits behind each
// arch except at the two entrances, where the floor carries through.
function hexDwelling(mesh: Sculpture, foliage: Sculpture, at: Point3) {
  const corner = (i: number, radius: number, y: number) =>
    move(at,radius*Math.cos(i*tau/6),y,.88*radius*Math.sin(i*tau/6));
  for(const upper of [false,true]) {
    const radius=upper?2.78:3.92, bottom=upper?3.32:.18, tall=upper?2.36:2.84;
    const eave=radius+.63, top=bottom+tall;
    const ring=(r:number,h:number)=>Array.from({length:6},(_,j)=>corner(j,r,h));
    mesh.floor(ring(eave,top+.30),move(at,0,top+.30,0));
    mesh.shell(at,[[top,radius,.88*radius],[top+.21,eave,.88*eave]],6,0,bark,18,0);
    if(!upper) {
      mesh.floor(ring(radius,bottom),move(at,0,bottom,0));
      mesh.shell(at,[[-.84,radius,.88*radius],[bottom,radius,.88*radius]],6,0,bark,17,0);
    }
    for(let j=0;j<6;j++){
      const door=j===(upper?0:1);
      const bay=(t:number,y:number,r=radius)=>blend(corner(j,r,bottom+y),corner(j+1,r,bottom+y),t);
      const opening=door ? .245 : .37;
      const curve=(i:number)=>{
        const a=Math.PI*i/10;
        return bay(.5-opening*Math.cos(a),tall*(.53+.43*Math.sin(a)));
      };
      const arch=Array.from({length:11},(_,i)=>curve(i));
      const sill=door?0:.14*tall;
      const left=bay(.5-opening,sill), right=bay(.5+opening,sill);
      mesh.strip(arch,arch.map(([x,,z]): Point3=>[x,at[1]+top,z]),woven,.46);
      for(const sign of [-1,1]){
        const jamb=(t:number)=>[bay(.5+t*sign,0),bay(.5+t*sign,tall)];
        mesh.strip(jamb(.5),jamb(opening),woven,.47);
      }
      if (!door) {
        mesh.strip([bay(.5-opening,0),bay(.5+opening,0)],[left,right],bark,.56);
        const pane = [left,...arch,right].map(p=>blend(p,[at[0],p[1],at[2]],.055));
        mesh.strip([left,...arch,right],pane,bark,.1);
        const mid=mesh.vertex(bay(.5,tall*.46,radius*.945),amber,.55);
        const glass=pane.map((p,i)=>mesh.vertex(p,recess,i<2||i>10 ? .3 : .85));
        for(let i=0;i<glass.length;i++) mesh.face(mid,glass[i],glass[(i+1)%glass.length]);
        mesh.branch([bay(.5,sill),bay(.5,tall*.5),arch[5]],[.079,.052,.04],sapwood,5,j);
        for(const sign of [-1,1]) {
          const veins=[[0,.26],[.16,.47],[.245,.52],[.28,.69],[.19,.78],[.10,.71],[0,.56]];
          mesh.branch(veins.map(([d,h])=>bay(.5+d*sign,tall*h)),[.053,.049,.046,.042,.038,.032,.031],sapwood,4,j);
        }
      }
      mesh.branch([left,...arch,right],[.17,.126,.115,.105,.095,.09,.083,.09,.095,.105,.115,.126,.17],bark,6,j);
      const foot=upper?bottom-.05:-.36;
      const root=[corner(j,radius+(upper ? .86 : 1.25),foot),corner(j,radius+.36,bottom+.3),
        corner(j,radius+.08,bottom+tall*.38),corner(j,radius+.04,bottom+tall*.75),corner(j,eave-.20,top)];
      mesh.branch(root,[.23,.39,.33,.27,.31],bark,8,24+j);
      const edge=(t:number)=>bay(t,tall+.23,eave);
      const frond=Array.from({length:13},(_,i)=>edge(i/12));
      mesh.branch(frond,frond.map(()=>.19),thatch,7,45+j);
      for (let s=0;s<20;s++) {
        const t=pick(j,s,2), len=.18+.33*pick(j,s,3);
        foliage.leaf(edge(t),bay(t+.045,tall+.18-len,eave+.28),.14,moss,.46+pick(j,s,1)*.39);
      }
      if(upper) {
        const swell=[corner(j,2.63,top+.2),corner(j,1.62,top+.64),corner(j,1.14,top+1.46),corner(j,.85,top+2.82)];
        mesh.branch(swell,[.32,.46,.33,.12],bark,7,36+j);
      }
    }
  }
  mesh.shell(at,[[5.95,2.82,2.56],[6.23,1.98,1.72],[6.97,1.31,1.17],[8.31,.88,.76]],12,0,bark,54);
}

// The five galleries alternate across their supporting pines. Each half
// flight changes side, leaving the previous arrival clear on the landing.
function gallery(mesh: Sculpture, at: Point3, gates: number[]) {
  const rim = [[2.1,.58],[2.1,1.92],[.67,2.24],[-.67,2.24],[-2.1,1.92],[-2.1,.58],
    [-2.26,0],[-2.1,-.58],[-2.1,-1.92],[-.67,-2.24],[.67,-2.24],[2.1,-1.92],[2.1,-.58],[2.26,0]];
  const ring=(r:number,h:number)=>rim.map(([x,z])=>move(at,x*r,h,z*r));
  const base=ring(.65,-.38), mid=ring(1.04,-.12), floor=ring(1,0);
  const loop=(points:Point3[])=>[...points,points[0]];
  mesh.floor(floor,at);
  mesh.strip(loop(base),loop(mid),bark,.48);
  mesh.strip(loop(mid),loop(floor),thatch,.68);
  mesh.floor(base,move(at,0,-.55,0));
  for(const [i,a] of floor.entries()){
    const b=floor[(i+1)%floor.length];
    mesh.branch([mid[i],move(a,0,.53,0)],[.088,.043],bark,5,i);
    if(gates.includes(i))continue;
    const lip=[move(a,0,.53,0),move(blend(a,b,.5),0,.46,0),move(b,0,.53,0)];
    mesh.branch(lip,[.054,.046,.054],sapwood,4,i+1);
    mesh.branch([a,move(blend(a,b,.5),0,.45,0),b],[.051,.042,.051],woven,4,i+2);
  }
}

// A hollow lantern with open bays and upswept leaf ribs. The outer radii
// change independently of the headroom so the low rooms remain usable.
function lantern(mesh: Sculpture, at: Point3, width: number, height: number, seed: number) {
  const sides=24;
  const point=(j:number,r:number,h:number): Point3=>{
    const a=tau*(j+2)/sides;
    return move(at,r*width*Math.cos(a),h,r*width*.84*Math.sin(a));
  };
  const crown = [[1.26,1.73,.48],[1.31,1.88,.33],[.92,2.03,.16],[.5,2.26,.06],[.17,height-.42,0],[.02,height,0]];
  const petals=Array.from({length:sides+1},(_,j)=>{
    const pulse=(.5+.5*Math.cos(tau*j/4))**1.4;
    return crown.map(([r,h,lift])=>point(j,r*(1+.12*pulse),h+lift*pulse));
  });
  for(let j=0;j<sides;j++) {
    mesh.strip(petals[j],petals[j+1],thatch,.27+.32*pick(seed,j,3));
    if(j%4)continue;
    const post=[point(j,1.1,0),point(j,.94,.46),point(j,.92,1.18),point(j,1.02,1.66),petals[j][0]];
    mesh.branch(post,[.18,.13,.088,.14,.079],bark,6,seed+j);
    mesh.branch(petals[j],[.054,.074,.072,.058,.042,.017],sapwood,5,seed+j);
    const arch=[post[1],point(j,1,1.13),point(j+1,1,1.59),point(j+2,1,1.78),
      point(j+3,1,1.59),point(j+4,1,1.13),point(j+4,.94,.46)];
    mesh.branch(arch,[.085,.073,.068,.08,.064,.075,.08],sapwood,5,seed+j);
    if(j===4)continue;
    const reveal = arch.map(p=>blend(p,[at[0],p[1],at[2]],.084));
    mesh.strip(reveal,reveal.map(([x,,z]): Point3=>[x,at[1],z]),j===0||j===8?amber:recess,.19);
    mesh.branch([point(j+2,.9,0),point(j+2,.93,.94),arch[3]],[.054,.048,.035],woven,4,seed+j);
  }
}

function branchHouse(mesh: Sculpture, anchors: readonly Pine[], at: Point3, height: Sample, landing?: Point3) {
  const levels = [
    move(at,3.69,1.35,-.16), move(at,-4.31,3.45,-.16), move(at,3.37,5.55,-.64),
    move(at,-3.93,7.65,.24), move(at,2.64,9.75,-1.08),
  ];
  const gates=[[2,4],landing?[0,4,11]:[0,11],[7,4],[0,11],[7]];
  for (const [i,level] of levels.entries()) {
    gallery(mesh,level,gates[i]);
    fork(mesh,anchors[i%2?0:2],height,move(level,0,-.24,0));
    fork(mesh,anchors[1],height,move(level,.32,-.22,i===3 ? -1.32 : -1.03));
    lantern(mesh,level,[1.26,1.18,1.09,1.12,1.27][i],[2.84,3.42,2.78,3.14,3.43][i],90+i);
    if(!i)continue;
    const direction=i%2?1:-1;
    crossing(mesh,move(levels[i-1],-2.04*direction,0,1.25*direction),
      move(level,2.04*direction,0,1.25*direction),.55*direction);
  }
  const approach=move(at,.36,0,3.37);
  crossing(mesh,[approach[0],height(approach[0],approach[2])+.02,approach[2]],move(levels[0],0,0,2.12),0);
  if(landing)crossing(mesh,landing,move(levels[1],-2.04,0,1.25),.17,.75);
}

// The crown rooms have a bowed outline. Eight stems follow the wall
// into the roof and meet above a ring of recessed, almond-shaped lights.
function crownRoom(mesh: Sculpture, at: Point3, width: number, tall: number) {
  const profile: Ring[] = [[0,.72,.72],[.11,.96,.92],[.34,1,.98],[.59,.92,.89],[.72,.8,.77]];
  const cap: Ring[] = [[.59,1.06,1.03],[.64,1.14,1.08],[.73,.88,.83],[.86,.47,.41],[1,.03,.03]];
  const scale = (rings: Ring[]) => rings.map(([h,x,z]): Ring => [h*tall,x*width,z*width]);
  mesh.shell(at,scale(profile),24,7*tau/24,woven,280,.016,22);
  mesh.shell(at,scale(cap),24,0,thatch,281,.018);
  function radial(angle:number, radius:number, height:number): Point3 {
    return move(at,Math.cos(angle)*width*radius,height*tall,Math.sin(angle)*width*radius*.98);
  }
  for(let i=0;i<8;i++){
    const angle=(i+.5)*tau/8;
    const rib=[...profile.slice(0,-1),...cap].map(([y,r])=>radial(angle,r+.025,y));
    mesh.branch(rib,[.16,.105,.085,.117,.12,.096,.082,.061,.037],bark,6,282+i);
    const opening=angle+tau/16;
    if (i===1) {
      const portal = [-1,1].map(sign=>profile.slice(0,4).map(([y,r])=>radial(opening+sign*tau/24,r,y)));
      mesh.branch([...portal[0],radial(opening,.92,.62),...portal[1].reverse()],
        [.09,.08,.07,.07,.09,.07,.07,.08,.09],sapwood,5,284);
      continue;
    }
    const almond=Array.from({length:13},(_,j)=>{
      const a=tau*j/12, y=.34+.215*Math.cos(a);
      return radial(opening+.235*Math.sin(a),1.046-.32*Math.abs(.34-y),y);
    });
    mesh.branch(almond,almond.map(()=>.054),sapwood,5,283+i);
    const center=mesh.vertex(radial(opening,1.06,.34),amber,.83);
    const edge=almond.map(p=>mesh.vertex(p,recess,.58));
    for(let j=1;j<edge.length;j++) mesh.face(center,edge[j-1],edge[j]);
    mesh.branch([almond[0],radial(opening,1.07,.34),almond[6]],[.048,.038,.049],woven,4,i);
  }
}

// The curved stair grows from the trunk itself. The top tread arrives at
// the south edge of one room, then a short rising span leads to the other.
function eyrie(mesh: Sculpture, tree: Pine, height: Sample) {
  const grade=height(...tree.at);
  const rise=11.82, start=height(tree.at[0],tree.at[1]+4.16)-grade+.03;
  const sections = Array.from({length:64},(_,i): Section=>{
    const t=i/63, angle=Math.PI+(t-1)*tau*2.25;
    const y=start+(rise-start)*t;
    const center=stem(tree,grade,Math.max(0,y)/tree.tall);
    const radius=2.32-.56*t+1.84*(1-THREE.MathUtils.smoothstep(t,0,.19));
    return (d,h)=>move(center,(radius+d)*Math.cos(angle),h+Math.min(0,y),(radius+d)*Math.sin(angle));
  });
  walk(mesh,sections,.61,true,true);
  for (let i=0;i<sections.length;i+=3) {
    const r=sections[i], root=stem(tree,grade,Math.max(0,(rise*i/63-1.23)/tree.tall));
    mesh.branch([root,r(-.68,-.42),r(.44,-.12)],[.29,.19,.09],bark,6,250+i);
  }
  const west=move(sections[63](0,0),0,0,-2.18), east=move(west,6.24,1.45,.25);
  gallery(mesh,west,[2,11]);
  gallery(mesh,east,[7]);
  for (const room of [west,east]) fork(mesh,tree,height,move(room,0,-.24,0));
  crownRoom(mesh,west,1.53,3.72);
  crownRoom(mesh,east,1.29,3.34);
  crossing(mesh,move(west,2.04,0,-1.25),move(east,-2.04,0,-1.25),-.23);
}

function bower(wood: Sculpture, foliage: Sculpture, at: Point, height: Sample) {
  const arches: Point3[][] = [];
  for (let i = 0; i < 5; i++) {
    const run = (i-2)*.73;
    const bow = Array.from({length:11}, (_,j): Point3 => {
      const t = j*Math.PI/10, span = Math.cos(t)*(1.32+.14*(i%2))+Math.sin(t*.83)*.31;
      const x = at[0]+.91*span+.41*run, z = at[1]-.41*span+.91*run;
      return [x,height(x,z)-.13+Math.sin(t)*2.67,z];
    });
    wood.branch(bow,bow.map((_,j) => .083+Math.abs(j-5)*.018),sapwood,6,300+i);
    arches.push(bow);
  }
  for (let i = 1; i < arches.length; i++) for (let j = 1; j < arches[i].length-1; j++) {
    const a = arches[i-1][j], b = arches[i][j % 2 ? j+1 : j-1];
    const joint: Point3 = [(a[0]+b[0])*.5,(a[1]+b[1])*.5+.09,(a[2]+b[2])*.5];
    wood.branch([a,joint,b],[.054,.063,.048],woven,5,310+i+j);
    if (j < 2 || j > 8) continue;
    for (let k = 0; k < 7; k++) {
      const angle = k*1.91+i*.83+j*.24;
      const reach = .34+pick(i+j, k, 3)*.44;
      foliage.leaf(joint,[joint[0]+Math.cos(angle)*reach,joint[1]+.12+.19*Math.sin(k*.8),
        joint[2]+Math.sin(angle)*reach],reach*.30,moss,.44+.31*pick(i+j, k, 7));
    }
  }
}

function flowers(mesh: Sculpture, center: Point, height: Sample, dry: Sample, route: (z: number) => number) {
  const petals: Ink[] = [['#ae8276','#e6c8ac'],['#654d7b','#bba7d4'],['#9c833e','#f1dfa0']];
  const patches: Point[] = [[-9,5],[-7,8],[-5,3],[-3,-2],[1,4],[3,7],[6,4],[9,6],[-2,-8],[2,-6],[3,-2]];
  for (const [i,[dx,dz]] of patches.entries()) for (let j = 0; j < 19; j++) {
    const x = center[0] + dx+(pick(i,j,0)-.5)*4.9;
    const z = center[1] + dz+(pick(i,j,1)-.5)*3.5;
    if (dry(x,z) < .32 || Math.abs(x-route(z)) < 1.25) continue;
    const y = height(x,z), h = .25 + .26*pick(i,j,2), a = pick(i,j,3)*tau;
    const tx = x+Math.cos(a)*.10, tz = z+Math.sin(a)*.10;
    mesh.leaf([x,y+.04,z],[tx,y+h,tz],.038,moss,.43);
    mesh.leaf([x,y+.09,z],[x-Math.sin(a)*.22,y+h*.49,z+Math.cos(a)*.22],.072,moss,.57);
    const ink = petals[i % petals.length], span = .12 + .109 * pick(i,j,4);
    for (let k = 0; k < 5; k++) {
      const angle = a+k*tau/5;
      mesh.leaf([tx,y+h,tz],[tx+Math.cos(angle)*span,y+h+span*.23,tz+Math.sin(angle)*span],
        span*.48,ink,.69+.26*pick(i,j,k+4));
    }
  }
}

function woodlandCrowns(trees: readonly PlantInstance[], center: Point, height: Sample) {
  const crowns = new THREE.Group();
  crowns.name = 'Pine crowns';
  const core: PlantInstance[] = [], outer: PlantInstance[] = [];
  for (const tree of trees) {
    const distance = Math.hypot(tree.x-center[0],(tree.z-center[1])*1.16);
    (distance < 35 ? core : outer).push(tree);
  }
  for (const [plants, close] of [[outer,false],[core,true]] as const) {
    if (!plants.length) continue;
    const { object } = buildVegetation(plants,[],height,close,{spread:.62});
    const [aerial,rooted] = object.children;
    for (const mesh of (close ? rooted : aerial).children.slice()) if (mesh instanceof THREE.InstancedMesh) {
      crowns.add(mesh);
    }
    if (close) {
      for (const child of aerial.children) if (child instanceof THREE.Mesh) child.geometry.dispose();
      for (const child of rooted.children) if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        child.material.dispose();
      }
    }
  }
  return crowns;
}

export function buildWoodlandSite(center: Point, dry: Sample, height: Sample, stage: Stage): THREE.Group {
  const site = new THREE.Group();
  site.name = 'Woodland approach';
  const [cx,cz] = center;
  const world = (x: number, z: number): Point => [cx+x,cz+z];
  const margin = (x: number, z: number) => Math.min(x,z,120-x,90-z,dry(x,z));
  const route = (z: number) => cx + .095*(z-cz) + 2.9*Math.sin((z-cz-4)*.179);
  const exposed = stage !== 'wood' && margin(cx,cz) > 1.4;
  const gallery: Point[] = [world(3.16,-7.24),world(10.27,-8.48),world(14.74,-3.87)];
  const dwelling = world(-7.5,-3.45), crown = world(-21.5,-8.5);
  const grove: Pine[] = [
    {at:world(-15.1,12.2),tall:14.7,lean:[2.71,-.75],radius:.84,reach:3.80},
    {at:world(17.8,13.5),tall:15.4,lean:[-2.71,-1.22],radius:.87,reach:4.13},
    {at:dwelling,tall:18.4,lean:[-.56,-.91],radius:1.28,reach:5.27},
    {at:gallery[0],tall:18.8,lean:[-.68,-1.73],radius:.74,reach:4.25},
    {at:gallery[1],tall:20.2,lean:[.85,-1.77],radius:.72,reach:4.68},
    {at:gallery[2],tall:18.7,lean:[1.48,-.38],radius:.68,reach:3.93},
    {at:crown,tall:21.8,lean:[.63,-1.71],radius:1.09,reach:4.91},
    {at:world(-15.34,-5.95),tall:15.4,lean:[-1.67,-.89],radius:.66,reach:3.70},
    {at:world(1.6,-14.52),tall:17.5,lean:[1.2,-.83],radius:.72,reach:5.0},
  ];
  const pineSites = grove.filter(tree => margin(...tree.at) > tree.reach*1.35+Math.hypot(...tree.lean)+.3);

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide });
  const pines = scatterVegetation({left:0,top:0,right:120,bottom:90}, 1461, {
    spacing: 3.99,
    density(x,z) {
      const copse = .54 + paperNoise(x * .084 + 37,z * .089) * .93 + .27 * paperNoise(x * .21,z * .23);
      return .57 + .42 * THREE.MathUtils.smoothstep(copse,.29,.72);
    },
    elevation: height,
    excludes(x,z,radius) {
      if (margin(x,z) < radius*1.16 || pineSites.some(tree => Math.hypot(tree.at[0]-x,tree.at[1]-z) < tree.reach*.79 + radius*.35)) return true;
      if (!exposed) return false;
      const opening = Math.hypot((x-cx-1.3)/19.23,(z-cz+.7)/13.65);
      const edge = .98 + paperNoise(x*.18,z*.18)*.21;
      const along = z-cz;
      // Clear a tapered sightline into the glade from the south gate.
      const approach = along > 6 && along < 38 && Math.abs(x-cx-1.9) < 3.32 + (38-along)*.33;
      const window = stage === 'loft' && z > crown[1] && z < cz+10 && Math.abs(x-crown[0]) < 4.6;
      return opening < edge || approach || window;
    },
    height(x,z,sample) {
      const span = THREE.MathUtils.smoothstep(paperNoise(x*.07,z*.077)+.5,.23,.77);
      const approach = z > cz+13 && z < cz+34 && Math.abs(x-route(z)) < 13;
      return (approach ? 4.7 : 5.6)+span*2.3+sample**1.24*4.7;
    },
    form(_x,_z,sample) { return sample < .93 ? 1 : sample < .985 ? 2 : 0; },
  });
  site.add(woodlandCrowns(pines,center,height));

  const paint = groundPaint(site,height,margin);
  const pineWood = new Sculpture(), pineNeedles = new Sculpture();
  if (exposed) {
    paint.wash(world(.7,2.6),17.2,13.13,['#939356','#c8bb79'],.80,65,.111);
    paint.wash(world(-1.1,5.2),9.6,5.7,['#9a9753','#d9c78e'],.56,67,.113);
    paint.wash(world(6.4,1.29),7.2,6.65,['#a6a36a','#ccc78b'],.56,74,.115);
  }
  for (const [i,tree] of pines.entries()) if (i % 2 === 0) {
    paint.wash([tree.x,tree.z],tree.height*.35,tree.height*.29,['#343f31','#58654a'],.32,i+32);
  }
  for (const [i,tree] of pineSites.entries()) {
    const y = height(...tree.at);
    oldPine(pineWood,pineNeedles,tree,y,i+145,height,margin,exposed && tree.at === dwelling);
    paint.wash(tree.at,tree.reach*1.09,tree.reach*.84,['#2d362f','#64734c'],.59,i+19,.117);
  }
  pineWood.attach(site,material,'Mature trunks and roots');
  pineNeedles.attach(site,material,'High sprays of needles');

  if (exposed) {
    paint.trail([world(-.24,33),world(4.28,24),world(4.72,16),world(3.14,9),world(.68,4),world(.83,-1.7),world(2.35,-4.05)],1.23);
    paint.trail([world(3.35,6.4),world(-.97,4.64),world(-3.9,2.84),world(-6.24,1.9),world(-7.65,-.65)],.85);
    paint.trail([world(2.42,3.3),world(5.6,2.89),world(8.05,1.82),world(8.67,-.47)],.88);

    const architecture = material.clone();
    architecture.emissive.set('#8d7651');
    architecture.emissiveIntensity = .12;
    const glade = new THREE.Group();
    glade.name = 'Flower glade and grown dwellings';
    const structures = new Sculpture(), flora = new Sculpture();
    flowers(flora,center,height,margin,route);
    let landing: Point3 | undefined;
    if (pineSites.some(tree => tree.at === dwelling)) {
      const grade = height(...dwelling);
      hexDwelling(structures,flora,[dwelling[0],grade,dwelling[1]]);
      landing = [dwelling[0]+3.94,grade+3.32,dwelling[1]];
      paint.wash(dwelling,4.9,4.0,['#3b3b2a','#66654a'],.46,28,.119);
    }
    const branchAt = world(8.31,-3.84);
    const supports = pineSites.filter(tree => gallery.includes(tree.at));
    if (margin(...branchAt) > 5.8 && supports.length === gallery.length) {
      const grade = Math.max(height(...branchAt),...gallery.map(p => height(...p)));
      branchHouse(structures,supports,[branchAt[0],grade,branchAt[1]],height,landing);
      paint.wash(branchAt,5.4,3.6,['#363b2d','#556048'],.41,33,.119);
    }
    const shade = world(4.99,4.38);
    if (margin(...shade) > 2.85) bower(structures,flora,shade,height);
    structures.attach(glade,architecture,'Grown dwellings and woven bower');
    flora.attach(glade,material,'Glade flowers and roof sprigs');
    site.add(glade);
    const lodgingTree = pineSites.find(tree => tree.at === crown);
    if (stage === 'loft' && lodgingTree) {
      const lodging = new THREE.Group();
      lodging.name = 'Crown lodging';
      const rooms = new Sculpture();
      eyrie(rooms,lodgingTree,height);
      paint.trail([world(-6.24,1.9),world(-12,2.1),world(-17.5,-.6),world(-20.1,-4.37),world(-21.5,-4.34)],.83);
      rooms.attach(lodging,architecture,'Grown spiral stair and suspended rooms');
      site.add(lodging);
    }
  }
  paint.finish();
  return site;
}
