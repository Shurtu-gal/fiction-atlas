import * as THREE from 'three';
import { sprayMaterial } from '../../assets/vegetation/sprays.ts';
import { type BroadleafForm, type ConiferForm, treeForms } from '../../assets/vegetation/forms.ts';

export interface TileBounds { left: number; top: number; right: number; bottom: number }
export interface PlantInstance {
  x: number;
  y: number;
  z: number;
  height: number;
  bearing: number;
  form: number;
  shade: number;
}
export interface GroundMask {
  spacing: number;
  density(x: number, z: number): number;
  elevation(x: number, z: number): number;
  excludes(x: number, z: number, radius: number): boolean;
  height(x: number, z: number, sample: number): number;
  form(x: number, z: number, sample: number): number;
}

export function plantSample(x: number, z: number, seed: number, channel: number) {
  const n = Math.imul(x, 1597334677) ^ Math.imul(z, 3812015801) ^ Math.imul(seed, 668265263) ^ Math.imul(channel+1, 1274126177);
  const mixed = Math.imul(n ^ (n >>> 16), 2246822507);
  return ((mixed ^ (mixed >>> 13)) >>> 0) / 4294967296;
}

/** Anchor jitter and every plant attribute to the same world cell. */
export function scatterVegetation(tile: TileBounds, seed: number, mask: GroundMask): PlantInstance[] {
  const { spacing } = mask;
  if (!Number.isFinite(spacing) || spacing <= 0) return [];
  const plants: PlantInstance[] = [];
  for (let j = Math.floor(tile.top/spacing); j < Math.ceil(tile.bottom/spacing); j++) {
    for (let i = Math.floor(tile.left/spacing); i < Math.ceil(tile.right/spacing); i++) {
      const x = (i + .06 + plantSample(i,j,seed,0) * .88) * spacing;
      const z = (j + .06 + plantSample(i,j,seed,1) * .88) * spacing;
      if (x < tile.left || x >= tile.right || z < tile.top || z >= tile.bottom
        || plantSample(i,j,seed,2) >= mask.density(x,z)) continue;
      const height = mask.height(x,z,plantSample(i,j,seed,3));
      const form = mask.form(x,z,plantSample(i,j,seed,4));
      if (mask.excludes(x,z,height * .39)) continue;
      plants.push({ x, y: mask.elevation(x,z), z, height, form,
        bearing: plantSample(i,j,seed,5) * Math.PI * 2, shade: plantSample(i,j,seed,6) });
    }
  }
  return plants;
}

type Vec = readonly [number, number, number];
type TreeForm = typeof treeForms[number];
const tau = 2 * Math.PI;
const signed = (seed: number, i: number, channel: number) => 2 * plantSample(i, seed, 41, channel) - 1;

class PlantGeometry {
  private positions: number[] = [];
  private colors: number[] = [];
  private triangles: number[] = [];

  private uv: number[] = [];
  textured = false;

  vertex(point: Vec, color: THREE.Color, u = .03, v = .03) {
    if(this.textured)this.uv.push(u,v);
    const index = this.positions.length / 3;
    this.positions.push(...point);
    this.colors.push(color.r, color.g, color.b);
    return index;
  }

  face(a: number, b: number, c: number) {
    this.triangles.push(a, b, c);
  }

  finish() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    if(this.textured)geometry.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    geometry.setIndex(this.triangles);
    geometry.computeVertexNormals();
    return geometry;
  }
}

function pigment(palette: readonly number[]) {
  const colors = palette.map(value => new THREE.Color(value));
  const mixed = new THREE.Color();
  return (light: number) => {
    const tone = THREE.MathUtils.clamp(light, 0, 1) * (colors.length - 1);
    const lower = Math.min(Math.floor(tone), colors.length - 2);
    return mixed.copy(colors[lower]).lerp(colors[lower + 1], tone - lower);
  };
}

