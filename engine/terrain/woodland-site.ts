import * as THREE from 'three';
import {
  buildVegetation,
  plantSample,
  scatterVegetation,
  type PlantInstance,
} from '../renderer/vegetation.ts';
import type { Point } from '../series/atlas-types.ts';
import { paperNoise } from './chart-art.ts';

type Sample = (x: number, z: number) => number;
type Point3 = readonly [number, number, number];
type Ring = readonly [height: number, width: number, depth: number];
type Stage = 'wood' | 'glade' | 'loft';
type Ink = readonly [shadow: string, light: string];
type Pine = { at: Point; tall: number; lean: Point; radius: number; reach: number };

const tau = Math.PI * 2;
const bark: Ink = ['#211c25', '#916040'];
const sapwood: Ink = ['#753c22', '#ffdb8f'];
const woven: Ink = ['#49252a', '#ca8651'];
const thatch: Ink = ['#0c3031', '#68af72'];
const needle: Ink = ['#123334', '#83ac50'];
const moss: Ink = ['#104333', '#b0d342'];
const amber: Ink = ['#e07828', '#fffab7'];
const recess: Ink = ['#0b1020', '#20242e'];
const brass: Ink = ['#c78132', '#ffe697'];
const blossom: Ink = ['#ce3543', '#ffc380'];
const color = (ink: Ink, shade: number) => new THREE.Color(ink[0]).lerp(new THREE.Color(ink[1]), shade);
const pick = (seed: number, index: number, channel: number) => plantSample(seed, index, 81, channel);
const v = (p: Point3) => new THREE.Vector3(...p);

// Keep all timbers, planting and glazing in the same batches. Grain runs
// up the shaft while the smaller-scale flecks break up the planted rims.
function woodlandMaterial() {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 timberPoint; varying vec2 finishMask;\n';
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      timberPoint = position;
      finishMask = uv;
    `,
      );
    shader.fragmentShader =
      varying +
      `
      float timberHash(vec2 st) {
        vec3 p = fract(vec3(st.xyx) * vec3(.1031,.1030,.0973));
        p += dot(p,p.yzx + 33.33);
        return fract((p.x + p.y)*p.z);
      }
      float timberNoise(vec2 p) {
        vec2 cell = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(timberHash(cell),timberHash(cell+vec2(1.,0.)),f.x),
                   mix(timberHash(cell+vec2(0.,1.)),timberHash(cell+1.),f.x),f.y);
      }
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 p = timberPoint;
      vec2 knots = p.xz + .12*sin(p.y*1.6 + 2.*p.zx) + .028*cos(4.2*p.y + 5.*p.xz);
      float grain = timberNoise(knots*7.)*2. - 1.;
      float leaf = timberNoise((p.xz + p.y*vec2(.61,-.82))*12.)*2. - 1.;
      float detail = 1. - smoothstep(.025,.16,length(fwidth(p)));
      float dappling = timberNoise(p.xz*1.45+p.y*.38)*2. - 1.;
      float bark = max(finishMask.x,0.);
      float lawn = max(-finishMask.x,0.);
      diffuseColor.rgb *= 1. + .28*dappling + detail*(.58*bark*grain + .67*lawn*leaf);
      float mossRun=smoothstep(.12,.89,dappling+.31*grain+.1*leaf*detail);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.054,.136,.033),bark*mossRun*.69);
      diffuseColor.rgb += bark*smoothstep(.56,1.,dappling + .32*grain*detail)*vec3(.05,.117,.009);
    `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
      #include <emissivemap_fragment>
      totalEmissiveRadiance += finishMask.y * diffuseColor.rgb;
    `,
        );
  };
  return material;
}

class Sculpture {
  private positions: number[] = [];
  private tints: number[] = [];
  private finishes: number[] = [];
  private faces: number[] = [];

  vertex(p: Point3, ink: Ink, shade: number) {
    const tint = color(ink, shade);
    const i = this.positions.length / 3;
    this.positions.push(...p);
    this.finishes.push(
      ink === bark || ink === woven ? 1 : ink === moss || ink === needle ? -1 : 0,
      ink === amber ? 1.22 : ink === brass || ink === blossom ? 0.21 : ink === moss ? 0.14 : 0,
    );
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
      const tangent = v(points[Math.min(i + 1, points.length - 1)])
        .sub(v(points[Math.max(0, i - 1)]))
        .normalize();
      if (Math.abs(axis.dot(tangent)) > 0.96) {
        if (Math.abs(tangent.x) < 0.8) axis.set(1, 0, 0);
        else axis.set(0, 0, 1);
      }
      axis.addScaledVector(tangent, -axis.dot(tangent)).normalize();
      const cross = tangent.clone().cross(axis);
      return Array.from({ length: sides }, (_, j) => {
        const angle = (j * tau) / sides;
        const texture = pick(seed, j, 0);
        const radius = radii[i] * (0.84 + 0.26 * texture + 0.06 * Math.sin(i * 1.49 + angle * 4));
        const pos = v(p)
          .addScaledVector(axis, radius * Math.cos(angle))
          .addScaledVector(cross, radius * Math.sin(angle));
        return this.vertex(
          pos.toArray(),
          ink,
          0.14 + 0.57 * texture + 0.18 * Math.cos(angle + 0.8) + 0.09 * pick(seed + i, j, 9),
        );
      });
    });
    for (let i = 1; i < brush.length; i++)
      for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides;
        this.face(brush[i - 1][j], brush[i - 1][k], brush[i][j]);
        this.face(brush[i - 1][k], brush[i][k], brush[i][j]);
      }
    const last = brush[brush.length - 1];
    for (let j = 1; j < sides - 1; j++) this.face(last[0], last[j], last[j + 1]);
  }

  // An incomplete ring leaves a real opening between the last two ribs.
  shell(
    at: Point3,
    profile: readonly Ring[],
    sides: number,
    yaw: number,
    ink: Ink,
    seed: number,
    roughness = 0.05,
    panels = sides,
  ) {
    const rings = profile.map(([h, width, depth], i) =>
      Array.from({ length: sides }, (_, j) => {
        const angle = yaw + (j * tau) / sides;
        const plait = pick(seed, j, 1);
        const shape = 1 + roughness * (2 * plait - 1);
        return this.vertex(
          [at[0] + width * shape * Math.cos(angle), at[1] + h, at[2] + depth * shape * Math.sin(angle)],
          ink,
          0.2 + 0.28 * plait + (0.32 * i) / (profile.length - 1) + 0.1 * pick(seed + i, j, 2),
        );
      }),
    );
    for (let i = 1; i < rings.length; i++)
      for (let j = 0; j < panels; j++) {
        const k = (j + 1) % sides;
        this.face(rings[i - 1][j], rings[i][j], rings[i - 1][k]);
        this.face(rings[i - 1][k], rings[i][j], rings[i][k]);
      }
    return rings;
  }

  strip(a: readonly Point3[], b: readonly Point3[], ink: Ink, shade: number) {
    const left = a.map((p) => this.vertex(p, ink, shade));
    const right = b.map((p) => this.vertex(p, ink, shade + 0.07));
    for (let i = 1; i < a.length; i++) {
      this.face(left[i - 1], left[i], right[i - 1]);
      this.face(right[i - 1], left[i], right[i]);
    }
  }

  floor(outline: readonly Point3[], center: Point3, finish = sapwood) {
    const middle = this.vertex(center, finish, 0.58);
    const edge = outline.map((p) => this.vertex(p, finish, 0.44));
    for (let i = 0; i < outline.length; i++) this.face(middle, edge[(i + 1) % outline.length], edge[i]);
  }

  leaf(a: Point3, b: Point3, width: number, ink: Ink, shade: number) {
    const dx = b[0] - a[0],
      dz = b[2] - a[2],
      reach = Math.max(0.01, Math.hypot(dx, dz));
    const mid: Point3 = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5];
    const fold = this.vertex([mid[0], mid[1] + width * 0.35, mid[2]], ink, shade + 0.14);
    const root = this.vertex(a, ink, shade * 0.7),
      tip = this.vertex(b, ink, shade + 0.1);
    const left = this.vertex(
      [mid[0] - (dz * width) / reach, mid[1], mid[2] + (dx * width) / reach],
      ink,
      shade,
    );
    const right = this.vertex(
      [mid[0] + (dz * width) / reach, mid[1], mid[2] - (dx * width) / reach],
      ink,
      shade * 0.78,
    );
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
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.finishes, 2));
    geometry.setIndex(this.faces);
    geometry.computeVertexNormals();
    const surface = new THREE.Mesh(geometry, material);
    surface.name = name;
    surface.castShadow = surface.receiveShadow = true;
    group.add(surface);
  }
}

