import { withSeaContours } from '../../../engine/terrain/coastal-ink.ts';
import { sheetWaterDistance } from '../../../engine/terrain/water-sheet.ts';
import { chartInlandWater } from '../water-world.ts';
import { compileWater, waterLineDistance } from '../../../engine/terrain/water.ts';
import { drawWater } from '../../../engine/renderer/water-surface.ts';
import { inkWash } from '../../../assets/shaders/ink.ts';
export { inkWash } from '../../../assets/shaders/ink.ts';
import { signedDistance, buildingTop } from '../../../engine/terrain/geometry.ts';
export { worldGeometry, signedDistance, buildingTop } from '../../../engine/terrain/geometry.ts';
import { lakeDistance, basinInk, campaignLakes } from './lake-azur.ts';
import { campaignChannels, rhiviTrail } from '../genabackis-water.ts';
import { maiten, fossLocal, tenderAxis } from '../daru-water.ts';
import {
  buildDaru,
  daruRoadMargin,
  daruScale,
  daruVegetation,
  daruWharf,
  gadrobiRelief,
} from './daru-art.ts';
import * as THREE from 'three';
import type { MapPanel as Panel, Point, ReliefGrid, Terrain } from '../../../engine/series/atlas-types.ts';
import { dressCity } from '../../../assets/architecture/city-surfaces.ts';
import { buildCityArt, hasIllustratedFootprint } from './city-art.ts';
import { apronWeight, reliefNormals, sampleElevation } from '../../../engine/terrain/relief-grid.ts';
import { surfaceControls, joinSurfaceRim } from '../../../engine/terrain/surface-field.ts';
import { mineral } from '../highlands.ts';
import {
  canopyAt,
  sevenCitiesBlend,
  blackdogBounds,
  blackdogCanopyAt,
  lakeOutline,
  woodlandBeltAt,
  woodlandStandAt,
} from './world-art.ts';
import { coralHeight } from './coral-art.ts';
import { gateTownHeight } from './gate-towns.ts';
import { portRise } from './seven-ports.ts';
import { kharkanasHeight } from './kharkanas-art.ts';
import { wardHeight } from '../letheras-plan.ts';
import { bindGroundMaterial, pathMargins } from '../../../engine/terrain/ground.ts';
import type { GroundDetail } from '../../../engine/terrain/ground.ts';
import { landscapeScreenScale } from '../../../engine/terrain/ground-view.ts';
import { woodlandFloor as shadeWoodland } from '../../../engine/terrain/woodland-floor.ts';
import {
  buildVegetation,
  scatterVegetation,
  understory,
  updateForestView,
} from '../../../engine/renderer/vegetation.ts';
import type { GroundMask, VegetationDetail } from '../../../engine/renderer/vegetation.ts';
import { temperateGroundScans } from '../../../assets/materials/nature/surfaces.ts';

export const sceneWidth = 120;
export const sceneDepth = 90;
const chartWidth = 1000;
const chartDepth = 600;
const westMouth = campaignChannels.west.at(-1)!;

const ground = new THREE.Color(0x6e8f47);
const portGrass = new THREE.Color(0x558256);
const rock = new THREE.Color(0xb7a58a);
const mockLimestone = new THREE.Color(0x9e917b);
const sand = new THREE.Color(0xc6b181);
const shallows = new THREE.Color(0x3f7e75);
const waterBlue = new THREE.Color(0x214d60);
const fieldTint = new THREE.Color(0x919e6c);
const pathTint = new THREE.Color(0xbda279);
const wetBank = new THREE.Color(0x6f693e);
const upland = new THREE.Color(0x946840);
const woodlandFloor = new THREE.Color(0x455d38);
const mossyForestFloor = new THREE.Color(0x597c48);
const grassTint = new THREE.Color(0x709440);
const greenwater = { left: 670, top: 196, right: 699, bottom: 224 };
const greenwaterShore = campaignLakes.find(({ id }) => id === 'greenwater')?.distance ?? (() => -Infinity);
const trailMargin = pathMargins([{ points: rhiviTrail, halfWidth: 0.16 }], 1);
const chartSize = new THREE.Vector2(chartWidth, chartDepth);
const inlandWater = compileWater(chartInlandWater);

function malazanHabitat(east: number, south: number) {
  const canopy = canopyAt(east, south);
  if (south >= 509 || (east > 810 && south > 481)) return { kind: 'tundra' as const, weight: 1, canopy };
  const sand = sevenCitiesBlend(east, south) * (1 - canopy);
  return { kind: 'desert' as const, weight: sand, canopy, bedrock: mineral(east, south)?.weight };
}

function broadGround(x: number, z: number) {
  return (
    0.5 +
    0.25 * Math.sin(0.57 * x + 0.73 * z) * Math.cos(0.47 * z - 0.29 * x) +
    0.2 * Math.sin(0.24 * z + 0.36 * x + 0.76 * Math.sin(x * 0.45))
  );
}

type LandscapeDetail = {
  bounds: THREE.Box3;
  ground?: GroundDetail;
  garden?: VegetationDetail;
  plantScale: number;
};
const landscapeDetails = new WeakMap<RegionalTerrain, LandscapeDetail>();

export function updateLandscapeDetail(
  patch: RegionalTerrain,
  camera: THREE.PerspectiveCamera,
  cssHeight: number,
  maxAnisotropy: number,
  texturesEnabled = true,
) {
  const detail = landscapeDetails.get(patch);
  if (!detail) return;
  const pixels = landscapeScreenScale(camera, detail.bounds, cssHeight);
  detail.ground?.update(pixels * patch.pigment.value, maxAnisotropy, texturesEnabled);
  detail.garden?.update(pixels * detail.plantScale, pixels * detail.plantScale * 0.18);
  updateForestView(patch.details, camera, cssHeight);
}

function applyGroundSlope(
  geometry: THREE.PlaneGeometry,
  positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  masks: Float32Array | undefined,
  pigments: Float32Array,
  heightScale: number,
) {
  if (!masks) return;
  const normal = geometry.getAttribute('normal'),
    color = new THREE.Color();
  for (let i = 0; i < positions.count; i++) {
    const base = i * 4;
    const coverage = masks[base];
    if (!coverage) continue;
    const slope = 1 - normal.getY(i);
    const height = positions.getY(i) * heightScale;
    const stone =
      THREE.MathUtils.smoothstep(slope, 0.035, 0.31) * THREE.MathUtils.smoothstep(height, 0.22, 1.28);
    masks[base + 1] = stone;
    color
      .setRGB(pigments[base], pigments[base + 1], pigments[base + 2])
      .lerp(upland, coverage * stone * 0.65)
      .lerp(wetBank, coverage * masks[base + 3] * 0.27);
    pigments.set([color.r, color.g, color.b], base);
  }
  geometry.setAttribute('terrainGround', new THREE.BufferAttribute(masks, 4));
}

// Join the city plate's channel just beyond the crossing to the southwest
// reach on the campaign plate. Intermediate bends and width are schematic.
function channelDistance(x: number, z: number, origin: Point, scale: number) {
  const foss = x > 31 && x < 54 && z > 20 && z < 100;
  if (!foss) {
    if (x > 29 || z < 36 || x < -120 || z > 137) return Infinity;
    const taper = THREE.MathUtils.smoothstep(-x, 94, 113) * 1.52;
    return waterLineDistance(maiten, origin[0] + x * scale, origin[1] + z * scale) / scale + taper;
  }
  let d = Infinity;
  for (let i = 1; i < fossLocal.length; i++) {
    const [a, b] = fossLocal[i - 1],
      [c, h] = fossLocal[i];
    if (x > Math.max(a, c) + 8 || x < Math.min(a, c) - 8 || z < b - 8 || z > h + 8) continue;
    const u = c - a,
      v = h - b;
    const t = THREE.MathUtils.clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1);
    d = Math.min(d, (x - a - u * t) ** 2 + (z - b - v * t) ** 2);
  }
  return Math.sqrt(d) * 1.68 + THREE.MathUtils.smoothstep(z, 86, 95) * 1.52;
}

