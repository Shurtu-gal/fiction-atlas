import * as THREE from 'three';
import type { Point } from '../../../engine/series/atlas-types.ts';
import { maiten, catlin, catlinHead } from '../daru-water.ts';

import { waterPolygonSampler } from '../../../engine/terrain/water.ts';
import { campaignLakeRings, lakeAzurRing } from '../water-world.ts';
import { campaignChannels, rhiviTrail } from '../genabackis-water.ts';

export const basinRivers: readonly (readonly Point[])[] = [
  maiten,
  catlin,
  catlinHead,
  ...Object.values(campaignChannels),
];

export const lakeOutline = lakeAzurRing;
export const lakeDistance = waterPolygonSampler([lakeOutline], 2.4);
export const campaignLakes = campaignLakeRings.map(({ id, ring }) => ({
  id,
  ring,
  distance: waterPolygonSampler([ring], 2.4),
}));
const allLakes = [...campaignLakes, { id: 'azur', ring: lakeOutline, distance: lakeDistance }].map((lake) => {
  const x = lake.ring.map((p) => p[0]),
    z = lake.ring.map((p) => p[1]);
  return {
    ...lake,
    left: Math.min(...x) - 2.4,
    right: Math.max(...x) + 2.4,
    top: Math.min(...z) - 2.4,
    bottom: Math.max(...z) + 2.4,
  };
});
export function inkedLake(x: number, z: number) {
  return allLakes.some(
    (b) => x >= b.left && x <= b.right && z >= b.top && z <= b.bottom && b.distance(x, z) > -0.65,
  );
}

// Keep coastlines and rivers as distances in chart space. Evaluate only
// their bounding boxes, then antialias in screen pixels at every zoom.
export const basinBounds = { west: 660, north: 122, width: 128, depth: 156 };
let field: THREE.DataTexture | undefined;
export function basinField() {
  if (field) return field;
  const { west, north, width, depth } = basinBounds;
  // Preserve the finest horizontal contour detail within a 2048px texture.
  const sx = 16,
    sz = 13,
    w = width * sx,
    h = depth * sz;
  const data = new Uint8Array(w * h * 2);
  for (let k = 1; k < data.length; k += 2) data[k] = 255; // Dry ground, away from any river.
  function raster(
    left: number,
    top: number,
    right: number,
    bottom: number,
    sample: (x: number, z: number, k: number) => void,
  ) {
    const lo = Math.max(0, Math.floor((left - west) * sx)),
      hi = Math.min(w, Math.ceil((right - west) * sx));
    const start = Math.max(0, Math.floor((top - north) * sz)),
      end = Math.min(h, Math.ceil((bottom - north) * sz));
    for (let j = start; j < end; j++)
      for (let i = lo; i < hi; i++) {
        sample(west + (i + 0.5) / sx, north + (j + 0.5) / sz, 2 * (j * w + i));
      }
  }
  for (const lake of allLakes)
    raster(lake.left, lake.top, lake.right, lake.bottom, (x, z, k) => {
      data[k] = Math.max(data[k], Math.round((0.5 + lake.distance(x, z) / 4.8) * 255));
    });
  for (const path of basinRivers)
    for (let n = 1; n < path.length; n++) {
      const [x, z] = path[n - 1],
        [a, b] = path[n];
      const dx = a - x,
        dz = b - z;
      raster(Math.min(x, a) - 2, Math.min(z, b) - 2, Math.max(x, a) + 2, Math.max(z, b) + 2, (px, pz, k) => {
        const u = px - x,
          v = pz - z;
        const t = THREE.MathUtils.clamp((u * dx + v * dz) / (dx * dx + dz * dz), 0, 1);
        data[k + 1] = Math.min(data[k + 1], Math.round(Math.hypot(u - dx * t, v - dz * t) * 127.5));
      });
    }
  field = new THREE.DataTexture(data, w, h, THREE.RGFormat);
  field.minFilter = field.magFilter = THREE.LinearFilter;
  field.needsUpdate = true;
  return field;
}

// Plot the trail in the terrain material. The dots keep the same ground
// positions during the transition from the flat chart to raised countryside.
function trailMarks(path: readonly Point[]) {
  return path
    .slice(1)
    .map(([x, z], i) => {
      const [u, v] = path[i],
        length = Math.hypot(x - u, z - v);
      const steps = Math.max(1, Math.round(length / 0.79));
      return `{
      vec2 a=vec2(${u.toFixed(3)},${v.toFixed(3)});
      vec2 stepVector=vec2(${((x - u) / steps).toFixed(5)},${((z - v) / steps).toFixed(5)});
      float indexOnPath=clamp(floor(dot(p-a,stepVector)/dot(stepVector,stepVector)+.5),0.,${steps}.);
      trailDistance=min(trailDistance,length(p-a-indexOnPath*stepVector));
    }`;
    })
    .join('\n');
}

export const basinInk = `
  vec3 basinPaint(vec3 colour, vec2 uv, float relief) {
    vec2 p = vec2(uv.x*1000., (1.-uv.y)*600.);
    float pixel = max(.015,length(fwidth(p))*.71);
    vec3 paper = colour;
    if (p.x>699. && p.x<720. && p.y>198. && p.y<212. && pixel<.48) {
      float trailDistance=1.;
      ${trailMarks(rhiviTrail)}
      float size=clamp(pixel*1.15,.037,.16);
      float soft=pixel*.6;
      float fade=(1.-smoothstep(.23,.48,pixel))*smoothstep(.016,.044,pixel);
      fade*=mix(smoothstep(1.6,3.8,length(p-vec2(700.,211.))),1.,smoothstep(.048,.11,pixel));
      float edge=size+max(pixel,.045);
      paper=mix(paper,vec3(.92,.74,.43),.80*fade*(1.-smoothstep(edge-soft,edge+soft,trailDistance)));
      paper=mix(paper,vec3(.089,.034,.011),fade*(1.-smoothstep(size-soft,size+soft,trailDistance)));
    }
    return paper;
  }
`;