function groundPaint(group: THREE.Group, height: Sample, dry: Sample) {
  const positions: number[] = [],
    tints: number[] = [];

  function triangle(
    [a, b, c]: readonly Point[],
    colors: readonly THREE.Color[],
    alpha: readonly number[],
    lift: number,
  ) {
    if ([a, b, c].some((p) => dry(...p) < 0.06)) return;
    for (const [i, [x, z]] of [a, b, c].entries()) {
      const ink = colors[i];
      positions.push(x, height(x, z) + lift, z);
      tints.push(ink.r, ink.g, ink.b, alpha[i]);
    }
  }

  function wash(at: Point, rx: number, rz: number, ink: Ink, opacity: number, seed: number, lift = 0.1) {
    const sides = rx < 4 ? 9 : 16,
      rings = rx < 4 ? 2 : 4;
    const paint = color(ink, 0.13),
      light = color(ink, 0.78);
    const ripple = Array.from({ length: sides }, (_, i) => 0.82 + 0.25 * pick(seed, i, 3));
    const ring = (r: number, i: number): Point => [
      at[0] + rx * r * ripple[i] * Math.cos((i * tau) / sides),
      at[1] + rz * r * ripple[i] * Math.sin((i * tau) / sides),
    ];
    const pigment = ([x, z]: Point) => paint.clone().lerp(light, 0.58 + paperNoise(x * 0.27, z * 0.27) * 0.8);
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides;
        const a = ring(j / rings, i),
          b = ring((j + 1) / rings, i),
          c = ring((j + 1) / rings, k),
          d = ring(j / rings, k);
        const near = opacity * (1 - j / rings) ** 0.8,
          far = opacity * (1 - (j + 1) / rings) ** 0.8;
        triangle([a, c, b], [pigment(a), pigment(c), pigment(b)], [near, far, far], lift);
        if (j) triangle([a, d, c], [pigment(a), pigment(d), pigment(c)], [near, near, far], lift);
      }
  }

  function trail(points: readonly Point[], halfWidth: number) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const length = curve.getLength(),
      steps = Math.ceil(length / 0.6);
    const edges = [-1, -0.56, 0.03, 0.57, 1],
      density = [0, 0.43, 0.65, 0.46, 0];
    const tints = edges.map((t) => color(['#655232', '#e8b970'], 0.64 - Math.abs(t) * 0.45));
    let previous: Point[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        point = curve.getPointAt(t),
        tangent = curve.getTangentAt(t);
      const width = halfWidth * (1 + 0.47 * paperNoise(point.x * 0.31, point.z * 0.31));
      const current = edges.map(
        (d): Point => [point.x + tangent.z * d * width, point.z - tangent.x * d * width],
      );
      if (i)
        for (let j = 1; j < edges.length; j++) {
          const fade = THREE.MathUtils.smoothstep(i - 1, 0, 6),
            nextFade = THREE.MathUtils.smoothstep(i, 0, 6);
          triangle(
            [previous[j - 1], current[j - 1], previous[j]],
            [tints[j - 1], tints[j - 1], tints[j]],
            [density[j - 1] * fade, density[j - 1] * nextFade, density[j] * fade],
            0.126,
          );
          triangle(
            [previous[j], current[j - 1], current[j]],
            [tints[j], tints[j - 1], tints[j]],
            [density[j] * fade, density[j - 1] * nextFade, density[j] * nextFade],
            0.126,
          );
        }
      previous = current;
    }
  }

  function finish() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(tints, 4));
    const material = new THREE.MeshBasicMaterial({
      side: THREE.DoubleSide,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const soil = new THREE.Mesh(geometry, material);
    soil.name = 'Forest floor and paths';
    group.add(soil);
  }
  return { wash, trail, finish };
}

function stem(tree: Pine, base: number, t: number): Point3 {
  const bow = Math.sin(t * tau) * tree.radius * 0.46;
  return [
    tree.at[0] + tree.lean[0] * t ** 1.3 + bow,
    base + tree.tall * t,
    tree.at[1] + tree.lean[1] * t ** 1.3 - 0.47 * bow,
  ];
}

function oldPine(
  wood: Sculpture,
  leaves: Sculpture,
  tree: Pine,
  base: number,
  seed: number,
  height: Sample,
  dry: Sample,
  housed: boolean,
) {
  const {
    at: [x, z],
    radius,
    reach: crown,
  } = tree;
  const shaft = (t: number) => stem(tree, base, t);
  const taper = housed ? [0.82, 0.79, 0.79, 0.95, 0.83] : [1.92, 1.34, 1.08, 0.97, 0.8];
  wood.branch(
    [[x, base - 0.36, z], ...[0.055, 0.14, 0.26, 0.43, 0.57, 0.68, 0.79, 0.89, 1.02].map(shaft)],
    [...taper, 0.69, 0.59, 0.47, 0.31, 0.028].map((r) => radius * r),
    bark,
    20,
    seed,
  );

  // Long lateral leaders divide well below the crown. Sweep them away
  // from the southern opening so the house and the stair remain legible.
  const wide = radius > 1.8;
  const arms = wide ? [3.34, -0.24, 4.8, 2.92, 0.36] : [3.46, 5.86, 4.5];
  for (const [i, a] of arms.entries()) {
    const angle = a + 0.48 * (pick(seed, i, 6) - 0.5);
    const start = shaft((wide ? 0.36 : 0.59) + i * 0.074);
    const span = crown * (wide ? 1.03 : 0.92);
    const along = (t: number, lift: number, side = 0) =>
      move(
        start,
        span * (t * Math.cos(angle) - side * Math.sin(angle)),
        lift * span,
        span * (t * Math.sin(angle) + side * Math.cos(angle)),
      );
    const bough = [
      start,
      along(0.16, 0.24),
      along(0.34, 0.37, 0.06),
      along(0.58, 0.44, 0.03),
      along(0.83, 0.48, -0.04),
      along(1, 0.65),
    ];
    wood.branch(
      bough,
      [0.47, 0.36, 0.26, 0.17, 0.09, 0.026].map((k) => k * radius),
      bark,
      8,
      seed + i,
    );
    for (const sign of [-1, 1]) {
      const tip = along(0.79, 0.78, sign * 0.42);
      wood.branch(
        [bough[2], along(0.52, 0.49, sign * 0.19), along(0.63, 0.67, sign * 0.28), tip],
        [0.19, 0.14, 0.079, 0.018].map((k) => k * radius),
        bark,
        5,
        seed + i + 1,
      );
    }
    for (let j = 0; j < 19; j++) {
      const t = 0.52 + 0.52 * pick(seed + i, j, 6),
        side = (pick(seed + i, j, 5) - 0.5) * 0.75;
      const h = 0.44 + 0.22 * t + Math.abs(side) * 0.46;
      const origin = along(t, h - 0.11, side * 0.79);
      const tip = along(t + 0.19, h + 0.09 * pick(seed + i, j, 3), side * 1.51);
      const light = 0.35 + 0.36 * pick(seed + i, j, 7);
      leaves.leaf(origin, tip, span * 0.125, needle, light);
      leaves.leaf(origin, move(tip, 0.22, -0.42, 0.18), span * 0.09, needle, light * 0.62);
      if (j % 3 === 0) leaves.leaf(origin, move(tip, -0.23, -0.24, -0.49), span * 0.102, moss, light * 0.91);
    }
  }
  // When the trunk forms a house, its buttresses replace the exposed roots.
  if (!housed)
    for (let i = 0; i < 8; i++) {
      const angle = (i * tau) / 8 + 0.22 * pick(seed, i, 3),
        span = radius * (2.8 + 1.9 * pick(seed, i, 2));
      const roots = [0.17, 0.46, 0.75, 1].map((t, j): Point3 => {
        const a = angle + 0.19 * Math.sin(Math.PI * t);
        const tx = x + Math.cos(a) * span * t,
          tz = z + Math.sin(a) * span * t;
        return [tx, height(tx, tz) + radius * [1.76, 0.56, 0.15, -0.14][j], tz];
      });
      if (roots.every(([x, , z]) => dry(x, z) > 0.1))
        wood.branch(roots, [radius * 0.68, radius * 0.43, radius * 0.22, 0.045], bark, 7, seed + i);
    }
  for (let tier = 0; tier < 5; tier++) {
    const t = 0.735 + tier * 0.057,
      [a, y, b] = shaft(t),
      span = crown * (1 - tier * 0.17);
    for (let i = 0; i < 7; i++) {
      const angle = (i * tau) / 7 + tier * 0.39 + pick(seed + tier, i, 0) * 0.34;
      const reach = span * (0.73 + pick(seed + tier, i, 1) * 0.35);
      const dx = Math.cos(angle) * reach,
        dz = Math.sin(angle) * reach;
      wood.branch(
        [
          [a, y - 0.24, b],
          [a + dx * 0.55, y + 0.09, b + dz * 0.55],
          [a + dx, y + 0.49, b + dz],
        ],
        [0.15 * (1 - tier * 0.13), 0.073, 0.013],
        bark,
        5,
        seed + i,
      );
      leaves.leaf(
        [a + dx * 0.13, y - 0.16, b + dz * 0.13],
        [a + dx * 1.08, y + 0.38, b + dz * 1.08],
        reach * 0.26,
        needle,
        0.37 + tier * 0.054,
      );
      leaves.leaf(
        [a + dx * 0.31, y + 0.35, b + dz * 0.31],
        [a + dx * 0.89, y + 0.78, b + dz * 0.89],
        reach * 0.22,
        needle,
        0.45 + tier * 0.066,
      );
      for (let j = 0; j < 4; j++) {
        const step = 0.29 + j * 0.18,
          skew = (j % 2 ? 1 : -1) * (0.53 - step * 0.29);
        const start: Point3 = [a + dx * step, y + 0.36 + step * 0.18, b + dz * step];
        const end: Point3 = [
          start[0] + dx * 0.27 - dz * skew,
          start[1] + 0.39 + pick(seed + i, j, 5) * 0.6,
          start[2] + dz * 0.27 + dx * skew,
        ];
        const shade = 0.2 + tier * 0.07 + pick(seed + i, j, 2) * 0.37;
        leaves.leaf(start, end, reach * (0.165 - tier * 0.013), needle, shade);
        leaves.leaf(
          [start[0], start[1] - 0.38, start[2]],
          [end[0] + 0.15, end[1] - 0.54, end[2]],
          reach * 0.127,
          needle,
          shade * 0.71,
        );
      }
    }
  }
}

