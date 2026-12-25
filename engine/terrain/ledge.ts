import * as THREE from 'three';
import type { Point } from '../series/atlas-types.ts';

// Give the rim an irregular cut without moving the surveyed top or the
// underside. The intervening courses project slightly beyond the lip.
export function buildLedge(polygon: Point[], bottom: number, thickness: number, stone: string) {
  const shape = new THREE.Shape(polygon.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, steps: 6, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  const p = geometry.attributes.position;
  const paint = new Float32Array(3 * p.count),
    tint = new THREE.Color(stone);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      t = p.getY(i) / thickness;
    const offset = t > 0.001 && t < 0.999 ? Math.sin(t * 3.14159) * Math.min(1.5, thickness * 0.15) : 0;
    const angle = 2.11 * x + 3.81 * z + 1.8 * t;
    p.setXYZ(i, x + offset * Math.cos(angle), bottom + t * thickness, z + offset * Math.sin(angle));
    const shade = 0.56 + 0.61 * t + 0.13 * Math.cos(35 * t + 3 * x) + 0.08 * Math.sin(z * 5);
    paint.set([tint.r * shade, tint.g * shade, tint.b * shade], 3 * i);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute('color', new THREE.BufferAttribute(paint, 3));
  const rock = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      roughness: 0.97,
      side: THREE.DoubleSide,
    }),
  );
  rock.name = 'Rock ledge';
  rock.receiveShadow = rock.castShadow = true;
  return rock;
}
