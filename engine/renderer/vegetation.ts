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

function broadleaf(mesh: PlantGeometry, form: BroadleafForm, detailed: boolean) {
  const paint = pigment(form.foliage), grain = pigment(form.bark);
  const [radius, fork, tip, leanX, leanZ] = form.trunk;
  if (detailed) bark(mesh, [[0, -.10, 0], [-leanX * .28, fork * .61, 0],
    [leanX * .30, fork, leanZ * .30], [leanX, tip, leanZ]], radius, 6, grain, form.seed);
  else bark(mesh, [[0, -.085, 0], [leanX*.43, .76, leanZ*.43]], radius, 3, grain, form.seed);
  const sides = detailed ? 7 : 5;

  for (const [i, [x, y, z, width, depth, thickness, bearing]] of form.crown.entries()) {
    const seed = form.seed + i * 17;
    const lean = form.id === 'riparian' ? -.42 : .20;
    const color = .44 + (y - .62) * .55 + signed(seed, i, 1) * .1;
    if (detailed && i > 0) {
      const bend = .46 + signed(seed, i, 4) * .12;
      bark(mesh, [[leanX * .23, fork + i * .017, leanZ * .23], [x * bend, y * .79, z * bend],
        [x, y + thickness * .12, z]], radius * (i < 4 ? .48 : .34), 4, grain, seed);
      if (i < 4) bark(mesh, [[x * bend, y * .79, z * bend], [x + z * .23, y, z - x * .26]], radius * .22, 3, grain, seed);
    }
    const point = (angle: number, reach: number, lift: number): Vec => {
      const l = Math.cos(angle) * width * reach, t = Math.sin(angle) * depth * reach;
      return [x + Math.cos(bearing) * l - Math.sin(bearing) * t, y + lift + l * lean,
        z + Math.sin(bearing) * l + Math.cos(bearing) * t];
    };
    const upper = mesh.vertex(point(bearing, .19, thickness * .92), paint(color + .23));
    const lower = mesh.vertex(point(bearing + 2.4, .13, -thickness * .65), paint(color - .36));
    const rings = Array.from({length: detailed ? 2 : 1}, (_, j) => Array.from({length:sides}, (_, k) => {
      const angle = (k + j * .27) * tau / sides;
      const reach = (j ? .62 : 1) * (.89 + .13 * signed(seed, k, 2));
      const lift = thickness * ((j ? .67 : .02) + .24 * signed(seed, k, 3));
      return mesh.vertex(point(angle, reach, lift), paint(color + (j ? .16 : -.07)
        + .17 * signed(seed, k, 6) - .08 * Math.cos(angle - bearing)));
    }));
    for (let k = 0; k < sides; k++) {
      const n = (k + 1) % sides;
      mesh.face(lower, rings[0][k], rings[0][n]);
      if (detailed) {
        mesh.face(rings[0][k], rings[1][k], rings[0][n]);
        mesh.face(rings[0][n], rings[1][k], rings[1][n]);
        if ((k + i) % 2 === 0) {
          const spot = k * tau / sides + signed(seed, k, 7) * .24;
          leafSpray(mesh, point(spot + .22, .58 + .07 * signed(seed, k, 11), thickness * .23),
            point(spot, .94 + .08 * signed(seed, k, 8), thickness * (.08 + .54 * signed(seed, k, 9))),
            width * (.16 + .06 * signed(seed, k, 10)), paint, color + .08 + .16 * signed(seed, k, 6));
        }
      }
      const rim = rings[rings.length - 1];
      mesh.face(upper, rim[n], rim[k]);
    }
  }
}