function bark(
  mesh: PlantGeometry, points: readonly Vec[], radius: number, sides: number,
  paint: ReturnType<typeof pigment>, seed: number,
) {
  const last = points.length - 1;
  const tangent = new THREE.Vector3(), along = new THREE.Vector3(), across = new THREE.Vector3();
  const flutes = Array.from({length:sides}, (_, i) => signed(seed, i, 2));
  const rings = points.map(([x, y, z], j) => {
    tangent.fromArray(points[Math.min(last, j + 1)]).sub(along.fromArray(points[Math.max(0, j - 1)])).normalize();
    across.set(0, 0, 1).cross(tangent).normalize();
    along.crossVectors(across, tangent);
    const taper = j === 0 ? 1.15 : Math.pow(1 - j / last, .74) * .77 + .12;
    return flutes.map((flute, i) => {
      const angle = i * tau / sides;
      const a = Math.cos(angle) * radius * taper * (1 + .19 * flute);
      const b = Math.sin(angle) * radius * taper * (1 + .19 * flute);
      return mesh.vertex([x + a * across.x + b * along.x, y + a * across.y + b * along.y, z + a * across.z + b * along.z],
        paint(.52 + .21 * flute + .14 * Math.cos(angle + .8) + .06 * j / last));
    });
  });
  for (let j = 1; j <= last; j++) for (let i = 0; i < sides; i++) {
    const n = (i + 1) % sides;
    mesh.face(rings[j - 1][i], rings[j][i], rings[j - 1][n]);
    mesh.face(rings[j - 1][n], rings[j][i], rings[j][n]);
  }
  // The buried root base needs no cap. The exposed tapered tip can catch light.
  for (let i = 1; i < sides - 1; i++) mesh.face(rings[last][0], rings[last][i + 1], rings[last][i]);
}

function leafSpray(
  mesh: PlantGeometry, start: Vec, end: Vec, width: number,
  paint: ReturnType<typeof pigment>, tone: number,
) {
  const [x, y, z] = start;
  const [dx, dy, dz] = [end[0] - x, end[1] - y, end[2] - z];
  const side = width / Math.max(.001, Math.hypot(dx, dz));
  const border = (t: number, w: number, lift: number, color: number) =>
    mesh.vertex([x + dx * t - dz * side * w, y + dy * t + lift, z + dz * t + dx * side * w], paint(tone + color));
  const a = border(0, 0, 0, -.24), b = border(.42, .84, 0, -.03);
  const c = border(.70, .46, width * .22, .08), d = border(1, 0, 0, .02);
  const e = border(.68, -.73, -width * .24, -.13), f = border(.32, -.51, 0, -.10);
  const vein = border(.56, 0, width * .45, .13);
  mesh.face(a, b, vein);
  mesh.face(b, c, vein);
  mesh.face(c, d, vein);
  mesh.face(d, e, vein);
  mesh.face(e, f, vein);
  mesh.face(f, a, vein);
}

function crownShell(
  mesh: PlantGeometry, lower: number, rim: number[], upper: number, shoulder?: number[],
) {
  const top = shoulder ?? rim;
  for (let i = 0; i < rim.length; i++) {
    const next = (i + 1) % rim.length;
    mesh.face(lower, rim[i], rim[next]);
    if (shoulder) {
      mesh.face(rim[i], shoulder[i], rim[next]);
      mesh.face(rim[next], shoulder[i], shoulder[next]);
    }
    mesh.face(upper, top[next], top[i]);
  }
}

function foliageLobe(
  mesh: PlantGeometry, [x, y, z, width, depth, thickness, bearing]: BroadleafForm['crown'][number],
  paint: ReturnType<typeof pigment>, tone: number, seed: number, sides: number,
  detailed: boolean, tilt = .12,
) {
  const cos = Math.cos(bearing), sin = Math.sin(bearing);
  const point = (angle: number, reach: number, lift: number, light: number) => {
    const a = Math.cos(angle) * width * reach, b = Math.sin(angle) * depth * reach;
    return mesh.vertex([x + cos * a - sin * b, y + lift + a * tilt, z + sin * a + cos * b], paint(light));
  };
  const lower = point(2.4, .23, -thickness * .84, tone - .36);
  const upper = point(.7, .17, thickness, tone + .26);
  const rim = Array.from({ length: sides }, (_, i) => {
    const angle = (i + .21 * signed(seed, i, 0)) * tau / sides;
    return point(angle, .95 + .14 * signed(seed, i, 2), thickness * (.02 + .25 * signed(seed, i, 3)),
      tone - .07 + .12 * signed(seed, i, 6) - .07 * Math.cos(angle));
  });
  const shoulder = detailed ? Array.from({ length: sides }, (_, i) => {
    const angle = (i + .27) * tau / sides;
    return point(angle, .68 + .15 * signed(seed, i, 4), thickness * (.62 + .19 * signed(seed, i, 5)),
      tone + .14 + .13 * signed(seed, i, 7));
  }) : undefined;
  crownShell(mesh, lower, rim, upper, shoulder);
}

