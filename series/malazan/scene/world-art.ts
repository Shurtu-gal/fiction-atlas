import {
  registerRelief,
  registerShelf,
  shelfField,
  shorelineCoverage,
} from '../../../engine/terrain/coastal-ink.ts';
import { valleyWash } from '../../../engine/terrain/chart-art.ts';
import { inciseSlopes } from '../../../engine/terrain/drainage.ts';
export { lakeOutline } from './lake-azur.ts';
import { hillSpines } from '../hill-relief.ts';
import { highlands, mineral } from '../highlands.ts';
import { campaignNames } from '../campaign-names.ts';
import { chartWater, legacyRiverIds } from '../water-world.ts';
import { landforms, worldWaterNoise as noise } from '../water-world-controls.ts';
import {
  northernRanges,
  regionalGround,
  surveyedCanopy,
  surveyedRelief,
  surveyedLowland,
} from '../physical-relief.ts';

type ArtPoint = readonly [x: number, y: number];

const width = 1000;
const height = 600;

function randomizer(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}

function chartPaths(water: ReturnType<typeof chartWater>) {
  return water.features.map((feature) => {
    const path = new Path2D();
    const geometry = feature.geometry;
    const rings = geometry.type === 'line' ? [geometry.points] : geometry.rings;
    for (const ring of rings) {
      path.moveTo(...ring[0]);
      for (let i = 1; i < ring.length; i++) path.lineTo(...ring[i]);
      if (geometry.type === 'polygon') path.closePath();
    }
    return { feature, path };
  });
}

function drawRivers(
  context: CanvasRenderingContext2D,
  paths: ReturnType<typeof chartPaths>,
  minimumWidth = 0,
) {
  context.save();
  context.lineCap = context.lineJoin = 'round';
  context.strokeStyle = '#254f62';
  for (const { feature, path } of paths) {
    if (feature.geometry.type !== 'line') continue;
    context.lineWidth = Math.max(minimumWidth, feature.geometry.width);
    context.stroke(path);
  }
  context.restore();
}

const icePalette = [
  [138, 179, 192],
  [214, 230, 231],
  [255, 255, 251],
];
const columns = 321;
const rows = 193;
export const atlasWidth = width;
export const atlasDepth = height;

