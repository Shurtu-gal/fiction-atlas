import type { Point } from '../series/atlas-types.ts';
import { waterBounds, waterPolygonSampler } from './water.ts';

export interface LandCover {
  kind: 'forest' | 'desert' | 'steppe' | 'tundra' | 'marsh';
  points: Point[];
  holes?: Point[][];
}

// Positive inside. A narrow transition lets each map soften the uncertain
// edges of a biome without changing the shoreline or the ridge heights.
export type WinterStand = (east: number, south: number) => number | undefined;
export function compileCover(areas: readonly LandCover[], winterStand?: WinterStand) {
  // A dry basin has a gradual transition through scrub. Keep an abrupt
  // forest opening on the same map by varying the blend per feature.
  const layers = areas.map(({ kind, points, holes = [] }) => {
    const bounds = waterBounds(points);
    const { right, left, bottom, top } = bounds;
    const fringe =
      kind === 'desert' ? Math.max(8, Math.min(54, (right - left) * 0.24, (bottom - top) * 0.24)) : 8;
    return { kind, bounds, fringe, distance: waterPolygonSampler([points, ...holes], fringe + 1) };
  });
  return (x: number, z: number): { kind?: LandCover['kind']; weight: number; winter?: number } => {
    const winter = winterStand?.(x, z);
    if (winter !== undefined) return { kind: winter ? 'forest' : undefined, weight: winter, winter };
    let closest = 0,
      kind: LandCover['kind'] | undefined;
    for (const layer of layers) {
      const { left, right, top, bottom } = layer.bounds;
      const f = layer.fringe;
      if (x < left - f || x > right + f || z < top - f || z > bottom + f) continue;
      const blend = Math.min(1, 0.5 + layer.distance(x, z) / (2 * f));
      if (blend > closest) {
        closest = blend;
        kind = layer.kind;
      }
    }
    return { kind, weight: closest };
  };
}

export type CoverField = ReturnType<typeof compileCover>;
