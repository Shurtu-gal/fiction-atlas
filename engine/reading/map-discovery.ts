import { along, type MapName } from './chart-names.ts';
import type { MapPanel, Point } from '../series/atlas-types.ts';

export type DiscoveryArea = readonly [x: number, z: number, radius: number];

export interface CloudDiscovery {
  charted: ReadonlySet<string>;
  prior: readonly DiscoveryArea[];
  mentioned: ReadonlySet<string>;
}

export function discoveryAreas(
  panels: readonly MapPanel[],
  places: ReadonlySet<string>,
  names: readonly MapName[] = [],
): DiscoveryArea[] {
  // An opening plate can print a mountain range well beyond its nearest
  // settlement. Local lettering uses city coordinates and must stay local.
  const guides: DiscoveryArea[] = [];
  for (const name of names) {
    if (name.city) continue;
    if (name.roadRank) {
      // A known corridor crosses several map windows. Follow its actual
      // bends so cloud clipping can't turn it into isolated fragments.
      for (let i = 1; i < name.path.length; i++) {
        const [x, z] = name.path[i - 1],
          dx = name.path[i][0] - x,
          dz = name.path[i][1] - z;
        const steps = Math.max(1, Math.min(120, Math.ceil(Math.hypot(dx, dz) / 10)));
        for (let j = i === 1 ? 0 : 1; j <= steps; j++) {
          const a = x + (dx * j) / steps,
            b = z + (dz * j) / steps;
          if (a >= 0 && a <= 1000 && b >= 0 && b <= 600) guides.push([a, b, 12]);
        }
      }
      continue;
    }
    if (!name.maps.length) continue;
    const [x, z] = along(name.path, 0.5);
    if (x >= 0 && x <= 1000 && z >= 0 && z <= 600) guides.push([x, z, 16]);
  }
  return guides.concat(
    panels.flatMap<DiscoveryArea>((panel) => {
      if (!panel.anchor || !places.has(panel.id)) return [];
      const [x, z] = panel.anchor.at;
      const kind = panel.geography?.kind;
      const radius = kind === 'continent' ? 112 : kind === 'region' ? 54 : kind === 'sea' ? 49 : 28;
      // Carry a general window over the surroundings of a story-only site.
      // Its name, scene, exact position and terrain remain in its own volume.
      const coarse = (value: number) => Math.round(value / 10) * 10;
      return [kind ? [x, z, radius] : [coarse(x), coarse(z), radius]];
    }),
  );
}

export function mergeDiscovery(areas: readonly DiscoveryArea[]): DiscoveryArea[] {
  const circles = new Map<string, DiscoveryArea>();
  for (const area of areas) {
    const key = `${area[0]},${area[1]}`;
    if (area[2] > (circles.get(key)?.[2] ?? 0)) circles.set(key, area);
  }
  return [...circles.values()];
}

export function isDiscoveryArea(value: unknown): value is DiscoveryArea {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every(Number.isFinite) &&
    value[0] >= 0 &&
    value[0] <= 1000 &&
    value[1] >= 0 &&
    value[1] <= 600 &&
    value[2] > 0 &&
    value[2] <= 112
  );
}

export function insideDiscovery([x, z]: Point, areas: readonly DiscoveryArea[]) {
  return areas.some(([cx, cz, radius]) => Math.hypot(x - cx, z - cz) < radius * 0.55);
}