function smooth(a: number, b: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export const blackdogBounds = { left: 683, top: 179, right: 720, bottom: 195.5 };
const blackdogTowns = campaignNames
  .filter((name) => name.kind === 'town')
  .map((name) => name.path[1])
  .filter(
    ([x, z]) =>
      x > blackdogBounds.left - 2 &&
      x < blackdogBounds.right + 2 &&
      z > blackdogBounds.top - 2 &&
      z < blackdogBounds.bottom + 2,
  );

export function woodlandStandAt(x: number, z: number) {
  return 0.72 * noise(x * 0.68, z * 0.82, 217) + 0.28 * noise(x * 1.44, z * 1.65, 119);
}

// The named belt is continuous, with wooded spurs on the flanks and openings
// within the main stand. The same density drives the paint and tree scatter.
export function blackdogCanopyAt(x: number, z: number) {
  const { left, top, right, bottom } = blackdogBounds;
  if (x <= left || x >= right || z <= top || z >= bottom) return 0;
  const core = Math.hypot((x - 701) / 14.1, (z - 186 + (x - 701) * 0.14) / 5.2);
  const west = Math.hypot((x - 692.1) / 5.5, (z - 188.5 - (x - 692.1) * 0.19) / 2.9);
  const east = Math.hypot((x - 711.5) / 5.1, (z - 184.8 + (x - 711.5) * 0.27) / 3.35);
  const north = Math.hypot((x - 703.1) / 4.5, (z - 183 - (x - 703.1) * 0.14) / 3.25);
  const radius = Math.min(core, west, east, north) + (noise(x * 0.42, z * 0.56, 83) - 0.5) * 0.46;
  if (radius >= 1.1) return 0;
  const clearing = Math.min(
    Math.hypot((x - 694.2) / 1.39, (z - 187.2) / 0.83),
    Math.hypot((x - 701.8) / 1.53, (z - 185.35) / 0.85),
    Math.hypot((x - 710) / 1.28, (z - 185.6) / 0.95),
  );
  const town = Math.min(...blackdogTowns.map(([a, b]) => Math.hypot(x - a, z - b)));
  const glade = smooth(0.25, 1.35, clearing + (noise(x * 1.07, z * 1.12, 18) - 0.5) * 0.42);
  const margin = Math.min(x - left, z - top, right - x, bottom - z);
  return (
    (1 - smooth(0.6, 1.1, radius)) *
    smooth(0, 0.98, margin) *
    smooth(0.85, 2.3, town) *
    (0.1 + 0.9 * glade) *
    (0.69 + 0.3 * woodlandStandAt(x, z))
  );
}

// Shared by the colour on the chart and by the raised canopy. Boundaries
// are illustrative within the broad forest belts on the printed plates.
export function woodlandBeltAt(x: number, z: number) {
  let radius = 2;
  if (x > 382 && x < 562 && z > 79 && z < 161) {
    // Shared stand field for the woods on the two general sheets and the
    // cover along Vathar, Clatar and the foot of the Caron range.
    radius = Math.min(
      Math.hypot((x - 490) / 14, (z - 130.6 - (x - 490) * 0.12) / 4.2),
      Math.hypot((x - 502) / 10.4, (z - 134.7 - (x - 502) * 0.34) / 3.2),
      Math.hypot((x - 419) / 25, (z - 129 + (x - 419) * 0.22) / 6.6),
      Math.hypot((x - 401) / 13, (z - 136 + (x - 401) * 0.52) / 7.3),
      Math.hypot((x - 445) / 11, (z - 136.7 + (x - 445) * 0.21) / 2.2),
      Math.hypot((x - 453) / 4.8, (z - 136.5 - (x - 453) * 0.26) / 1.9),
      Math.hypot((x - 533) / 11, (z - 91.3 - (x - 533) * 0.14) / 4.4),
      Math.hypot((x - 540) / 6, (z - 94.1 - (x - 540) * 0.29) / 2.2),
    );
  } else if (x > 666 && x < 695 && z >= 202 && z < 218) {
    // The narrow Moranth belt runs up the western shore of Greenwater.
    const moranth = Math.hypot((x - 678.4 - (z - 208) * 0.56) / 5.1, (z - 208) / 4.8);
    const cloud = Math.hypot((x - 683.5) / 7.4, (z - 212.8 + (x - 683.5) * 0.13) / 2.85);
    // Open glades between stands, keeping a continuous main belt. The
    // detail uses this same density field as the distant painted canopy.
    const spur = Math.hypot((x - 687.5) / 3.2, (z - 214.9) / 2.45);
    const tongue = Math.hypot((x - 674.5) / 2.5, (z - 207.1) / 2.3);
    const gap = Math.min(
      Math.hypot((x - 678.3) / 1.4, (z - 206.1) / 0.82),
      Math.hypot((x - 682.7) / 1.95, (z - 213.5) / 0.96),
      Math.hypot((x - 686.1) / 1.15, (z - 211.2) / 1.8),
    );
    const density = noise(x * 0.64, z * 0.57, 156);
    radius =
      Math.min(moranth, cloud, spur, tongue) + 0.58 * (density - 0.44) + 0.78 * (1 - smooth(0.25, 1.55, gap));
  }
  // Smaller forest belts from the northern plates. Keep candidate
  // windows outside the fade so the canopy never stops at a rectangle.
  if (z > 135 && z < 182 && x > 670 && x < 728) {
    if (z < 148)
      radius = Math.min(radius, Math.hypot((x - 684.3) / 7.1, (z - 141.5 - (x - 684) * 0.12) / 2.8));
    if (z > 170) {
      const reach = Math.hypot((x - 699.5) / 2.45, (z - 177.1 - (x - 699) * 0.15) / 1.22);
      const greydog = Math.hypot((x - 722.4) / 2.9, (z - 174.05 + (x - 722) * 0.1) / 1.52);
      const mott = Math.hypot((x - 707) / 3.8, (z - 178.6) / 2.1);
      radius = Math.min(radius, reach, greydog, mott);
    }
  } else if (z > 122 && z < 136 && x > 541 && x < 557) {
    radius = Math.min(radius, Math.hypot((x - 548.8) / 5.05, (z - 128.8 - (x - 549) * 0.38) / 2.25));
  } else if (z > 151 && z < 158 && x > 466 && x < 476) {
    radius = Math.min(radius, Math.hypot((x - 471.8) / 2.75, (z - 154.85 + (x - 472) * 0.23) / 1.29));
  }
  const surveyed = surveyedCanopy(x, z);
  if (radius > 1.22) return surveyed;
  const fringe = smooth(0.34, 0.91, radius);
  const boundary =
    radius +
    (noise(x * 0.29, z * 0.4, 88) - 0.5) * 0.47 +
    fringe * (noise(x * 0.088, z * 0.132, 41) - 0.5) * 0.49;
  return Math.max(
    surveyed,
    (1 - smooth(1, 1.22, radius)) *
      (1 - smooth(0.64, 1.07, boundary)) *
      (0.58 + noise(x * 1.25, z * 1.14, 29) * 0.39),
  );
}

export function canopyAt(x: number, z: number) {
  return Math.max(woodlandBeltAt(x, z), blackdogCanopyAt(x, z));
}

function drawMask(context: CanvasRenderingContext2D, paths: ReturnType<typeof chartPaths>, drawLakes = true) {
  let landId = 0;
  for (const { feature, path } of paths) {
    if (feature.kind !== 'coast') continue;
    context.fillStyle = 'rgb(' + ++landId + ',255,255)';
    context.fill(path);
  }
  context.globalCompositeOperation = 'destination-out';
  for (const { feature, path } of paths) {
    if (feature.kind === 'inlet' || (drawLakes && feature.kind === 'lake')) context.fill(path, 'evenodd');
  }
  context.globalCompositeOperation = 'source-over';
  for (const { feature, path } of paths) {
    if (feature.kind !== 'island') continue;
    const source = Number(feature.id.split('-')[2]);
    context.fillStyle = source <= 5 ? 'rgb(2,255,255)' : 'rgb(1,255,255)';
    context.fill(path);
  }
}

function sampleMask(pixels: Uint8ClampedArray, maskWidth: number, maskHeight: number) {
  const land = new Uint8Array(columns * rows);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = Math.round((column * (maskWidth - 1)) / (columns - 1));
      const z = Math.round((row * (maskHeight - 1)) / (rows - 1));
      const index = (z * maskWidth + x) * 4;
      if (pixels[index + 3] < 128) continue;
      // A partially covered pixel has premultiplied channels. An eight-bit
      // round trip can give the identity (and ridges) of the next island.
      let full = index;
      if (pixels[index + 3] < 255) {
        for (const offset of [-4, 4, -4 * maskWidth, 4 * maskWidth]) {
          if (pixels[index + offset + 3] === 255) {
            full = index + offset;
            break;
          }
        }
      }
      land[row * columns + column] = Math.max(1, Math.min(landforms.length, pixels[full]));
    }
  }
  return land;
}

