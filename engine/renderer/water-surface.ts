import * as THREE from 'three';
import { landscapeLight } from './landscape-light.ts';
import { waterSurfaceFragment, waterSurfaceVertex } from '../../assets/shaders/water-surface.ts';
import { waterSurfaceField } from '../terrain/water-detail.ts';
import type { WaterNetwork, WaterPoint } from '../terrain/water.ts';

interface WaterSurfaceOptions {
  origin?: WaterPoint;
  scale?: number;
  network?: WaterNetwork;
  sheltered?: boolean;
  channelInk?: Float32Array;
  substrate?: string | number;
}

const fields = new WeakMap<WaterNetwork, ReturnType<typeof waterSurfaceField>>();

export function drawWater(
  surface: THREE.PlaneGeometry,
  blend: { value: number },
  options: WaterSurfaceOptions = {},
) {
  const { origin = [0, 0], scale = 1, network, sheltered, channelInk, substrate = '#ac9f79' } = options;
  const geometry = new THREE.BufferGeometry();
  const base = surface.getAttribute('position');
  const relief = surface.morphAttributes.position![0];
  const pigment = surface.getAttribute('terrainPigment');
  const water = new Float32Array(base.count * 3);
  const stride = channelInk ? 4 : 3;
  const bed = new Float32Array(base.count * stride);
  const bodies = new Int8Array(base.count * 3);
  let sample = network && fields.get(network);
  if (network && !sample) {
    sample = waterSurfaceField(network);
    fields.set(network, sample);
  }
  for (let i = 0; i < base.count; i++) {
    const x = base.getX(i),
      z = base.getZ(i),
      chartY = base.getY(i),
      bedY = relief.getY(i);
    const at = i * 3,
      index = i * stride;
    water[at] = x;
    water[at + 2] = z;
    bed[index] = chartY;
    bed[index + 1] = bedY;
    bed[index + 2] = pigment.getW(i);
    // A three-component attribute supplies 1 for w in WebGL. Only sites
    // with a river transition need to carry a separate bank mask.
    if (channelInk) bed[index + 3] = 1 - channelInk[i];
    // Include the vertices of triangles straddling the wet edge so their
    // interpolated flow and shelter stay in place through a partial morph.
    if (Math.min(chartY, bedY) > 0.8) continue;
    const body = sample?.(origin[0] + x * scale, origin[1] + z * scale);
    bodies[at] = Math.round(127 * (body?.currentX ?? 0));
    bodies[at + 1] = Math.round(127 * (body?.currentZ ?? 0));
    bodies[at + 2] = Math.round(127 * (body?.shelter ?? (sheltered ? 1 : 0)));
  }
  geometry.setIndex(surface.index);
  geometry.setAttribute('position', new THREE.BufferAttribute(water, 3));
  geometry.setAttribute('bed', new THREE.BufferAttribute(bed, stride));
  geometry.setAttribute('terrainPigment', pigment);
  geometry.setAttribute('waterBody', new THREE.BufferAttribute(bodies, 3, true));

  // Share the terrain morph and coverage so no second shoreline drifts
  // during the transition between the chart and the modelled shore.
  const pixelRatio = { value: 1 };
  const material = new THREE.ShaderMaterial({
    uniforms: {
      detailBlend: blend,
      chartOrigin: { value: new THREE.Vector2(...origin) },
      chartScale: { value: scale },
      sunDirection: { value: new THREE.Vector3(...landscapeLight(0, 0).sun) },
      substrate: { value: new THREE.Color(substrate) },
      waterPixelRatio: pixelRatio,
    },
    transparent: true,
    depthWrite: false,
    vertexShader: waterSurfaceVertex,
    fragmentShader: waterSurfaceFragment,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 1;
  mesh.onBeforeRender = (renderer) => {
    pixelRatio.value = renderer.getPixelRatio();
  };
  return mesh;
}
