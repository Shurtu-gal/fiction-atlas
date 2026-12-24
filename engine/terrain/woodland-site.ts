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

  // The same profile primitive grows the hexagonal walls, mossy roofs and curved pods.
  shell(at: Point3, profile: readonly Ring[], sides: number, yaw: number, ink: Ink, seed: number, roughness = .05) {
    const rings = profile.map(([h, width, depth], i) => Array.from({ length: sides }, (_, j) => {
      const angle = yaw + j * tau / sides;
      const plait = pick(seed, j, 1);
      const shape = 1 + roughness * (2 * plait - 1);
      return this.vertex([at[0] + width * shape * Math.cos(angle), at[1] + h, at[2] + depth * shape * Math.sin(angle)],
        ink, .20 + .28 * plait + .32 * i / (profile.length - 1) + .10 * pick(seed + i, j, 2));
    }));
    for (let i = 1; i < rings.length; i++) for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      this.face(rings[i - 1][j], rings[i][j], rings[i - 1][k]);
      this.face(rings[i - 1][k], rings[i][j], rings[i][k]);
    }
    return rings;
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

function oldPine(wood: Sculpture, leaves: Sculpture, at: Point, base: number, tall: number, lean: Point,
  radius: number, crown: number, seed: number, height: Sample, dry: Sample) {
  const [x,z] = at;
  const stem = (t: number): Point3 => [x + lean[0] * t ** 1.3, base + tall * t, z + lean[1] * t ** 1.3];
  wood.branch([[x,base-.34,z], stem(.18), stem(.38), stem(.63), stem(.83), stem(1.02)],
    [radius * 1.43,radius,radius*.76,radius*.56,radius*.34,.025], bark, 13, seed);
  for (let i = 0; i < 7; i++) {
    const a = i * tau / 7 + .22 * pick(seed, i, 3), r = radius * (3.2 + 1.9 * pick(seed, i, 2));
    const foot: Point = [x + r * Math.cos(a), z + r * Math.sin(a)];
    const mid: Point = [x + (foot[0] - x) * .56, z + (foot[1] - z) * .56];
    if (dry(...foot) <= .1 || dry(...mid) <= .1) continue;
    wood.branch([[x,base + radius * .88,z],[mid[0],height(...mid) + radius*.16,mid[1]],
      [foot[0],height(...foot) - .11,foot[1]]], [radius * .48,radius*.23,.023], bark, 6, seed + i);
  }
  for (let tier = 0; tier < 5; tier++) {
    const t = .735 + tier * .057, [a,y,b] = stem(t), span = crown * (1 - tier * .17);
    for (let i = 0; i < 7; i++) {
      const angle = i * tau / 7 + tier * .39 + pick(seed + tier, i, 0) * .34;
      const reach = span * (.73 + pick(seed + tier, i, 1) * .35);
      const dx = Math.cos(angle) * reach, dz = Math.sin(angle) * reach;
      wood.branch([[a,y-.24,b],[a+dx*.55,y+.09,b+dz*.55],[a+dx,y+.49,b+dz]], [.15*(1-tier*.13),.073,.013], bark, 5, seed+i);
      leaves.leaf([a+dx*.13,y-.16,b+dz*.13],[a+dx*1.08,y+.38,b+dz*1.08],reach*.26,needle,.37+tier*.054);
      leaves.leaf([a+dx*.31,y+.35,b+dz*.31],[a+dx*.89,y+.78,b+dz*.89],reach*.22,needle,.45+tier*.066);
      for (let j = 0; j < 7; j++) {
        const step = .30 + j * .093, skew = (j % 2 ? 1 : -1) * (.53 - step * .29);
        const start: Point3 = [a+dx*step,y+.36+step*.18,b+dz*step];
        const end: Point3 = [start[0]+dx*.27-dz*skew,start[1]+.39+pick(seed+i,j,5)*.6,start[2]+dz*.27+dx*skew];
        const shade = .20 + tier * .07 + pick(seed + i, j, 2) * .37;
        leaves.leaf(start,end,reach*(.13 - tier * .013),needle,shade);
        leaves.leaf([start[0],start[1]-.38,start[2]],[end[0]+.15,end[1]-.54,end[2]],reach*.106,needle,shade*.71);
      }
    }
  }
}

