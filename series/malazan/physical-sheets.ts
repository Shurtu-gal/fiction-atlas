import type { AtlasData, PhysicalSheet, Snapshot, Terrain } from '../../engine/series/atlas-types.ts';

// Authored physical geometry is marked at the source. Future terrain remains
// checkpoint-specific by default, even when inserted between existing features.
const staticModels = new Set(['itko-kan', 'darujhistan']);

export function physicalSheets(data: AtlasData) {
  const sheets: Record<string, PhysicalSheet> = {};
  for (const panel of data.panels) {
    const terrain = panel.terrain.filter((item) => item.permanent);
    if (!terrain.length) continue;
    const mesh = staticModels.has(panel.id) ? panel.relief : undefined;
    sheets[panel.id] = {
      profile: panel.profile,
      radius: panel.anchor?.radius,
      terrain: terrain.map(({ shape, tone, height }): Terrain => ({ shape, tone, height })),
      // Darujhistan's architecture is now assembled directly on this grid.
      // Keep the Blender block study out of the initial browser download.
      relief: mesh && { field: mesh.field, ...(panel.id === 'darujhistan' ? {} : { details: mesh.details }) },
    };
  }
  return sheets;
}

// Only chapter-dependent features travel with the reading checkpoint.
export function storyLayers(snapshot: Snapshot) {
  return {
    ...snapshot,
    panels: snapshot.panels.map(({ relief: _relief, ...panel }) => ({
      ...panel,
      terrain: panel.terrain.filter((item) => !item.permanent),
      ...(!staticModels.has(panel.id) && _relief ? { relief: _relief } : {}),
    })),
  };
}
