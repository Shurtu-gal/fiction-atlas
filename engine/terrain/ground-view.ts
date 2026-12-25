import { Box3, Frustum, Matrix4, PerspectiveCamera, Vector3, Vector4 } from 'three';

const clip = new Matrix4();
const frustum = new Frustum();
const center = new Vector3();
const point = new Vector3();
const view = new Vector3();
const projected = new Vector4();

/** Return a representative near-side scale for a visible box in CSS pixels. */
export function landscapeScreenScale(camera: PerspectiveCamera, bounds: Box3, cssHeight: number) {
  if (cssHeight <= 0 || bounds.isEmpty()) return 0;
  camera.updateMatrixWorld();
  clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(clip);
  if (!frustum.intersectsBox(bounds)) return 0;

  // Sample the centre and a nearby point inside the frustum. The centre
  // can be behind the camera or far outside the frame on an oblique pan.
  bounds.getCenter(center);
  camera.getWorldDirection(view);
  const focal = cssHeight * camera.projectionMatrix.elements[5] * 0.5;
  let scale = 0;
  for (const x of [bounds.min.x, center.x, bounds.max.x]) {
    for (const z of [bounds.min.z, center.z, bounds.max.z]) {
      point.set(x, center.y, z);
      projected.set(x, center.y, z, 1).applyMatrix4(clip);
      if (
        projected.w <= camera.near ||
        Math.abs(projected.x) > projected.w * 1.4 ||
        Math.abs(projected.y) > projected.w * 1.4
      )
        continue;
      scale = Math.max(scale, focal / projected.w);
    }
  }
  if (scale) return scale;

  // For a small view wholly inside a large tile, use the ground on the
  // centre ray instead of the tile's offscreen corners.
  const t = (center.y - camera.position.y) / view.y;
  point.copy(camera.position).addScaledVector(view, t);
  return t > camera.near && bounds.containsPoint(point) ? focal / t : 0;
}
