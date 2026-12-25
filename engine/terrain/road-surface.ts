import * as THREE from 'three';
import type { Point } from '../series/atlas-types.ts';
import type { SitePlan } from '../series/site-plan.ts';
import { waterLineDistance } from './water.ts';

const spacing = 0.27;
const { clamp, smoothstep } = THREE.MathUtils;
const spanKinds = new Set(['bridge', 'arch', 'tower-bridge', 'rope', 'pier', 'steps', 'gallery']);
const buildingKinds = new Set(['house', 'rowhouse', 'hall', 'inn', 'keep', 'tower', 'spire', 'dome', 'mill']);

interface RoadSample {
  x: number;
  z: number;
  edge: number;
  r: number;
  g: number;
  b: number;
  track: number;
  weight: number;
  index?: number;
}

/** Append a shared road bed so elbows and crossings have no coplanar strips. */
export function appendRoads(
  plan: SitePlan,
  height: (x: number, z: number) => number,
  positions: number[],
  colors: number[],
  indices: number[],
) {
  const paths = plan.paths.filter(([kind]) => kind === 'road');
  if (!paths.length) return;
  const profile = new Array<number>(positions.length).fill(0);
  const roadSoil = new THREE.Color(plan.colors.soil);
  const bounds = paths.flatMap(([, line, width]) => line.flatMap(([x]) => [x - width, x + width]));
  const stride = 8 + Math.ceil((Math.max(...bounds) - Math.min(...bounds)) / spacing);
  const surface = new Map<number, RoadSample>();

  function endTreatment(path: SitePlan['paths'][number], atStart: boolean) {
    const [, line, roadWidth] = path;
    const point = atStart ? line[0] : line.at(-1)!;
    const [x, z] = point;
    const edge = Math.min(Math.abs(x), Math.abs(120 - x), Math.abs(z), Math.abs(90 - z)) < 0.12;
    const landing = plan.paths.some(
      ([kind, line, width]) =>
        spanKinds.has(kind) &&
        Math.min(...[line[0], line.at(-1)!].map(([u, v]) => Math.hypot(x - u, z - v))) < 0.5 + width * 0.74,
    );
    if (edge || landing) return { taper: false, butt: true };
    const contact = paths.some(
      (other) => other !== path && waterLineDistance(other[1], x, z) < 0.5 * other[2] + 0.24 * roadWidth,
    );
    const [u, v] = atStart ? line.at(-1)! : line[0];
    const loop = line.length > 2 && Math.hypot(u - x, v - z) < roadWidth * 0.52;
    const gateway = plan.paths.some(
      ([kind, line, width]) =>
        (kind === 'wall' || kind === 'palisade') &&
        waterLineDistance(line, x, z) < Math.max(1.7, roadWidth) + 0.5 * width,
    );
    const building = plan.pieces.some(([kind, u, v, w, d, , rotation = 0]) => {
      if (!buildingKinds.has(kind)) return false;
      const angle = (rotation * Math.PI) / 180,
        dx = x - u,
        dz = z - v;
      return (
        Math.abs(dx * Math.cos(angle) + dz * Math.sin(angle)) < w * 0.51 + 0.3 &&
        Math.abs(dz * Math.cos(angle) - dx * Math.sin(angle)) < d * 0.51 + 0.3
      );
    });
    return { taper: !(contact || loop || gateway || building), butt: false };
  }

  for (const path of paths) {
    const [, line, width, , tone] = path;
    const color = new THREE.Color(tone ?? '#c9ac79').lerp(roadSoil, tone ? 0.06 : 0.23);
    const begin = endTreatment(path, true),
      finish = endTreatment(path, false);
    const lengths = line.slice(1).map(([x, z], i) => Math.hypot(x - line[i][0], z - line[i][1]));
    const total = lengths.reduce((sum, length) => sum + length, 0);
    const taper = Math.min(1.75, width * 0.94, total * 0.34);
    const half = width * 0.52,
      pad = half * 1.13 + spacing * 1.9;
    let station = 0;
    for (const [i, length] of lengths.entries()) {
      if (length === 0) continue;
      const [[ax, az], [bx, bz]] = [line[i], line[i + 1]];
      const dx = (bx - ax) / length,
        dz = (bz - az) / length;
      const firstRow = Math.floor((Math.min(az, bz) - pad) / spacing);
      const lastRow = Math.ceil((Math.max(az, bz) + pad) / spacing);
      for (let iz = firstRow; iz <= lastRow; iz++) {
        const z = iz * spacing;
        // Restrict each row to the portion of this segment that can reach it.
        const t0 = dz ? (z - pad - az) / dz : 0,
          t1 = dz ? (z + pad - az) / dz : length;
        const u = ax + dx * clamp(Math.min(t0, t1), 0, length),
          v = ax + dx * clamp(Math.max(t0, t1), 0, length);
        const firstColumn = Math.floor((Math.min(u, v) - pad) / spacing);
        const lastColumn = Math.ceil((Math.max(u, v) + pad) / spacing);
        for (let ix = firstColumn; ix <= lastColumn; ix++) {
          const x = ix * spacing,
            px = x - ax,
            pz = z - az;
          const along = px * dx + pz * dz,
            projected = clamp(along, 0, length);
          const across = px * dz - pz * dx;
          const distance = Math.hypot(across, along - projected);
          if (distance > pad) continue;
          const at = station + projected;
          const tip = Math.min(begin.taper ? at : total, finish.taper ? total - at : total);
          const widthVariation =
            1 + 0.062 * Math.sin(x * 1.82 + z * 0.73) + 0.032 * Math.sin(z * 2.96 - x * 1.27);
          const radius = half * widthVariation * (0.25 + 0.75 * smoothstep(tip, 0, taper));
          let edge = radius - distance;
          if (begin.butt && i === 0) edge = Math.min(edge, along + 0.06);
          if (finish.butt && i === lengths.length - 1) edge = Math.min(edge, length - along + 0.06);
          if (edge < -spacing * 1.62) continue;
          const lateral = distance / radius;
          const cartTrack = Math.exp(-(((lateral - 0.43) / 0.23) ** 2));
          const footTrack = 1 - smoothstep(lateral, 0.17, 0.8);
          const track = THREE.MathUtils.lerp(footTrack, cartTrack, smoothstep(width, 1.05, 2.25));
          const weight = 0.01 + smoothstep(edge, -0.18, 0.22) * 2 + Math.max(0, edge);
          const key = ix + iz * stride;
          const sample = surface.get(key);
          if (sample) {
            sample.edge = Math.max(sample.edge, edge);
            sample.r += color.r * weight;
            sample.g += color.g * weight;
            sample.b += color.b * weight;
            sample.track += track * weight;
            sample.weight += weight;
          } else
            surface.set(key, {
              x,
              z,
              edge,
              r: color.r * weight,
              g: color.g * weight,
              b: color.b * weight,
              track: track * weight,
              weight,
            });
        }
      }
      station += length;
    }
  }

  function vertex(sample: RoadSample) {
    if (sample.index !== undefined) return sample.index;
    const { x, z, edge, r, g, b, track, weight } = sample;
    const index = (sample.index = positions.length / 3);
    positions.push(x, height(x, z) + 0.108, z);
    colors.push(r / weight, g / weight, b / weight);
    profile.push(1, edge, track / weight);
    return index;
  }

  for (const [key, a] of surface) {
    const b = surface.get(key + 1),
      c = surface.get(key + stride),
      d = surface.get(key + stride + 1);
    if (!b || !c || !d || Math.max(a.edge, b.edge, c.edge, d.edge) < -0.05) continue;
    const i = vertex(a),
      j = vertex(b),
      k = vertex(c),
      l = vertex(d);
    indices.push(i, k, l, i, l, j);
  }
  return profile;
}