function coastalDistances(land: Uint8Array, columns = 321, rows = 193) {
  const distance = Float32Array.from(land, (island) => (island ? 10000 : 0));
  // Two raster passes keep the inland rise soft while the shoreline stays sharp.
  for (const reverse of [false, true]) {
    const step = reverse ? -1 : 1;
    for (let z = reverse ? rows - 1 : 0; reverse ? z >= 0 : z < rows; z += step) {
      for (let x = reverse ? columns - 1 : 0; reverse ? x >= 0 : x < columns; x += step) {
        const i = z * columns + x;
        const side = x - step;
        const prior = z - step;
        if (side >= 0 && side < columns)
          distance[i] = Math.min(distance[i], distance[z * columns + side] + 1);
        if (prior >= 0 && prior < rows) {
          distance[i] = Math.min(distance[i], distance[prior * columns + x] + 1);
          for (const neighbor of [x - 1, x + 1]) {
            if (neighbor >= 0 && neighbor < columns)
              distance[i] = Math.min(distance[i], distance[prior * columns + neighbor] + Math.SQRT2);
          }
        }
      }
    }
  }
  return distance;
}

function ridgeSignal(x: number, z: number, ranges: readonly (readonly ArtPoint[])[], breadth = 10) {
  let result = 0;
  for (const spine of ranges) {
    for (let i = 1; i < spine.length; i++) {
      const [ax, az] = spine[i - 1];
      const [bx, bz] = spine[i];
      const dx = bx - ax;
      const dz = bz - az;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      const offset = Math.hypot(x - ax - t * dx, z - az - t * dz);
      result = Math.max(result, Math.exp(-((offset / breadth) ** 1.42)));
    }
  }
  return result;
}

export function sevenCitiesBlend(x: number, z: number) {
  return smooth(384, 400, x) * (1 - smooth(596, 614, x)) * smooth(51, 66, z) * (1 - smooth(165, 181, z));
}

function regionalBlend(x: number, z: number) {
  if (z < 249 && x < 401) return 1 - smooth(361, 401, x);
  if (x > 644 && x < 814 && z < 296) return smooth(285, 296, z);
  return z >= 231 || (x > 445 && x < 583 && z > 184) || x > 814 ? 1 : 0;
}

// A common valley for the overview grid, the illustrated fine relief and
// the hillside samples. The water layer still owns the exact channel bed.
function riverValleys(water: ReturnType<typeof chartWater>) {
  const stride = width + 1;
  const field = valleyWash(
    water.features.map((f) => f.geometry),
    stride,
    height + 1,
  );
  return (x: number, z: number) => {
    const i = Math.min(width - 1, Math.floor(x)),
      j = Math.min(height - 1, Math.floor(z));
    const k = i + j * stride,
      u = x - i,
      v = z - j;
    return (
      (field[k] * (1 - u) + field[k + 1] * u) * (1 - v) +
      (field[k + stride] * (1 - u) + field[k + stride + 1] * u) * v
    );
  };
}

type Valley = ReturnType<typeof riverValleys>;

function worldHeights(land: Uint8Array, valley: Valley) {
  const shore = coastalDistances(land);
  return Array.from(land, (island, i) => {
    if (!island) return -0.32;
    const x = (i % columns) * 3.125;
    const z = Math.floor(i / columns) * 3.125;
    const low = noise(x / 40, z / 34, 7);
    const fault = 1 - Math.abs(noise(x / 15 + low, z / 12, 19) * 2 - 1);
    const crags = noise(x / 5.5, z / 6.5, 31);
    const survey = sevenCitiesBlend(x, z);
    const regional = regionalBlend(x, z);
    // A small island rarely has more than one or two dry samples on
    // this grid. Preserve some elevation right behind the shore so its
    // interior can resolve into a ridge when sampled at print density.
    const inland = smooth(0, 6 - 2.8 * regional, shore[i]) + 0.16 * (1 - smooth(1, 3, shore[i]));
    const chain = regional < 1 ? ridgeSignal(x, z, landforms[island - 1].ranges ?? []) : 0;
    let landHeight = 0.67 + low * 2.85 + 3 * fault * fault * low + 0.76 * crags + chain * (5.8 + 4.8 * fault);
    if (regional) {
      const baseline = 0.75 + low * 1.8 + crags * 0.66;
      const basin = surveyedLowland(x, z);
      const surveyed = baseline * (1 - basin * 0.62) + surveyedRelief(x, z, basin);
      landHeight += (surveyed - landHeight) * regional;
    }
    // Keep open plains and valley floors between the registered highlands.
    const area = (cx: number, cz: number, w: number, d: number) =>
      1 - smooth(0.35, 1, Math.hypot((x - cx) / w, (z - cz) / d));
    const floor = Math.max(
      area(701, 198, 11, 10),
      area(190, 375, 19, 16),
      area(546, 248, 14, 9),
      area(319, 380, 11, 7),
      area(508, 104, 12, 8),
    );
    landHeight *= 1 - floor * 0.73;
    landHeight += area(715, 232, 9, 6) * (1.1 + 1.5 * crags);
    if (survey) landHeight += (0.6 + low * 1.4 + 0.48 * crags + northernRanges(x, z) - landHeight) * survey;
    return 0.28 + inland * landHeight * (1 - 0.51 * valley(x, z));
  });
}

