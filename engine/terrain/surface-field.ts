import * as THREE from 'three';
import type { LandCover } from './cover.ts';
import { paperNoise } from './engraving.ts';
import { terrainShade } from './terrain-shade.ts';

const { clamp, smoothstep } = THREE.MathUtils;
const unit = (v: number) => clamp(v, 0, 1);

export interface SurfaceInput {
  east: number;
  south: number;
  elevation: number;
  /** 1 - up component of the unit normal. */
  slope: number;
  /** Sunward component, from -1 to 1. */
  exposure: number;
  /** Positive on the dry bank, in chart units. */
  bank: number;
  kind?: LandCover['kind'];
  weight: number;
  canopy: number;
  moisture: number;
  bedrock?: number;
  pathClearance: number;
}

export interface SurfaceWeights {
  grass: number;
  soil: number;
  stone: number;
  sand: number;
  litter: number;
  snow: number;
  wetness: number;
  plantDensity: number;
}

export function sampleSurface(input: SurfaceInput): SurfaceWeights {
  const { east, south, elevation, slope, exposure, bank, kind, weight, canopy, moisture, pathClearance } =
    input;
  const dry = bank > 0 && elevation > 0;
  const patch = paperNoise(east * 0.19 + south * 0.07, south * 0.29 - east * 0.09);
  const wind = paperNoise(east * 0.057, south * 0.081);
  const shore = 1 - smoothstep(bank, 0.08, 2.1);
  const track = 1 - smoothstep(pathClearance, 0, 0.52);
  const arid = kind === 'desert' ? weight : kind === 'steppe' ? 0.42 * weight : 0;
  const wetness = dry
    ? unit(
        Math.max(moisture, shore * 0.86, kind === 'marsh' ? 0.78 * weight : 0) +
          canopy * 0.12 +
          wind * 0.15 -
          exposure * 0.1 -
          0.22 * slope,
      )
    : 1;
  const cliffs = smoothstep(slope, 0.032, 0.31);
  const high = smoothstep(elevation + wind * 2.4 + patch * 2.1 - exposure * 1.1, 7.5, 11.3);
  const bedrock = input.bedrock ?? 0;
  const snow =
    Math.max(high, kind === 'tundra' ? weight : 0) * (1 - 0.72 * cliffs) * (1 - 0.85 * track) * (1 - bedrock);
  const stone =
    (1 - snow) *
    Math.max(bedrock, unit(cliffs + 0.46 * smoothstep(elevation, 3, 7) + 0.18 * shore) * (1 - 0.8 * track));
  const open = 1 - snow - stone;
  const sand = open * (1 - track) * Math.max(arid * (1 - 0.63 * wetness), shore * 0.64 * (1 - 0.68 * canopy));
  const litter = (open - sand) * unit(canopy * 1.25) * (1 - track);
  const meadow = open - sand - litter;
  const soil =
    meadow * Math.max(track, unit(0.17 + 0.42 * arid - 0.16 * wetness - 0.44 * patch - 0.22 * wind));
  const grass = meadow - soil;
  return {
    grass,
    soil,
    stone,
    sand,
    litter,
    snow,
    wetness,
    plantDensity: dry
      ? unit((grass + 0.11 * litter) * (0.83 + 0.44 * wetness + 0.28 * patch) * (1 - track))
      : 0,
  };
}

type Habitat = (east: number, south: number) => Pick<SurfaceInput, 'kind' | 'weight' | 'canopy' | 'bedrock'>;

/**
 * Sample the already registered bed, including carved channels and local roads.
 * The coarse control grid shares a chart origin, with an extra texel for bilinear
 * reads along each edge. Keep small paths and steep faces on the finer mesh.
 */