function broadleaf(mesh: PlantGeometry, form: BroadleafForm, detailed: boolean, woodland: boolean) {
  const paint = pigment(form.foliage), grain = pigment(form.bark);
  const [radius, fork, tip, leanX, leanZ] = form.trunk;
  if (detailed) bark(mesh, [[0, -.10, 0], [0, .022, 0], [-leanX * .33, fork * .64, -.005],
    [leanX * .30, fork, leanZ * .33], [leanX, tip, leanZ]], radius, 6, grain, form.seed);
  else bark(mesh, [[0, -.085, 0], [leanX * .46, .69, leanZ * .43]], radius, 3, grain, form.seed);
  const tilt = form.id === 'riparian' ? -.30 : .12;
  for (const [i, profile] of form.crown.entries()) {
    // At atlas distances, spend the lower lobes' triangles on a rounder upper crown.
    if (woodland && !detailed && i >= 5) break;
    const [x, y, z, width, depth, thickness, bearing] = profile;
    const seed = form.seed + i * 17;
    const tone = .52 + (y - .66) * .61 + signed(seed, i, 1) * .10;
    if (detailed && i > 0) {
      const bend = .51 + signed(seed, i, 4) * .14;
      const elbow: Vec = [x * bend - z * .11, (fork + y) * .52, z * bend + x * .14];
      bark(mesh, [[leanX * .20, fork - .04 + i * .014, leanZ * .20], elbow, [x, y, z]],
        radius * (i < 4 ? .63 : .47), 4, grain, seed);
      if (i < 4) bark(mesh, [elbow, [x + z * .26, y - .035, z - x * .27]], radius * .31, 3, grain, seed + 11);
    }
    foliageLobe(mesh, profile, paint, tone, seed, detailed ? 7 : 5, detailed || woodland && i < 2, tilt);
    if (detailed) {
      const angle = bearing + .70 * signed(seed, i, 9);
      const direction = x * Math.cos(angle) + z * Math.sin(angle) < 0 ? -1 : 1;
      const dx = Math.cos(angle) * width * .69 * direction, dz = Math.sin(angle) * depth * .69 * direction;
      foliageLobe(mesh, [x + dx, y + thickness * .17, z + dz, width * .48, depth * .51,
        thickness * .56, bearing + .7], paint, tone + .09, seed + 35, 5, false, tilt);
    }
  }
}

function conifer(mesh: PlantGeometry, form: ConiferForm, detailed: boolean) {
  const paint = pigment(form.foliage), grain = pigment(form.bark);
  const [radius, fork, tip, leanX, leanZ] = form.trunk;
  const stem = (y: number): Vec => [leanX * y ** 2, y, leanZ * y ** 2];
  if (detailed) bark(mesh, [stem(-.085), stem(.015), stem(fork), stem(.64), stem(tip)], radius, 5, grain, form.seed);
  else bark(mesh, [stem(-.085), stem(.53)], radius, 3, grain, form.seed);
  for (const [tier, [y, width, rise, bearing]] of form.tiers.entries()) {
    const seed = form.seed + tier * 13;
    const count = detailed && tier < 3 ? 5 : 4;
    const tone = .43 + .059 * tier;
    const upper = mesh.vertex(stem(y + rise), paint(tone + .24));
    const lower = mesh.vertex(stem(y - rise * .19), paint(tone - .29));
    const trace = (angle: number, reach: number, lift: number): Vec =>
      [leanX * y ** 2 + Math.cos(angle) * width * reach, y + lift, leanZ * y ** 2 + Math.sin(angle) * width * reach];
    const rim: number[] = [], shoulder: number[] = [];
    for (let i = 0; i < count; i++) {
      const angle = bearing + (i + .15 * signed(seed, i, 0)) * tau / count;
      const gap = bearing + (i + .49 + .09 * signed(seed, i, 5)) * tau / count;
      const reach = .91 + .13 * signed(seed, i, 1);
      const droop = rise * (-.17 + .16 * signed(seed, i, 2));
      const boughTone = tone + .13 * signed(seed, i, 3);
      rim.push(mesh.vertex(trace(angle, reach, droop), paint(boughTone + .07)),
        mesh.vertex(trace(gap, .63 + .12 * signed(seed, i, 6), rise * .14), paint(boughTone - .13)));
      if (detailed) {
        shoulder.push(mesh.vertex(trace(angle - .06, reach * .56, rise * .50), paint(boughTone + .20)),
          mesh.vertex(trace(gap, .45, rise * .54), paint(boughTone + .08)));
        if (i % 3 !== tier % 3) {
          const [x, boughY, z] = trace(angle, reach * .84, droop + rise * .13);
          foliageLobe(mesh, [x, boughY, z, width * .28, width * .20, rise * .19, angle],
            paint, boughTone + .09, seed + i, 5, false, -.60);
        }
        if (tier < 2 && i % 2 === tier) {
          bark(mesh, [stem(y - .045), trace(angle, reach * .65, droop + .006)], radius * .34, 3, grain, seed + i);
        }
      }
    }
    crownShell(mesh, lower, rim, upper, detailed ? shoulder : undefined);
  }
}