// The dark rim provides depth and keeps the warm interior legible under bright overhead light.
function arch(mesh: Sculpture, at: Point3, angle: number, width: number, tall: number, lit: boolean) {
  const facade = (u: number, y: number, out: number): Point3 => [
    at[0] + Math.sin(angle)*u + Math.cos(angle)*out, at[1] + y,
    at[2] - Math.cos(angle)*u + Math.sin(angle)*out,
  ];
  const rim = (scale: number, out: number) => [
    facade(-width * scale, 0, out), facade(-width * scale, tall*.48, out),
    ...Array.from({ length: 7 }, (_, i) => facade(-Math.cos(i * Math.PI / 6) * width * scale * .93,
      tall * (.48 + .52 * Math.sin(i * Math.PI / 6)), out)),
    facade(width * scale, tall*.48, out), facade(width * scale, 0, out),
  ];
  const border = rim(1, .12), inside = rim(.85, .09);
  mesh.branch([...border,border[0]], [...border,border[0]].map(() => width * .19), sapwood, 5, 28);
  const center = mesh.vertex(facade(0, tall * .34, .092), lit ? amber : recess, lit ? .88 : .47);
  const tint = inside.map((p, i) => mesh.vertex(p, lit ? amber : recess, .34 + .47 * pick(118, i, 4)));
  for (let i = 0; i < tint.length; i++) mesh.face(center, tint[i], tint[(i + 1) % tint.length]);
  if (!lit) return;
  mesh.branch([facade(0, -.01, .128),facade(width*.04,tall*.52,.131),facade(0,tall*.95,.129)],
    [width*.043,width*.06,width*.041], bark, 4, 39);
  mesh.branch([facade(-width*.78,tall*.5,.131),facade(0,tall*.43,.134),facade(width*.78,tall*.5,.131)],
    [width*.035,width*.055,width*.032], bark, 4, 40);
}

function hexDwelling(mesh: Sculpture, foliage: Sculpture, at: Point3) {
  const yaw = Math.PI / 3;
  const flare = (rings: readonly Ring[]) =>
    rings.map(([h,w,d]): Ring => [h*1.18,w*1.23,d*1.23]);
  mesh.shell(at, flare([[-.4,3.24,2.68],[.17,3.21,2.65],[1.24,2.85,2.54],[2.89,2.95,2.47]]),
    6, yaw, woven, 27, 0);
  mesh.shell(at, flare([[2.52,3.36,2.92],[2.80,3.56,3.05],[3.01,3.22,2.87],[3.42,2.26,1.94]]),
    6, yaw, thatch, 42, .025);
  mesh.shell(at, flare([[3.02,2.24,1.99],[3.52,2.11,1.82],[4.85,1.94,1.76]]),
    6, yaw, woven, 29, 0);
  mesh.shell(at, flare([[4.71,2.38,2.08],[4.92,2.51,2.18],[5.34,2.06,1.80],[6.0,1.26,1.04],[6.55,.22,.17],[6.59,0,0]]),
    6, yaw, thatch, 41, .04);

  const rim = (side: number, t: number, h: number, r: number, d: number, reveal: number): Point3 => {
    const a = yaw + side * tau / 6, b = yaw + (side + 1) * tau / 6, normal = (a+b)/2;
    return [at[0]+r*1.23*THREE.MathUtils.lerp(Math.cos(a),Math.cos(b),t)+Math.cos(normal)*reveal,at[1]+h*1.18,
      at[2]+d*1.23*THREE.MathUtils.lerp(Math.sin(a),Math.sin(b),t)+Math.sin(normal)*reveal];
  };
  for (let side = 0; side < 6; side++) {
    const angle = yaw + (side + .5) * tau / 6;
    mesh.branch([rim(side,0,-.22,3.24,2.68,.03),rim(side,0,.8,3.08,2.6,.06),rim(side,0,2.88,2.95,2.48,.06),
      rim(side,0,3.44,2.24,1.95,.06),rim(side,0,4.82,1.94,1.77,.06),rim(side,0,5.15,2.1,1.83,.05)],
    [.29,.23,.18,.12,.11,.026], bark, 7, side+53);
    const front = side === 0;
    // Two staggered sets of grown ribs leave doors and windows open between their curves.
    for (const t of [.08,.25,.75,.92]) {
      mesh.branch([rim(side,t,-.04,3.22,2.65,.035),rim(side,t*.86+.071,.85,3.04,2.62,.061),
        rim(side,t*.73+.145,1.67,2.92,2.54,.10),rim(side,t > .5 ? .95 : .05,2.66,3.13,2.72,.07)],
      [.071,.059,.063,.022], sapwood, 5, side*4+Math.round(t*10));
      mesh.branch([rim(side,t,3.43,2.15,1.87,.06),rim(side,t*.94+.031,4.17,2.04,1.83,.06),
        rim(side,t > .5 ? .97 : .03,4.83,1.95,1.77,.07)], [.067,.051,.024], sapwood, 5, side+38);
    }
    for (const [y,w,d] of [[2.82,3.55,3.06],[4.93,2.52,2.19]]) {
      const frond = Array.from({length:8},(_,i) => rim(side,i/7,y+.06*Math.sin(i*Math.PI/7),w,d,.04));
      mesh.branch(frond,frond.map((_,i) => .065+.045*Math.sin(i*Math.PI/7)),sapwood,6,57+side);
    }
    arch(mesh,rim(side,.5,front ? .06 : .81,3.18,2.67,.06),angle,front ? .78 : .49,front ? 2.64 : 1.49,!front);
    if (front) for (const t of [.19,.81]) {
      arch(mesh,rim(side,t,.94,3.04,2.59,.08),angle,.29,1.27,true);
    }
    arch(mesh,rim(side,.5,3.58,2.13,1.88,.065),angle,.49,1.19,true);
    for (let tuft = 0; tuft < 8; tuft++) {
      const s = pick(side,tuft,4), high = tuft % 3 !== 0;
      foliage.leaf(rim(side,s,high ? 4.99 : 2.88,high ? 2.27 : 3.36,high ? 1.99 : 2.92,.07),
        rim(side,s+.07,high ? 4.75 : 2.66,high ? 2.64 : 3.67,high ? 2.29 : 3.29,.03), .16, moss, .58);
    }
  }
}