// Keep the mesh economical. Carve fine branching facets into the painted
// relief on a finer grid, weighted by the broad ridge beneath each texel.
function paintedRelief(elevations: readonly number[], valley: Valley) {
  const shade = document.createElement('canvas');
  const resolution = 2;
  shade.width = width * resolution;
  shade.height = height * resolution;
  const pencil = shade.getContext('2d')!;
  const image = pencil.createImageData(shade.width, shade.height);
  const peaks = new Float32Array(shade.width * shade.height);
  const canopy = new Uint8Array(peaks.length);
  // Small hill groups straddle only one or two world grid cells. Draw their
  // spurs on the denser field shared by the relief painting and the close mesh.
  for (const path of Object.values(hillSpines)) {
    const xs = path.map((p) => p[0]),
      zs = path.map((p) => p[1]);
    const line = [path];
    const east = Math.ceil((Math.max(...xs) + 5) * resolution);
    const south = Math.ceil((Math.max(...zs) + 5) * resolution);
    for (let j = Math.floor((Math.min(...zs) - 5) * resolution); j <= south; j++) {
      for (let i = Math.floor((Math.min(...xs) - 5) * resolution); i <= east; i++) {
        const x = i / resolution,
          z = j / resolution;
        const ribs = 1 - Math.abs(2 * noise(x * 0.64, z * 0.58, 331) - 1);
        const signal = ridgeSignal(x, z + (ribs - 0.5) * 0.45, line, 1.22);
        const index = j * shade.width + i;
        peaks[index] = Math.max(peaks[index], signal * (1.55 + 1.35 * ribs));
      }
    }
  }
  const palettes = {
    cold: [
      [103, 136, 107],
      [142, 142, 119],
      [240, 238, 224],
    ],
    temperate: [
      [110, 147, 84],
      [155, 137, 105],
      [239, 231, 209],
    ],
    warm: [
      [138, 149, 85],
      [172, 127, 85],
      [246, 214, 164],
    ],
  };
  const leaves = {
    jungle: [
      [34, 69, 44],
      [101, 145, 65],
    ],
    coastal: [
      [44, 73, 60],
      [111, 143, 97],
    ],
    forest: [
      [45, 75, 49],
      [106, 137, 75],
    ],
  };
  const spacing = (columns - 1) / shade.width;
  for (let z = 0; z < shade.height; z++) {
    const row = Math.floor(z * spacing);
    const fz = z * spacing - row;
    for (let x = 0; x < shade.width; x++) {
      const col = Math.floor(x * spacing);
      const fx = x * spacing - col;
      const cell = row * columns + col;
      const north = elevations[cell] * (1 - fx) + elevations[cell + 1] * fx;
      const south = elevations[cell + columns] * (1 - fx) + elevations[cell + columns + 1] * fx;
      let coarse = north * (1 - fz) + south * fz;
      // Stonewielder’s Fist plate shows the basin ringed by mountains,
      // with a break for the channel to the west. Keep Thol on low ground.
      if (x > 1197 && x < 1257 && z > 652 && z < 712) {
        const a = (x / resolution - 613.25) / 8.6;
        const b = (z / resolution - 341.4) / 7.45;
        const rim = Math.abs(Math.hypot(a, b) - 1 + 0.046 * Math.sin(a * 8));
        const opening = a < -0.3 ? smooth(0.14, 0.52, Math.abs(b)) : 1;
        const bank = smooth(0.07, 0.41, coarse);
        coarse += 4.5 * (1 - smooth(0.04, 0.4, rim)) * opening * bank * (b < 0 ? 1 : 0.74);
      }
      const pixel = z * shade.width + x;
      const east = x / resolution,
        southward = z / resolution;
      const regional = regionalBlend(east, southward);
      if (regional && coarse > 0.15) {
        const basin = surveyedLowland(east, southward);
        const range = surveyedRelief(east, southward, basin);
        const tread = noise(east * 0.16, southward * 0.17, 125);
        const detail = range + 0.95 + tread * 0.85 - basin * 0.83;
        coarse += (detail - coarse) * regional * smooth(0.03, 0.94, coarse) * 0.78;
      }
      const survey = sevenCitiesBlend(east, southward);
      if (survey > 0) {
        const detail = northernRanges(x / resolution, z / resolution);
        coarse += survey * (detail + 1.1 - coarse) * smooth(0.18, 1, coarse) * 0.79;
      }
      const channel = valley(east, southward);
      coarse = highlands(east, southward, coarse, channel) * (1 - 0.42 * channel);
      coarse += peaks[pixel] * smooth(0.1, 0.85, coarse);
      if (coarse <= 1) {
        peaks[pixel] = coarse;
        continue;
      }
      const warp = noise(x / 14, z / 14, 39) * 2.2;
      const cleft = Math.abs(
        2 * noise((0.8 * x + 0.6 * z) / 13 + warp * 0.74, (0.8 * z - 0.6 * x) / 9, 111) - 1,
      );
      const rib =
        1 - Math.abs(2 * noise((0.6 * x - 0.8 * z) / 5.9, (0.6 * z + 0.8 * x) / 5.1 + warp, 109) - 1);
      peaks[pixel] =
        coarse + smooth(1.3, 7, coarse) * (1.15 * rib * rib - 1.65 * smooth(0.12, 0.66, cleft) + 0.44);
    }
  }
  inciseSlopes(peaks, shade.width, shade.height);
  for (let z = 0; z < shade.height; z++) {
    for (let x = 0; x < shade.width; x++) {
      const i = z * shade.width + x;
      const e = peaks[i];
      const stride = shade.width;
      const interior = x >= 5 && x < stride - 3 && z >= 4 && z < shade.height - 3;
      let light = 1;
      let rock = 0;
      if (interior) {
        const flank = smooth(0.38, 2.5, e);
        const dx = 0.62 * (peaks[i + 1] - peaks[i - 1]) + 0.19 * (peaks[i + 3] - peaks[i - 3]);
        const dz =
          0.62 * (peaks[i + stride] - peaks[i - stride]) +
          0.19 * (peaks[i + 3 * stride] - peaks[i - 3 * stride]);
        const slope = Math.hypot(dx, dz);
        const sun = (0.65 * dx + 0.515 * dz + 0.56) / Math.sqrt(slope * slope + 1);
        const lee = smooth(0.48, 3.0, peaks[i - 5 - 4 * stride] - e);
        const hollow = smooth(
          0.3,
          1.6,
          (peaks[i - 3] + peaks[i + 3] + peaks[i - 3 * stride] + peaks[i + 3 * stride]) * 0.25 - e,
        );
        light += flank * (0.6 * (sun - 0.56) - 0.13 * lee - 0.14 * hollow);
        rock = smooth(0.49, 1.45, slope) * smooth(2.3, 5.6, e);
      }
      const wx = x / resolution,
        wz = z / resolution;
      // Palette transitions lie entirely in the ocean. Sampling coarse
      // island ids at an indented shore would leave coloured squares.
      const north = wx < 610 && wz < 249 && (wx < 460 || wz < 184);
      const jacuruku = wx > 404 && wx < 479 && wz >= 350 && wz < 432;
      const cool = (wx > 722 && wz > 285 && wz < 480) || (wx > 815 && wz < 192);
      const ice = wz >= 509 || (wx > 810 && wz > 481);
      const palette = ice
        ? icePalette
        : north || jacuruku
          ? palettes.warm
          : cool
            ? palettes.cold
            : palettes.temperate;
      const forest = canopyAt(wx, wz) * (1 - smooth(4.1, 8.4, e) * 0.92);
      canopy[i] = Math.round(forest * 255);
      const stand = forest > 0.001 ? woodlandStandAt(wx, wz) : 0;
      const patch = noise(wx * 0.18, wz * 0.126, 49);
      const broad = noise(wx * 0.045 + patch * 0.48, wz * 0.059 - patch * 0.39, 342);
      const brush = noise(wx * 0.55, wz * 0.49, 71) * 0.16 + patch * 0.35 + broad * 0.49;
      const floodplain = valley(wx, wz) * (0.55 + 0.6 * patch);
      const arid = sevenCitiesBlend(wx, wz) * (0.54 + 0.54 * broad);
      const ground = regionalGround(wx, wz, brush);
      const outcrop = mineral(wx, wz);
      const low = smooth(0.75, 5.9, e + (brush - 0.48) * 2.9);
      const high = smooth(ice ? 4.3 : 5.9, ice ? 9.4 : 11.5, e + (patch - 0.5) * 2.2 + (broad - 0.5) * 2.5);
      const leaf = jacuruku ? leaves.jungle : cool || wz > 429 ? leaves.coastal : leaves.forest;
      for (let channel = 0; channel < 3; channel++) {
        const middle = palette[0][channel] * (1 - low) + palette[1][channel] * low;
        const dry = (channel === 0 ? 212 : channel === 1 ? 162 : 88) + (brush - 0.5) * 38;
        const scrub = middle + (ground.heathColor[channel] - middle) * ground.heath * (1 - low * 0.8) * 0.71;
        const meadow = scrub + (ground.wetColor[channel] - scrub) * ground.wet * (1 - low * 0.68) * 0.82;
        const sandstone = meadow + (dry - meadow) * arid * (1 - low) * 0.81;
        const clay =
          sandstone +
          (ground.dryColor[channel] - sandstone) * ground.dry * (1 - low * 0.6) * (cool ? 0.58 : 0.94);
        const frost = ground.frost * (0.47 + 0.45 * smooth(1.4, 5.1, e + 2.4 * (patch - 0.5)));
        const surface = clay + (ground.coldColor[channel] - clay) * frost;
        const facet = Math.max(high, rock * 0.39);
        const wash = (brush - 0.5) * (channel === 0 ? 86 : channel === 1 ? 49 : 23) * (1 - facet * 0.65);
        const bank = floodplain * (channel === 0 ? -51 : channel === 1 ? -19 : -7);
        const base = surface * (1 - facet) + palette[2][channel] * facet + wash + bank;
        const paint = outcrop ? base + (outcrop.colour[channel] - base) * outcrop.weight : base;
        const sky = (channel === 2 ? 43 : channel === 1 ? 28 : 15) * Math.max(0, 1 - light);
        const foliage = leaf[0][channel] + (leaf[1][channel] - leaf[0][channel]) * stand;
        image.data[4 * i + channel] = (paint + (foliage - paint) * forest) * light + sky;
      }
      image.data[4 * i + 3] = 255;
    }
  }
  pencil.putImageData(image, 0, 0);
  return { shade, peaks, canopy };
}