// A shallow arched spray with a rolled cross section. Paired boughs turn in
// opposite directions so neither a grazing view nor a high view loses the tree.
function spray(mesh: PlantGeometry, root: Vec, tip: Vec, width: number, roll: number,
  paint: ReturnType<typeof pigment>, light: number) {
  const dx=tip[0]-root[0], dy=tip[1]-root[1], dz=tip[2]-root[2];
  const span=Math.max(.0001,Math.hypot(dx,dz)), across=Math.cos(roll)/span;
  const ox=-dz*across, oz=dx*across, oy=Math.sin(roll);
  for(let j=0;j<=2;j++)for(let i=0;i<=2;i++){
    const t=j*.5, side=(i-1)*width;
    const camber=width*((i===1?.26:0)+(j===1?.20:0));
    const n=mesh.vertex([root[0]+t*dx+side*ox,root[1]+t*dy+side*oy+camber,root[2]+t*dz+side*oz],
      paint(light+.32*t+(i===1?.07:0)),.07+i*.43,t);
    if(i&&j){
      mesh.face(n-4,n-3,n);
      mesh.face(n-4,n,n-1);
    }
  }
}

export function branchingTree(form: TreeForm, spread = 0, near = true) {
  const geometry=new PlantGeometry();
  geometry.textured=true;
  const paint=pigment(form.foliage), grain=pigment(form.bark);
  const [radius,fork,tip,lx,lz]=form.trunk;
  const stem=(y:number):Vec=>[lx*y*y,y,lz*y*y];
  const wood=radius*.70;
  bark(geometry,[stem(-.09),stem(.045),stem(fork),stem(.6),stem(tip*.94)],wood,near?8:5,grain,form.seed);
  if(near)for(let i=0;i<5;i++){
    const a=i*2.40, x=Math.cos(a)*wood, z=Math.sin(a)*wood;
    bark(geometry,[[0,.114,0],[x,.02,z],[x*2.6,-.024,z*2.6]],wood*.51,4,grain,form.seed+i);
  }
  if('tiers' in form){
    const count=near?49:26;
    for(let i=0;i<count;i++){
      const t=i/(count-1), tier=Math.min(4,Math.floor(t*5));
      const [level,width,rise,bearing]=form.tiers[tier];
      const r=(channel:number)=>signed(form.seed,i,channel);
      const y=level+.125*(t*5-tier-.52)+.02*r(1);
      const angle=i*2.39996+bearing+.25*r(2);
      const length=width*(.88+.20*r(3))*(1-.54*t**7);
      const drop=rise*(.35+.31*r(4))-.052*t;
      const start=stem(y);
      const at=(u:number,side:number,lift:number):Vec=>[
        start[0]+length*(Math.cos(angle)*u-Math.sin(angle)*side),
        y-u*drop+lift,
        start[2]+length*(Math.sin(angle)*u+Math.cos(angle)*side)];
      const joint=at(.51,.06,-.01);
      if(near || i<2)bark(geometry,[start,joint,at(.89,0,.01)],wood*(.3-.14*t),3,grain,i);
      const tone=.33+.31*t+.14*r(7);
      spray(geometry,start,at(1.15,0,.034),length*(near?.48:.68),.55*r(5),paint,tone);
      for(const sign of near?[-1,1]:[i%2?1:-1]){
        spray(geometry,at(.22,.02,0),at(.88,.43*sign,.015+.034*r(8+sign)),
          length*(near?.31:.51),sign*(.84+.32*r(9+sign)),paint,tone-.03);
      }
    }
    for(let i=0;i<7;i++){
      const a=i*2.4;
      const tip=stem(.93);
      const width=.058-i*.005;
      spray(geometry,stem(.80+i*.014),[tip[0]+width*Math.cos(a),.932+.011*i,tip[2]+width*Math.sin(a)],
        width,i*.83,paint,.60+.06*Math.cos(i));
    }
  }else{
    for(const [i,[x,y,z,w,d,h,bearing]] of form.crown.entries()){
      const start=stem(fork+i*.025);
      const joint:Vec=[x*.58-z*.19,(start[1]+y)*.49,z*.53+x*.21];
      const centre:Vec=[x,y,z];
      bark(geometry,[start,joint,centre],wood*.61,near?5:3,grain,i);
      const count=near?11:6;
      for(let j=0;j<count;j++){
        const r=(channel:number)=>signed(form.seed+i,j,channel);
        const angle=j*2.4+bearing;
        const lift=2*j/(count-1)-1;
        const reach=(.98+.19*r(2))*Math.sqrt(1-.74*lift*lift);
        const end:Vec=[x+w*Math.cos(angle)*reach,y+h*lift*.88,z+d*Math.sin(angle)*reach];
        const root:Vec=[x*.76,y-.48*h+.033*r(8),z*.76];
        if(near && j%2===0)bark(geometry,[centre,end],wood*.19,3,grain,i*13+j);
        const tone=.43+.14*lift+.19*r(4)+(y-.68)*.77;
        spray(geometry,root,end,w*(near ? .51 : .73),1.16*r(3),paint,tone);
        if(near)spray(geometry,centre,[end[0]+.051*r(5),end[1]+.026*r(8),end[2]+.057*r(6)],
          w*.48,1.62+.88*r(7),paint,tone+.08);
      }
    }
  }
  const model=geometry.finish();
  const pos=model.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), z=pos.getZ(i), y=pos.getY(i);
    const flare=(1+spread*THREE.MathUtils.smoothstep(y,.14,.51))*Math.min(1,.345/Math.max(.001,Math.hypot(x,z)));
    pos.setXYZ(i,x*flare,Math.min(1.01,y),z*flare);
  }
  model.computeVertexNormals();
  return model;
}