function platform(mesh: Sculpture, at: Point3, rx: number, rz: number, seed: number, opening: number) {
  const around = (a: number, y: number, scale: number): Point3 =>
    [at[0]+rx*scale*Math.cos(a),at[1]+y,at[2]+rz*scale*Math.sin(a)];
  mesh.shell(at, [[-.52,0,0],[-.21,rx*.78,rz*.81],[-.09,rx,rz],[.07,rx*.98,rz*.98],
    [.11,rx*.83,rz*.85],[.105,0,0]], 14, .16, sapwood, seed);
  const rail: Point3[] = [];
  for (let j = 0; j <= 12; j++) {
    const a = opening + .45 + j * (tau - .90) / 12;
    const high = .71 + .12 * pick(seed, j, 6);
    const point = around(a, high, .92);
    mesh.branch([around(a,-.14,.91),around(a,.28,.99),point], [.11,.072,.055], sapwood, 5, seed+j);
    if (j < 12) {
      mesh.branch([around(a,.12,.97),around(a+.24,.26,.98),around(a+.46,.59,.95)],
        [.055,.045,.035], sapwood, 5, seed+j);
      mesh.branch([around(a,.52,.94),around(a+.25,.25,.97),around(a+.46,.10,.96)],
        [.035,.048,.046], woven, 5, seed+j+277);
    }
    rail.push(point);
  }
  mesh.branch(rail, rail.map((_,i) => i % 4 ? .061 : .073), sapwood, 5, seed + 1);
  for (let i = 0; i < 5; i++) {
    const a = i * tau / 5 + .3;
    mesh.branch([around(a,-.27,.32),around(a,-.20,.69),around(a,.08,.99)], [.105,.085,.035], bark, 5, seed+i);
  }
}