function drawContours(context: CanvasRenderingContext2D, heights: readonly number[]) {
  const spacing = 3.125;
  for (const level of [2.3, 4.1, 5.9, 7.7, 9.5]) {
    context.strokeStyle = level > 7 ? 'rgba(64,57,39,.38)' : 'rgba(57,62,39,.27)';
    context.lineWidth = level > 7 ? 0.35 : 0.28;
    context.beginPath();
    for (let z = 0; z < rows - 1; z++) {
      for (let x = 0; x < columns - 1; x++) {
        const start = z * columns + x;
        const values = [
          heights[start],
          heights[start + 1],
          heights[start + 1 + columns],
          heights[start + columns],
        ];
        if (values.every((value) => value < level) || values.every((value) => value >= level)) continue;
        const corners = [
          [x, z],
          [x + 1, z],
          [x + 1, z + 1],
          [x, z + 1],
        ];
        const crossings = [];
        for (let edge = 0; edge < 4; edge++) {
          const next = (edge + 1) % 4;
          if (values[edge] >= level === values[next] >= level) continue;
          const t = (level - values[edge]) / (values[next] - values[edge]);
          crossings.push([
            spacing * (corners[edge][0] + t * (corners[next][0] - corners[edge][0])),
            spacing * (corners[edge][1] + t * (corners[next][1] - corners[edge][1])),
          ]);
        }
        for (let i = 0; i + 1 < crossings.length; i += 2) {
          context.moveTo(crossings[i][0], crossings[i][1]);
          context.lineTo(crossings[i + 1][0], crossings[i + 1][1]);
        }
      }
    }
    context.stroke();
  }
}