/** World-space wear and grit stay continuous at joins and recede as the view pulls back. */
export function finishRoads(material: THREE.MeshStandardMaterial, snow = false) {
  material.alphaToCoverage = true;
  material.customProgramCacheKey = () => (snow ? 'road-snow' : 'road-surface');
  material.onBeforeCompile = (shader) => {
    const varyings = 'varying vec3 vRoadProfile;\nvarying vec2 vRoadPoint;\n';
    shader.vertexShader =
      'attribute vec3 roadProfile;\n' +
      varyings +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vRoadProfile = roadProfile;
        vRoadPoint = position.xz;`,
      );
    shader.fragmentShader =
      varyings +
      `
      float roadHash(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * .1031);
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float roadNoise(vec2 p) {
        vec2 cell = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(roadHash(cell), roadHash(cell + vec2(1, 0)), f.x),
                   mix(roadHash(cell + vec2(0, 1)), roadHash(cell + vec2(1, 1)), f.x), f.y);
      }
    ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      if (vRoadProfile.x > .5) {
        float pixel = length(fwidth(vRoadPoint));
        float grit = roadNoise(vRoadPoint * 13.0) - .5;
        grit *= 1.0 - smoothstep(.03, .16, pixel);
        float patches = roadNoise(vRoadPoint * 1.5);
        float edge = vRoadProfile.y + grit * .045;
        float feather = clamp(pixel * .68, .032, .14);
        diffuseColor.a *= smoothstep(-.028, feather, edge);
        if (diffuseColor.a <= 0.0) discard;
        float shoulder = smoothstep(.018, .27, edge);
        float wear = vRoadProfile.z * (.45 + .55 * patches);
        ${
          snow
            ? `
        // Compacted tracks cut through ridges of powder. The outer
        // edge blows across the road, thinning into the ground below.
        float gust=roadNoise(vec2(vRoadPoint.x*1.25,vRoadPoint.y*.53));
        float slush=.48*patches+.36*gust+.32*grit-.6*wear;
        float exposed=smoothstep(-.22,.40,slush+.39*(1.-shoulder));
        diffuseColor.rgb=mix(diffuseColor.rgb*.75,vec3(.59,.68,.81),exposed);
        diffuseColor.a*=smoothstep(-.12,.34,edge+.37*grit+.47*(gust-.5));
        `
            : ''
        }
        diffuseColor.rgb *= mix(vec3(.78, .71, .61), vec3(.97, .92, .84), shoulder)
          * (.93 + .24 * wear + .24 * patches + .33 * grit);
      }`,
      );
  };
}