const move = ([x, y, z]: Point3, dx: number, dy: number, dz: number): Point3 => [x + dx, y + dy, z + dz];
const blend = (a: Point3, b: Point3, t: number): Point3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

// The tread, its two stringers and both rails use the same cross-sections.
// Keeping the section explicit also lets the stair wrap a leaning trunk.
type Section = (offset: number, lift: number) => Point3;

function walk(mesh: Sculpture, sections: Section[], width: number, stairs: boolean, outerOnly = false) {
  const ends = [-width, width];
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1],
      b = sections[i];
    const rise = stairs ? b(0, 0)[1] - a(0, 0)[1] : 0;
    const tread = (s: Section, h: number) => ends.map((d) => s(d, h));
    const bottom = tread(a, -0.18),
      top = tread(b, -0.18);
    const start = tread(a, rise),
      finish = tread(b, 0);
    if (stairs) mesh.strip(tread(a, 0), start, woven, 0.36);
    mesh.strip(start, finish, sapwood, 0.56 + 0.09 * pick(14, i, 0));
    mesh.strip(top, bottom, bark, 0.25);
    for (const j of [0, 1]) {
      mesh.strip([bottom[j], top[j]], [start[j], finish[j]], woven, 0.52);
    }
  }
  for (const d of outerOnly ? [width] : ends) {
    const rail = sections.map((s) => s(d, 0.72));
    const edge = sections.map((s) => s(d, -0.13));
    mesh.branch(
      edge,
      edge.map(() => 0.092),
      bark,
      5,
      187,
    );
    mesh.branch(
      rail,
      rail.map(() => 0.049),
      sapwood,
      5,
      185,
    );
    for (let j = 0; j < sections.length; j += 3) {
      const a = sections[j],
        b = sections[Math.min(j + 3, sections.length - 1)];
      mesh.branch([a(d, -0.1), a(d * 1.12, 0.32), rail[j]], [0.068, 0.044, 0.038], woven, 4, 181);
      if (a === b || outerOnly) continue;
      const curl = [
        [0, 0.03],
        [0.14, 0.38],
        [0.36, 0.59],
        [0.68, 0.63],
        [0.89, 0.43],
        [0.8, 0.21],
        [0.54, 0.19],
        [0.48, 0.34],
        [0.61, 0.38],
      ];
      mesh.branch(
        curl.map(([t, h]) => blend(a(d, h), b(d, h), t)),
        [0.049, 0.044, 0.041, 0.039, 0.036, 0.031, 0.03, 0.027, 0.02],
        brass,
        4,
        183,
      );
      if (!stairs) hangingGarden(mesh, (t) => blend(a(d, -0.09), b(d, -0.09), t), j, 7);
    }
  }
}

function crossing(mesh: Sculpture, a: Point3, b: Point3, bend: number, arch = 0) {
  const steps = arch ? 18 : Math.max(6, Math.ceil((b[1] - a[1]) / 0.54) * 3);
  const line = (t: number): Point3 => {
    const point = blend(a, b, t);
    // Turn into the first south landing squarely to keep its rail clear.
    if (bend === 0)
      return [a[0] + (b[0] - a[0]) * Math.sin((t * Math.PI) / 2), point[1], a[2] + (b[2] - a[2]) * t * t];
    return move(point, 0, arch * Math.sin(Math.PI * t), bend * Math.sin(Math.PI * t) ** 2);
  };
  const sections = Array.from({ length: steps + 1 }, (_, i): Section => {
    const t = i / steps,
      point = line(t),
      tangent = v(line(t + 0.001)).sub(v(line(t - 0.001)));
    tangent.y = 0;
    tangent.normalize();
    return (d, h) => move(point, -tangent.z * d, h, tangent.x * d);
  });
  walk(mesh, sections, 0.54, !arch);
}

function fork(mesh: Sculpture, tree: Pine, height: Sample, end: Point3) {
  const grade = height(...tree.at),
    rise = end[1] - grade;
  const start = stem(tree, grade, Math.max(0.015, (rise - 3.2) / tree.tall));
  const length = Math.hypot(end[0] - start[0], end[2] - start[2]);
  const bow = Math.min(1.2, rise * 0.33);
  const limb = Array.from({ length: 8 }, (_, i): Point3 => {
    const t = i / 7;
    return move(blend(start, end, t), 0, bow * Math.sin(Math.PI * t) * (1 - t * 1.1), 0);
  });
  mesh.branch(limb, [0.7, 0.62, 0.46, 0.38, 0.29, 0.23, 0.21, 0.16], bark, 8, 162);
  if (length < 1.1) return;
  const side = v(end).sub(v(start));
  for (const sign of [-1, 1]) {
    const tip = move(end, ((sign * side.z) / length) * 1.12, 0, ((-sign * side.x) / length) * 1.12);
    mesh.branch(
      [
        limb[2],
        move(blend(limb[2], tip, 0.36), 0, -0.22, 0),
        move(blend(limb[2], tip, 0.73), 0, -0.14, 0),
        tip,
      ],
      [0.25, 0.19, 0.135, 0.095],
      woven,
      6,
      169,
    );
  }
}