function tenderRadius(x: number, z: number) {
  const [cx, cz] = tenderAxis[1];
  const u = x - cx,
    v = z - cz;
  if (Math.abs(u) > 8 || Math.abs(v) > 6) return Infinity;
  const along = (0.93 * u - 0.37 * v) / 6.1;
  const across = (0.37 * u + 0.93 * v + 0.25 * Math.sin(along * 4)) / 1.87;
  return Math.hypot(along, across) + 0.048 * Math.sin(2.3 * u + v) * Math.sin(v * 2);
}

function quarryRadius(x: number, z: number) {
  if (x < 117 || x > 131 || z < 47 || z > 63) return Infinity;
  const u = x - 123,
    v = z - 55;
  return Math.hypot(u / 5.25, v / 6.2) + 0.067 * Math.sin(u * 2.2 + v * 0.81) + 0.04 * Math.sin(v * 2.68);
}

function mockCliffFace(x: number, z: number) {
  // The headland narrows toward the bay. Short ledges break up its brow
  // where the southern slope turns into the shore below the Hold.
  return 27.4 - 0.35 * (x - 84) + 0.46 * Math.sin(x * 1.64) + 0.24 * Math.sin(x * 3.17) - z;
}

function describeSurface(panel: Panel) {
  const authored = panel.relief?.field;
  const coasts = sheetWaterDistance(panel);
  const relief = panel.terrain.filter(
    (shape) => shape.height && (shape.tone === 'ridge' || shape.tone === 'cliff'),
  );
  const textures = panel.terrain.filter((shape) => shape.tone === 'field' || shape.tone === 'road');
  const albedo = authored?.colors?.map((hex) => new THREE.Color('#' + hex));
  const darker = new THREE.Color();
  const mockHeadland = panel.id === 'malaz-city';
  const ease = THREE.MathUtils.smoothstep;
  const bluffWeight = (x: number, z: number, coast: number) =>
    ease(x, 76, 85) * ease(z, 10, 18) * ease(coast, 0.35, 2.7);

  const height = (x: number, z: number) => {
    if (authored) {
      const rendered = sampleElevation(authored, x / sceneWidth, z / sceneDepth);
      // The drawn shore paths are continuous, while the export samples
      // height at unit intervals. Reconstruct only the narrow bank.
      if (Math.abs(rendered) > 0.7 || x <= 5 || x >= 115 || z <= 15 || z >= 76) return rendered;
      const coast = coasts(x, z);
      return THREE.MathUtils.lerp(
        coast * 0.23,
        rendered,
        THREE.MathUtils.smoothstep(Math.abs(coast), 0.2, 1.75),
      );
    }
    const coast = coasts(x, z);
    if (coast < 0) return Math.max(-2.6, coast * 0.5);
    const folds = Math.max(
      0,
      ...relief.map(
        ({ shape, height: crest }) =>
          THREE.MathUtils.smoothstep(signedDistance(shape, x, z), -7.5, 8) * (crest ?? 0),
      ),
    );
    const grain = Math.sin(x * 0.19 + z * 0.11) * Math.cos(z * 0.24 - x * 0.08);
    const bluff =
      mockHeadland && x > 76 && x < 102
        ? 1.95 * bluffWeight(x, z, coast) * ease(mockCliffFace(x, z), -0.95, 1.86)
        : 0;
    return ease(coast, 0, 3.5) * (0.36 + folds + grain * 0.28) + bluff;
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
    if (authored && y > 0 && y < 0.32 && z > 16 && z < 75) {
      target.lerp(sand, (1 - THREE.MathUtils.smoothstep(y, 0.01, 0.32)) * 0.82);
    }
    if (y >= 0 && coast < 3 && coast > 0) {
      target.lerp(sand, 0.2 * (1 - THREE.MathUtils.smoothstep(coast, 0, 3)));
    }
    for (const terrain of textures) {
      const distance = signedDistance(terrain.shape, x, z);
      if (distance < 0) continue;
      target.lerp(
        terrain.tone === 'road' ? pathTint : fieldTint,
        (terrain.tone === 'road' ? 0.54 : 0.24) * THREE.MathUtils.smoothstep(distance, 0, 0.85),
      );
    }
    if (mockHeadland && x > 76 && x < 102 && y > 0.3) {
      const ledge = mockCliffFace(x, z);
      const face = ease(ledge, -2.2, -0.48) * (1 - ease(ledge, 1.34, 2.47));
      const stratum = 0.85 + 0.15 * Math.cos(y * 9.4 + x * 0.48) ** 2;
      target.lerp(mockLimestone, face * bluffWeight(x, z, coast) * stratum * 0.84);
    }
    const grain = Math.sin(x * 5.21 + z * 1.71) * Math.sin(z * 3.71 - x * 1.27);
    return target.multiplyScalar(1 + grain * 0.038);
  }
  return { height, color };
}

export function worldMaterial(texture: THREE.Texture, cut: THREE.Vector4) {
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.94 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.atlasCut = { value: cut };
    shader.vertexShader =
      'varying vec2 atlasXZ;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\natlasXZ = position.xz;',
      );
    shader.fragmentShader =
      inkWash +
      basinInk +
      'uniform vec4 atlasCut;\nvarying vec2 atlasXZ;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          '#include <map_fragment>\ndiffuseColor.rgb = basinPaint(chartPaint(diffuseColor.rgb, vMapUv),vMapUv,0.);',
        )
        .replace(
          '#include <alphatest_fragment>',
          'if (atlasXZ.x > atlasCut.x && atlasXZ.y > atlasCut.y && atlasXZ.x < atlasCut.z && atlasXZ.y < atlasCut.w) discard;\n' +
            '#include <alphatest_fragment>',
        );
  };
  return withSeaContours(material, texture);
}