function pod(mesh: Sculpture, at: Point3, scale: number, seed: number, angle: number) {
  const profile: readonly Ring[] = [[0,.25,.25],[.16,.84,.79],[.49,1.09,.98],[1.22,1.01,.91],[1.66,.73,.69]];
  const cap: readonly Ring[] = [[1.31,.89,.88],[1.65,.90,.84],[1.90,.68,.68],[2.09,.38,.37],[2.22,0,0]];
  const grow = (rings: readonly Ring[]) => rings.map(([h,w,d]): Ring => [h*scale,w*scale,d*scale]);
  mesh.shell(at, grow(profile), 12, .24, woven, seed);
  mesh.shell(at, grow(cap), 12, .32, thatch, seed+6);
  for (const yaw of [angle - .85, angle, angle + .90]) {
    const a: Point3 = [at[0] + Math.cos(yaw)*scale*.99, at[1] + scale*.63, at[2] + Math.sin(yaw)*scale*.93];
    arch(mesh,a,yaw,scale*.25,scale*.71,true);
  }
  for (let i = 0; i < 9; i++) {
    const a = i*tau/9;
    const around = (r: number, h: number): Point3 =>
      [at[0]+r*scale*Math.cos(a),at[1]+h*scale,at[2]+r*.93*scale*Math.sin(a)];
    mesh.branch([around(.30,.08),around(1.03,.55),around(1.02,1.22),around(.48,1.97)], [.079,.06,.044,.023], sapwood, 5, seed+i);
  }
}

function branchHouse(mesh: Sculpture, anchors: readonly Pine[], at: Point3, height: Sample) {
  const levels: Point3[] = [
    [at[0]-.89,at[1]+1.59,at[2]+1.91],
    [at[0]+.90,at[1]+3.51,at[2]+1.22],
    [at[0]-.67,at[1]+5.59,at[2]+.13],
    [at[0]+.83,at[1]+7.54,at[2]-.54],
    [at[0]-.35,at[1]+9.58,at[2]-1.51],
  ];
  for (const [i, level] of levels.entries()) {
    const seed = 90+i;
    const rx = 3.69-i*.20, rz = 2.60-i*.16;
    platform(mesh,level,rx,rz,seed, i % 2 ? .7 : 2.05);
    if (i > 0 && i % 2 === 0) pod(mesh,[level[0]+.33,level[1]+.14,level[2]-.68],.87,seed+7,1.37);
    if (i % 2) pod(mesh,[level[0]+.70,level[1]+.14,level[2]-.54],.79,seed+7,1.52);
    for (const [j, tree] of anchors.entries()) {
      const root = level[1]-.96-j*.17;
      const rise = Math.max(0,(root-height(...tree.at))/tree.tall)**1.3;
      const x = tree.at[0]+tree.lean[0]*rise, z = tree.at[1]+tree.lean[1]*rise;
      const edge: Point3 = [level[0]+(x-level[0])*.33,level[1]-.16,level[2]+(z-level[2])*.41];
      mesh.branch([[x,root,z],[(x+edge[0])*.5,level[1]-.91,(z+edge[2])*.5],
        edge,[level[0]-(x-level[0])*.12,level[1]-.19,level[2]-(z-level[2])*.09]],
      [.34-i*.021,.26-i*.018,.145,.055], bark, 7, seed+j);
    }
  }
  // Two interlaced limbs link the terraces, with a bent stair at each rise.
  for (let i = 1; i < levels.length; i++) {
    const from = levels[i-1], to = levels[i];
    const side = i % 2 === 0 ? 1 : -1;
    const walk = Array.from({length:9}, (_,j): Point3 => {
      const t = j/8, bulge = Math.sin(t*Math.PI)*.7;
      return [THREE.MathUtils.lerp(from[0],to[0],t)+side*(1.48+bulge),
        THREE.MathUtils.lerp(from[1],to[1],t)+.04,
        THREE.MathUtils.lerp(from[2]+1.14,to[2]+1.05,t)+bulge];
    });
    for (const p of walk) mesh.branch([[p[0]-.34,p[1],p[2]],[p[0]+.34,p[1],p[2]]], [.095,.097], sapwood, 5, i+70);
    const handrail = walk.map(([x,y,z]): Point3 => [x+side*.42,y+.46,z+.06]);
    mesh.branch(handrail,handrail.map(() => .052),sapwood,5,i+82);
    for(let j=0;j<walk.length;j+=2) mesh.branch([walk[j],handrail[j]],[.061,.041],woven,5,i+j);
  }
}