function hangingGarden(leafage: Sculpture, edge: (t: number) => Point3, seed: number, count: number) {
  for (let i = 0; i < count; i++) {
    const root = edge((i + pick(seed, i, 1)) / count);
    const a = pick(seed, i, 2) * tau;
    const length = 0.14 + 0.44 * pick(seed, i, 3) + (i % 9 === 2 ? 0.58 : 0);
    const dx = Math.cos(a) * 0.26,
      dz = Math.sin(a) * 0.26;
    const tip = move(root, dx, length * 0.55, dz);
    leafage.leaf(root, tip, 0.105, moss, 0.37 + 0.5 * pick(seed, i, 4));
    leafage.leaf(root, move(root, -0.6 * dz, -length, 0.6 * dx), 0.12, needle, 0.43);
    if (i % 4 === 0)
      leafage.leaf(
        move(tip, -0.07, -0.06, -0.08),
        move(tip, 0.09, 0.03, 0.07),
        0.092,
        i % 3 ? blossom : brass,
        0.68,
      );
  }
}

// Facets are open between the roots. A recessed window sits behind each
// arch except at the two entrances, where the floor carries through.
function hexDwelling(mesh: Sculpture, foliage: Sculpture, at: Point3, tree: Pine) {
  const corner = (i: number, radius: number, y: number) =>
    move(at, radius * Math.cos((i * tau) / 6), y, 0.88 * radius * Math.sin((i * tau) / 6));
  for (const upper of [false, true]) {
    const radius = upper ? 2.96 : 3.92,
      bottom = upper ? 3.32 : 0.18,
      tall = upper ? 3.07 : 2.84;
    const eave = radius + 0.88,
      top = bottom + tall;
    const ring = (r: number, h: number) => Array.from({ length: 6 }, (_, j) => corner(j, r, h));
    mesh.floor(ring(radius, top + 0.3), move(at, 0, top + 0.3, 0), thatch);
    if (!upper) {
      mesh.floor(ring(radius, bottom), move(at, 0, bottom, 0));
      mesh.shell(
        at,
        [
          [-0.84, radius, 0.88 * radius],
          [bottom, radius, 0.88 * radius],
        ],
        6,
        0,
        bark,
        17,
        0,
      );
    }
    for (let j = 0; j < 6; j++) {
      const door = j === (upper ? 0 : 1) || (upper && j === 3);
      const bay = (t: number, y: number, r = radius) =>
        blend(corner(j, r, bottom + y), corner(j + 1, r, bottom + y), t);
      const opening = door ? 0.24 : 0.411;
      const curve = (i: number) => {
        const a = (Math.PI * i) / 10;
        return bay(0.5 - opening * Math.cos(a), tall * (0.53 + 0.43 * Math.sin(a)));
      };
      const arch = Array.from({ length: 11 }, (_, i) => curve(i));
      const sill = door ? 0 : 0.14 * tall;
      const left = bay(0.5 - opening, sill),
        right = bay(0.5 + opening, sill);
      mesh.strip(
        arch,
        arch.map(([x, , z]): Point3 => [x, at[1] + top, z]),
        woven,
        0.46,
      );
      for (const sign of [-1, 1]) {
        const jamb = (t: number) => [bay(0.5 + t * sign, 0), bay(0.5 + t * sign, tall)];
        mesh.strip(jamb(0.5), jamb(opening), woven, 0.47);
      }
      if (!door) {
        mesh.strip([bay(0.5 - opening, 0), bay(0.5 + opening, 0)], [left, right], bark, 0.56);
        const pane = [left, ...arch, right].map((p) => blend(p, [at[0], p[1], at[2]], 0.055));
        mesh.strip([left, ...arch, right], pane, bark, 0.1);
        const mid = mesh.vertex(bay(0.5, tall * 0.4, radius * 0.945), j % 3 === 1 ? amber : recess, 0.33);
        const glass = pane.map((p, i) => mesh.vertex(p, recess, i < 2 || i > 10 ? 0.3 : 0.85));
        for (let i = 0; i < glass.length; i++) mesh.face(mid, glass[i], glass[(i + 1) % glass.length]);
        mesh.branch([bay(0.5, sill), bay(0.5, tall * 0.5), arch[5]], [0.079, 0.052, 0.04], brass, 5, j);
        for (const sign of [-1, 1]) {
          for (const [y, span] of [
            [0.18, 0.38],
            [0.51, 0.35],
          ]) {
            const scroll = [
              [0, 0],
              [0.09, 0.24],
              [0.26, 0.42],
              [0.31, 0.71],
              [0.23, 0.95],
              [0.1, 0.9],
              [0.064, 0.62],
              [0.14, 0.51],
              [0.175, 0.62],
            ];
            mesh.branch(
              scroll.map(([d, h]) => bay(0.5 + d * sign, tall * (y + h * span))),
              [0.065, 0.052, 0.048, 0.04, 0.036, 0.033, 0.032, 0.029, 0.023],
              brass,
              4,
              j,
            );
          }
        }
      } else {
        if (!upper) {
          // Recess the face behind the roots. The threshold follows the
          // curve as the stair flares out toward the clearing.
          const behind = (p: Point3) => blend(p, [at[0], p[1], at[2]], 0.135);
          const frame = [left, ...arch, right],
            inner = frame.map(behind);
          mesh.strip(frame, inner, bark, 0.19);
          for (const sign of [-1, 1]) {
            const leaf = (t: number, y: number) =>
              bay(0.5 + sign * (opening - 0.06 * t), tall * y, radius - 0.37 - 0.73 * t);
            mesh.strip([leaf(0, 0), leaf(1, 0)], [leaf(0, 0.56), leaf(1, 0.64)], woven, 0.17);
            const scroll = [
              [0.012, 0.06],
              [0.024, 0.53],
              [0.15, 0.72],
              [0.14, 0.82],
              [0.06, 0.8],
              [0.051, 0.72],
              [0.092, 0.68],
            ];
            mesh.branch(
              scroll.map(([t, y]) => leaf(0.22 + 4 * t, 0.65 * y)),
              [0.05, 0.046, 0.041, 0.038, 0.034, 0.029, 0.022],
              brass,
              5,
              j,
            );
          }
          for (let k = 0; k < 4; k++) {
            const y = 0.036 - 0.14 * k;
            const steps = (d: number, h: number) =>
              Array.from({ length: 9 }, (_, i) =>
                bay(0.5 + (i - 4) * (0.067 + 0.009 * k), h, radius + d + 0.12 * Math.sin((i * Math.PI) / 8)),
              );
            const nose = steps(0.41 + 0.41 * k, y);
            mesh.strip(steps(k * 0.41 - 0.16, y), nose, sapwood, 0.43);
            mesh.strip(nose, steps(0.41 + 0.41 * k, y - 0.16), bark, 0.32);
          }
        }
        // Overhead pendant hangs clear of the entrance.
        const lantern = move(arch[5], 0, -0.21, 0.07);
        mesh.branch([arch[5], lantern, move(lantern, 0, -0.15, 0)], [0.048, 0.155, 0.01], amber, 6, j);
      }
      mesh.branch(
        [left, ...arch, right],
        [0.17, 0.126, 0.115, 0.105, 0.095, 0.09, 0.083, 0.09, 0.095, 0.105, 0.115, 0.126, 0.17],
        bark,
        6,
        j,
      );
      const foot = upper ? bottom - 0.05 : -0.36;
      const root = [
        corner(j, radius + (upper ? (j === 0 ? 0.36 : 0.86) : 1.25), foot),
        corner(j, radius + 0.36, bottom + 0.3),
        corner(j, radius + 0.08, bottom + tall * 0.38),
        corner(j, radius + 0.04, bottom + tall * 0.75),
        corner(j, eave - 0.2, top),
      ];
      mesh.branch(root, [0.23, 0.39, 0.33, 0.27, 0.31], bark, 8, 24 + j);
      for (const sign of [-1, 1]) {
        const limb = [
          corner(j, radius + 0.13, bottom + tall * 0.81),
          corner(j, radius + 0.39, bottom + 0.55),
          corner(j + sign * 0.09, radius + 0.64, bottom + 0.14),
          corner(j + sign * 0.21, radius + (upper ? 0.79 : 1.52), foot),
        ];
        mesh.branch(limb, [0.17, 0.22, 0.18, 0.052], woven, 6, 39 + j + sign);
      }

      // The roof grows from a faceted wall into broad, scalloped turf.
      // Keep the east landing level and free of planting under the bridge.
      const garden = (t: number, f: number) => {
        const scallop = Math.sin(t * Math.PI);
        const wave = 0.1 * Math.sin((t + j) * tau * 1.5) + 0.14 * Math.sin(((j + t) * tau) / 1.5);
        const reach = eave + 0.76 * scallop + wave + 0.16 * Math.sin((j + t) * 4.33);
        return bay(t, tall + 0.3 + f * (wave + 0.21 * scallop), radius + f * (reach - radius));
      };
      const points = Array.from({ length: 13 }, (_, i) => i / 12);
      const lip = points.map((t) => garden(t, 1));
      const underside = lip.map((p, i) => move(p, 0, -0.34 - 0.12 * pick(48 + j, i, 1), 0));
      mesh.strip(
        points.map((t) => bay(t, tall)),
        underside,
        bark,
        0.21,
      );
      mesh.strip(underside, lip, needle, 0.55);
      mesh.strip(
        points.map((t) => garden(t, 0)),
        points.map((t) => garden(t, 0.62)),
        moss,
        0.42,
      );
      mesh.strip(
        points.map((t) => garden(t, 0.62)),
        lip,
        moss,
        0.68 + 0.18 * pick(34, j, 4),
      );
      const leftEnd = !upper && j === 0 ? 3 : 0,
        rightEnd = !upper && j === 5 ? 10 : 13;
      if (!upper && j !== 0 && j !== 5) hangingGarden(foliage, (t) => garden(t, 0.42), 62 + j, 38);
      mesh.branch(
        lip.slice(leftEnd, rightEnd),
        points.slice(leftEnd, rightEnd).map((t) => 0.12 + 0.11 * pick(5 + j, t * 12, 1)),
        moss,
        5,
        45 + j,
      );
      hangingGarden(foliage, (t) => garden((leftEnd + (rightEnd - leftEnd - 1) * t) / 12, 0.98), 23 + j, 42);
      if (upper) {
        const swell = [
          corner(j, 2.93, top + 0.19),
          corner(j, 2.02, top + 0.49),
          corner(j + 0.12, 1.61, top + 1.37),
          move(stem(tree, at[1], 0.47), Math.cos((j * tau) / 6) * 0.81, 0, Math.sin((j * tau) / 6) * 0.81),
        ];
        mesh.branch(swell, [0.34, 0.59, 0.48, 0.19], bark, 8, 36 + j);
        hangingGarden(foliage, (t) => garden(t, 0.49), 36 + j, 25);
      }
    }
  }
  mesh.shell(
    at,
    [
      [6.43, 3.24, 2.76],
      [6.88, 2.16, 1.82],
      [7.44, 1.74, 1.52],
      [8.99, 1.13, 1.14],
    ],
    18,
    0,
    bark,
    54,
  );
  for (let k = 0; k < 9; k++) {
    const a = (k * tau) / 9;
    const line = (i: number): Point3 => {
      const root = stem(tree, at[1], 0.29 + i * 0.025);
      const radius = tree.radius * (1.14 - 0.075 * i);
      return move(root, radius * Math.cos(a + i * 0.17), 0, radius * Math.sin(a + i * 0.17));
    };
    const vine = Array.from({ length: 7 }, (_, i) => line(i));
    mesh.branch(vine, [0.22, 0.18, 0.16, 0.13, 0.11, 0.06, 0.02], needle, 4, 72 + k);
    hangingGarden(foliage, (t) => line(t * 6), 34 + k, 12);
  }
}

