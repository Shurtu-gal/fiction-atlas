import * as THREE from 'three';
import type { MapPanel as Panel, Point, ReliefGrid, Terrain } from './atlas-types.ts';
import { buildCityArt, hasIllustratedFootprint } from './city-art.ts';
import { apronWeight, sampleElevation } from './relief-grid.ts';
import { canopyAt, lakeOutline } from './world-art.ts';
import { wardHeight } from '../malazan/letheras-plan.ts';

export const sceneWidth = 120;
export const sceneDepth = 90;
const chartWidth = 1000;
const chartDepth = 600;

const ground = new THREE.Color(0x829167);
const portGrass = new THREE.Color(0x558256);
const rock = new THREE.Color(0xb7a58a);
const sand = new THREE.Color(0xc6b181);
const shallows = new THREE.Color(0x3f7e75);
const waterBlue = new THREE.Color(0x214d60);
const fieldTint = new THREE.Color(0x919e6c);
const pathTint = new THREE.Color(0xbda279);

export function signedDistance(shape: readonly Point[], x: number, z: number) {
  let inside = false;
  let nearest = Infinity;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [a, b] = shape[i];
    const [c, d] = shape[j];
    const dx = c - a;
    const dz = d - b;
    const length = dx * dx + dz * dz;
    const t = length ? THREE.MathUtils.clamp(((x - a) * dx + (z - b) * dz) / length, 0, 1) : 0;
    nearest = Math.min(nearest, (x - a - dx * t) ** 2 + (z - b - dz * t) ** 2);
    if ((b > z) !== (d > z) && x < a + dx * (z - b) / dz) inside = !inside;
  }
  return Math.sqrt(nearest) * (inside ? 1 : -1);
}

function coastOf(panel: Panel) {
  const land = panel.terrain.filter((shape) => shape.tone === 'land');
  const rivers = panel.terrain.filter((shape) => shape.tone === 'river');
  const coastal = panel.terrain.some((shape) => shape.tone === 'water') && land.length > 0;
  return (x: number, z: number) => Math.min(
    coastal ? Math.max(...land.map(({ shape }) => signedDistance(shape, x, z))) : 40,
    ...rivers.map(({ shape }) => -signedDistance(shape, x, z)),
  );
}

function describeSurface(panel: Panel) {
  const authored = panel.relief?.field;
  const coasts = coastOf(panel);
  const relief = panel.terrain.filter((shape) => shape.height && (shape.tone === 'ridge' || shape.tone === 'cliff'));
  const textures = panel.terrain.filter((shape) => shape.tone === 'field' || shape.tone === 'road');
  const albedo = authored?.colors?.map((hex) => new THREE.Color('#' + hex));
  const darker = new THREE.Color();

  const height = (x: number, z: number) => {
    if (authored) {
      const rendered = sampleElevation(authored, x / sceneWidth, z / sceneDepth);
      // The drawn shore paths are continuous, while the export samples
      // height at unit intervals. Reconstruct only the narrow bank.
      if (Math.abs(rendered) > .7 || x <= 5 || x >= 115 || z <= 15 || z >= 76) return rendered;
      const coast = coasts(x, z);
      return THREE.MathUtils.lerp(coast * .23, rendered, THREE.MathUtils.smoothstep(Math.abs(coast), .2, 1.75));
    }
    const coast = coasts(x, z);
    if (coast < 0) return Math.max(-2.6, coast * 0.5);
    const folds = Math.max(0, ...relief.map(({ shape, height: crest }) =>
      THREE.MathUtils.smoothstep(signedDistance(shape, x, z), -7.5, 8) * (crest ?? 0)));
    const grain = Math.sin(x * .19 + z * .11) * Math.cos(z * .24 - x * .08);
    return THREE.MathUtils.smoothstep(coast, 0, 3.5) * (.36 + folds + grain * .28);
  };

  function color(x: number, z: number, y: number, target: THREE.Color) {
    const coast = coasts(x, z);
    if (albedo && authored) {
      const column = THREE.MathUtils.clamp(x / sceneWidth, 0, 1) * (authored.columns - 1);
      const row = THREE.MathUtils.clamp(z / sceneDepth, 0, 1) * (authored.rows - 1);
      const left = Math.min(authored.columns - 2, Math.floor(column));
      const top = Math.min(authored.rows - 2, Math.floor(row));
      const cell = top * authored.columns + left;
      target.copy(albedo[cell]).lerp(albedo[cell + 1], column - left);
      darker.copy(albedo[cell + authored.columns]).lerp(albedo[cell + authored.columns + 1], column - left);
      target.lerp(darker, row - top);
    } else if (y < 0) {
      target.copy(waterBlue).lerp(shallows, THREE.MathUtils.smoothstep(y, -2.3, 0));
    } else {
      target.copy(ground).lerp(rock, THREE.MathUtils.smoothstep(y, 1.3, 10));
    }
    if (authored && y > 0 && y < .32 && z > 16 && z < 75) {
      target.lerp(sand, (1 - THREE.MathUtils.smoothstep(y, .01, .32)) * .82);
    }
    if (y >= 0 && coast < 3 && coast > 0) {
      target.lerp(sand, .20 * (1 - THREE.MathUtils.smoothstep(coast, 0, 3)));
    }
    for (const terrain of textures) {
      const distance = signedDistance(terrain.shape, x, z);
      if (distance < 0) continue;
      target.lerp(terrain.tone === 'road' ? pathTint : fieldTint,
        (terrain.tone === 'road' ? .54 : .24) * THREE.MathUtils.smoothstep(distance, 0, .85));
    }
    const grain = Math.sin(x * 5.21 + z * 1.71) * Math.sin(z * 3.71 - x * 1.27);
    return target.multiplyScalar(1 + grain * .038);
  }
  return { height, color };
}