// Shade the first few chart units of the same shelf used by the GPU.
function engraveShelf(chart: ImageData, field: Uint8Array) {
  const { data } = chart;
  for (let i = 0; i < field.length; i++) {
    if (!field[i] || field[i] > 107) continue;
    const d = (field[i] * 12) / 255;
    const edge = 1 - smooth(0.18, 0.65, d);
    const shelf = 1 - smooth(0.65, 5, d);
    const k = i * 4;
    data[k] = (data[k] + shelf * 6) * (1 - 0.35 * edge);
    data[k + 1] = (data[k + 1] + shelf * 12) * (1 - 0.35 * edge);
    data[k + 2] = (data[k + 2] + shelf * 10) * (1 - 0.29 * edge);
  }
}

// Short downhill hachures in the steeper shadows, cut from the very same
// high-resolution field that supplies the near mesh. No independent peak list.
function engraveSlopes(ctx: CanvasRenderingContext2D, peaks: Float32Array) {
  const random = randomizer(1952),
    stride = width * 2;
  ctx.save();
  ctx.lineCap = 'round';
  for (const lit of [false, true]) {
    ctx.beginPath();
    for (let i = 0; i < 155000; i++) {
      const x = 2 + random() * (width - 4),
        z = 2 + random() * (height - 4);
      const k = Math.floor(z * 2) * stride + Math.floor(x * 2);
      const e = peaks[k];
      if (e < 1.45) continue;
      const dx = peaks[k + 1] - peaks[k - 1],
        dz = peaks[k + stride] - peaks[k - stride];
      const slope = Math.hypot(dx, dz);
      if (slope < 0.24 || lit !== dx + dz > 0) continue;
      const run = (0.25 + random() * 0.94) * Math.min(1, 1.35 / slope);
      ctx.moveTo(x, z);
      ctx.quadraticCurveTo(
        x - dx * run * 0.5 + dz * 0.07,
        z - dz * run * 0.5 - dx * 0.07,
        x - dx * run,
        z - dz * run,
      );
    }
    ctx.strokeStyle = lit ? 'rgba(255,242,187,.55)' : 'rgba(48,38,24,.46)';
    ctx.lineWidth = lit ? 0.23 : 0.3;
    ctx.stroke();
  }
  ctx.restore();
}