function westernWalk(mesh: Sculpture, plants: Sculpture, tree: Pine, floor: number, at: Point3) {
  // The west landing passes behind the main trunk under a fan of live ribs.
  const h = at[1] + 1.62,
    base = stem(tree, floor, (h - floor) / tree.tall);
  const deck = move(base, 0, h - base[1], 0);
  const radial = (a: number, r: number, y: number) => move(deck, r * Math.cos(a), y, r * Math.sin(a));
  const ring = Array.from({ length: 16 }, (_, i) => radial((i * tau) / 16, 2.52, 0));
  mesh.floor(ring, deck, sapwood);
  mesh.shell(
    deck,
    [
      [-1.25, 0.83, 0.78],
      [-0.5, 1.58, 1.47],
      [-0.08, 2.55, 2.55],
      [0, 2.53, 2.53],
    ],
    16,
    0,
    bark,
    71,
  );
  const rim = Array.from({ length: 14 }, (_, i) => radial(((i + 5) * tau) / 16, 2.32, 0.72));
  mesh.branch(
    rim,
    rim.map(() => 0.064),
    sapwood,
    5,
    22,
  );
  for (let i = 5; i < 19; i++) {
    const a = (i * tau) / 16;
    mesh.branch([radial(a, 2.31, 0), radial(a, 2.31, 0.73)], [0.094, 0.056], brass, 4, i);
    if (i % 2 === 0)
      mesh.branch(
        [radial(a, 1.88, 0), radial(a, 1.96, 1.49), radial(a + 0.1, 1.44, 2.2), radial(a + 0.2, 0.83, 2.46)],
        [0.175, 0.12, 0.084, 0.049],
        woven,
        5,
        i,
      );
  }
  mesh.shell(
    deck,
    [
      [1.91, 2.39, 2.46],
      [2.06, 2.46, 2.36],
      [2.55, 1.24, 1.24],
      [3.39, 0.71, 0.74],
    ],
    16,
    0,
    moss,
    34,
    0.12,
  );
  hangingGarden(plants, (t) => radial(t * tau, 2.37, 2.02), 36, 66);
  crossing(mesh, at, radial(1.35, 2.06, 0), -0.43);
}

// The five galleries alternate across their supporting pines. Each half
// flight changes side, leaving the previous arrival clear on the landing.
function gallery(mesh: Sculpture, at: Point3, gates: number[]) {
  const rim = [
    [2.1, 0.58],
    [2.1, 1.92],
    [0.67, 2.24],
    [-0.67, 2.24],
    [-2.1, 1.92],
    [-2.1, 0.58],
    [-2.26, 0],
    [-2.1, -0.58],
    [-2.1, -1.92],
    [-0.67, -2.24],
    [0.67, -2.24],
    [2.1, -1.92],
    [2.1, -0.58],
    [2.26, 0],
  ];
  const ring = (r: number, h: number) => rim.map(([x, z]) => move(at, x * r, h, z * r));
  const base = ring(0.65, -0.38),
    mid = ring(1.04, -0.12),
    floor = ring(1, 0);
  const loop = (points: Point3[]) => [...points, points[0]];
  mesh.floor(floor, at);
  mesh.strip(loop(base), loop(mid), bark, 0.48);
  mesh.strip(loop(mid), loop(floor), thatch, 0.68);
  mesh.floor(base, move(at, 0, -0.55, 0));
  for (const [i, a] of floor.entries()) {
    const b = floor[(i + 1) % floor.length];
    mesh.branch([mid[i], move(a, 0, 0.53, 0)], [0.088, 0.043], bark, 5, i);
    if (gates.includes(i)) continue;
    hangingGarden(mesh, (t) => blend(a, b, t), 48 + i, 6);
    if (i === 1 || i === 10) {
      const lamp = move(a, 0, 0.55, 0);
      mesh.branch([lamp, move(lamp, 0, 0.18, 0), move(lamp, 0, 0.39, 0)], [0.048, 0.115, 0.01], amber, 6, i);
    }
    const lip = [move(a, 0, 0.53, 0), move(blend(a, b, 0.5), 0, 0.46, 0), move(b, 0, 0.53, 0)];
    mesh.branch(lip, [0.054, 0.046, 0.054], sapwood, 4, i + 1);
    mesh.branch([a, move(blend(a, b, 0.5), 0, 0.45, 0), b], [0.051, 0.042, 0.051], woven, 4, i + 2);
  }
}