function treeGeometry(form: TreeForm, detailed: boolean, woodland?: WoodlandCrowns) {
  const geometry = new PlantGeometry();
  if ('tiers' in form) conifer(geometry, form, detailed);
  else broadleaf(geometry, form, detailed,Boolean(woodland));
  const model = geometry.finish();
  if (woodland) {
    const positions = model.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      const y = positions.getY(i);
      const flare = 1 + woodland.spread * THREE.MathUtils.smoothstep(y,.16,.52);
      positions.setXYZ(i,positions.getX(i)*flare,y,positions.getZ(i)*flare);
    }
    model.computeVertexNormals();
  }
  return model;
}

export const reedForm=3, strawForm=4;

function understoryGeometry(habit: 'herb' | 'grass' | 'reed' | 'straw') {
  const herbs=habit==='herb', reeds=habit==='reed', straw=habit==='straw';
  const geometry = new PlantGeometry();
  const paint = pigment(reeds ? [0x3b512a,0x7a923a,0xbab471] : straw ? [0x776438,0xb49755,0xd2bb7b] :
    herbs ? [0x405329, 0x729045, 0xb7c867] : [0x495e27, 0x84a042, 0xd4ca70]);
  for (let i = 0; i < (herbs ? 9 : 15); i++) {
    const angle = i * 2.399963 + .21 * signed(12, i, 0);
    const x = Math.cos(angle), z = Math.sin(angle);
    const h = (reeds ? 1.28 : straw ? .47 : .66) + .28 * signed(12, i, 1);
    const curve = (reeds ? .07 : straw ? .24 : .15) + .045 * signed(12, i, 2);
    const reach = .14 + .085 * signed(12, i, 4), width = .031 + .014 * signed(12, i, 3);
    const tone = .55 + .19 * signed(12, i, 5);
    const blade = (t: number, side: number, light: number) => {
      const spread = reach + curve * t ** 2;
      return geometry.vertex([x * spread - z * side, -.14 + t * h, z * spread + x * side], paint(light));
    };
    const a = blade(0, -width, .08), b = blade(0, width, .15);
    const c = blade(.56, -width * .73, tone), d = blade(.56, width * .73, tone + .16);
    const tip = blade(1, 0, tone + .24);
    geometry.face(a, b, c);
    geometry.face(c, b, d);
    geometry.face(c, d, tip);
    if (herbs) {
      const base: Vec = [x * (reach+curve*.36), -.14 + h*.6, z * (reach+curve*.36)];
      leafSpray(geometry, base, [x * (reach + .20), base[1] + .10, z * (reach + .20)],
        .061, paint, tone + .14);
    }
  }
  return geometry.finish();
}

