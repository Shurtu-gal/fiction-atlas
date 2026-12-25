import { MathUtils, Vector3 } from 'three';

// Match the azimuth of the painted hillshade even when the reader turns
// around a site. The vectors are in chart coordinates, north is negative Z.
const direction = new Vector3(-67, 78, -53).normalize();
const sun = direction.toArray();
const right = new Vector3().crossVectors(new Vector3(0, 1, 0), direction).normalize();
const up = new Vector3().crossVectors(direction, right);

export function landscapeLight(tiltDegrees: number, localWeight: number) {
  const tilt = MathUtils.smoothstep(tiltDegrees, 8, 64);
  const local = MathUtils.smoothstep(localWeight, 0, 1);
  // A cool sky keeps the lee of a ridge readable. Warm direct sunlight
  // increasingly models the geometry as engraved shadows recede.
  return {
    sun,
    sky: 1.69 - 0.16 * local + 0.08 * tilt,
    direct: 2.36 + 0.56 * local,
    haze: tilt * (0.28 + 0.72 * local),
  };
}

export function shadowAnchor(target: Vector3, extent: number, resolution: number) {
  const step = (2 * extent) / resolution;
  const snap = (v: number) => Math.round(v / step) * step - v;
  return target
    .clone()
    .addScaledVector(right, snap(target.dot(right)))
    .addScaledVector(up, snap(target.dot(up)));
}