// A hollow lantern with open bays and upswept leaf ribs. The outer radii
// change independently of the headroom so the low rooms remain usable.
function lantern(mesh: Sculpture, at: Point3, width: number, height: number, seed: number) {
  const sides = 24;
  const point = (j: number, r: number, h: number): Point3 => {
    const a = (tau * (j + 2)) / sides;
    return move(at, r * width * Math.cos(a), h, r * width * 0.84 * Math.sin(a));
  };
  const crown = [
    [1.36, 1.78, 0.72],
    [1.43, 1.93, 0.43],
    [0.92, 2.13, 0.19],
    [0.54, height * 0.43 + 1.14, 0.07],
    [0.17, height - 0.42, 0],
    [0.02, height, 0],
  ];
  const petals = Array.from({ length: sides + 1 }, (_, j) => {
    const pulse = (0.5 + 0.5 * Math.cos((tau * j) / 4)) ** 1.4;
    return crown.map(([r, h, lift]) => {
      const bend = ((h - 1.78) / (height - 1.78)) ** 2;
      return move(point(j, r * (1 + 0.14 * pulse), h + lift * pulse), 0.63 * bend, 0, -0.37 * bend);
    });
  });
  for (let j = 0; j < sides; j++) {
    mesh.strip(petals[j], petals[j + 1], thatch, 0.27 + 0.32 * pick(seed, j, 3));
    if (j % 4) continue;
    const post = [
      point(j, 1.1, 0),
      point(j, 0.94, 0.46),
      point(j, 0.92, 1.18),
      point(j, 1.02, 1.66),
      petals[j][0],
    ];
    mesh.branch(post, [0.18, 0.13, 0.088, 0.14, 0.079], bark, 6, seed + j);
    mesh.branch(petals[j], [0.076, 0.084, 0.072, 0.058, 0.042, 0.017], brass, 5, seed + j);
    const arch = [
      post[1],
      point(j, 1, 1.13),
      point(j + 1, 1, 1.59),
      point(j + 2, 1, 1.78),
      point(j + 3, 1, 1.59),
      point(j + 4, 1, 1.13),
      point(j + 4, 0.94, 0.46),
    ];
    mesh.branch(arch, [0.085, 0.073, 0.068, 0.08, 0.064, 0.075, 0.08], sapwood, 5, seed + j);
    if (j === 4) continue;
    const reveal = arch.map((p) => blend(p, [at[0], p[1], at[2]], 0.084));
    const center = mesh.vertex(
      point(j + 2, 0.925, 0.81),
      j === 0 || j === 8 || j === 16 ? amber : recess,
      0.41,
    );
    const opening = [point(j, 0.89, 0), ...reveal, point(j + 4, 0.89, 0)];
    const rim = opening.map((p) => mesh.vertex(p, recess, 0.86));
    for (let i = 0; i < rim.length; i++) mesh.face(center, rim[i], rim[(i + 1) % rim.length]);
    mesh.branch(
      [point(j + 2, 0.9, 0), point(j + 2, 0.93, 0.94), arch[3]],
      [0.054, 0.048, 0.035],
      woven,
      4,
      seed + j,
    );
  }
}

// Lower floors are open vaulted loggias. The spring of each arch
// divides into two limbs that pick up the actual floor above.
function loggia(mesh: Sculpture, base: Point3, upper: Point3, seed: number) {
  const point = (deck: Point3, j: number, r: number, y: number) =>
    move(deck, Math.cos((tau * j) / 6) * r, y, Math.sin((tau * j) / 6) * r * 0.86);
  for (let j = 0; j < 6; j++) {
    const hip = point(base, j, 1.14, 1.46);
    mesh.branch(
      [
        point(base, j, 1.47, 0),
        point(base, j, 1.24, 0.47),
        hip,
        point(base, j, 1.24, 2.59),
        point(upper, j, 1.49, -0.27),
      ],
      [0.35, 0.25, 0.17, 0.12, 0.26],
      bark,
      7,
      seed + j,
    );
    for (const sign of [-1, 1]) {
      const rib = [
        hip,
        point(base, j + sign * 0.13, 1.09, 2.16),
        point(base, j + sign * 0.31, 1.14, 2.51),
        point(base, j + sign * 0.5, 1.21, 2.74),
        point(upper, j + sign * 0.56, 1.49, -0.24),
      ];
      mesh.branch(rib, [0.124, 0.107, 0.074, 0.089, 0.155], woven, 6, seed + j);
    }
    if (j === 1) continue;
    const a = point(base, j, 1.18, 0.05),
      b = point(base, j + 1, 1.18, 0.05);
    const bow = Array.from({ length: 9 }, (_, i) =>
      move(blend(a, b, i / 8), 0, 0.82 + 0.23 * Math.sin((i * tau) / 8), 0),
    );
    mesh.branch(
      bow,
      bow.map(() => 0.044),
      brass,
      4,
      j,
    );
    hangingGarden(mesh, (t) => blend(a, b, t), seed + j, 8);
  }
  const center = move(upper, 0, -0.44, 0);
  mesh.branch(
    [center, move(center, 0, -0.73, 0), move(center, 0, -1.12, 0), move(center, 0, -1.56, 0)],
    [0.12, 0.07, 0.37, 0.018],
    amber,
    8,
    seed,
  );
}

function branchHouse(
  mesh: Sculpture,
  anchors: readonly Pine[],
  at: Point3,
  height: Sample,
  landing?: Point3,
) {
  const levels = [
    move(at, 3.69, 1.35, -0.16),
    move(at, -4.31, 3.45, -0.16),
    move(at, 3.37, 5.55, -0.64),
    move(at, -3.93, 7.65, 0.24),
    move(at, 2.64, 9.75, -1.08),
  ];
  const gates = [[2, 4], landing ? [0, 4, 11] : [0, 11], [7, 4], [0, 11], [7]];
  for (const [i, level] of levels.entries()) {
    gallery(mesh, level, gates[i]);
    fork(mesh, anchors[i % 2 ? 0 : 2], height, move(level, 0, -0.24, 0));
    fork(mesh, anchors[1], height, move(level, 0.32, -0.22, i === 3 ? -1.32 : -1.03));
    if (i === 0 || i === 1) loggia(mesh, level, levels[i + 2], 90 + i);
    else if (i === 2) crownRoom(mesh, level, 1.32, 3.54);
    else lantern(mesh, level, i === 3 ? 1.26 : 1.51, i === 3 ? 4.16 : 5.03, 90 + i);
    if (!i) continue;
    const direction = i % 2 ? 1 : -1;
    crossing(
      mesh,
      move(levels[i - 1], -2.04 * direction, 0, 1.25 * direction),
      move(level, 2.04 * direction, 0, 1.25 * direction),
      0.55 * direction,
    );
  }
  const approach = move(at, 0.36, 0, 3.37);
  crossing(
    mesh,
    [approach[0], height(approach[0], approach[2]) + 0.02, approach[2]],
    move(levels[0], 0, 0, 2.12),
    0,
  );
  if (landing) crossing(mesh, landing, move(levels[1], -2.04, 0, 1.25), 0.17, 0.75);
}

// The crown rooms have a bowed outline. Eight stems follow the wall
// into the roof and meet above a ring of recessed, almond-shaped lights.
function crownRoom(mesh: Sculpture, at: Point3, width: number, tall: number) {
  const profile: Ring[] = [
    [0, 0.72, 0.72],
    [0.11, 0.96, 0.92],
    [0.34, 1, 0.98],
    [0.59, 0.92, 0.89],
    [0.72, 0.8, 0.77],
  ];
  const cap: Ring[] = [
    [0.59, 1.06, 1.03],
    [0.64, 1.14, 1.08],
    [0.73, 0.88, 0.83],
    [0.86, 0.47, 0.41],
    [1, 0.03, 0.03],
  ];
  const scale = (rings: Ring[]) => rings.map(([h, x, z]): Ring => [h * tall, x * width, z * width]);
  mesh.shell(at, scale(profile), 24, (7 * tau) / 24, woven, 280, 0.016, 22);
  mesh.shell(at, scale(cap), 24, 0, thatch, 281, 0.018);
  function radial(angle: number, radius: number, height: number): Point3 {
    return move(at, Math.cos(angle) * width * radius, height * tall, Math.sin(angle) * width * radius * 0.98);
  }
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) * tau) / 8;
    const rib = [...profile.slice(0, -1), ...cap].map(([y, r]) => radial(angle, r + 0.025, y));
    mesh.branch(rib, [0.16, 0.105, 0.085, 0.117, 0.12, 0.096, 0.082, 0.061, 0.037], bark, 6, 282 + i);
    const opening = angle + tau / 16;
    if (i === 1) {
      const portal = [-1, 1].map((sign) =>
        profile.slice(0, 4).map(([y, r]) => radial(opening + (sign * tau) / 24, r, y)),
      );
      mesh.branch(
        [...portal[0], radial(opening, 0.92, 0.62), ...portal[1].reverse()],
        [0.09, 0.08, 0.07, 0.07, 0.09, 0.07, 0.07, 0.08, 0.09],
        sapwood,
        5,
        284,
      );
      continue;
    }
    const almond = Array.from({ length: 13 }, (_, j) => {
      const a = (tau * j) / 12,
        y = 0.34 + 0.215 * Math.cos(a);
      return radial(opening + 0.235 * Math.sin(a), 1.046 - 0.32 * Math.abs(0.34 - y), y);
    });
    mesh.branch(
      almond,
      almond.map(() => 0.054),
      sapwood,
      5,
      283 + i,
    );
    const center = mesh.vertex(radial(opening, 1.06, 0.34), amber, 0.83);
    const edge = almond.map((p) => mesh.vertex(p, recess, 0.58));
    for (let j = 1; j < edge.length; j++) mesh.face(center, edge[j - 1], edge[j]);
    mesh.branch([almond[0], radial(opening, 1.07, 0.34), almond[6]], [0.048, 0.038, 0.049], woven, 4, i);
  }
}