function instances(geometry: THREE.BufferGeometry, material: THREE.Material, plants: readonly PlantInstance[],
  woodland?: WoodlandCrowns, form?: TreeForm) {
  const mesh = new THREE.InstancedMesh(geometry, material, plants.length);
  const matrix = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();
  for (const [index, plant] of plants.entries()) {
    const { x,y,z,height,bearing,shade } = plant;
    const haze = woodland?.distance?.(x,z) ?? 0;
    const fringe = 1 + haze * .25;
    const width = height * (.84 + shade * .25) * fringe;
    const depth = height * (.97 + .10 * Math.sin(bearing * 2)) * fringe;
    matrix.makeRotationY(bearing).scale(scale.set(width,height,depth)).setPosition(x,y,z);
    mesh.setMatrixAt(index,matrix);
    const tint = .81 + shade * .36;
    color.setRGB(tint * (.94 + shade * .12), tint, tint * (1.08 - shade * .14));
    if (woodland) {
      // Neighbouring crowns vary from dark evergreen to sunlit, olive tips.
      // Distant stands lose the strongest warm/cool contrast.
      color.multiplyScalar(THREE.MathUtils.lerp(.89 + .23*shade,1,haze));
      color.r *= .89 + .22*shade;
      color.g *= 1.02 + haze*.05;
      color.b *= 1.09 - .23*shade;
      if(woodland.cold){
        const cold=woodland.cold(x,z)-.4;
        color.r *= 1.-.68*cold;
        color.g *= 1.-.32*cold;
        color.b *= 1.+.48*cold;
      }
    }
    mesh.setColorAt(index,color);
  }
  mesh.computeBoundingSphere();
  mesh.receiveShadow = true;
  registerView(mesh,form,woodland?.spread,woodland?.frost);
  return mesh;
}