export function worldGeometry(grid: ReliefGrid) {
  const mesh = new THREE.PlaneGeometry(chartWidth, chartDepth, grid.columns - 1, grid.rows - 1);
  mesh.rotateX(-Math.PI / 2);
  mesh.translate(chartWidth / 2, 0, chartDepth / 2);
  for (let i = 0; i < grid.heights.length; i++) mesh.attributes.position.setY(i, grid.heights[i]);
  mesh.computeVertexNormals();
  return mesh;
}

// Both meshes use the same chart UVs. Anchor the pigment to those UVs so
// that the broken edges of the brushwork stay put across the terrain join.
export const inkWash = `
  float fleck(vec2 cell) {
    vec3 h = fract(cell.xyx * vec3(.1031, .1079, .0973));
    h += dot(h, h.yzx + 33.33);
    return fract((h.x + h.y) * h.z);
  }
  float wash(vec2 p) {
    vec2 c = floor(p), t = fract(p);
    t = t * t * (3.0 - 2.0 * t);
    return mix(mix(fleck(c), fleck(c + vec2(1.,0.)), t.x),
      mix(fleck(c + vec2(0.,1.)), fleck(c + vec2(1.)), t.x), t.y);
  }
  vec3 chartPaint(vec3 pigment, vec2 uv) {
    vec2 p = uv * vec2(1000.,600.);
    float footprint = length(fwidth(p));
    float opacity = 1.0 - smoothstep(.14, .68, footprint);
    if (opacity < .001) return pigment;
    float land = smoothstep(-.015, .047, pigment.r - pigment.b * .77);
    mat2 brush = mat2(.84,.54,-.54,.84);
    vec2 q = brush * p;
    float body = wash(q * vec2(.23,.34));
    float stain = wash(p * 1.55 + body * 1.4);
    float mark = wash(q * vec2(3.4,8.9) + stain * 2.0);
    float tooth = wash(p * 22.0);
    float small = 1.0 - smoothstep(.025,.14,footprint);
    float tint = body * .51 + stain * .32 + mark * .17 - .5;
    float broken = smoothstep(.063,.103,tint) - smoothstep(.047,.087,-tint);
    vec3 glaze = tint * vec3(.56,.31,.03) + broken * vec3(.047,.026,-.004);
    float dry = small * ((mark - .5) * .23 + (tooth - .5) * .15);
    vec3 printColor = pigment * (1.0 + opacity * (land * glaze + dry + .09 * (stain - .5)));
    return printColor;
  }
`;

export function worldMaterial(texture: THREE.Texture, cut: THREE.Vector4) {
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: .94 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.atlasCut = { value: cut };
    shader.vertexShader = 'varying vec2 atlasXZ;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\natlasXZ = position.xz;',
    );
    shader.fragmentShader = inkWash + 'uniform vec4 atlasCut;\nvarying vec2 atlasXZ;\n'
      + shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb = chartPaint(diffuseColor.rgb, vMapUv);')
      .replace('#include <alphatest_fragment>',
        'if (atlasXZ.x > atlasCut.x && atlasXZ.y > atlasCut.y && atlasXZ.x < atlasCut.z && atlasXZ.y < atlasCut.w) discard;\n'
        + '#include <alphatest_fragment>');
  };
  return material;
}