function eyrie(mesh: Sculpture, at: Point3) {
  const [x,y,z] = at, landing: Point3 = [x+.5,y+9.75,z+.3];
  platform(mesh,landing,2.54,2.23,265,1.52);
  const rooms = [[-3.12,11.13,.63,1.29],[2.64,12.08,.28,1.18],[.32,13.12,.81,1.02]];
  for (const [i,[dx,dy,dz,scale]] of rooms.entries()) {
    const room: Point3 = [x+dx,y+dy,z+dz];
    pod(mesh,room,scale,230+i,1.58);
    mesh.branch([[x+.46,y+8.4,z-.34],[x+dx*.44,y+dy-.96,z+dz*.47],[x+dx,y+dy-.13,z+dz],
      [x+dx*1.11,y+dy+.9,z+dz*.94]], [.53,.31,.24,.025], bark, 8, 236+i);
    mesh.branch([landing,[x+dx*.67,y+dy-.3,z+dz*.53],[x+dx,y+dy+.19,z+dz]], [.32,.19,.095], sapwood, 7, 239+i);
  }
  const rail: Point3[] = [];
  const count = 62;
  for (let i = 0; i <= count; i++) {
    const t = i/count, a = 1.52 + (t-1)*tau*2.32;
    const stem = .33*t, step = y + .16 + t*9.59;
    const radial = (r: number, rise: number): Point3 => [x+stem+Math.cos(a)*r,step+rise,z+Math.sin(a)*r];
    mesh.branch([radial(.74,-.04),radial(1.55,.01),radial(1.91,.01)], [.21,.145,.12], sapwood, 6, 241+i);
    rail.push(radial(1.92,.55));
    if (i % 4 === 0) mesh.branch([radial(1.74,-.08),radial(1.97,.21),rail[i]],[.088,.075,.061],bark,5,244+i);
  }
  mesh.branch(rail,rail.map(() => .064),sapwood,5,243);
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
    const { object } = buildVegetation(plants,[],height,close);
    const [aerial,rooted] = object.children;
    for (const mesh of (close ? rooted : aerial).children.slice()) if (mesh instanceof THREE.InstancedMesh) {
      const p = mesh.geometry.getAttribute('position');
      // Broaden the upper limbs so the approaching and aerial views share a continuous canopy.
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        const spread = 1 + .43 * THREE.MathUtils.smoothstep(y,.19,.51);
        p.setXYZ(i,p.getX(i)*spread,y,p.getZ(i)*spread);
      }
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingSphere();
      mesh.computeBoundingSphere();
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
    {at:world(-8.28,-5.21),tall:18.4,lean:[-.79,-1.84],radius:.96,reach:5.27},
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
    oldPine(pineWood,pineNeedles,tree.at,y,tree.tall,tree.lean,tree.radius,tree.reach,i+145,height,margin);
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
    if (margin(...dwelling) > 5.05) {
      const grade = Math.min(height(...dwelling),...[[-2.3,-1.5],[2.3,-1.5],[-2.3,1.5],[2.3,1.5]]
        .map(([dx,dz]) => height(dwelling[0]+dx,dwelling[1]+dz)));
      hexDwelling(structures,flora,[dwelling[0],grade+.08,dwelling[1]]);
      paint.wash(dwelling,4.9,4.0,['#3b3b2a','#66654a'],.46,28,.119);
    }
    const branchAt = world(8.31,-3.84);
    const supports = pineSites.filter(tree => gallery.includes(tree.at));
    if (margin(...branchAt) > 5.8 && supports.length === gallery.length) {
      const grade = Math.max(height(...branchAt),...gallery.map(p => height(...p)));
      branchHouse(structures,supports,[branchAt[0],grade,branchAt[1]],height);
      paint.wash(branchAt,5.4,3.6,['#363b2d','#556048'],.41,33,.119);
    }
    const shade = world(4.99,4.38);
    if (margin(...shade) > 2.85) bower(structures,flora,shade,height);
    structures.attach(glade,architecture,'Grown dwellings and woven bower');
    flora.attach(glade,material,'Glade flowers and roof sprigs');
    site.add(glade);
    if (stage === 'loft' && pineSites.some(tree => tree.at === crown)) {
      const lodging = new THREE.Group();
      lodging.name = 'Crown lodging';
      const rooms = new Sculpture();
      eyrie(rooms,[crown[0],height(...crown),crown[1]]);
      rooms.attach(lodging,architecture,'Grown spiral stair and suspended rooms');
      site.add(lodging);
    }
  }
  paint.finish();
  return site;
}
