import { MathUtils } from 'three';
const { smoothstep, lerp, clamp } = MathUtils;

export function fleck(x: number, z: number) {
  let hash = Math.imul(x, 0x1f123bb5) ^ Math.imul(z, 0x5f356495);
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
  return ((hash ^ (hash >>> 12)) >>> 0) / 0x100000000;
}

export function paperNoise(x: number, z: number) {
  const i = Math.floor(x),
    j = Math.floor(z);
  const u = smoothstep(x - i, 0, 1),
    v = smoothstep(z - j, 0, 1);
  return lerp(lerp(fleck(i, j), fleck(i + 1, j), u), lerp(fleck(i, j + 1), fleck(i + 1, j + 1), u), v) - 0.5;
}

// Shade a fine field of crags on the slopes of the registered height field.
// The chart mesh remains the source of the silhouettes and the relief under
// a road or a river. At a distance the finer cuts merge into a single face.
export function engraveRelief(
  base: Float32Array,
  cols: number,
  rows: number,
  width: number,
  height: number,
  foot = 0,
  surface = new Float32Array(width * height),
) {
  if (base.length !== cols * rows || cols < 2 || rows < 2) throw Error('Invalid relief grid');
  if (surface.length !== width * height) throw Error('Invalid engraving size');
  const light = new Int8Array(width * height);
  const sx = (cols - 1) / width,
    sz = (rows - 1) / height;
  for (let y = 0; y < height; y++) {
    const z = (y + 0.5) * sz,
      j = Math.floor(z),
      v = z - j;
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) * sx,
        i = Math.floor(u),
        s = u - i;
      const k = j * cols + i,
        l = k + cols;
      const h = lerp(lerp(base[k], base[k + 1], s), lerp(base[l], base[l + 1], s), v) - foot;
      if (h < 0.045) continue;
      const p = x * 0.5,
        q = y * 0.5;
      const strength = smoothstep(h, 0.05, 2.5);
      // Distort two intersecting sets of folds. The lower-frequency
      // watershed remains legible when the smaller spurs are mipmapped.
      const a = (p * 0.78 + q * 0.63) * 0.21,
        b = (q * 0.78 - p * 0.63) * 0.21;
      const warp = paperNoise(a * 0.76, b * 0.69);
      const hinge = paperNoise(b + 0.82 * warp, a * 0.73 + 15);
      const gully = Math.abs(paperNoise(a + hinge, b * 1.21 + warp));
      const lip = Math.abs(paperNoise(1.93 * b + 0.78 * warp + gully, 1.28 * a + hinge));
      const scree = paperNoise((a + b) * 2.1, (b - a) * 2.47);
      const mass = 0.37 - 1.71 * gully - 0.88 * lip + 0.6 * hinge + 0.26 * scree;
      surface[y * width + x] = h + strength * (1.1 + 0.55 * smoothstep(h, 2, 9)) * mass;
    }
  }
  for (let j = 4; j < height - 3; j++)
    for (let i = 4; i < width - 3; i++) {
      const k = j * width + i,
        h = surface[k];
      if (h < 0.08) continue;
      // Low, raking light. A long cast on the lee face darkens hollows,
      // while a short laplacian picks out the crest in front of that shadow.
      const x = surface[k + 1] - surface[k - 1],
        z = surface[k + width] - surface[k - width];
      const slope = (x * 0.78 + z * 0.62) / Math.sqrt(0.42 + x * x + z * z);
      const convex = h - (surface[k + 1] + surface[k - 1] + surface[k + width] + surface[k - width]) * 0.25;
      const uplight = Math.max(
        0,
        surface[k - 2 - 2 * width] - h - 0.43,
        (surface[k - 4 - 3 * width] - h - 1.2) * 0.6,
      );
      // Cast shadows across narrow valleys. Increasing the sampling distance
      // progressively keeps direct light on ridges above a lower neighbour.
      let shade = 0;
      if (i > 23 && j > 18) {
        const far = Math.max(
          surface[k - 8 - 6 * width] - 2.1,
          surface[k - 14 - 11 * width] - 3.9,
          surface[k - 23 - 18 * width] - 6.8,
        );
        shade = smoothstep(far - h, -0.5, 2.7);
      }
      const relief = 29 * slope + clamp(convex * 62, -22, 25) - Math.min(18, uplight * 16) - shade * 25;
      light[k] = Math.round(smoothstep(h, 0.1, 1.8) * relief);
    }
  return light;
}
