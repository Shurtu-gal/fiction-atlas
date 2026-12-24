import * as THREE from 'three';
import { waterSurfaceFragment, waterSurfaceVertex } from '../../assets/shaders/water-surface.ts';

export function drawWater(surface: THREE.PlaneGeometry, blend: { value: number }, isLake: boolean) {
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

  // Share the terrain morph and coverage so no second shoreline drifts
  // during the transition between the chart and the modelled shore.
  const pixelRatio = { value: 1 };
  const material = new THREE.ShaderMaterial({
    uniforms: {
      detailBlend: blend,
      waveScale: { value: isLake ? new THREE.Vector2(1.35, 5.2) : new THREE.Vector2(1.25, 5.6) },
      waterPixelRatio: pixelRatio,
    },
    transparent: true, depthWrite: false,
    vertexShader: waterSurfaceVertex,
    fragmentShader: waterSurfaceFragment,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 1;
  mesh.onBeforeRender = renderer => { pixelRatio.value = renderer.getPixelRatio(); };
  return mesh;
}