function contactShadows(plants: readonly PlantInstance[], elevation: GroundMask['elevation']) {
  const positions: number[] = [], alphas: number[] = [], triangles: number[] = [];
  const segments = 8;
  for (const { x, y, z, height, form, bearing, shade } of plants) {
    const radius = height * (form === 1 ? .31 : .38), lift = Math.max(.008, height * .018);
    const center = alphas.length, strength = .42 - shade * .09;
    positions.push(x, y + lift, z);
    alphas.push(strength);
    for (const reach of [.40, 1]) {
      for (let i = 0; i < segments; i++) {
        const angle = i * tau / segments;
        const offset = .91 + .09 * Math.cos(3 * angle + bearing);
        const dx = Math.cos(angle + bearing) * radius * reach * offset;
        const dz = Math.sin(angle + bearing) * radius * reach * offset * .92;
        const ground = elevation(x + dx, z + dz);
        positions.push(x + dx, (Number.isFinite(ground) ? ground : y) + lift, z + dz);
        alphas.push(reach < 1 ? strength * .43 : 0);
      }
    }
    for (let i = 0; i < segments; i++) {
      const a = center + 1 + i, b = center + 1 + (i + 1) % segments;
      const outerA = a + segments, outerB = b + segments;
      triangles.push(center, b, a, a, b, outerA, b, outerB, outerA);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('shadowAlpha',new THREE.Float32BufferAttribute(alphas,1));
  geometry.setIndex(triangles);
  const material = new THREE.ShaderMaterial({
    depthWrite: false, transparent: true,
    vertexShader: `
      attribute float shadowAlpha;
      varying float vAlpha;
      void main() {
        vAlpha = shadowAlpha;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying float vAlpha;
      void main() { gl_FragColor = vec4(.086, .105, .071, vAlpha); }
    `,
  });
  return new THREE.Mesh(geometry,material);
}

export interface VegetationDetail {
  object: THREE.Group;
  update(treeCssPixels: number, grassCssPixels: number): void;
}

export interface WoodlandCrowns {
  spread: number;
  frost?: boolean;
  distance?(x: number, z: number): number;
  cold?(x: number, z: number): number;
}

// Stable in tree space through rotation and view compaction. The upper
// whorls retain more snow, with streaks on the spines of lower branches.
function snowTips(material:THREE.MeshStandardMaterial,branches:boolean){
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'/snow-tips-'+branches;
  material.onBeforeCompile=(shader,r)=>{
    prior.call(material,shader,r);
    const varying='varying vec3 firPoint; varying float firLoad;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      firPoint=position;
      firLoad=.5+.5*instanceMatrix[0].x/max(.001,length(instanceMatrix[0].xyz));
    `);
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float heightOnTree=firPoint.y;
      vec3 needles=firPoint*vec3(122.,181.,146.);
      float tuft=sin(needles.x+sin(needles.z))*cos(needles.y-needles.z*.56);
      tuft*=1.-smoothstep(.74,3.,length(fwidth(needles)));
      float shelf=${branches?'smoothstep(.07,.24,vMapUv.y)*(1.-smoothstep(.0,.25,abs(vMapUv.x-.50)))':'smoothstep(.2,.86,heightOnTree)*.44'};
      float powder=smoothstep(.78,1.03,heightOnTree+.087*tuft+.081*firLoad);
      powder=max(powder,smoothstep(.52,1.14,shelf+.20*tuft+.23*heightOnTree)*(.13+.21*firLoad));
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.86,1.08,.94),vec3(.60,.73,.81),powder);
    `);
  };
}

function crownPigment(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 crownPoint;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncrownPoint = position;');
    shader.fragmentShader = 'varying vec3 crownPoint;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 leaf = crownPoint * 69.0;
      float resolution = 1.0 - smoothstep(.65, 2.3, length(fwidth(leaf)));
      float foliage = smoothstep(.26, .49, crownPoint.y);
      vec2 bough = vec2(leaf.x + leaf.y * 1.83, leaf.z - leaf.y * .72);
      float clusters = sin(bough.x + .63 * sin(bough.y)) * cos(bough.y - leaf.y);
      diffuseColor.rgb *= 1.0 + foliage * resolution * .18 * clusters;
    `);
  };
}

export function buildVegetation(
  trees: readonly PlantInstance[],
  grass: readonly PlantInstance[],
  elevation: GroundMask['elevation'],
  hasClose = true,
  woodland?: WoodlandCrowns,
): VegetationDetail {
  const object = new THREE.Group();
  object.name = 'Vegetation';
  const canopy = new THREE.Group(), rooted = new THREE.Group(), tufts = new THREE.Group();
  canopy.name = 'Aerial crowns';
  rooted.name = 'Rooted trees';
  tufts.name = 'Grass tufts';
  let foliage: THREE.MeshStandardMaterial | undefined;
  for (const [index, form] of treeForms.entries()) {
    const plants = trees.filter(plant => plant.form === index);
    if (plants.length === 0) continue;
    if (!foliage) {
      foliage = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,side:THREE.DoubleSide});
      if (woodland) crownPigment(foliage);
      if (woodland?.frost) snowTips(foliage,false);
    }
    canopy.add(instances(treeGeometry(form,false,woodland),foliage,plants,woodland,form));
    if (hasClose) rooted.add(instances(treeGeometry(form,true,woodland),foliage,plants,woodland,form));
  }
  if (trees.length && hasClose) rooted.add(contactShadows(trees,elevation));
  if (grass.length) {
    // A thin blade transmits skylight. A dark back face looks like a
    // black pinhole when the whole plant spans only a few pixels.
    const blades = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: .99, side: THREE.DoubleSide,
    });
    blades.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight=mix(outgoingLight,diffuseColor.rgb,.59);\n#include <opaque_fragment>');
    };
    const sward = grass.filter(plant => plant.form<reedForm && plant.shade <= .78);
    const herbs = grass.filter(plant => plant.form<reedForm && plant.shade > .78);
    const reeds = grass.filter(plant => plant.form===reedForm);
    const straw = grass.filter(plant => plant.form===strawForm);
    if (sward.length) tufts.add(instances(understoryGeometry('grass'),blades,sward));
    if (herbs.length) tufts.add(instances(understoryGeometry('herb'),blades,herbs));
    if (reeds.length) tufts.add(instances(understoryGeometry('reed'),blades,reeds));
    if (straw.length) tufts.add(instances(understoryGeometry('straw'),blades,straw));
  }
  object.add(canopy,rooted,tufts);
  rooted.visible = tufts.visible = false;
  return {
    object,
    update(treePixels,grassPixels) {
      rooted.visible = hasClose && treePixels >= (rooted.visible ? 7 : 9);
      canopy.visible = !rooted.visible;
      tufts.visible = grassPixels >= (tufts.visible ? 1.8 : 2.3);
    },
  };
}

// Keep the authored matrix and pigment for each tree. Compact just the visible
// instances into one draw per visible form and tier, reusing each mesh during a flight.
type ViewBatch = (camera: THREE.PerspectiveCamera, height: number) => void;
const forestViews = new WeakMap<THREE.InstancedMesh,ViewBatch>();
function registerView(mesh: THREE.InstancedMesh, form?: TreeForm, spread = 0, frost = false) {
  const matrices=mesh.instanceMatrix.array.slice(), colors=mesh.instanceColor!.array.slice();
  const clip=new THREE.Matrix4(), view=new THREE.Matrix4(), frustum=new THREE.Frustum(), sphere=new THREE.Sphere();
  const previous=new THREE.Matrix4();
  let previousHeight=0;
  const close=new Uint8Array(mesh.count);
  const batches: THREE.InstancedMesh[]=[];
  function branches(level: number, form: TreeForm) {
    const key=level-1;
    if(batches[key])return batches[key];
    const existing=batches.find(Boolean)?.material;
    const material=existing ?? sprayMaterial('tiers' in form);
    if(frost && !existing && material instanceof THREE.MeshStandardMaterial)snowTips(material,true);
    const model=branchingTree(form,spread,level===2);
    const trees=new THREE.InstancedMesh(model,material,close.length);
    trees.name=(level===2?'Branching ':'Regional ')+form.id;
    trees.setColorAt(0,new THREE.Color());
    trees.boundingSphere=mesh.boundingSphere;
    trees.castShadow=trees.receiveShadow=true;
    trees.count=0;
    mesh.parent!.add(trees);
    batches[key]=trees;
    return trees;
  }
  function write(batch: THREE.InstancedMesh, i: number) {
    const k=batch.count++;
    for(let j=0;j<16;j++)batch.instanceMatrix.array[k*16+j]=matrices[i*16+j];
    for(let j=0;j<3;j++)batch.instanceColor!.array[k*3+j]=colors[i*3+j];
  }
  function upload(batch: THREE.InstancedMesh) {
    if(!batch.count)return;
    for(const attribute of [batch.instanceMatrix,batch.instanceColor!]){
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0,batch.count*attribute.itemSize);
      attribute.needsUpdate=true;
    }
  }
  forestViews.set(mesh,(camera,height)=>{
    mesh.updateWorldMatrix(true,false);
    view.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld);
    clip.multiplyMatrices(camera.projectionMatrix,view);
    if(height===previousHeight && clip.equals(previous))return;
    previous.copy(clip);
    previousHeight=height;
    frustum.setFromProjectionMatrix(clip);
    const focal=height*camera.projectionMatrix.elements[5]*.5*view.getMaxScaleOnAxis();
    mesh.count=0;
    batches.forEach(batch=>batch.count=0);
    if(mesh.boundingSphere && !frustum.intersectsSphere(mesh.boundingSphere))return;
    const m=view.elements;
    for(let i=0;i<close.length;i++){
      const k=i*16, h=matrices[k+5];
      const x=matrices[k+12], y=matrices[k+13]+h*.5, z=matrices[k+14];
      sphere.center.set(x,y,z);
      sphere.radius=h*(form ? .78 : .65);
      if(!frustum.intersectsSphere(sphere))continue;
      const pixels=focal*h/Math.max(camera.near,-(m[2]*x+m[6]*y+m[10]*z+m[14]));
      const jitter=colors[i*3+1];
      if(!form){
        if(pixels>5.6*jitter)write(mesh,i);
        continue;
      }
      // Stagger changes among neighbours. Keep one representation per root.
      const near = pixels>(close[i]===2?51:61)*jitter;
      close[i]=near ? 2 : Number(pixels>(close[i]?14:17)*jitter);
      write(close[i] ? branches(close[i],form) : mesh,i);
    }
    upload(mesh);
    batches.forEach(upload);
  });
}

export function updateForestView(root: THREE.Object3D, camera: THREE.PerspectiveCamera, cssHeight: number) {
  if(cssHeight<=0)return;
  camera.updateMatrixWorld();
  // A hidden terrain patch can be re-enabled immediately after updateDetail.
  // Only its descendants' visibility determines the active tree batches.
  for(const group of root.children)group.traverseVisible(object=>{
    if(object instanceof THREE.InstancedMesh)forestViews.get(object)?.(camera,cssHeight);
  });
}

// Tufts grow in uneven drifts outward from the bases, where more light
// reaches the floor. Their roots are sampled independently on the terrain.
export function understory(trees: readonly PlantInstance[], elevation: GroundMask['elevation'],
  clear: GroundMask['excludes'], density=18) {
  const plants:PlantInstance[]=[];
  for(const tree of trees){
    const seed=Math.floor(tree.bearing*100000);
    for(let i=0;i<density;i++){
      const rand=(channel:number)=>plantSample(i,seed,711,channel);
      const angle=tree.bearing+2.4*i+.8*rand(0);
      const reach=tree.height*(.13+.71*rand(1));
      const x=tree.x+Math.cos(angle)*reach,z=tree.z+Math.sin(angle)*reach;
      const h=tree.height*(.063+.135*rand(2));
      if(clear(x,z,h*.58))continue;
      const y=elevation(x,z);
      if(!Number.isFinite(y)||Math.abs(tree.y-y)>reach*.71)continue;
      plants.push({x,z,y,height:h,bearing:rand(4)*tau,shade:rand(3),form:0});
    }
  }
  return plants;
}