// The curved stair grows from the trunk itself. The top tread arrives at
// the south edge of one room, then a short rising span leads to the other.
function eyrie(mesh: Sculpture, tree: Pine, height: Sample) {
  const grade = height(...tree.at);
  const rise = 11.82,
    start = height(tree.at[0], tree.at[1] + 4.16) - grade + 0.03;
  const sections = Array.from({ length: 64 }, (_, i): Section => {
    const t = i / 63,
      angle = Math.PI + (t - 1) * tau * 2.25;
    const y = start + (rise - start) * t;
    const center = stem(tree, grade, Math.max(0, y) / tree.tall);
    const radius = 2.32 - 0.56 * t + 1.84 * (1 - THREE.MathUtils.smoothstep(t, 0, 0.19));
    return (d, h) =>
      move(center, (radius + d) * Math.cos(angle), h + Math.min(0, y), (radius + d) * Math.sin(angle));
  });
  walk(mesh, sections, 0.61, true, true);
  for (let i = 0; i < sections.length; i += 3) {
    const r = sections[i],
      root = stem(tree, grade, Math.max(0, ((rise * i) / 63 - 1.23) / tree.tall));
    mesh.branch([root, r(-0.68, -0.42), r(0.44, -0.12)], [0.29, 0.19, 0.09], bark, 6, 250 + i);
  }
  const west = move(sections[63](0, 0), 0, 0, -2.18),
    east = move(west, 6.24, 1.45, 0.25);
  gallery(mesh, west, [2, 11]);
  gallery(mesh, east, [7]);
  for (const room of [west, east]) fork(mesh, tree, height, move(room, 0, -0.24, 0));
  crownRoom(mesh, west, 1.53, 3.72);
  crownRoom(mesh, east, 1.29, 4.98);
  crossing(mesh, move(west, 2.04, 0, -1.25), move(east, -2.04, 0, -1.25), -0.23);
}

function bower(wood: Sculpture, foliage: Sculpture, at: Point, height: Sample) {
  const arches: Point3[][] = [];
  for (let i = 0; i < 5; i++) {
    const run = (i - 2) * 0.73;
    const bow = Array.from({ length: 11 }, (_, j): Point3 => {
      const t = (j * Math.PI) / 10,
        span = Math.cos(t) * (1.32 + 0.14 * (i % 2)) + Math.sin(t * 0.83) * 0.31;
      const x = at[0] + 0.91 * span + 0.41 * run,
        z = at[1] - 0.41 * span + 0.91 * run;
      return [x, height(x, z) - 0.13 + Math.sin(t) * 2.67, z];
    });
    wood.branch(
      bow,
      bow.map((_, j) => 0.083 + Math.abs(j - 5) * 0.018),
      sapwood,
      6,
      300 + i,
    );
    arches.push(bow);
  }
  for (let i = 1; i < arches.length; i++)
    for (let j = 1; j < arches[i].length - 1; j++) {
      const a = arches[i - 1][j],
        b = arches[i][j % 2 ? j + 1 : j - 1];
      const joint: Point3 = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5 + 0.09, (a[2] + b[2]) * 0.5];
      wood.branch([a, joint, b], [0.054, 0.063, 0.048], woven, 5, 310 + i + j);
      if (j < 2 || j > 8) continue;
      for (let k = 0; k < 7; k++) {
        const angle = k * 1.91 + i * 0.83 + j * 0.24;
        const reach = 0.34 + pick(i + j, k, 3) * 0.44;
        foliage.leaf(
          joint,
          [
            joint[0] + Math.cos(angle) * reach,
            joint[1] + 0.12 + 0.19 * Math.sin(k * 0.8),
            joint[2] + Math.sin(angle) * reach,
          ],
          reach * 0.3,
          moss,
          0.44 + 0.31 * pick(i + j, k, 7),
        );
      }
    }
}

function flowers(mesh: Sculpture, center: Point, height: Sample, dry: Sample, route: (z: number) => number) {
  const petals: Ink[] = [
    ['#ae8276', '#e6c8ac'],
    ['#654d7b', '#bba7d4'],
    ['#9c833e', '#f1dfa0'],
  ];
  const patches: Point[] = [
    [-9, 5],
    [-7, 8],
    [-5, 3],
    [-3, -2],
    [1, 4],
    [3, 7],
    [6, 4],
    [9, 6],
    [-2, -8],
    [2, -6],
    [3, -2],
  ];
  for (const [i, [dx, dz]] of patches.entries())
    for (let j = 0; j < 19; j++) {
      const x = center[0] + dx + (pick(i, j, 0) - 0.5) * 4.9;
      const z = center[1] + dz + (pick(i, j, 1) - 0.5) * 3.5;
      if (dry(x, z) < 0.32 || Math.abs(x - route(z)) < 1.25) continue;
      for (let k = 0; k < 6; k++) {
        const angle = 2.4 * k,
          dx = 0.59 * Math.cos(angle),
          dz = 0.59 * Math.sin(angle);
        const a = x + dx,
          b = z + dz;
        if (dry(a, b) < 0.16) continue;
        const floor = height(a, b);
        mesh.leaf(
          [a, floor + 0.06, b],
          [a + dx * 0.54, floor + 0.22 + 0.31 * pick(i + j, k, 7), b + dz * 0.54],
          0.083,
          moss,
          0.29 + 0.5 * pick(i + k, j, 8),
        );
      }
      const y = height(x, z),
        h = 0.25 + 0.26 * pick(i, j, 2),
        a = pick(i, j, 3) * tau;
      const tx = x + Math.cos(a) * 0.1,
        tz = z + Math.sin(a) * 0.1;
      mesh.leaf([x, y + 0.04, z], [tx, y + h, tz], 0.038, moss, 0.43);
      mesh.leaf(
        [x, y + 0.09, z],
        [x - Math.sin(a) * 0.22, y + h * 0.49, z + Math.cos(a) * 0.22],
        0.072,
        moss,
        0.57,
      );
      const ink = petals[i % petals.length],
        span = 0.12 + 0.109 * pick(i, j, 4);
      for (let k = 0; k < 5; k++) {
        const angle = a + (k * tau) / 5;
        mesh.leaf(
          [tx, y + h, tz],
          [tx + Math.cos(angle) * span, y + h + span * 0.23, tz + Math.sin(angle) * span],
          span * 0.48,
          ink,
          0.69 + 0.26 * pick(i, j, k + 4),
        );
      }
    }
}

function woodlandCrowns(trees: readonly PlantInstance[], height: Sample) {
  const crowns = new THREE.Group();
  crowns.name = 'Pine crowns';
  // Even the aerial batches hand off to two levels of branching trees
  // by screen size. No dormant high-resolution core mesh is needed.
  const { object } = buildVegetation([...trees], [], height, false, { spread: 0.62 });
  for (const mesh of object.children[0].children.slice()) crowns.add(mesh);
  return crowns;
}