function nearMaterial(texture: THREE.Texture, blend: { value: number }, datum: number, tint = 1) {
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: .94 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.detailBlend = blend;
    shader.uniforms.localDatum = { value: datum };
    shader.uniforms.terrainTint = { value: tint };
    shader.vertexShader = 'attribute vec4 terrainPigment;\nvarying vec4 vPigment;\nvarying vec3 reliefPoint;\n'
      + shader.vertexShader.replace('#include <morphtarget_vertex>',
        '#include <morphtarget_vertex>\nvPigment = terrainPigment;\nreliefPoint = transformed;');
    shader.fragmentShader = inkWash + 'uniform float detailBlend;\nuniform float localDatum;\nuniform float terrainTint;\nvarying vec4 vPigment;\nvarying vec3 reliefPoint;\n'
      + shader.fragmentShader.replace('#include <map_fragment>',
        `#include <map_fragment>
        float heightBand = reliefPoint.y / 1.75;
        float bandEdge = abs(fract(heightBand + .5) - .5);
        float pixel = max(fwidth(heightBand), .004);
        float line = 1.0 - smoothstep(pixel * .26, pixel * 1.12, bandEdge);
        float slopeInk = line * smoothstep(1.35, 2.2, reliefPoint.y - localDatum) * (1.0 - smoothstep(.08, .52, pixel));
        vec3 pigment = vPigment.rgb * (1.0 - slopeInk * .23);
        float coverage = mix(1., terrainTint, smoothstep(.04, .46, reliefPoint.y));
        diffuseColor.rgb = chartPaint(mix(diffuseColor.rgb, pigment, vPigment.a * detailBlend * coverage), vMapUv);`,
      );
  };
  return material;
}

type Bounds = { left: number; top: number; right: number; bottom: number };