function nearMaterial(texture: THREE.Texture, blend: { value: number }, datum: number, tint = 1) {
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.94 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.detailBlend = blend;
    shader.uniforms.localDatum = { value: datum };
    shader.uniforms.terrainTint = { value: tint };
    shader.vertexShader =
      'attribute vec4 terrainPigment;\nvarying vec4 vPigment;\nvarying vec3 reliefPoint;\n' +
      shader.vertexShader.replace(
        '#include <morphtarget_vertex>',
        '#include <morphtarget_vertex>\nvPigment = terrainPigment;\nreliefPoint = transformed;',
      );
    shader.fragmentShader =
      inkWash +
      basinInk +
      'uniform float detailBlend;\nuniform float localDatum;\nuniform float terrainTint;\nvarying vec4 vPigment;\nvarying vec3 reliefPoint;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float heightBand = reliefPoint.y / 1.75;
        float bandEdge = abs(fract(heightBand + .5) - .5);
        float pixel = max(fwidth(heightBand), .004);
        float line = 1.0 - smoothstep(pixel * .26, pixel * 1.12, bandEdge);
        float slopeInk = line * smoothstep(1.35, 2.2, reliefPoint.y - localDatum) * (1.0 - smoothstep(.08, .52, pixel));
        vec3 pigment = vPigment.rgb * (1.0 - slopeInk * .23);
        // The chart is the visible seabed during the morph. Beach sand
        // belongs on the exposed side of the *current* waterline only.
        float coverage = smoothstep(.0, .105, reliefPoint.y)
          * mix(1., terrainTint, smoothstep(.04, .46, reliefPoint.y));
        diffuseColor.rgb = chartPaint(mix(diffuseColor.rgb, pigment, vPigment.a * detailBlend * coverage), vMapUv);
        diffuseColor.rgb = basinPaint(diffuseColor.rgb, vMapUv, vPigment.a * detailBlend);`,
      );
  };
  return withSeaContours(material, texture, 'regional');
}

type Bounds = { left: number; top: number; right: number; bottom: number };

function outline(terrain: Terrain) {
  return new THREE.Shape(terrain.shape.map(([x, z]) => new THREE.Vector2(x, -z)));
}

function buildStructures(panel: Panel, height: (x: number, z: number) => number, redraw?: () => void) {
  if (panel.id === 'darujhistan' && panel.relief?.field) return buildDaru(height, redraw);
  const buildings = new THREE.Group();
  if (panel.relief?.details?.length) {
    for (const detail of panel.relief.details) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(detail.positions, 3));
      geometry.setIndex([...detail.indices]);
      geometry.computeVertexNormals();
      const material = new THREE.MeshStandardMaterial({
        color: '#' + detail.color,
        roughness: 0.84,
        flatShading: true,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      buildings.add(mesh);
    }
    return buildings;
  }
  const city = panel.profile === 'city';
  const walls = new THREE.MeshStandardMaterial({
    color: city ? 0xc5ae83 : 0xa89777,
    roughness: 0.86,
  });
  const roofs = new THREE.MeshStandardMaterial({
    color: city ? 0x526e60 : 0x8f674b,
    roughness: 0.73,
  });
  const cap = new THREE.MeshStandardMaterial({ color: city ? 0xe2c084 : 0xc0a075, roughness: 0.87 });

  const footprints = panel.terrain.filter(
    (terrain) => terrain.tone === 'building' && terrain.height && !hasIllustratedFootprint(panel.id, terrain),
  );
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
      position.setY(i, position.getY(i) > 0.49 ? top : height(position.getX(i), position.getZ(i)) - 0.3);
    }
    building.computeVertexNormals();
    const wall = new THREE.Mesh(building, [cap, walls]);
    wall.castShadow = true;
    wall.receiveShadow = true;
    buildings.add(wall);

    const center = terrain.shape
      .reduce<[number, number]>(([x, z], [a, b]) => [x + a, z + b], [0, 0])
      .map((coordinate) => coordinate / terrain.shape.length);
    const heightOfRoof =
      city && (terrain.height ?? 0) >= 1.7 ? Math.min(2.2, 0.44 + (terrain.height ?? 0) * 0.18) : 0.22;
    const roofVertices: number[] = [];
    // The roof overhang makes a readable contact line with the walls at map scale.
    for (let i = 0; i < terrain.shape.length; i++) {
      const [ax, az] = terrain.shape[i];
      const [bx, bz] = terrain.shape[(i + 1) % terrain.shape.length];
      roofVertices.push(
        center[0],
        top + heightOfRoof,
        center[1],
        center[0] + (ax - center[0]) * 1.08,
        top + 0.13,
        center[1] + (az - center[1]) * 1.08,
        center[0] + (bx - center[0]) * 1.08,
        top + 0.13,
        center[1] + (bz - center[1]) * 1.08,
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
  lake?: RegionalTerrain;
  isBasin?: boolean;
  pigment: { value: number };
  height: (x: number, z: number) => number;
}

type LocalField = (
  left: number,
  top: number,
  step: number,
  count: number,
) => (i: number, j: number) => number;

type LakeContext = {
  grid: ReliefGrid;
  texture: THREE.Texture;
  roads: readonly (readonly Point[])[];
  redraw?: () => void;
};

function overlap(a: Bounds, b: Bounds) {
  return {
    left: Math.max(a.left, b.left),
    top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
  };
}

function woodlandCrowns(
  bounds: Bounds,
  elevation: GroundMask['elevation'],
  excludes: GroundMask['excludes'],
  cover: GroundMask['density'],
  spacing: number,
  size: number,
) {
  return scatterVegetation(bounds, 4919, {
    spacing,
    elevation,
    excludes,
    density(x, z) {
      const woodland = cover(x, z);
      return woodland > 0 ? Math.min(0.98, woodland * (0.87 + 0.6 * woodlandStandAt(x, z))) : 0;
    },
    height(x, z, roll) {
      const stand = woodlandStandAt(x, z);
      const edge = THREE.MathUtils.smoothstep(cover(x, z), 0.06, 0.74);
      return size * (0.4 + 0.54 * stand + 0.6 * roll ** 1.2) * (0.58 + 0.47 * edge);
    },
    form(x, z, roll) {
      return elevation(x, z) < 0.42
        ? 2
        : roll < 0.11 + 0.64 * woodlandStandAt(x, z) ** 2
          ? 1
          : roll > 0.85
            ? 2
            : 0;
    },
  });
}

export function blackdogTrees(
  bounds: Bounds,
  elevation: GroundMask['elevation'],
  excludes: GroundMask['excludes'],
) {
  const area = overlap(bounds, blackdogBounds);
  const crowns = woodlandCrowns(area, elevation, excludes, blackdogCanopyAt, 0.285, 1.19);
  const understory = scatterVegetation(area, 6127, {
    spacing: 0.425,
    elevation,
    excludes,
    density(x, z) {
      const woodland = blackdogCanopyAt(x, z);
      return woodland > 0 ? woodland * (0.75 - 0.36 * woodlandStandAt(x, z)) : 0;
    },
    height: (_x, _z, roll) => 0.33 + 0.27 * roll,
    form: (_x, _z, roll) => (roll > 0.62 ? 2 : 0),
  });
  return [...crowns, ...understory];
}

// Use the same registered sheet on a free approach as on a city selection.
// The moving tile and the sheet share grid lines, so remove complete parent
// cells from both meshes. Drawing a second surface would leave dry islands.
function attachLake(terrain: RegionalTerrain, city: Panel, context: LakeContext) {
  if (!city.anchor || !city.relief) return;
  const [east, south] = city.anchor.at;
  const origin: Point = [east - daruWharf[0] * daruScale, south - daruWharf[1] * daruScale];
  const { grid, texture, roads, redraw } = context;
  const bounds = regionalBounds(city, origin, daruScale, chartWidth / (grid.columns - 1), lakeOutline);
  const outer = terrain.cut;
  if (bounds.x < outer.x || bounds.z > outer.z || bounds.y < outer.y || bounds.w > outer.w) return;
  const countryside = terrain.height;
  const lake = buildRegionalTerrain(
    city,
    origin,
    daruScale,
    grid,
    texture,
    false,
    undefined,
    roads,
    redraw,
    countryside,
  );
  const { cut } = lake;
  const geometry = terrain.surface.geometry;
  const index = geometry.index!.array;
  const vertices = geometry.getAttribute('position');
  // The local pigment fades to the base chart at the sheet edge. Taper
  // the outside colour wash to the same chart to avoid a rectangular seam.
  const pigment = geometry.getAttribute('terrainPigment');
  joinSurfaceRim(geometry, lake.surface.geometry, 15);
  // Water keeps its own coverage across the nested sheet. Fading the dry pigment
  // into the chart here used to swallow the inlet at the seam.
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      z = vertices.getZ(i);
    const distance = Math.max(cut.x - x, x - cut.z, cut.y - z, z - cut.w);
    if (distance < 0 || distance > 3) continue;
    const feather = THREE.MathUtils.smoothstep(distance, 0, 3);
    // Only feather the city tint. Fading the scans exposes a bare rim.
    pigment.setW(i, pigment.getW(i) * feather);
  }
  let count = 0;
  for (let i = 0; i < index.length; i += 6) {
    // A PlaneGeometry quad starts at its northwestern vertex.
    const x = vertices.getX(index[i]),
      z = vertices.getZ(index[i]);
    if (x >= cut.x && x < cut.z && z >= cut.y && z < cut.w) continue;
    if (i !== count) index.copyWithin(count, i, i + 6);
    count += 6;
  }
  geometry.setIndex(new THREE.BufferAttribute(index.slice(0, count), 1));
  terrain.water.geometry.setIndex(geometry.index);
  const sheet = new THREE.Group();
  sheet.position.set(origin[0], 0, origin[1]);
  sheet.scale.setScalar(daruScale);
  sheet.add(lake.surface, lake.water, lake.details);
  terrain.surface.add(sheet);
  terrain.lake = lake;
  terrain.height = (x, z) =>
    x < cut.x || x > cut.z || z < cut.y || z > cut.w
      ? countryside(x, z)
      : lake.height((x - origin[0]) / daruScale, (z - origin[1]) / daruScale) * daruScale;
}

export function populateLandscape(terrain: RegionalTerrain, places: readonly Panel[], context?: LakeContext) {
  const city = places.find((place) => place.id === 'darujhistan');
  if (city && context) attachLake(terrain, city, context);
  const { cut, details, height } = terrain;
  const centers: Point[] = [];
  // Only use permanent geography. Story structures are built in the
  // checkpoint's site mesh, never in the countryside surrounding it.
  for (const place of places) {
    if (place.geography?.kind !== 'city') continue;
    const [east, south] = place.geography.at;
    if (east < cut.x + 17 || east > cut.z - 17 || south < cut.y + 17 || south > cut.w - 17) continue;
    centers.push([east, south]);
    if (place.id === 'darujhistan') continue;
    const scale = 0.098;
    const x = east - scale * (place.id === 'malaz-city' ? 43 : 60);
    const z = south - scale * (place.id === 'malaz-city' ? 48 : 45);
    const city = buildCityArt(place.id, (i, j) => height(x + i * scale, z + j * scale) / scale, []);
    city.position.set(x, 0, z);
    city.scale.setScalar(scale);
    details.add(city);
  }

  const dry = (x: number, z: number, r: number) =>
    Math.min(height(x, z), height(x - r, z), height(x + r, z), height(x, z - r), height(x, z + r));
  const inGreenwater = (x: number, z: number) =>
    x >= greenwater.left && x < greenwater.right && z >= greenwater.top && z < greenwater.bottom;
  const clearing = (x: number, z: number) =>
    Math.min(trailMargin(x, z), ...centers.map(([a, b]) => Math.hypot(x - a, z - b) - 3.3));
  const unsuitable = (x: number, z: number, r: number) =>
    clearing(x, z) < r * 1.44 || dry(x, z, r * 1.4) < 0.12;
  const excludes = (x: number, z: number, r: number) => unsuitable(x, z, r) || height(x, z) > 4.9;
  const bounds = { left: cut.x + 20, top: cut.y + 20, right: cut.z - 20, bottom: cut.w - 20 };
  const regional = woodlandCrowns(
    bounds,
    height,
    excludes,
    (x, z) => (inGreenwater(x, z) ? 0 : woodlandBeltAt(x, z)),
    0.39,
    1.02,
  );
  const blackdog = blackdogTrees(bounds, height, (x, z, r) => unsuitable(x, z, r) || height(x, z) > 6.6);
  const trees = [...regional, ...blackdog];
  if (trees.length) {
    const grass = understory(
      blackdog.filter((tree) => tree.height > 0.62),
      height,
      unsuitable,
      5,
    );
    const stand = buildVegetation(trees, grass, height, false, { spread: 0.65 });
    const forest = stand.object;
    stand.update(0, 3);
    const dryFloor = (x: number, z: number) => (height(x, z) < 0.12 ? 0 : clearing(x, z));
    forest.add(
      shadeWoodland(
        trees.filter((tree) => tree.height > 0.62),
        height,
        dryFloor,
        (tree) => tree.height * 0.036,
      ),
    );
    forest.name = 'Illustrative woodland';
    details.add(forest);
  }

  const detail = landscapeDetails.get(terrain);
  if (!detail) return;
  if (context?.redraw) detail.ground?.onReady(context.redraw);
  if (
    cut.x >= greenwater.right ||
    cut.z <= greenwater.left ||
    cut.y >= greenwater.bottom ||
    cut.w <= greenwater.top
  )
    return;
  // Fixed cells stay in place as the terrain window moves. Smaller patches
  // under the big crowns break the even spacing on the lakeside slopes.
  const woodland = woodlandCrowns(overlap(greenwater, bounds), height, excludes, woodlandBeltAt, 0.31, 1.13);
  const meadow = scatterVegetation(
    {
      left: Math.max(greenwater.left, cut.x + 4),
      top: Math.max(greenwater.top, cut.y + 4),
      right: Math.min(greenwater.right, cut.z - 4),
      bottom: Math.min(greenwater.bottom, cut.w - 4),
    },
    7921,
    {
      spacing: 0.49,
      density(x, z) {
        const nearShore = greenwaterShore(x, z);
        const shoreCover = nearShore < 0 && nearShore > -2.3 ? 0.24 : 0;
        const canopy = woodlandBeltAt(x, z);
        return (shoreCover + 0.5 * broadGround(x, z)) * (1 - canopy * 0.71) + 0.25 * canopy;
      },
      elevation: height,
      excludes,
      height: (_x, _z, roll) => 0.11 + roll * 0.2,
      form: () => 0,
    },
  );
  const garden = buildVegetation(woodland, meadow, height, true, { spread: 0.55 });
  garden.object.name = 'Illustrative woodland';
  detail.garden = garden;
  details.add(garden.object);
}

// Sample a moving patch on the same lattice wherever the reader pans. The
// inner area is shared exactly by adjacent patches. Only the outer rim fades.
export function buildOpenTerrain(
  x: number,
  z: number,
  grid: ReliefGrid,
  texture: THREE.Texture,
  sample: LocalField,
): RegionalTerrain {
  const side = 175;
  const step = chartWidth / (grid.columns - 1) / 8;
  const segments = Math.round(side / step),
    count = segments + 1;
  const left = THREE.MathUtils.clamp(Math.round(x / 25) * 25 - side / 2, 0, chartWidth - side);
  const top = THREE.MathUtils.clamp(Math.round(z / 25) * 25 - side / 2, 0, chartDepth - side);
  const elevation = sample(left, top, step, count);
  const geometry = new THREE.PlaneGeometry(side, side, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(left + side / 2, 0, top + side / 2);
  const position = geometry.getAttribute('position');
  const detailed = new Float32Array(position.count * 3);
  const pigments = new Float32Array(position.count * 4);
  const greenwaterVisible =
    left < greenwater.right &&
    left + side > greenwater.left &&
    top < greenwater.bottom &&
    top + side > greenwater.top;
  const masks = new Float32Array(position.count * 4);
  const gray = new THREE.Color(0x916c4a),
    stone = new THREE.Color(0xcfc3a8);
  const color = new THREE.Color();
  for (let j = 0; j < count; j++)
    for (let i = 0; i < count; i++) {
      const n = j * count + i;
      const east = left + i * step,
        south = top + j * step;
      const u = east / chartWidth,
        v = south / chartDepth;
      const base = sampleElevation(grid, u, v);
      const rim = Math.min(i, j, segments - i, segments - j) * step;
      const opacity = THREE.MathUtils.smoothstep(rim, 0.72, 23);
      const y = THREE.MathUtils.lerp(base, elevation(i, j), opacity);
      detailed[n * 3 + 0] = east;
      detailed[n * 3 + 1] = y;
      detailed[n * 3 + 2] = south;
      color
        .copy(ground)
        .lerp(gray, THREE.MathUtils.smoothstep(y, 1.4, 3.6))
        .lerp(stone, THREE.MathUtils.smoothstep(y, 3.6, 6.2));
      color.lerp(sand, 1 - THREE.MathUtils.smoothstep(y, 0.05, 0.49));
      masks[4 * n] = opacity;
      masks[4 * n + 3] = 1 - THREE.MathUtils.smoothstep(y, 0, 0.7);
      if (greenwaterVisible && y > 0) {
        const edge = Math.min(
          east - greenwater.left,
          greenwater.right - east,
          south - greenwater.top,
          greenwater.bottom - south,
        );
        const coverage = opacity * THREE.MathUtils.smoothstep(edge, 0, 4);
        if (coverage > 0) {
          const bank = -greenwaterShore(east, south);
          const damp =
            (1 - THREE.MathUtils.smoothstep(bank, 0.07, 1.08)) *
            (1 - THREE.MathUtils.smoothstep(y, 0.22, 0.73));
          const woodland = woodlandBeltAt(east, south);
          const soil = THREE.MathUtils.smoothstep(broadGround(east, south), 0.3, 0.74);
          color
            .lerp(grassTint, coverage * (0.19 + 0.34 * soil))
            .lerp(woodlandFloor, coverage * woodland * 0.65)
            .lerp(sand, coverage * damp * 0.28);
          masks.set([opacity, 0, coverage * (soil * 0.52 + woodland * 0.32), damp], n * 4);
        }
      }
      if (y > 0.12) {
        const forest = blackdogCanopyAt(east, south);
        if (forest > 0) color.lerp(mossyForestFloor, forest * (0.32 + 0.38 * woodlandStandAt(east, south)));
      }
      pigments[4 * n] = color.r;
      pigments[4 * n + 1] = color.g;
      pigments[4 * n + 2] = color.b;
      pigments[4 * n + 3] = opacity;
      position.setY(n, y);
      geometry.attributes.uv.setXY(n, u, 1 - v);
    }
  reliefNormals(geometry);
  applyGroundSlope(geometry, position, masks, pigments, 1);
  const controls = surfaceControls(geometry, masks, chartSize, 1, malazanHabitat, trailMargin);
  geometry.morphAttributes.position = [new THREE.BufferAttribute(detailed, 3)];
  geometry.morphAttributes.normal = [geometry.getAttribute('normal').clone()];
  for (let n = 0; n < position.count; n++) {
    position.setY(n, sampleElevation(grid, position.getX(n) / chartWidth, position.getZ(n) / chartDepth));
  }
  reliefNormals(geometry);
  geometry.setAttribute('terrainPigment', new THREE.BufferAttribute(pigments, 4));
  const pigment = { value: 0 };
  const surface = new THREE.Mesh(geometry, nearMaterial(texture, pigment, 0, 0.28));
  surface.material.polygonOffset = true;
  surface.material.polygonOffsetFactor = 1;
  surface.material.polygonOffsetUnits = 1;
  surface.receiveShadow = true;
  const height = (a: number, b: number) => {
    const px = (a - left) / step,
      pz = (b - top) / step;
    const i = Math.floor(px),
      j = Math.floor(pz);
    if (i < 0 || i >= segments || j < 0 || j >= segments)
      return sampleElevation(grid, a / chartWidth, b / chartDepth);
    const at = 3 * (j * count + i) + 1;
    const sw = detailed[at + 3 * count],
      ne = detailed[at + 3],
      se = detailed[at + 3 * count + 3],
      nw = detailed[at];
    const dx = px - i,
      dz = pz - j;
    return dx + dz <= 1
      ? nw + (ne - nw) * dx + (sw - nw) * dz
      : se + (sw - se) * (1 - dx) + (ne - se) * (1 - dz);
  };
  const terrain = {
    surface,
    details: new THREE.Group(),
    water: drawWater(geometry, pigment, { network: inlandWater }),
    pigment,
    height,
    cut: new THREE.Vector4(left + 0.5, top + 0.5, left + side - 0.5, top + side - 0.5),
  };
  landscapeDetails.set(terrain, {
    ground: bindGroundMaterial(
      surface.material,
      temperateGroundScans,
      chartSize,
      undefined,
      undefined,
      1,
      controls,
    ),
    bounds: new THREE.Box3(new THREE.Vector3(left, 0, top), new THREE.Vector3(left + side, 6, top + side)),
    plantScale: 0.71,
  });
  return terrain;
}

function regionalBounds(panel: Panel, origin: Point, scale: number, step: number, lake?: readonly Point[]) {
  const pad =
    (panel.id === 'genabaris' ? 68 : panel.schematicTown || panel.id === 'malaz-city' ? 59 : 26) * scale;
  // Keep the entire lake in one sheet even when looking uphill from the quay.
  const east = lake ? Math.max(...lake.map(([x]) => x)) + 3.8 : -Infinity;
  const west = lake ? Math.min(...lake.map(([x]) => x)) - pad : Infinity;
  const north = lake ? Math.min(...lake.map(([, z]) => z)) - pad : Infinity;
  return new THREE.Vector4(
    Math.floor(Math.min(origin[0] - pad, west) / step) * step,
    Math.floor(Math.min(origin[1] - pad, north) / step) * step,
    Math.ceil(Math.max(east, origin[0] + sceneWidth * scale + pad) / step) * step,
    Math.ceil((origin[1] + sceneDepth * scale + pad) / step) * step,
  );
}

export function buildRegionalTerrain(
  panel: Panel,
  origin: Point,
  scale: number,
  grid: ReliefGrid,
  texture: THREE.Texture,
  inset: boolean,
  coastGrid?: ReliefGrid,
  roads: readonly (readonly Point[])[] = [],
  redraw?: () => void,
  outside?: RegionalTerrain['height'],
): RegionalTerrain {
  const style = describeSurface(panel);
  // Wash the road directly into the ground pigment. Unlike a dotted journey,
  // these schematic streets have no direction, endpoint, or traveller.
  const streets = (panel.id === 'darujhistan' ? [] : roads).flatMap((path) =>
    path.slice(1).map(([x, z], i) => {
      const [a, b] = path[i],
        dx = x - a,
        dz = z - b;
      return {
        a,
        b,
        dx,
        dz,
        len: dx * dx + dz * dz,
        left: Math.min(a, x) - 1.3,
        right: Math.max(a, x) + 1.3,
        top: Math.min(b, z) - 1.3,
        bottom: Math.max(b, z) + 1.3,
      };
    }),
  );
  const verge = new THREE.Color(0x775839),
    paving = new THREE.Color(0xe9c893);
  const step = chartWidth / (grid.columns - 1);
  const port = panel.id === 'genabaris';
  const desertTown = ['hissar', 'ehrlitan', 'aren', 'yghatan', 'ugarat'].includes(panel.id);
  const lake = panel.profile === 'city' && panel.relief && !inset ? lakeOutline : undefined;
  const cut = regionalBounds(panel, origin, scale, step, lake);
  const bounds: Bounds = inset
    ? { left: 0, top: 0, right: sceneWidth, bottom: sceneDepth }
    : {
        left: (cut.x - origin[0]) / scale,
        top: (cut.y - origin[1]) / scale,
        right: (cut.z - origin[0]) / scale,
        bottom: (cut.w - origin[1]) / scale,
      };
  const width = bounds.right - bounds.left;
  const depth = bounds.bottom - bounds.top;
  const edgeDistance = (x: number, z: number) =>
    Math.min(x - bounds.left, bounds.right - x, z - bounds.top, bounds.bottom - z);
  const reliefWeight = (x: number, z: number) => {
    if (inset) return 1;
    const rim = apronWeight(x - bounds.left, z - bounds.top, width, depth);
    if (!panel.relief) {
      if (panel.schematicTown) return rim;
      if (port) {
        // The enlarged bay meets a headland to the south. Keep the docks
        // level and feather out along the curved shore, well beyond the town.
        const radius = Math.hypot((x - 67) / 106, (z - 45) / 89);
        const arc = Math.sin(0.071 * x - 0.049 * z) * 0.046 + Math.cos(0.14 * z + x * 0.035) * 0.027;
        return rim * (1 - THREE.MathUtils.smoothstep(radius + arc, 0.49, 1.19));
      }
      if (panel.id === 'malaz-city' && x < 11 && z > 27 && z < 66) {
        // Preserve the upstream river beyond the edge of the city plan.
        const channel = 1 - THREE.MathUtils.smoothstep(Math.abs(z - 45), 6, 17);
        return (
          rim * channel +
          rim *
            (1 - channel) *
            (1 - THREE.MathUtils.smoothstep(Math.hypot((x - 60) / 96, (z - 45) / 81), 0.61, 1.08))
        );
      }
      const radius = Math.hypot((x - 60) / 96, (z - 45) / 81);
      return rim * (1 - THREE.MathUtils.smoothstep(radius, 0.61, 1.08));
    }
    // Keep adjacent islands and the opposite bank on the parent chart. A
    // feathered strip follows the modelled shore rather than the tile bounds.
    const fade = THREE.MathUtils.smoothstep;
    if (panel.profile === 'approach' || panel.profile === 'avenue') {
      const distance = Math.hypot((x - 60) / 72, (z - 45) / 59);
      const longEdge = 1 - fade(Math.max(Math.abs(z - 45) - 45, Math.abs(x - 60) - 60), 0, 17);
      return rim * (1 - fade(distance, 1.01, 1.37)) * longEdge;
    }
    if (panel.profile === 'headland') {
      const radius = Math.hypot((x - 62) / 1.12, (z - 45) * 1.01);
      const arc = 1.7 * Math.sin(0.19 * z + 0.08 * x) + 1.15 * Math.cos(0.23 * x - 0.14 * z);
      return rim * (1 - fade(radius + arc, 24, 46));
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
    const y =
      sampleElevation(grid, (origin[0] + x * scale) / chartWidth, (origin[1] + z * scale) / chartDepth) /
      scale;
    return outside ? y : y - 0.065 * (1 - THREE.MathUtils.smoothstep(edgeDistance(x, z), 0, 3.5));
  };
  const basinDistance = (x: number, z: number) =>
    lake ? lakeDistance(origin[0] + x * scale, origin[1] + z * scale) : -Infinity;
  const riverDistance = (x: number, z: number) => (lake ? channelDistance(x, z, origin, scale) : Infinity);
  const basinBlend = (distance: number) => THREE.MathUtils.smoothstep(distance, -2.4, -0.92);
  const datum = panel.schematicTown ? Math.max(1.15, base(60, 45)) : 0;
  // Land south of the outer roads and east of the outer curtain, from
  // the city and campaign plates respectively. Ribs follow a continuous spine.
  const skirts = (x: number, z: number) => {
    if (!lake || x < 38 || (x < 115 && z < 74)) return 0;
    const south = (z - 82 - 1.6 * Math.sin(x * 0.22) + 0.072 * (x - 78)) / 4.9;
    const east = (z - gadrobiRelief[1] - 3.4 * Math.sin(x * 0.21) - 0.35 * (x - gadrobiRelief[0])) / 12;
    const ribs = 0.51 + 0.49 * Math.sin(0.49 * x + 0.32 * z + 1.3 * Math.sin(0.41 * z));
    const southRidge =
      Math.exp(-south * south - ((x - 77) / 30) ** 2) * THREE.MathUtils.smoothstep(z, 74, 79);
    const eastRidge =
      Math.exp(-east * east - ((x - gadrobiRelief[0]) / 25) ** 2) * THREE.MathUtils.smoothstep(x, 115, 125);
    return (
      (southRidge * 3.25 + eastRidge * 7.5) *
      (0.63 + 0.37 * ribs) *
      THREE.MathUtils.smoothstep(edgeDistance(x, z), 1, 13)
    );
  };
  const height = (x: number, z: number, bank = basinDistance(x, z), river = riverDistance(x, z)) => {
    if (inset && panel.id === 'kharkanas') return kharkanasHeight(x, z);
    const parent = base(x, z);
    const shore = bank < 0 ? 1.1 * (1 - Math.exp(bank * 1.4)) : Math.max(-2.7, -bank * 1.34);
    const registered = THREE.MathUtils.lerp(parent, shore, basinBlend(bank));
    const local = reliefWeight(x, z);
    if (panel.profile === 'headland' && coastGrid) {
      const distance = sampleElevation(coastGrid, (x * 2 + 159.5) / 559, (z * 2 + 189.5) / 559);
      const shelf =
        distance < 0
          ? Math.max(-3.25, distance * 0.45)
          : 2.5 * (1 - Math.exp(-distance / 6)) + distance * 0.052;
      const rim = apronWeight(x - bounds.left, z - bounds.top, width, depth);
      const bankHeight = THREE.MathUtils.lerp(parent, shelf, rim);
      return local ? THREE.MathUtils.lerp(bankHeight, style.height(x, z), local) : bankHeight;
    }
    if (panel.schematicTown) {
      // Preserve the parent coastline and the general grade. A compact
      // terrace keeps the illustrative city readable on enlarged relief.
      const distance = coastGrid
        ? sampleElevation(coastGrid, (x * 2 + 159.5) / 559, (z * 2 + 189.5) / 559)
        : parent * 4;
      const grade =
        datum +
        THREE.MathUtils.clamp((parent - datum) * 0.31, -datum * 0.68, 5.3) +
        0.43 * Math.sin(x * 0.11 + z * 0.03) * Math.sin(z * 0.14);
      const shelf =
        distance < 0 ? distance * 0.38 : 1.18 * (1 - Math.exp(-distance / 3.5)) + distance * 0.042;
      const rise = Math.max(-2.8, Math.min(grade, shelf));
      if (panel.id === 'letheras') {
        // The northern regional watercourse ends outside the plate. Sampling
        // its last broad stroke as a city bank creates a detached pond.
        const outskirts = THREE.MathUtils.lerp(
          Math.max(rise, 1.05),
          rise,
          THREE.MathUtils.smoothstep(z, -2, 20),
        );
        const town = THREE.MathUtils.smoothstep(Math.min(x + 27, 147 - x, z + 12, 104 - z), 0, 20);
        const level = town ? THREE.MathUtils.lerp(outskirts, wardHeight(x, z), town) : outskirts;
        return THREE.MathUtils.lerp(parent, level, local);
      }
      if (panel.id === 'hissar' || panel.id === 'ehrlitan') {
        const lift = portRise(panel.id, x, z) * THREE.MathUtils.smoothstep(distance, 1.35, 6);
        return THREE.MathUtils.lerp(parent, rise + lift, local);
      }
      if (panel.id === 'aren' || panel.id === 'saltoan')
        return THREE.MathUtils.lerp(parent, gateTownHeight(panel.id, x, z, rise), local);
      if (panel.id === 'coral') {
        const later = panel.plan?.edition === 'later';
        return THREE.MathUtils.lerp(parent, coralHeight(x, z, rise, later), local);
      }
      return THREE.MathUtils.lerp(parent, rise, local);
    }
    if (port && local) {
      const bay = style.height(x, z);
      const inland = THREE.MathUtils.smoothstep(Math.hypot(x - 76, (z - 44) * 1.21), 32, 64);
      const undulation = Math.sin(0.16 * x + 0.09 * z) + 0.54 * Math.cos(0.21 * z - 0.08 * x);
      const terrace = bay + Math.max(0, bay) * inland * (1.4 + 0.77 * undulation);
      return THREE.MathUtils.lerp(registered, terrace, local);
    }
    let level =
      (local ? THREE.MathUtils.lerp(registered, style.height(x, z), local) : registered) + skirts(x, z);
    if (lake) {
      // Carry the unnamed western inlet across the nested Azur sheet.
      const east = origin[0] + x * scale;
      if (east < westMouth[0] + 2.6) {
        // Hold the registered channel open until it reaches the lake, then
        // blend its bed into the shelf before the centreline's rounded cap.
        const d = waterLineDistance(campaignChannels.west, east, origin[1] + z * scale);
        // Continue the grade on dry land. Stopping the cut at the edge of
        // the water leaves a high lip that conceals the entire inlet.
        const channel = 1 - THREE.MathUtils.smoothstep(d, 0.88, 2.6);
        const mouth = 1 - THREE.MathUtils.smoothstep(bank, -0.025, 0.69);
        const grade = ((d - 0.44) * (d < 0.44 ? 0.72 : 0.32)) / scale;
        level = THREE.MathUtils.lerp(level, Math.min(level, grade), channel * mouth);
      }
      const radius = tenderRadius(x, z);
      if (radius < 1.65) level = Math.max(level, 1.25 * (1 - radius));
      // The split sheet puts Maiten on the dry bank immediately west of
      // the mouth. Extend its bank across the edge of the imported grid.
      if (x < 21 && x > -10 && z > 31 && z < 51) {
        const width = THREE.MathUtils.smoothstep(x, -10, 2) * (1 - THREE.MathUtils.smoothstep(x, 17, 20.5));
        const rise = 0.78 * Math.tanh((z - 34.7 - 0.5 * Math.sin(0.55 * x)) * 0.5);
        level = THREE.MathUtils.lerp(
          level,
          Math.max(level, rise),
          width * (1 - THREE.MathUtils.smoothstep(z, 44, 51)),
        );
      }
      const q = quarryRadius(x, z);
      if (q < 1) {
        const terrace =
          0.66 +
          0.55 * THREE.MathUtils.smoothstep(q, 0.4, 0.5) +
          0.58 * THREE.MathUtils.smoothstep(q, 0.65, 0.75);
        level = THREE.MathUtils.lerp(
          Math.max(0, level - 2.1, Math.min(terrace, level)),
          level,
          THREE.MathUtils.smoothstep(q, 0.84, 1),
        );
      }
      // Open a shallow valley south of Ridge. The Foss shares the lake's
      // waterline all the way through town, including beneath the walls.
      if (z > 75 && z < 112 && x > 19 && x < 66) {
        const bend = THREE.MathUtils.smoothstep(z, 75, 86);
        const offset = Math.abs(x - (46 - 7 * bend));
        const valley =
          bend *
          (1 - THREE.MathUtils.smoothstep(z, 93, 112)) *
          (1 - THREE.MathUtils.smoothstep(offset, 1, 19));
        level = THREE.MathUtils.lerp(level, Math.min(level, 0.48 + offset * 0.14), valley);
      }
    }
    if (river < 8 && x <= 29) {
      // Grade both Maiten banks from the registered river centreline. Near
      // the waterline the bank profile replaces steps in the imported relief.
      const valley = THREE.MathUtils.smoothstep(z, 74, 81);
      const grade = (river - 1.38) * (0.54 - 0.27 * valley);
      const shoulder = 1 - THREE.MathUtils.smoothstep(river, 2.25, 4.7 + 3.3 * valley);
      const mouth = THREE.MathUtils.smoothstep(z, 36, 42);
      level = THREE.MathUtils.lerp(level, grade, shoulder * mouth);
    } else if (river < 8) {
      // Keep the urban banks narrow. Open the valley through the raised
      // ground south of the streets so the Foss is visible from an angle.
      const valley = THREE.MathUtils.smoothstep(z, 74, 81);
      const width = 3.55 + 4.45 * valley;
      const channel = (river - 1.38) * (0.62 - 0.35 * valley);
      const bank = THREE.MathUtils.smoothstep(river, 1.6, width);
      level = THREE.MathUtils.lerp(Math.min(level, channel), level, bank);
    }
    if (!outside || edgeDistance(x, z) >= 18) return level;
    const rim = outside(origin[0] + x * scale, origin[1] + z * scale) / scale;
    return THREE.MathUtils.lerp(rim, level, THREE.MathUtils.smoothstep(edgeDistance(x, z), 0, 18));
  };
  // Subdividing the parent triangles preserves their exact height along every tile edge.
  const subdivisions = Math.ceil(step / (scale * 0.64));
  const segments = inset ? Math.ceil(width / 0.76) : Math.round((cut.z - cut.x) / step) * subdivisions;
  const rowCount = inset ? Math.ceil(depth / 0.76) : Math.round((cut.w - cut.y) / step) * subdivisions;
  const geometry = new THREE.PlaneGeometry(width, depth, segments, rowCount);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(bounds.left + width / 2, 0, bounds.top + depth / 2);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const detailedPositions = new Float32Array(position.count * 3);
  const pigments = new Float32Array(position.count * 4);
  const masks =
    panel.schematicTown || panel.geography?.kind === 'city' || panel.id === 'darujhistan' || port
      ? new Float32Array(position.count * 4)
      : undefined;
  const color = new THREE.Color();

  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const bank = basinDistance(x, z);
    const river = riverDistance(x, z);
    const y = height(x, z, bank, river);
    const local = reliefWeight(x, z);
    const basin = basinBlend(bank);
    if (local > 0) style.color(x, z, y, color);
    else color.copy(ground);
    let ink = local;
    if (panel.profile === 'avenue' || panel.profile === 'approach') {
      // The town and road retain their own palette, while the last band
      // of sand or grass blends into the surrounding geographic drawing.
      const d = Math.hypot((x - 60) / 62, (z - 45) / 55);
      const wave = 0.055 * Math.cos(0.13 * x - 0.04 * z) + 0.044 * Math.sin(0.21 * z + 0.19 * x);
      const edges = Math.min(x, 120 - x, z, 90 - z);
      ink *=
        (1 - THREE.MathUtils.smoothstep(d + wave, 0.75, 1.16)) * THREE.MathUtils.smoothstep(edges, -8, 9);
    }
    if (port && y > 0) {
      const outer = THREE.MathUtils.smoothstep(Math.hypot(x - 76, (z - 44) * 1.32), 25, 58);
      const grass = 0.15 * Math.sin(0.15 * x + 0.28 * z) + 0.15 * Math.cos(0.4 * z - 0.06 * x);
      color.lerp(portGrass, outer * (0.53 + grass) * THREE.MathUtils.smoothstep(y, 0.07, 0.34));
    }
    if (panel.schematicTown && y > 0) {
      const edge = Math.hypot((x - 60) / 39, (z - 45) / 28) + Math.sin(z * 0.41 + x * 0.27) * 0.05;
      color.lerp(pathTint, 0.82 * (1 - THREE.MathUtils.smoothstep(edge, 0.45, 1.07)));
    }
    if (lake) {
      const radius = Math.hypot((x - 64) / 66, (z - 43) / 44);
      const city = 1 - THREE.MathUtils.smoothstep(radius + 0.035 * Math.sin(x * 0.31 + z * 0.25), 0.7, 1.12);
      const intensity = y > 0.16 ? local * city : local;
      color.lerp(ground, 1 - intensity);
      if (bank < 0 && bank > -2) {
        color.lerp(sand, 0.43 * (1 - THREE.MathUtils.smoothstep(-bank, 0.01, 0.44)));
      }
      ink = Math.max(basin * THREE.MathUtils.smoothstep(bank, -1.56, -0.14), intensity);
      if (z > 61) {
        ink *= 1 - (1 - THREE.MathUtils.smoothstep(x, 21, 35)) * THREE.MathUtils.smoothstep(z, 61, 72);
      }
    }
    if (lake && origin[0] + x * scale < westMouth[0] + 0.73) {
      const bank = waterLineDistance(campaignChannels.west, origin[0] + x * scale, origin[1] + z * scale);
      ink = Math.max(ink, 1 - THREE.MathUtils.smoothstep(bank, 0.48, 0.73));
    }
    if (lake && quarryRadius(x, z) < 1) {
      color.copy(rock).lerp(sand, 0.6 * THREE.MathUtils.smoothstep(y, 0.65, 1.6));
      ink = 1;
    }
    if (lake && y > 0 && tenderRadius(x, z) < 1.1) {
      color.copy(sand).lerp(ground, THREE.MathUtils.smoothstep(y, 0.04, 0.46));
      ink = 1;
    }
    if (outside && y < 0 && edgeDistance(x, z) < 18)
      ink = Math.max(ink, 1 - THREE.MathUtils.smoothstep(edgeDistance(x, z), 0, 18));
    if (river < 3.6) {
      const weight = 1 - THREE.MathUtils.smoothstep(river, 1.65, 3.6);
      ink = Math.max(ink, weight);
      color.lerp(sand, 0.72 * weight * THREE.MathUtils.smoothstep(river, 1.27, 1.76));
    }
    const crest = skirts(x, z);
    if (crest > 0.01) {
      ink = Math.max(ink, THREE.MathUtils.smoothstep(crest, 0, 1.4));
      color.lerp(ground, 0.73).lerp(rock, THREE.MathUtils.smoothstep(crest, 0.37, 5.4) * 0.8);
    }
    if (masks && !lake && y > 0) {
      const edge = THREE.MathUtils.smoothstep(edgeDistance(x, z), 0.6, 9.8) * local;
      const loam = broadGround(x * 0.23, z * 0.23);
      const damp = 1 - THREE.MathUtils.smoothstep(y, 0.02, 0.68);
      const dist =
        panel.id === 'capustan'
          ? Math.hypot((x - 60) / 22, (z - 24) / 17)
          : port
            ? Math.hypot((x - 80) / 50, (z - 46) / 31)
            : Math.hypot((x - 60) / 39, (z - 45) / 25);
      const open = THREE.MathUtils.smoothstep(dist, 0.68, 1.22);
      color.lerp(grassTint, edge * open * (0.28 + 0.36 * loam)).lerp(pathTint, edge * (1 - open) * 0.27);
      if (panel.id === 'kharkanas') {
        const pit = Math.hypot((x - 105) / 8.4, (z - 47) / 4.9);
        const shelf = 1 - THREE.MathUtils.smoothstep(pit, 0.79, 1.06);
        color.lerp(rock, shelf * (0.78 + 0.14 * Math.cos(pit * 21)));
        if (pit < 0.69) color.lerp(upland, 0.39);
      }
      if (desertTown) color.lerp(sand, edge * (0.54 + loam * 0.32));
      masks.set([edge, 0, desertTown ? 0.86 : 0.78 * (1 - open) + open * loam * 0.53, damp], i * 4);
    }
    if (masks && lake && y > 0) {
      // The nested sheet follows the whole lake, well beyond the streets.
      // Preserve its inner join to the open terrain at full coverage.
      const apron = outside ? 1 : THREE.MathUtils.smoothstep(edgeDistance(x, z), 0.5, 10);
      const bankWet = 1 - THREE.MathUtils.smoothstep(-bank, 0.03, 1.32);
      masks[i * 4] = apron;
      masks[i * 4 + 3] = bankWet;
      const region = Math.hypot((x - 58) / 91, (z - 47) / 54);
      const coverage =
        (1 - THREE.MathUtils.smoothstep(region, 0.8, 1.16)) *
        THREE.MathUtils.smoothstep(edgeDistance(x, z), 2, 13);
      if (coverage > 0) {
        const shore = 1 - THREE.MathUtils.smoothstep(-bank / scale, 0.3, 3.9);
        const floodplain = 1 - THREE.MathUtils.smoothstep(river, 1.32, 3.2);
        const damp = Math.max(shore, floodplain) * (1 - THREE.MathUtils.smoothstep(y, 0.2, 1.5));
        const road = 1 - THREE.MathUtils.smoothstep(daruRoadMargin(x, z), 0.02, 1.04);
        const soil = broadGround(x * scale, z * scale);
        color.lerp(grassTint, coverage * 0.22 * soil).lerp(pathTint, coverage * road * 0.49);
        ink = Math.max(ink, coverage * (0.32 + 0.33 * road));
        masks.set([apron, 0, coverage * Math.max(road, soil * 0.6), Math.max(bankWet, damp)], i * 4);
      }
    }
    if (streets.length && y > 0.07) {
      let distance = Infinity;
      for (const s of streets) {
        if (x < s.left || x > s.right || z < s.top || z > s.bottom || !s.len) continue;
        const t = THREE.MathUtils.clamp(((x - s.a) * s.dx + (z - s.b) * s.dz) / s.len, 0, 1);
        distance = Math.min(distance, Math.hypot(x - s.a - t * s.dx, z - s.b - t * s.dz));
      }
      if (distance < 1.25) {
        const shoulder = 1 - THREE.MathUtils.smoothstep(distance, 0.48, 1.22);
        ink = Math.max(ink, shoulder);
        color
          .lerp(verge, 0.75 * shoulder)
          .lerp(paving, 0.92 * (1 - THREE.MathUtils.smoothstep(distance, 0.18, 0.65)));
      }
    }
    pigments.set([color.r, color.g, color.b, ink], i * 4);
    detailedPositions.set([x, y, z], i * 3);
    position.setY(i, y);
    uv.setXY(i, (origin[0] + x * scale) / chartWidth, 1 - (origin[1] + z * scale) / chartDepth);
  }
  geometry.computeVertexNormals();
  applyGroundSlope(geometry, position, masks, pigments, scale);
  const controls = masks && surfaceControls(geometry, masks, chartSize, scale, malazanHabitat);
  geometry.morphAttributes.position = [new THREE.BufferAttribute(detailedPositions, 3)];
  geometry.morphAttributes.normal = [geometry.getAttribute('normal').clone()];
  for (let i = 0; i < position.count; i++) position.setY(i, base(position.getX(i), position.getZ(i)));
  geometry.computeVertexNormals();
  geometry.setAttribute('terrainPigment', new THREE.BufferAttribute(pigments, 4));
  const pigment = { value: 0 };
  const surface = new THREE.Mesh(geometry, nearMaterial(texture, pigment, datum));
  surface.receiveShadow = true;
  const details = buildStructures(panel, height, redraw);
  if (
    (panel.schematicTown || panel.geography?.kind === 'city') &&
    !panel.relief?.details &&
    panel.id !== 'darujhistan'
  ) {
    details.add(dressCity(buildCityArt(panel.id, height, panel.terrain, true, panel.plan?.edition), redraw));
  }
  // The apron overlaps the chart by a narrow band. Its recessed rim prevents
  // a grazing-angle gap or coplanar fragments along the depth boundary.
  const trim = outside ? 0 : 1.15;
  cut.add(new THREE.Vector4(trim, trim, -trim, -trim));
  const terrain = {
    surface,
    details,
    water: drawWater(geometry, pigment, { origin, scale, network: inlandWater }),
    cut,
    pigment,
    height,
    isBasin: !!lake,
  };
  if (masks)
    landscapeDetails.set(terrain, {
      bounds: new THREE.Box3(
        new THREE.Vector3(origin[0] + scale * bounds.left, 0, origin[1] + scale * bounds.top),
        new THREE.Vector3(origin[0] + scale * bounds.right, scale * 14, origin[1] + scale * bounds.bottom),
      ),
      plantScale: 1.85 * scale,
      ground: bindGroundMaterial(
        surface.material,
        temperateGroundScans,
        chartSize,
        redraw,
        undefined,
        scale,
        controls,
      ),
      garden: daruVegetation(details),
    });
  return terrain;
}