export function buildWoodlandSite(center: Point, dry: Sample, height: Sample, stage: Stage): THREE.Group {
  const site = new THREE.Group();
  site.name = 'Woodland approach';
  const [cx, cz] = center;
  const world = (x: number, z: number): Point => [cx + x, cz + z];
  const margin = (x: number, z: number) => Math.min(x, z, 120 - x, 90 - z, dry(x, z));
  const route = (z: number) => cx + 0.095 * (z - cz) + 2.9 * Math.sin((z - cz - 4) * 0.179);
  const exposed = stage !== 'wood' && margin(cx, cz) > 1.4;
  const gallery: Point[] = [world(3.16, -7.24), world(10.27, -8.48), world(14.74, -3.87)];
  const dwelling = world(-7.5, -3.45),
    crown = world(-21.5, -8.5),
    west = world(-11.63, -12.58);
  const grove: Pine[] = [
    { at: world(-15.1, 12.2), tall: 22.4, lean: [-6.71, -0.75], radius: 1.26, reach: 3.8 },
    { at: world(17.8, 13.5), tall: 19.4, lean: [1.71, -1.22], radius: 1.38, reach: 4.13 },
    { at: dwelling, tall: 25.4, lean: [-2.25, -1.6], radius: 1.91, reach: 6.42 },
    { at: gallery[0], tall: 21.8, lean: [-0.68, -1.73], radius: 0.99, reach: 4.25 },
    { at: gallery[1], tall: 25.2, lean: [0.85, -1.77], radius: 1.36, reach: 4.68 },
    { at: gallery[2], tall: 21.7, lean: [2.48, -0.38], radius: 1.04, reach: 3.93 },
    { at: crown, tall: 26.8, lean: [0.63, -1.71], radius: 1.09, reach: 4.91 },
    { at: west, tall: 19.4, lean: [1.67, -0.89], radius: 0.86, reach: 3.7 },
    { at: world(1.6, -14.52), tall: 17.5, lean: [1.2, -0.83], radius: 0.72, reach: 5.0 },
  ];
  const pineSites = grove.filter(
    (tree) => margin(...tree.at) > tree.reach * 1.35 + Math.hypot(...tree.lean) + 0.3,
  );

  const material = woodlandMaterial();
  const pines = scatterVegetation({ left: 0, top: 0, right: 120, bottom: 90 }, 1461, {
    spacing: 3.99,
    density(x, z) {
      const copse =
        0.54 + paperNoise(x * 0.084 + 37, z * 0.089) * 0.93 + 0.27 * paperNoise(x * 0.21, z * 0.23);
      return 0.57 + 0.42 * THREE.MathUtils.smoothstep(copse, 0.29, 0.72);
    },
    elevation: height,
    excludes(x, z, radius) {
      if (
        margin(x, z) < radius * 1.16 ||
        pineSites.some(
          (tree) => Math.hypot(tree.at[0] - x, tree.at[1] - z) < tree.reach * 0.79 + radius * 0.35,
        )
      )
        return true;
      if (!exposed) return false;
      const opening = Math.hypot((x - cx - 1.3) / 19.23, (z - cz + 0.7) / 13.65);
      const edge = 0.98 + paperNoise(x * 0.18, z * 0.18) * 0.21;
      const along = z - cz;
      // Clear a tapered sightline into the glade from the south gate.
      const approach = along > 6 && along < 38 && Math.abs(x - cx - 1.9) < 3.32 + (38 - along) * 0.33;
      const window = stage === 'loft' && z > crown[1] && z < cz + 10 && Math.abs(x - crown[0]) < 4.6;
      return opening < edge || approach || window;
    },
    height(x, z, sample) {
      const span = THREE.MathUtils.smoothstep(paperNoise(x * 0.07, z * 0.077) + 0.5, 0.23, 0.77);
      const approach = z > cz + 13 && z < cz + 34 && Math.abs(x - route(z)) < 13;
      return (approach ? 4.7 : 5.6) + span * 2.3 + sample ** 1.24 * 4.7;
    },
    form(_x, _z, sample) {
      return sample < 0.93 ? 1 : sample < 0.985 ? 2 : 0;
    },
  });
  site.add(woodlandCrowns(pines, height));

  const paint = groundPaint(site, height, margin);
  const pineWood = new Sculpture(),
    pineNeedles = new Sculpture();
  if (exposed) {
    paint.wash(world(0.7, 2.6), 17.2, 13.13, ['#22452c', '#97b846'], 0.75, 65, 0.111);
    paint.wash(world(-1.1, 5.2), 9.6, 5.7, ['#49732f', '#b4ce59'], 0.51, 67, 0.113);
    paint.wash(world(6.4, 1.29), 7.2, 6.65, ['#88a345', '#cfcd72'], 0.67, 74, 0.115);
  }
  for (const [i, tree] of pines.entries())
    if (i % 2 === 0) {
      paint.wash(
        [tree.x, tree.z],
        tree.height * 0.35,
        tree.height * 0.29,
        ['#343f31', '#58654a'],
        0.32,
        i + 32,
      );
    }
  for (const [i, tree] of pineSites.entries()) {
    const y = height(...tree.at);
    oldPine(pineWood, pineNeedles, tree, y, i + 145, height, margin, exposed && tree.at === dwelling);
    paint.wash(tree.at, tree.reach * 1.09, tree.reach * 0.84, ['#2d362f', '#64734c'], 0.59, i + 19, 0.117);
  }
  pineWood.attach(site, material, 'Mature trunks and roots');
  pineNeedles.attach(site, material, 'High sprays of needles');

  if (exposed) {
    paint.trail(
      [
        world(-0.24, 33),
        world(4.28, 24),
        world(4.72, 16),
        world(3.14, 9),
        world(0.68, 4),
        world(0.83, -1.7),
        world(2.35, -4.05),
      ],
      1.23,
    );
    paint.trail(
      [world(3.35, 6.4), world(-0.97, 4.64), world(-3.9, 2.84), world(-6.24, 1.9), world(-7.65, -0.65)],
      0.85,
    );
    paint.trail([world(2.42, 3.3), world(5.6, 2.89), world(8.05, 1.82), world(8.67, -0.47)], 0.88);

    const glade = new THREE.Group();
    glade.name = 'Flower glade and grown dwellings';
    const structures = new Sculpture(),
      flora = new Sculpture();
    flowers(flora, center, height, margin, route);
    let landing: Point3 | undefined;
    const houseTree = pineSites.find((tree) => tree.at === dwelling);
    if (houseTree) {
      const grade = height(...dwelling);
      hexDwelling(structures, flora, [dwelling[0], grade, dwelling[1]], houseTree);
      const support = pineSites.find((tree) => tree.at === west);
      if (support)
        westernWalk(structures, flora, support, height(...west), [
          dwelling[0] - 3.03,
          grade + 3.32,
          dwelling[1] - 1.25,
        ]);
      landing = [dwelling[0] + 3.94, grade + 3.32, dwelling[1]];
      paint.wash(dwelling, 7.9, 6.4, ['#16241e', '#25322b'], 0.93, 28, 0.119);
    }
    const branchAt = world(8.31, -3.84);
    const supports = pineSites.filter((tree) => gallery.includes(tree.at));
    if (margin(...branchAt) > 5.8 && supports.length === gallery.length) {
      const grade = Math.max(height(...branchAt), ...gallery.map((p) => height(...p)));
      branchHouse(structures, supports, [branchAt[0], grade, branchAt[1]], height, landing);
      paint.wash(branchAt, 8.7, 5.1, ['#14221b', '#354334'], 0.62, 33, 0.119);
    }
    const shade = world(4.99, 4.38);
    if (margin(...shade) > 2.85) bower(structures, flora, shade, height);
    structures.attach(glade, material, 'Grown dwellings and woven bower');
    flora.attach(glade, material, 'Glade flowers and roof sprigs');
    site.add(glade);
    const lodgingTree = pineSites.find((tree) => tree.at === crown);
    if (stage === 'loft' && lodgingTree) {
      const lodging = new THREE.Group();
      lodging.name = 'Crown lodging';
      const rooms = new Sculpture();
      eyrie(rooms, lodgingTree, height);
      paint.trail(
        [world(-6.24, 1.9), world(-12, 2.1), world(-17.5, -0.6), world(-20.1, -4.37), world(-21.5, -4.34)],
        0.83,
      );
      rooms.attach(lodging, material, 'Grown spiral stair and suspended rooms');
      site.add(lodging);
    }
  }
  paint.finish();
  return site;
}
