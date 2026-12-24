import * as THREE from 'three';

export function pitchFor(distance: number) {
  return 1.02 * (1 - THREE.MathUtils.smoothstep(distance, 72, 158));
}

export function bearing(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function distanceFor(width: number, depth: number, aspect: number) {
  return Math.max(depth, width / aspect) / (2 * Math.tan(THREE.MathUtils.degToRad(18)));
}