export function surfaceControls(
  mesh: THREE.PlaneGeometry,
  masks: Float32Array,
  chartSize: THREE.Vector2,
  scale: number,
  habitat: Habitat,
  path?: (east: number, south: number) => number,
) {
  const { widthSegments: nx, heightSegments: nz, width, height } = mesh.parameters;
  mesh.setAttribute('terrainShade', terrainShade(mesh));
  const uv = mesh.getAttribute('uv'),
    positions = mesh.getAttribute('position'),
    normals = mesh.getAttribute('normal');
  const x0 = uv.getX(0) * chartSize.x,
    z0 = (1 - uv.getY(0)) * chartSize.y;
  // Named plates resolve four samples to every open-country interval.
  const step = scale < 0.25 ? 1 / 6 : 2 / 3;
  const left = Math.floor(x0 / step) - 1,
    top = Math.floor(z0 / step) - 1;
  const cols = Math.ceil((x0 + width * scale) / step) - left + 2,
    rows = Math.ceil((z0 + height * scale) / step) - top + 2;
  const rgba = new Uint8Array(cols * rows * 4);
  const dry = new Uint8Array(cols * rows * 3);
  let tint: Uint8Array | undefined;
  let needsRock = false,
    needsOrganic = false;
  const dx = (width * scale) / nx,
    dz = (height * scale) / nz;
  const surface: SurfaceInput = {
    east: 0,
    south: 0,
    elevation: 0,
    slope: 0,
    exposure: 0,
    bank: 0,
    weight: 0,
    canopy: 0,
    moisture: 0,
    pathClearance: Infinity,
  };
  for (let j = 0, k = 0; j < rows; j++) {
    const south = (j + top) * step;
    const row = clamp(Math.round((south - z0) / dz), 0, nz) * (nx + 1);
    for (let i = 0; i < cols; i++, k++) {
      const east = (i + left) * step;
      const n = row + clamp(Math.round((east - x0) / dx), 0, nx);
      const local = positions.getY(n),
        land = habitat(east, south);
      surface.east = east;
      surface.south = south;
      surface.elevation = local * scale;
      surface.slope = 1 - normals.getY(n);
      surface.exposure = -0.8 * normals.getX(n) - 0.6 * normals.getZ(n);
      // The chart bank rises at .24 per unit before saturating. Named
      // sites use a local ramp, which follows their own channel cuts.
      surface.bank = local / 0.24;
      surface.kind = land.kind;
      surface.weight = land.weight;
      surface.canopy = land.canopy;
      surface.bedrock = land.bedrock;
      if (land.bedrock) {
        tint ??= new Uint8Array(cols * rows);
        tint[k] = Math.round(255 * land.bedrock);
      }
      surface.moisture = masks[n * 4 + 3];
      surface.pathClearance = path?.(east, south) ?? Infinity;
      const w = sampleSurface(surface);
      if (local > 0 && masks[n * 4] > 0.06) {
        if (w.stone > 0.14 || masks[n * 4 + 1] > 0.14) needsRock = true;
        if (w.grass + w.soil + w.litter > 0.25) needsOrganic = true;
      }
      rgba[4 * k] = Math.round(w.sand * 255);
      rgba[4 * k + 1] = Math.round(w.snow * 255);
      rgba[4 * k + 2] = Math.round(w.litter * 255);
      rgba[4 * k + 3] = Math.round(w.wetness * 255);
      dry[3 * k] = Math.round(w.stone * 255);
      dry[3 * k + 1] = Math.round(w.soil * 255);
      dry[3 * k + 2] = Math.round(w.plantDensity * 255);
    }
  }
  const exposed = tint && new Uint8Array(positions.count);
  for (let j = 0, n = 0; j <= nz; j++) {
    const v = (z0 + j * dz) / step - top,
      row = Math.floor(v) * cols,
      b = v % 1;
    for (let i = 0; i <= nx; i++, n++) {
      const u = (x0 + i * dx) / step - left,
        a = u % 1,
        k = 3 * (row + Math.floor(u));
      const stone = filtered(dry, k, 3 * cols, a, b);
      if (exposed && tint) exposed[n] = Math.round(255 * filtered(tint, row + Math.floor(u), cols, a, b, 1));
      const soil = filtered(dry, k + 1, 3 * cols, a, b);
      masks[4 * n + 1] = Math.max(stone, masks[4 * n + 1] * 0.8);
      masks[4 * n + 2] = Math.max(soil, masks[4 * n + 2] * 0.85);
      masks[4 * n + 3] = positions.getY(n) > 0 ? filtered(dry, k + 2, 3 * cols, a, b) : 0;
    }
  }
  const texture = new THREE.DataTexture(rgba, cols, rows, THREE.RGBAFormat);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.offset.set((0.5 - left) / cols, (0.5 - top) / rows);
  texture.repeat.set(1 / (step * cols), 1 / (step * rows));
  if (exposed) mesh.setAttribute('bedrockTint', new THREE.Uint8BufferAttribute(exposed, 1, true));
  texture.userData = { needsRock, needsOrganic, bedrock: Boolean(exposed) };
  texture.needsUpdate = true;
  return texture;
}

function filtered(values: Uint8Array, k: number, stride: number, a: number, b: number, channels = 3) {
  return (
    (((1 - a) * values[k] + a * values[k + channels]) * (1 - b) +
      ((1 - a) * values[k + stride] + a * values[k + stride + channels]) * b) /
    255
  );
}

/**
 * Nested terrain meets the parent at the same height but normals computed
 * independently on either side of a trim can light a straight seam. Blend
 * towards the parent's actual triangles on both sides of the height morph.
 */
export function joinSurfaceRim(outer: THREE.PlaneGeometry, inner: THREE.PlaneGeometry, band: number) {
  const uv = outer.getAttribute('uv'),
    childUV = inner.getAttribute('uv');
  const { widthSegments: cols, heightSegments: rows } = outer.parameters;
  const { widthSegments: nx, heightSegments: nz } = inner.parameters;
  const sx = cols / (uv.getX(cols) - uv.getX(0));
  const sz = rows / (uv.getY(uv.count - 1) - uv.getY(0));
  const attributes = (mesh: THREE.PlaneGeometry) => [
    mesh.getAttribute('normal'),
    mesh.morphAttributes.normal![0],
    mesh.getAttribute('terrainGround'),
  ];
  const source = attributes(outer),
    target = attributes(inner);
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      const edge = Math.min(i, j, nx - i, nz - j);
      if (edge >= band) continue;
      const n = j * (nx + 1) + i;
      const x = (childUV.getX(n) - uv.getX(0)) * sx,
        z = (childUV.getY(n) - uv.getY(0)) * sz;
      const left = clamp(Math.floor(x), 0, cols - 1),
        top = clamp(Math.floor(z), 0, rows - 1);
      const u = unit(x - left),
        v = unit(z - top),
        nw = top * (cols + 1) + left;
      const a = u + v < 1 ? nw : nw + cols + 2,
        b = nw + 1,
        c = nw + cols + 1;
      const wa = Math.abs(1 - u - v),
        wb = Math.min(u, 1 - v),
        wc = Math.min(v, 1 - u);
      const t = smoothstep(edge, 0, band);
      for (let layer = 0; layer < source.length; layer++) {
        const from = source[layer],
          to = target[layer];
        for (let axis = 0; axis < to.itemSize; axis++) {
          const match =
            wa * from.getComponent(a, axis) +
            wb * from.getComponent(b, axis) +
            wc * from.getComponent(c, axis);
          to.setComponent(n, axis, THREE.MathUtils.lerp(match, to.getComponent(n, axis), t));
        }
      }
    }
  }
}
