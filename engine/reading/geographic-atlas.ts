import type { Geography, MapPanel, MapSnapshot, PhysicalSheet, Snapshot } from '../series/atlas-types.ts';

export function composeMap(
  geography: readonly Geography[],
  sheets: Record<string, PhysicalSheet>,
  story: Snapshot,
): MapSnapshot {
  const remaining = new Map(story.panels.map((panel) => [panel.id, panel]));
  const panels = geography.map((entry): MapPanel => {
    const sheet = sheets[entry.id];
    const layer = remaining.get(entry.id);
    remaining.delete(entry.id);
    const schematicTown = !sheet && entry.kind === 'city';
    return {
      id: entry.id,
      name: entry.name,
      geography: entry,
      anchor: {
        at: entry.at,
        certainty: entry.approximate ? 'approximate' : 'mapped',
        radius: entry.radius ?? sheet?.radius,
        evidence: entry.note,
      },
      hasStory: Boolean(layer),
      schematicTown,
      profile: sheet?.profile,
      terrain: [...(sheet?.terrain ?? []), ...(layer?.terrain ?? [])],
      relief: layer?.relief ?? sheet?.relief,
      sightline: layer?.sightline,
    };
  });
  return {
    ...story,
    panels: [...panels, ...Array.from(remaining.values(), (p) => ({ ...p, hasStory: true }))],
  };
}
