import type { Terrain } from '../series/atlas-types.ts';
import { compileWater, type WaterFeature } from './water.ts';

export interface WaterSheet {
  id: string;
  terrain: readonly Terrain[];
  geography?: { source?: string };
}

// The broad water plate underneath a shore establishes the local ocean.
// In a closed story basin the water mark is itself an inundation polygon.
// This adapter consumes the same already-released terrain as the scene.
export function sheetWaterFeatures(sheet: WaterSheet): WaterFeature[] {
  const land = sheet.terrain.filter((shape) => shape.tone === 'land');
  const water = sheet.terrain.filter((shape) => shape.tone === 'water');
  return sheet.terrain.flatMap((shape, i): WaterFeature[] => {
    const coast = land.length > 0 && water.length > 0 && shape.tone === 'land';
    if (!coast && shape.tone !== 'river' && !(shape.tone === 'water' && !land.length)) return [];
    const source = shape.source ?? (coast ? water[0]?.source : undefined);
    const release =
      shape.permanent || (!shape.after && !water[0]?.after)
        ? 'permanent'
        : [source?.volume, shape.after ?? water[0]?.after].filter(Boolean).join(':');
    return [
      {
        id: sheet.id + ':' + shape.tone + ':' + (i + 1),
        frame: sheet.id,
        kind: coast ? 'coast' : shape.tone === 'river' ? 'river' : 'flood',
        geometry: { type: 'polygon', rings: [shape.shape] },
        precision: 'registered',
        importance: 'major',
        release,
        source: source
          ? [source.volume, source.section, 'scene ' + source.scene, 'paragraph ' + source.paragraph]
              .filter(Boolean)
              .join(', ')
          : (sheet.geography?.source ?? sheet.id + ' local atlas plate'),
      },
    ];
  });
}

export function sheetWaterDistance(sheet: WaterSheet) {
  // MapPanel terrain is filtered by the snapshot compiler before rendering.
  const water = compileWater(sheetWaterFeatures(sheet), () => true);
  return (x: number, z: number) => -Math.max(-40, water.shoreDistance(x, z));
}