// Small overlapping ink marks describe the woodland as clusters of crowns.
// Use the paint density so the marks stop at the same clearings and slopes.
function engraveCanopy(ctx: CanvasRenderingContext2D, density: Uint8Array, stride: number) {
  const random = randomizer(42109);
  const shadow = new Path2D();
  const light = new Path2D();
  for (let row = 1; row < height * 2 - 1; row += 2) {
    for (let column = 1; column < stride - 1; column += 2) {
      const cover = density[row * stride + column] / 255;
      if (cover < 0.11 || random() > cover * 0.93) continue;
      const x = (column + random() - 0.5) * 0.5;
      const z = (row + random() - 0.5) * 0.5;
      const crown = 0.18 + random() * 0.31;
      shadow.moveTo(x + crown, z);
      shadow.ellipse(x, z, crown, crown * 0.73, 0, 0, Math.PI * 2);
      light.moveTo(x + crown * 0.38, z - crown * 0.26);
      light.ellipse(x - crown * 0.21, z - crown * 0.26, crown * 0.59, crown * 0.33, 0, 0, Math.PI * 2);
    }
  }
  ctx.fillStyle = 'rgba(34,50,29,.42)';
  ctx.fill(shadow);
  ctx.fillStyle = 'rgba(156,176,99,.46)';
  ctx.fill(light);
}

