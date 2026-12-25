import * as THREE from 'three';
import type { AtlasEntry, Point } from '../series/atlas-types.ts';

// The caller owns disclosure and terrain selection. These shapes receive only
// positions that the current reading has released.
export function drawFormation(entry: AtlasEntry, point: Point, height: (x: number, z: number) => number) {
  const figures = new THREE.Group();
  const traveller = entry.kind === 'character';
  const coats = new THREE.MeshStandardMaterial({
    color: entry.condition === 'fallen' ? 0x584c42 : traveller ? 0x215868 : 0x9c4439,
  });
  const silver = new THREE.MeshStandardMaterial({ color: 0xcdab7a, roughness: 0.72 });
  const body = new THREE.CylinderGeometry(0.3, 0.48, 1.15, 8);
  const head = new THREE.SphereGeometry(0.31, 10, 8);
  const collar = new THREE.CylinderGeometry(0.22, 0.43, 0.29, 8);
  const base = new THREE.CylinderGeometry(0.45, 0.52, 0.16, 10);
  const count = traveller ? 1 : (entry.figures ?? 3);
  for (let i = 0; i < count; i++) {
    const x = point[0] + (i - (count - 1) / 2) * 1.38;
    const z = point[1] + (traveller ? 1.24 : 2.45) + (i % 2) * 0.75;
    const soldier = new THREE.Group();
    const coat = new THREE.Mesh(body, coats);
    coat.position.y = 0.69;
    coat.castShadow = true;
    const helmet = new THREE.Mesh(head, silver);
    helmet.position.y = 1.48;
    const shoulder = new THREE.Mesh(collar, coats);
    shoulder.position.y = 1.24;
    const stand = new THREE.Mesh(base, silver);
    stand.position.y = 0.08;
    soldier.add(coat, helmet, shoulder, stand);
    const ground = height(x, z);
    if (ground < 0) continue;
    soldier.position.set(x, ground + 0.035, z);
    if (entry.condition === 'fallen') soldier.rotation.x = Math.PI / 2;
    figures.add(soldier);
  }
  return figures;
}

export function drawArea([x, z]: Point, radius: number, height: (x: number, z: number) => number) {
  const ring = new THREE.RingGeometry(radius - 0.33, radius, 72);
  ring.rotateX(-Math.PI / 2);
  ring.translate(x, 0, z);
  const vertices = ring.getAttribute('position');
  for (let i = 0; i < vertices.count; i++)
    vertices.setY(i, height(vertices.getX(i), vertices.getZ(i)) + 0.12);
  const material = new THREE.MeshBasicMaterial({
    color: 0xf2d291,
    opacity: 0.61,
    transparent: true,
    depthWrite: false,
  });
  return new THREE.Mesh(ring, material);
}
