import * as THREE from 'three';
import {
  buildVegetation,
  reedForm,
  scatterVegetation,
  strawForm,
  understory,
} from '../renderer/vegetation.ts';
import type { Point } from '../series/atlas-types.ts';
import { paperNoise } from './engraving.ts';
import { chartStand } from './stand.ts';
import type { CoverField, WinterStand } from './cover.ts';
import { woodlandFloor } from './woodland-floor.ts';

const width = 120,
  depth = 90;
const { smoothstep } = THREE.MathUtils;
type TerrainSample = (x: number, z: number) => number;

export function buildChartWoods(
  origin: Point,
  scale: number,
  cover: CoverField,
  height: TerrainSample,
  dry: TerrainSample,
  growth?: TerrainSample,
  climate?: TerrainSample,
  padding = 0,
  winterStand?: WinterStand,
): THREE.Group {
  const woods = new THREE.Group();
  woods.name = 'Chart woodland';
  if (!Number.isFinite(scale) || scale <= 0) return woods;
  const [left, top] = origin;
  const clearance = (x: number, z: number) =>
    Math.min(Math.min(x, width - x, z, depth - z) + padding / scale, dry(x, z));
  // Sample and size the forest in chart coordinates so overlapping terrain patches
  // share the same stand edges, clearings and trees at every regional scale.
  const bounds = { left, top, right: left + width * scale, bottom: top + depth * scale };
  const area = {
    left: left - padding,
    top: top - padding,
    right: bounds.right + padding,
    bottom: bounds.bottom + padding,
  };
  const trees = scatterVegetation(area, 1709, {
    spacing: 2,
    density(east, south) {
      const { kind, weight, winter } = cover(east, south);
      if (winter !== undefined || kind !== 'forest') return 0;
      return chartStand(east, south, weight);
    },
    elevation: (east, south) => height((east - left) / scale, (south - top) / scale),
    excludes(east, south, radius) {
      const x = (east - left) / scale,
        z = (south - top) / scale;
      return clearance(x, z) <= (radius * 1.51) / scale;
    },
    height(east, south, sample) {
      const age = smoothstep(paperNoise(east * 0.066 - 12, south * 0.082 + 29), -0.29, 0.34);
      const edge = smoothstep(cover(east, south).weight, 0.24, 0.85);
      const height = 0.91 + sample ** 0.83 * 2.98 + age * (1.37 - 0.24 * sample);
      return height * (0.63 + 0.37 * edge);
    },
    form(east, south, sample) {
      const cold = climate?.(east, south) ?? 0.32 + 0.48 * (1 - smoothstep(south, 75, 275));
      const stand = smoothstep(paperNoise(east * 0.052 + 31, south * 0.062), -0.31, 0.24);
      const needles = THREE.MathUtils.clamp(cold + 0.32 * (stand - 0.5), 0.05, 0.94);
      return sample < needles ? 1 : sample < needles + 0.69 * (1 - needles) ? 0 : 2;
    },
  }).map((tree) => ({
    ...tree,
    x: (tree.x - left) / scale,
    z: (tree.z - top) / scale,
    height: tree.height / scale,
  }));

  // Short, closely spaced firs get a separate batch. This keeps their snow
  // treatment through view culling and both branch levels, even in a
  // terrain patch shared with ordinary deciduous woodland.
  if (winterStand) {
    const pines = scatterVegetation(area, 1061, {
      spacing: 0.87,
      density: (x, z) => winterStand(x, z) ?? 0,
      elevation: (x, z) => height((x - left) / scale, (z - top) / scale),
      excludes: (x, z, r) => clearance((x - left) / scale, (z - top) / scale) < (r * 1.25) / scale,
      height: (x, z, t) =>
        (1.18 + t ** 0.73 * 1.56 + 0.7 * paperNoise(x * 0.33, z * 0.21)) *
        (0.65 + 0.35 * (winterStand(x, z) ?? 0)),
      form: () => 1,
    }).map((t) => ({ ...t, x: (t.x - left) / scale, z: (t.z - top) / scale, height: t.height / scale }));
    if (pines.length) {
      const pinewood = buildVegetation(pines, [], height, false, {
        spread: 0.83,
        cold: () => 0.85,
        frost: true,
      });
      woods.add(
        pinewood.object.children[0],
        woodlandFloor(pines, height, clearance, (t) => Math.max(0.004, t.height * 0.005)),
      );
    }
  }
  const grass = understory(
    trees,
    height,
    (x, z, r) => clearance(x, z) <= r || (growth?.(x, z) ?? 1) < 0.018,
    12,
  );
  // A separate lattice for sunlit gaps. A patch of meadow can continue
  // past its nearest grove, or across a tile with no canopy at all.
  if (growth) {
    const meadow = scatterVegetation(bounds, 2413, {
      spacing: 0.63,
      density(east, south) {
        const light = growth((east - left) / scale, (south - top) / scale);
        if (light < 0.11) return 0;
        const patch =
          paperNoise(east * 0.26 + 11, south * 0.37) + 0.42 * paperNoise(east * 0.57, south * 0.47);
        return light * smoothstep(patch, 0.045, 0.26);
      },
      excludes(east, south, radius) {
        const x = (east - left) / scale,
          z = (south - top) / scale;
        return clearance(x, z) <= (radius * 1.52) / scale || height(x, z) <= 0.04;
      },
      elevation: (east, south) => height((east - left) / scale, (south - top) / scale),
      height: (_east, _south, sample) => 0.09 + 0.22 * sample * sample,
      form(east, south) {
        const { kind } = cover(east, south);
        if (kind === 'marsh') return reedForm;
        return kind === 'steppe' || kind === 'desert' ? strawForm : 0;
      },
    });
    for (const plant of meadow)
      grass.push({
        ...plant,
        x: (plant.x - left) / scale,
        z: (plant.z - top) / scale,
        height: plant.height / scale,
      });
  }
  if (trees.length || grass.length) {
    const cold = climate && ((x: number, z: number) => climate(left + x * scale, top + z * scale));
    const forest = buildVegetation(trees, grass, height, false, { spread: 0.8, cold });
    const [aerial, , tufts] = forest.object.children;
    if (trees.length)
      woods.add(
        aerial,
        woodlandFloor(trees, height, clearance, (tree) => Math.max(0.004, tree.height * 0.005)),
      );
    if (grass.length) {
      tufts.visible = true;
      woods.add(tufts);
    }
  }
  return woods;
}
