import * as THREE from 'three';
import { buildVegetation, scatterVegetation } from '../renderer/vegetation.ts';
import type { Point } from '../series/atlas-types.ts';
import { paperNoise } from './chart-art.ts';
import type { CoverField } from './cover.ts';
import { woodlandFloor } from './woodland-floor.ts';

type TerrainSample = (x: number, z: number) => number;

const width = 120;
const depth = 90;
const { smoothstep, lerp } = THREE.MathUtils;

function tileClearance(x: number, z: number) {
  return Math.min(x, z, width - x, depth - z);
}

function tier(x: number, z: number) {
  const east = (x - width / 2) / 146;
  const south = (z - depth / 2) / 112;
  // The land-cover boundary can cut through this softer, independently tapered edge.
  const taper =
    Math.hypot(east, south) +
    0.17 * paperNoise(x * 0.027 + 17, z * 0.032) +
    0.11 * paperNoise(x * 0.062, z * 0.058 + 41);
  return smoothstep(taper, 0.55, 1.04);
}

function foliageHeight(x: number, z: number, sample: number) {
  const growth = smoothstep(paperNoise(x * 0.07, z * 0.077) + 0.5, 0.23, 0.77);
  const far = tier(x, z);
  const foothills = 0.72 + 0.28 * smoothstep(paperNoise(x * 0.047 + 68, z * 0.055), -0.31, 0.25);
  return (5.6 + growth * 2.3 + sample ** 1.24 * 4.7) * lerp(1, foothills * 0.49, far);
}

export function buildOuterCanopy(
  cover: CoverField,
  origin: Point,
  scale: number,
  height: TerrainSample,
  dry: TerrainSample,
): THREE.Group {
  const canopy = new THREE.Group();
  canopy.name = 'Outer woodland';
  if (!Number.isFinite(scale) || scale <= 0) return canopy;
  const [left, top] = origin;
  const trees = scatterVegetation({ left: -114, top: -91, right: 234, bottom: 181 }, 1461, {
    spacing: 3.99,
    density(x, z) {
      const edge = tileClearance(x, z);
      if (edge > 6) return 0;
      const { kind, weight } = cover(left + x * scale, top + z * scale);
      if (kind !== 'forest') return 0;
      const copse =
        0.54 + paperNoise(x * 0.084 + 37, z * 0.089) * 0.93 + 0.27 * paperNoise(x * 0.21, z * 0.23);
      const stand = 0.57 + 0.42 * smoothstep(copse, 0.29, 0.72);
      const fringe = 1 - tier(x, z);
      // Broader outlying stands leave room for wash between their crown clusters.
      const cluster = 0.72 + 0.28 * smoothstep(paperNoise(x * 0.094 + 15, z * 0.098), -0.34, 0.28);
      const land = smoothstep(weight, 0.14, 0.86);
      return stand * land * fringe ** 1.42 * lerp(1, cluster, smoothstep(-edge, 9, 38));
    },
    elevation: height,
    excludes(x, z, radius) {
      // Keep the approach's own trees. Its matching grid leaves only a root-clearance
      // strip unoccupied, which these exterior stands can fill without doubling trees.
      const edge = tileClearance(x, z);
      return edge >= radius * 1.16 || dry(x, z) <= radius * 1.42;
    },
    height: foliageHeight,
    form(_x, _z, sample) {
      return sample < 0.93 ? 1 : sample < 0.985 ? 2 : 0;
    },
  });
  if (!trees.length) return canopy;

  const { object } = buildVegetation(trees, [], height, false, { spread: 0.62, distance: tier });
  const shade = woodlandFloor(
    trees,
    height,
    dry,
    () => 0.093,
    (x, z) => lerp(0.93, 0.49, tier(x, z)),
  );
  shade.name = 'Outer woodland shade';
  canopy.add(object.children[0], shade);
  return canopy;
}