export function createWorldArt(adaptiveWater = true) {
  const canvas = document.createElement('canvas');
  const ratio = 3.4;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const context = canvas.getContext('2d')!;
  context.scale(ratio, ratio);
  const random = randomizer(460917);
  const water = chartWater(random, noise);
  const paths = chartPaths(water);

  const mask = document.createElement('canvas');
  mask.width = canvas.width;
  mask.height = canvas.height;
  const maskContext = mask.getContext('2d', { willReadFrequently: true })!;
  maskContext.scale(ratio, ratio);
  drawMask(maskContext, paths);
  const land = sampleMask(
    maskContext.getImageData(0, 0, mask.width, mask.height).data,
    mask.width,
    mask.height,
  );
  const valley = riverValleys(water);
  const heights = worldHeights(land, valley);
  if (adaptiveWater) {
    // Keep the physical height grid wet. The chart pigment under a tiny
    // lake needs to read as land when the adaptive layer hides the fill.
    maskContext.clearRect(0, 0, width, height);
    drawMask(maskContext, paths, false);
  }
  const maskPixels = maskContext.getImageData(0, 0, mask.width, mask.height).data;

  const ocean = context.createRadialGradient(450, 260, 95, 475, 305, 630);
  ocean.addColorStop(0, '#245675');
  ocean.addColorStop(0.6, '#123551');
  ocean.addColorStop(1, '#081e32');
  context.fillStyle = ocean;
  context.fillRect(0, 0, width, height);
  context.lineJoin = 'round';

  const landPaint = document.createElement('canvas');
  landPaint.width = canvas.width;
  landPaint.height = canvas.height;
  const landContext = landPaint.getContext('2d')!;
  landContext.scale(ratio, ratio);
  const { shade, peaks, canopy } = paintedRelief(heights, valley);
  // The paint sampled the unmodified grid. Shape the mesh separately so
  // the same regional adjustment is never folded into the pigment twice.
  for (let i = 0; i < heights.length; i++) {
    const x = (i % columns) * 3.125,
      z = Math.floor(i / columns) * 3.125;
    if (heights[i] > 0) heights[i] = highlands(x, z, heights[i], valley(x, z));
  }
  registerRelief(canvas, peaks, shade.width, shade.height);
  landContext.drawImage(shade, 0, 0, width, height);
  drawContours(landContext, heights);
  engraveSlopes(landContext, peaks);
  engraveCanopy(landContext, canopy, shade.width);
  landContext.globalCompositeOperation = 'destination-in';
  landContext.drawImage(mask, 0, 0, width, height);
  // Paint from the final silhouette, so no line bridges the mouth of a bay.
  context.drawImage(landPaint, 0, 0, width, height);
  if (!adaptiveWater) drawRivers(context, paths);

  const texture = context.getImageData(0, 0, canvas.width, canvas.height);
  const shelf = shelfField(maskPixels, canvas.width, canvas.height, ratio);
  const shore = shorelineCoverage(maskPixels, canvas.width, canvas.height);
  const forest = new Uint8Array(shelf.length);
  const shadeColumns = Uint16Array.from({ length: canvas.width }, (_, x) =>
    Math.floor((x * shade.width) / canvas.width),
  );
  for (let z = 0, i = 0; z < canvas.height; z++) {
    const line = Math.floor((z * shade.height) / canvas.height) * shade.width;
    for (let x = 0; x < canvas.width; x++, i++) forest[i] = (canopy[line + shadeColumns[x]] * shore[i]) / 255;
  }
  registerShelf(canvas, shelf, shore, undefined, forest);
  engraveShelf(texture, shelf);
  for (let offset = 0; offset < texture.data.length; offset += 4) {
    const grain = (random() - 0.5) * 15;
    texture.data[offset] += grain;
    texture.data[offset + 1] += grain;
    texture.data[offset + 2] += grain;
  }
  context.putImageData(texture, 0, 0);
  // The illustration keeps its high-relief shading while the distant mesh stays
  // shallow enough to frame ground-level routes as the camera pitches.
  // Re-sample the original vector ink in site coordinates. Reading the coarse
  // world triangles here would turn a curved bay into two straight edges.
  function cityCoast(origin: ArtPoint, scale: number) {
    const size = 560;
    const raster = document.createElement('canvas');
    raster.width = raster.height = size;
    const ink = raster.getContext('2d')!;
    ink.setTransform(
      2 / scale,
      0,
      0,
      2 / scale,
      160 - (2 * origin[0]) / scale,
      190 - (2 * origin[1]) / scale,
    );
    drawMask(ink, paths);
    ink.globalCompositeOperation = 'destination-out';
    drawRivers(ink, paths);
    const bitmap = ink.getImageData(0, 0, size, size).data;
    const dry = new Uint8Array(size * size);
    for (let i = 0; i < dry.length; i++) dry[i] = Number(bitmap[4 * i + 3] >= 128);
    const inland = coastalDistances(dry, size, size);
    const offshore = coastalDistances(
      dry.map((value) => 1 - value),
      size,
      size,
    );
    // Keep subpixel bank coverage. Binary cells leave saw teeth at oblique angles.
    const heights = Array.from(
      inland,
      (d, i) => (d - offshore[i] - 2 * dry[i] + 0.5 + bitmap[i * 4 + 3] / 255) * 0.5,
    );
    const bank = heights.map((h, i) =>
      Math.abs(h) > 1.6 || i <= size || i >= heights.length - size || i % size < 1 || i % size === size - 1
        ? h
        : (h * 4 + heights[i - 1] + heights[i + 1] + heights[i - size] + heights[i + size]) / 8,
    );
    return { columns: size, rows: size, heights: bank };
  }
  // Compatibility samples for the existing shoreline verification.
  const channels = legacyRiverIds.map((id) => {
    const course = water.features.find((feature) => feature.id === id)?.geometry;
    if (course?.type !== 'line') return [];
    const [first, ...rest] = course.points;
    return [
      { x: first[0], y: first[1] },
      ...rest.flatMap(([x, z], i) => {
        const [a, b] = course.points[i];
        const count = Math.max(1, Math.ceil(Math.hypot(x - a, z - b) * 2));
        return Array.from({ length: count }, (_, n) => ({
          x: a + ((x - a) * (n + 1)) / count,
          y: b + ((z - b) * (n + 1)) / count,
        }));
      }),
    ];
  });
  // Reproduce the same inked ridge crests in three dimensions. Rasterise the
  // vector shore on the finer lattice, including channels narrower than one
  // overview triangle. This applies across the chart, even between named sites.
  function hillside(left: number, top: number, step: number, count: number) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = count;
    const ctx = tile.getContext('2d', { willReadFrequently: true })!;
    ctx.setTransform(1 / step, 0, 0, 1 / step, 0.5 - left / step, 0.5 - top / step);
    drawMask(ctx, paths);
    ctx.globalCompositeOperation = 'destination-out';
    // Retain two wet samples across a channel even at an oblique crossing.
    drawRivers(ctx, paths, step * 2.65);
    const rgba = ctx.getImageData(0, 0, count, count).data;
    const dry = new Uint8Array(count * count);
    for (let i = 0; i < dry.length; i++) dry[i] = Number(rgba[i * 4 + 3] >= 128);
    const onshore = coastalDistances(dry, count, count);
    const offshore = coastalDistances(
      dry.map((value) => 1 - value),
      count,
      count,
    );
    // Subpixel coverage retains a sloping bank instead of a staircase.
    const bank = new Float32Array(dry.length);
    for (let n = 0; n < dry.length; n++)
      bank[n] = onshore[n] - offshore[n] - 2 * dry[n] + 0.5 + rgba[n * 4 + 3] / 255;
    return (i: number, j: number) => {
      const at = j * count + i;
      const smoothBank =
        i && j && i < count - 1 && j < count - 1
          ? 0.5 * bank[at] + 0.125 * (bank[at - 1] + bank[at + 1] + bank[at - count] + bank[at + count])
          : bank[at];
      const distance = smoothBank * step;
      if (distance <= 0) return -Math.min(2.9, -distance * (0.35 + 0.53 * smooth(0, 2, -distance)));
      const x = left + i * step,
        z = top + j * step;
      const px = Math.min(shade.width - 2, Math.max(0, 2 * x));
      const pz = Math.min(shade.height - 2, Math.max(0, 2 * z));
      const a = Math.floor(pz) * shade.width + Math.floor(px);
      const fx = px % 1,
        fz = pz % 1;
      const ridge =
        (peaks[a] * (1 - fx) + peaks[a + 1] * fx) * (1 - fz) +
        (peaks[a + shade.width] * (1 - fx) + peaks[a + shade.width + 1] * fx) * fz;
      const fluting = 1 - Math.abs(2 * noise(x * 0.78, z * 0.86, 144) - 1);
      const etched = 0.16 + Math.max(0, ridge) * 0.55 + (fluting - 0.5) * (0.12 + 0.46 * smooth(2, 8, ridge));
      const rise = 0.25 * distance;
      return rise + (Math.max(0.16, etched) - rise) * smooth(0.35, 2.2 + etched * 0.95, distance);
    };
  }
  return {
    canvas,
    water,
    channels,
    cityCoast,
    hillside,
    grid: { columns, rows, heights: heights.map((height) => (height > 0 ? height * 0.5 : height)) },
  };
}