function drawWater(surface: THREE.PlaneGeometry, blend: { value: number }, isLake: boolean) {
  const geometry = new THREE.BufferGeometry();
  const base = surface.getAttribute('position');
  const relief = surface.morphAttributes.position![0];
  const pigment = surface.getAttribute('terrainPigment');
  const water = new Float32Array(base.count * 3);
  const bed = new Float32Array(base.count * 3);
  for (let i = 0; i < base.count; i++) {
    water.set([base.getX(i), 0, base.getZ(i)], i * 3);
    bed.set([base.getY(i), relief.getY(i), pigment.getW(i)], i * 3);
  }
  geometry.setIndex(surface.index);
  geometry.setAttribute('position', new THREE.BufferAttribute(water, 3));
  geometry.setAttribute('bed', new THREE.BufferAttribute(bed, 3));

  // Shore, shallows and ink all track the zero crossing of the same moving
  // triangles as the dry land. A second painted coastline would drift on zoom.
  const material = new THREE.ShaderMaterial({
    uniforms: { detailBlend: blend, waveScale: { value: isLake ? new THREE.Vector2(5.2,1.4) : new THREE.Vector2(1.25,5.6) } },
    transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec3 bed;
      uniform float detailBlend;
      varying vec2 chartPoint;
      varying float waterDepth;
      varying float detail;
      void main() {
        waterDepth = -mix(bed.x, bed.y, detailBlend);
        detail = bed.z * detailBlend;
        chartPoint = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: inkWash + `
      uniform vec2 waveScale;
      varying vec2 chartPoint;
      varying float waterDepth;
      varying float detail;
      void main() {
        float edge = max(.0001, fwidth(waterDepth));
        if (waterDepth <= 0.0 || detail <= .001) discard;
        vec3 deep = vec3(.013, .074, .108);
        vec3 shallow = vec3(.112, .378, .343);
        float swell = wash(chartPoint * vec2(.28,.67));
        float ripple = wash(chartPoint * waveScale + swell * 1.6);
        float shelf = waterDepth + (.28 * swell + .09 * ripple - .185) * smoothstep(.05,1.15,waterDepth);
        vec3 water = mix(shallow, deep, smoothstep(.0, 2.25, shelf));
        float fine = 1.0 - smoothstep(.09, .49, length(fwidth(chartPoint)));
        float glint = smoothstep(.75,.93,ripple) * smoothstep(.35,.74,swell) * fine;
        water *= .86 + .21 * swell + .07 * ripple;
        water += vec3(.088, .14, .12) * glint;
        float shore = 1.0 - smoothstep(.15 * edge, 2.1 * edge, waterDepth);
        float line = 1.0 - smoothstep(.14 * edge, 1.0 * edge, min(abs(waterDepth - .23), abs(waterDepth - .56)));
        water = mix(water, vec3(.74, .83, .64), (.68 * shore + .24 * line) * smoothstep(.32, .82, detail));
        gl_FragColor = vec4(water, smoothstep(.04, .94, detail));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 1;
  return mesh;
}

function outline(terrain: Terrain) {
  return new THREE.Shape(terrain.shape.map(([x, z]) => new THREE.Vector2(x, -z)));
}

export function buildingTop(terrain: Terrain, height: (x: number, z: number) => number) {
  return Math.max(...terrain.shape.map(([x, z]) => height(x, z))) + Math.max(.8, (terrain.height ?? 0) * .63);
}

function buildStructures(panel: Panel, height: (x: number, z: number) => number) {
  const buildings = new THREE.Group();
  if (panel.relief?.details?.length) {
    for (const detail of panel.relief.details) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(detail.positions, 3));
      geometry.setIndex([...detail.indices]);
      geometry.computeVertexNormals();
      const material = new THREE.MeshStandardMaterial({ color: '#' + detail.color, roughness: .84, flatShading: true });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      buildings.add(mesh);
    }
    return buildings;
  }
  const city = panel.profile === 'city';
  const walls = new THREE.MeshStandardMaterial({
    color: city ? 0xc5ae83 : 0xa89777, roughness: .86,
  });
  const roofs = new THREE.MeshStandardMaterial({
    color: city ? 0x526e60 : 0x8f674b, roughness: .73,
  });
  const cap = new THREE.MeshStandardMaterial({ color: city ? 0xe2c084 : 0xc0a075, roughness: .87 });

  const footprints = panel.terrain.filter((terrain) => terrain.tone === 'building' && terrain.height
    && !hasIllustratedFootprint(panel.id, terrain));
  if (!footprints.length) {
    walls.dispose();
    roofs.dispose();
    cap.dispose();
  }
  for (const terrain of footprints) {
    const top = buildingTop(terrain, height);
    const building = new THREE.ExtrudeGeometry(outline(terrain), { depth: 1, bevelEnabled: false });
    building.rotateX(-Math.PI / 2);
    const position = building.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      position.setY(i, position.getY(i) > .49 ? top : height(position.getX(i), position.getZ(i)) - .30);
    }
    building.computeVertexNormals();
    const wall = new THREE.Mesh(building, [cap, walls]);
    wall.castShadow = true;
    wall.receiveShadow = true;
    buildings.add(wall);

    const center = terrain.shape.reduce<[number, number]>(([x, z], [a, b]) => [x + a, z + b], [0, 0])
      .map((coordinate) => coordinate / terrain.shape.length);
    const heightOfRoof = city && (terrain.height ?? 0) >= 1.7 ? Math.min(2.2, .44 + (terrain.height ?? 0) * .18) : .22;
    const roofVertices: number[] = [];
    // The roof overhang makes a readable contact line with the walls at map scale.
    for (let i = 0; i < terrain.shape.length; i++) {
      const [ax, az] = terrain.shape[i];
      const [bx, bz] = terrain.shape[(i + 1) % terrain.shape.length];
      roofVertices.push(
        center[0], top + heightOfRoof, center[1],
        center[0] + (ax - center[0]) * 1.08, top + .13, center[1] + (az - center[1]) * 1.08,
        center[0] + (bx - center[0]) * 1.08, top + .13, center[1] + (bz - center[1]) * 1.08,
      );
    }
    const roof = new THREE.BufferGeometry();
    roof.setAttribute('position', new THREE.Float32BufferAttribute(roofVertices, 3));
    roof.computeVertexNormals();
    roofs.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(roof, roofs);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    buildings.add(mesh);
  }
  return buildings;
}

export interface RegionalTerrain {
  surface: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  details: THREE.Group;
  water: THREE.Mesh;
  cut: THREE.Vector4;
  pigment: { value: number };
  height: (x: number, z: number) => number;
}

type LocalField = (left: number, top: number, step: number, count: number) => (i: number, j: number) => number;

export function populateLandscape(terrain: RegionalTerrain, places: readonly Panel[]) {
  const { cut, details, height } = terrain;
  const centers: Point[] = [];
  // Only use permanent geography. Story structures are built in the
  // checkpoint's site mesh, never in the countryside surrounding it.
  for (const place of places) {
    if (place.geography?.kind !== 'city') continue;
    const [east, south] = place.geography.at;
    if (east < cut.x + 17 || east > cut.z - 17 || south < cut.y + 17 || south > cut.w - 17) continue;
    centers.push([east,south]);
    const scale = .098;
    const x = east - scale * (place.id === 'malaz-city' ? 43 : 60);
    const z = south - scale * (place.id === 'malaz-city' ? 48 : 45);
    const city = buildCityArt(place.id, (i,j) => height(x + i * scale, z + j * scale) / scale, []);
    city.position.set(x, 0, z);
    city.scale.setScalar(scale);
    details.add(city);
  }

  // Every stand has a map-fixed seed so passing the edge of the moving
  // window leaves individual crowns in place. Keep towns and waterways open.
  const crowns: number[] = [];
  for (let j = Math.ceil((cut.y + 20) * 2); j < (cut.w - 20) * 2; j++) {
    for (let i = Math.ceil((cut.x + 20) * 2); i < (cut.z - 20) * 2; i++) {
      const density = canopyAt(i / 2, j / 2);
      if (!density) continue;
      let seed = Math.imul(i, 3399997) ^ Math.imul(j, 95347);
      const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
      if (random() > density * .91) continue;
      const x = i * .5 + random() * .44, z = j * .5 + random() * .44;
      const y = height(x,z);
      if (y < .19 || y > 4.6 || centers.some(([a,b]) => Math.hypot(x-a,z-b) < 3.3)) continue;
      crowns.push(x, y, z, .18 + random() * .27, random());
    }
  }
  if (crowns.length) {
    const mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1),
      new THREE.MeshStandardMaterial({flatShading: true, roughness: .99}), crowns.length / 5);
    const transform = new THREE.Matrix4();
    const color = new THREE.Color(), highlight = new THREE.Color(0x69854d);
    for (let i = 0; i < crowns.length; i += 5) {
      const r = crowns[i+3], tone = crowns[i+4];
      transform.makeRotationY(tone * 6.28).scale(new THREE.Vector3(r, r * (1.05 + tone * .62), r));
      mesh.setMatrixAt(i/5, transform.setPosition(crowns[i], crowns[i+1] + r * .66, crowns[i+2]));
      mesh.setColorAt(i/5, color.setHex(0x254b3a).lerp(highlight, tone));
    }
    mesh.name = 'Illustrative woodland';
    mesh.castShadow = mesh.receiveShadow = true;
    details.add(mesh);
  }
}

// Sample a moving patch on the same lattice wherever the reader pans. The
// inner area is shared exactly by adjacent patches. Only the outer rim fades.
export function buildOpenTerrain(x: number, z: number, grid: ReliefGrid, texture: THREE.Texture, sample: LocalField): RegionalTerrain {
  const side = 175;
  const step = chartWidth / (grid.columns - 1) / 8;
  const segments = Math.round(side / step), count = segments + 1;
  const left = THREE.MathUtils.clamp(Math.round(x / 25) * 25 - side / 2, 0, chartWidth - side);
  const top = THREE.MathUtils.clamp(Math.round(z / 25) * 25 - side / 2, 0, chartDepth - side);
  const elevation = sample(left, top, step, count);
  const geometry = new THREE.PlaneGeometry(side, side, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(left + side / 2, 0, top + side / 2);
  const position = geometry.getAttribute('position');
  const detailed = new Float32Array(position.count * 3);
  const pigments = new Float32Array(position.count * 4);
  const gray = new THREE.Color(0x908363), stone = new THREE.Color(0xd6d0ba);
  const color = new THREE.Color();
  for (let j = 0; j < count; j++) for (let i = 0; i < count; i++) {
    const n = j * count + i;
    const east = left + i * step, south = top + j * step;
    const u = east / chartWidth, v = south / chartDepth;
    const base = sampleElevation(grid, u, v);
    const rim = Math.min(i, j, segments - i, segments - j) * step;
    const opacity = THREE.MathUtils.smoothstep(rim, .72, 23);
    const y = THREE.MathUtils.lerp(base, elevation(i, j), opacity);
    detailed[n * 3 + 0] = east;
    detailed[n * 3 + 1] = y;
    detailed[n * 3 + 2] = south;
    color.copy(ground).lerp(gray, THREE.MathUtils.smoothstep(y, 1.4, 3.6))
      .lerp(stone, THREE.MathUtils.smoothstep(y, 3.6, 6.2));
    color.lerp(sand, 1 - THREE.MathUtils.smoothstep(y, .05, .49));
    pigments[4*n] = color.r;
    pigments[4*n+1] = color.g;
    pigments[4*n+2] = color.b;
    pigments[4*n+3] = opacity;
    position.setY(n, y);
    geometry.attributes.uv.setXY(n, u, 1 - v);
  }
  geometry.computeVertexNormals();
  geometry.morphAttributes.position = [new THREE.BufferAttribute(detailed, 3)];
  geometry.morphAttributes.normal = [geometry.getAttribute('normal').clone()];
  for (let n = 0; n < position.count; n++) {
    position.setY(n, sampleElevation(grid, position.getX(n) / chartWidth, position.getZ(n) / chartDepth));
  }
  geometry.computeVertexNormals();
  geometry.setAttribute('terrainPigment', new THREE.BufferAttribute(pigments, 4));
  const pigment = {value: 0};
  const surface = new THREE.Mesh(geometry, nearMaterial(texture, pigment, 0, .28));
  surface.material.polygonOffset = true;
  surface.material.polygonOffsetFactor = 1;
  surface.material.polygonOffsetUnits = 1;
  surface.receiveShadow = true;
  const height = (a: number, b: number) => {
    const px = (a - left) / step, pz = (b - top) / step;
    const i = Math.floor(px), j = Math.floor(pz);
    if (i < 0 || i >= segments || j < 0 || j >= segments) return sampleElevation(grid, a / chartWidth, b / chartDepth);
    const at = 3 * (j * count + i) + 1;
    const sw = detailed[at + 3*count], ne = detailed[at + 3], se = detailed[at + 3*count + 3], nw = detailed[at];
    const dx = px-i, dz = pz-j;
    return dx + dz <= 1 ? nw + (ne-nw)*dx + (sw-nw)*dz : se + (sw-se)*(1-dx) + (ne-se)*(1-dz);
  };
  return { surface, details: new THREE.Group(), water: drawWater(geometry, pigment, false), pigment, height,
    cut: new THREE.Vector4(left + .5, top + .5, left + side - .5, top + side - .5) };
}

export function buildRegionalTerrain(
  panel: Panel, origin: Point, scale: number, grid: ReliefGrid, texture: THREE.Texture, inset: boolean,
  coastGrid?: ReliefGrid, roads: readonly (readonly Point[])[] = [],
): RegionalTerrain {
  const style = describeSurface(panel);
  // Wash the road directly into the ground pigment. Unlike a dotted journey,
  // these schematic streets have no direction, endpoint, or traveller.
  const streets = roads.flatMap(path=>path.slice(1).map(([x,z],i)=>{
    const [a,b] = path[i], dx = x-a, dz = z-b;
    return {a,b,dx,dz,len:dx*dx+dz*dz, left:Math.min(a,x)-1.3, right:Math.max(a,x)+1.3,
      top:Math.min(b,z)-1.3, bottom:Math.max(b,z)+1.3};
  }));
  const verge = new THREE.Color(0x775839), paving = new THREE.Color(0xe9c893);
  const step = chartWidth / (grid.columns - 1);
  const port = panel.id === 'genabaris';
  const pad = (port ? 68 : panel.schematicTown ? 59 : 26) * scale;
  const lake = panel.profile === 'city' && panel.relief && !inset ? lakeOutline : undefined;
  // Include the whole basin in one mesh. A patch ending mid-lake creates a
  // straight seam when the camera rotates to look uphill from the waterfront.
  const west = lake ? Math.min(...lake.map(([x]) => x)) - pad : Infinity;
  const north = lake ? Math.min(...lake.map(([, z]) => z)) - pad : Infinity;
  const cut = new THREE.Vector4(
    Math.floor(Math.min(origin[0] - pad, west) / step) * step,
    Math.floor(Math.min(origin[1] - pad, north) / step) * step,
    Math.ceil((origin[0] + sceneWidth * scale + pad) / step) * step,
    Math.ceil((origin[1] + sceneDepth * scale + pad) / step) * step,
  );
  const bounds: Bounds = inset ? { left: 0, top: 0, right: sceneWidth, bottom: sceneDepth } : {
    left: (cut.x - origin[0]) / scale, top: (cut.y - origin[1]) / scale,
    right: (cut.z - origin[0]) / scale, bottom: (cut.w - origin[1]) / scale,
  };
  const width = bounds.right - bounds.left;
  const depth = bounds.bottom - bounds.top;
  const edgeDistance = (x: number, z: number) => Math.min(x - bounds.left, bounds.right - x, z - bounds.top, bounds.bottom - z);
  const reliefWeight = (x: number, z: number) => {
    if (inset) return 1;
    const rim = apronWeight(x - bounds.left, z - bounds.top, width, depth);
    if (!panel.relief) {
      if (panel.schematicTown) return rim;
      if (port) {
        // The enlarged bay meets a headland to the south. Keep the docks
        // level and feather out along the curved shore, well beyond the town.
        const radius = Math.hypot((x - 67) / 106, (z - 45) / 89);
        const arc = Math.sin(.071 * x - .049 * z) * .046 + Math.cos(.14 * z + x * .035) * .027;
        return rim * (1 - THREE.MathUtils.smoothstep(radius + arc, .49, 1.19));
      }
      const radius = Math.hypot((x - 60) / 96, (z - 45) / 81);
      return rim * (1 - THREE.MathUtils.smoothstep(radius, .61, 1.08));
    }
    // Keep adjacent islands and the opposite bank on the parent chart. A
    // feathered strip follows the modelled shore rather than the tile bounds.
    const fade = THREE.MathUtils.smoothstep;
    if(panel.profile==='approach' || panel.profile==='avenue') {
      const distance=Math.hypot((x-60)/72,(z-45)/59);
      const longEdge=1-fade(Math.max(Math.abs(z-45)-45,Math.abs(x-60)-60),0,17);
      return rim*(1-fade(distance,1.01,1.37))*longEdge;
    }
    if (panel.profile==='headland') {
      const radius=Math.hypot((x-62)/1.12,(z-45)*1.01);
      const arc=1.7*Math.sin(.19*z+.08*x)+1.15*Math.cos(.23*x-.14*z);
      return rim*(1-fade(radius+arc,24,46));
    }
    const lateral = fade(x, -4, 14) * (1 - fade(x, 108, 126));
    if (!lake) return rim * lateral * fade(z, 1, 23) * (1 - fade(z, 67, 85));
    const eastBank = fade(x, 72, 93) * (1 - fade(z, 23, 31));
    const riverEnd = (1 - fade(x, 21, 33)) * fade(z, 64, 76);
    const withinBank = fade(z, 12, 24) * fade(x, 6, 19);
    return rim * lateral * withinBank * (1 - fade(z, 65, 94)) * (1 - eastBank) * (1 - riverEnd);
  };
  const base = (x: number, z: number) => {
    if (inset) return 0;
    const y = sampleElevation(grid, (origin[0] + x * scale) / chartWidth, (origin[1] + z * scale) / chartDepth) / scale;
    return y - .065 * (1 - THREE.MathUtils.smoothstep(edgeDistance(x, z), 0, 3.5));
  };
  const basinDistance = (x: number, z: number) => lake
    ? signedDistance(lake, origin[0] + x * scale, origin[1] + z * scale) : -Infinity;
  const basinBlend = (distance: number) => THREE.MathUtils.smoothstep(distance, -2.4, -.92);
  const datum = panel.schematicTown ? Math.max(1.15, base(60, 45)) : 0;
  const height = (x: number, z: number, bank = basinDistance(x, z)) => {
    const parent = base(x, z);
    const shore = bank < 0 ? 1.1 * (1 - Math.exp(bank * 1.4)) : Math.max(-2.7, -bank * 1.34);
    const registered = THREE.MathUtils.lerp(parent, shore, basinBlend(bank));
    const local = reliefWeight(x, z);
    if (panel.profile==='headland' && coastGrid) {
      const distance=sampleElevation(coastGrid,(x*2+159.5)/559,(z*2+189.5)/559);
      const shelf=distance<0 ? Math.max(-3.25,distance*.45) : 2.5*(1-Math.exp(-distance/6))+distance*.052;
      const rim=apronWeight(x-bounds.left,z-bounds.top,width,depth);
      const bankHeight=THREE.MathUtils.lerp(parent,shelf,rim);
      return local ? THREE.MathUtils.lerp(bankHeight,style.height(x,z),local) : bankHeight;
    }
    if (panel.schematicTown) {
      // Preserve the parent coastline and the general grade. A compact
      // terrace keeps the illustrative city readable on enlarged relief.
      const distance = coastGrid ? sampleElevation(coastGrid, (x * 2 + 159.5) / 559, (z * 2 + 189.5) / 559) : parent * 4;
      const grade = datum + THREE.MathUtils.clamp((parent - datum) * .31, -datum * .68, 5.3)
        + .43 * Math.sin(x * .11 + z * .03) * Math.sin(z * .14);
      const shelf = distance < 0 ? distance * .38 : 1.18 * (1 - Math.exp(-distance / 3.5)) + distance * .042;
      const rise = Math.max(-2.8, Math.min(grade, shelf));
      if (panel.id === 'letheras') {
        // The northern regional watercourse ends outside the plate. Sampling
        // its last broad stroke as a city bank creates a detached pond.
        const outskirts = THREE.MathUtils.lerp(Math.max(rise,1.05),rise,THREE.MathUtils.smoothstep(z,-2,20));
        const town = THREE.MathUtils.smoothstep(Math.min(x+27,147-x,z+12,104-z),0,20);
        const level = town ? THREE.MathUtils.lerp(outskirts,wardHeight(x,z),town) : outskirts;
        return THREE.MathUtils.lerp(parent,level,local);
      }
      return THREE.MathUtils.lerp(parent, rise, local);
    }
    if (port && local) {
      const bay = style.height(x, z);
      const inland = THREE.MathUtils.smoothstep(Math.hypot(x - 76,(z - 44) * 1.21), 32, 64);
      const undulation = Math.sin(.16 * x + .09 * z) + .54 * Math.cos(.21 * z - .08 * x);
      const terrace = bay + Math.max(0, bay) * inland * (1.4 + .77 * undulation);
      return THREE.MathUtils.lerp(registered, terrace, local);
    }
    return local ? THREE.MathUtils.lerp(registered, style.height(x, z), local) : registered;
  };
  // Subdividing the parent triangles preserves their exact height along every tile edge.
  const subdivisions = Math.ceil(step / (scale * .64));
  const segments = inset ? Math.ceil(width / .76) : Math.round((cut.z - cut.x) / step) * subdivisions;
  const rowCount = inset ? Math.ceil(depth / .76) : Math.round((cut.w - cut.y) / step) * subdivisions;
  const geometry = new THREE.PlaneGeometry(width, depth, segments, rowCount);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(bounds.left + width / 2, 0, bounds.top + depth / 2);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const detailedPositions = new Float32Array(position.count * 3);
  const pigments = new Float32Array(position.count * 4);
  const color = new THREE.Color();

  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const bank = basinDistance(x, z);
    const y = height(x, z, bank);
    const local = reliefWeight(x, z);
    const basin = basinBlend(bank);
    if (local > 0) style.color(x, z, y, color);
    else color.copy(ground);
    let ink = local;
    if (panel.profile==='avenue' || panel.profile==='approach') {
      // The town and road retain their own palette, while the last band
      // of sand or grass blends into the surrounding geographic drawing.
      const d=Math.hypot((x-60)/62,(z-45)/55);
      const wave=.055*Math.cos(.13*x-.04*z)+.044*Math.sin(.21*z+.19*x);
      const edges=Math.min(x,120-x,z,90-z);
      ink *= (1-THREE.MathUtils.smoothstep(d+wave,.75,1.16))*THREE.MathUtils.smoothstep(edges,-8,9);
    }
    if (port && y > 0) {
      const outer = THREE.MathUtils.smoothstep(Math.hypot(x - 76, (z - 44) * 1.32), 25, 58);
      const grass = .15 * Math.sin(.15 * x + .28 * z) + .15 * Math.cos(.40 * z - .06 * x);
      color.lerp(portGrass, outer * (.53 + grass) * THREE.MathUtils.smoothstep(y,.07,.34));
    }
    if (panel.schematicTown && y > 0) {
      const edge = Math.hypot((x - 60) / 39, (z - 45) / 28) + Math.sin(z * .41 + x * .27) * .05;
      color.lerp(pathTint, .82 * (1 - THREE.MathUtils.smoothstep(edge, .45, 1.07)));
    }
    if (lake) {
      const radius = Math.hypot((x - 64) / 66, (z - 43) / 44);
      const city = 1 - THREE.MathUtils.smoothstep(radius + .035 * Math.sin(x * .31 + z * .25), .70, 1.12);
      const intensity = y > .16 ? local * city : local;
      color.lerp(ground, 1 - intensity);
      if (bank < 0 && bank > -2) {
        color.lerp(sand, .43 * (1 - THREE.MathUtils.smoothstep(-bank, .01, .44)));
      }
      ink = Math.max(basin * THREE.MathUtils.smoothstep(bank, -1.56, -.14), intensity);
      if (z > 61) {
        ink *= 1 - (1 - THREE.MathUtils.smoothstep(x, 21, 35)) * THREE.MathUtils.smoothstep(z, 61, 72);
      }
    }
    if (streets.length && y > .07) {
      let distance = Infinity;
      for (const s of streets) {
        if (x<s.left || x>s.right || z<s.top || z>s.bottom || !s.len) continue;
        const t = THREE.MathUtils.clamp(((x-s.a)*s.dx+(z-s.b)*s.dz)/s.len,0,1);
        distance = Math.min(distance, Math.hypot(x-s.a-t*s.dx,z-s.b-t*s.dz));
      }
      if (distance<1.25) {
        const shoulder = 1-THREE.MathUtils.smoothstep(distance,.48,1.22);
        ink = Math.max(ink,shoulder);
        color.lerp(verge,.75*shoulder).lerp(paving,.92*(1-THREE.MathUtils.smoothstep(distance,.18,.65)));
      }
    }
    pigments.set([color.r, color.g, color.b, ink], i * 4);
    detailedPositions.set([x, y, z], i * 3);
    position.setY(i, y);
    uv.setXY(i, (origin[0] + x * scale) / chartWidth, 1 - (origin[1] + z * scale) / chartDepth);
  }
  geometry.computeVertexNormals();
  geometry.morphAttributes.position = [new THREE.BufferAttribute(detailedPositions, 3)];
  geometry.morphAttributes.normal = [geometry.getAttribute('normal').clone()];
  for (let i = 0; i < position.count; i++) position.setY(i, base(position.getX(i), position.getZ(i)));
  geometry.computeVertexNormals();
  geometry.setAttribute('terrainPigment', new THREE.BufferAttribute(pigments, 4));
  const pigment = { value: 0 };
  const surface = new THREE.Mesh(geometry, nearMaterial(texture, pigment, datum));
  surface.receiveShadow = true;
  const details = buildStructures(panel, height);
  if (panel.geography?.kind === 'city' && !panel.relief?.details) {
    details.add(buildCityArt(panel.id, height, panel.terrain,true));
  }
  // The apron overlaps the chart by a narrow band. Its recessed rim prevents
  // a grazing-angle gap or coplanar fragments along the depth boundary.
  const trim = 1.15;
  cut.add(new THREE.Vector4(trim, trim, -trim, -trim));
  return { surface, details, water: drawWater(geometry, pigment, Boolean(lake)), cut, pigment, height };
}
