import * as THREE from 'three';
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

  vertex(point: Vec, color: THREE.Color) {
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

function understoryGeometry(herbs: boolean) {
  const geometry = new PlantGeometry();
  const paint = pigment(herbs ? [0x394c2a, 0x687c42, 0x9caa5f] : [0x4a582c, 0x78864b, 0xadb36e]);
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.399963 + .21 * signed(12, i, 0);
    const x = Math.cos(angle), z = Math.sin(angle);
    const h = .66 + .28 * signed(12, i, 1), curve = .15 + .045 * signed(12, i, 2);
    const reach = .10 + .055 * signed(12, i, 4), width = .024 + .01 * signed(12, i, 3);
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
      const base: Vec = [x * reach, .34 + i * .037, z * reach];
      leafSpray(geometry, base, [x * (reach + .20), base[1] + .10, z * (reach + .20)],
        .061, paint, tone + .14);
    }
  }
  return geometry.finish();
}

function instances(geometry: THREE.BufferGeometry, material: THREE.Material, plants: readonly PlantInstance[], woodland?: WoodlandCrowns) {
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
    }
    mesh.setColorAt(index,color);
  }
  mesh.computeBoundingSphere();
  mesh.receiveShadow = true;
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
  distance?(x: number, z: number): number;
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
    }
    canopy.add(instances(treeGeometry(form,false,woodland),foliage,plants,woodland));
    if (hasClose) rooted.add(instances(treeGeometry(form,true,woodland),foliage,plants,woodland));
  }
  if (trees.length && hasClose) rooted.add(contactShadows(trees,elevation));
  if (grass.length) {
    const blades = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: .99, side: THREE.DoubleSide,
    });
    const sward = grass.filter(plant => plant.shade <= .78);
    const herbs = grass.filter(plant => plant.shade > .78);
    if (sward.length) tufts.add(instances(understoryGeometry(false),blades,sward));
    if (herbs.length) tufts.add(instances(understoryGeometry(true),blades,herbs));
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