function conifer(mesh: PlantGeometry, form: ConiferForm, detailed: boolean) {
  const paint = pigment(form.foliage), grain = pigment(form.bark);
  const [radius, fork, tip, leanX, leanZ] = form.trunk;
  const stem = (y: number): Vec => [leanX * y ** 2, y, leanZ * y ** 2];
  if (detailed) bark(mesh, [stem(-.085), stem(fork), stem(.66), stem(tip)], radius, 5, grain, form.seed);
  else bark(mesh, [stem(-.085), stem(.57)], radius, 3, grain, form.seed);
  for (const [tier, [y, width, rise, bearing]] of form.tiers.entries()) {
    const seed = form.seed + tier * 13;
    const count = detailed ? (tier < 3 ? 5 : 4) : 4;
    const top = mesh.vertex(stem(y + rise), paint(.46 + .045 * tier));
    const core = mesh.vertex(stem(y + rise * .20), paint(.16));
    const trace = (angle: number, reach: number, lift: number): Vec =>
      [leanX * y ** 2 + Math.cos(angle) * width * reach, y + lift, leanZ * y ** 2 + Math.sin(angle) * width * reach];
    for (let i = 0; i < count; i++) {
      const angle = bearing + i * tau / count + .19 * signed(seed, i, 0);
      const reach = .87 + .13 * signed(seed, i, 1), side = 2.08 / count;
      const droop = rise * (-.13 + .17 * signed(seed, i, 2));
      const tone = .46 + .06 * tier + .13 * signed(seed, i, 3);
      const twig = trace(angle, reach, droop);
      const end = mesh.vertex(twig, paint(tone + .11));
      const left = mesh.vertex(trace(angle - side, reach * .66, rise * .08), paint(tone - .06));
      const right = mesh.vertex(trace(angle + side, reach * .63, rise * .10), paint(tone - .14));
      if (detailed) {
        const ridge = mesh.vertex(trace(angle - .06, reach * .55, rise * .32), paint(tone + .10));
        mesh.face(top, ridge, left);
        mesh.face(top, right, ridge);
        mesh.face(ridge, end, left);
        mesh.face(ridge, right, end);
        leafSpray(mesh, trace(angle, reach * .42, rise * .18),
          trace(angle - side * .92, reach * .84, droop + .012), width * .14, paint, tone + .03);
        if ((i + tier) % 2 === 0) leafSpray(mesh, trace(angle, reach * .62, rise * .09),
          trace(angle + side * 1.08, reach * .86, droop), width * .12, paint, tone + .08);
        if (tier < 2) bark(mesh, [stem(y - .06), trace(angle, reach * .66, droop)], radius * .23, 3, grain, seed + i);
      } else {
        mesh.face(top, end, left);
        mesh.face(top, right, end);
      }
      mesh.face(core, left, end);
      mesh.face(core, end, right);
    }
  }
}

function treeGeometry(form: TreeForm, detailed: boolean) {
  const geometry = new PlantGeometry();
  if ('tiers' in form) conifer(geometry, form, detailed);
  else broadleaf(geometry, form, detailed);
  return geometry.finish();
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

function instances(geometry: THREE.BufferGeometry, material: THREE.Material, plants: readonly PlantInstance[]) {
  const mesh = new THREE.InstancedMesh(geometry, material, plants.length);
  const matrix = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();
  for (const [index, plant] of plants.entries()) {
    const { x,y,z,height,bearing,shade } = plant;
    const width = height * (.84 + shade * .25);
    const depth = height * (.97 + .10 * Math.sin(bearing * 2));
    matrix.makeRotationY(bearing).scale(scale.set(width,height,depth)).setPosition(x,y,z);
    mesh.setMatrixAt(index,matrix);
    const tint = .81 + shade * .36;
    color.setRGB(tint * (.94 + shade * .12), tint, tint * (1.08 - shade * .14));
    mesh.setColorAt(index,color);
  }
  mesh.computeBoundingSphere();
  mesh.receiveShadow = true;
  return mesh;
}

function contactShadows(plants: readonly PlantInstance[], elevation: GroundMask['elevation']) {
  const positions: number[] = [], alphas: number[] = [];
  const segments = 8;
  for (const { x, y, z, height, form, bearing, shade } of plants) {
    const radius = height * (form === 1 ? .27 : .34), lift = Math.max(.009, height * .022);
    const around = (i: number) => {
      const angle = bearing + i * tau / segments;
      const a = x + Math.cos(angle) * radius, b = z + Math.sin(angle) * radius;
      const ground = elevation(a,b);
      return [a, Number.isFinite(ground) ? ground + lift : y + lift, b];
    };
    let previous = around(0);
    for (let i = 1; i <= segments; i++) {
      const next = around(i);
      positions.push(x,y+lift,z,...next,...previous);
      alphas.push(.38 - shade * .09,0,0);
      previous = next;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('shadowAlpha',new THREE.Float32BufferAttribute(alphas,1));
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

export function buildVegetation(
  trees: readonly PlantInstance[],
  grass: readonly PlantInstance[],
  elevation: GroundMask['elevation'],
  hasClose = true,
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
    foliage ??= new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: .96, side: THREE.DoubleSide,
    });
    canopy.add(instances(treeGeometry(form,false),foliage,plants));
    if (hasClose) rooted.add(instances(treeGeometry(form,true),foliage,plants));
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
