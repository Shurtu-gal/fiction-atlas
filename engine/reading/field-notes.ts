import type { AtlasEntry, Reference } from '../series/atlas-types.ts';

interface Stop {
  site?: AtlasEntry;
  passage: Reference;
  subjects: Set<AtlasEntry>;
}
export interface ChapterNotes {
  title: string;
  scenes: Map<number, Stop[]>;
  people: AtlasEntry[];
}

/** Collect evidence exclusively from the active snapshot. Older events
 * revealed in the selected section are part of that section's reading. */
export function fieldNotes(
  entries: readonly AtlasEntry[],
  checkpoint: string,
  title: string,
  area?: string,
): ChapterNotes {
  const scenes = new Map<number, Stop[]>();
  const people: AtlasEntry[] = [];
  if (area) {
    for (const entry of entries) {
      if (entry.lastSeen && (entry.area === area || entry.plot?.panel === area)) people.push(entry);
    }
    // Recency here means the order the reader saw the evidence. The card
    // itself already chooses the latest position in story chronology.
    people.sort((a, b) => b.references[0].source.paragraph - a.references[0].source.paragraph);
    return { title, scenes, people };
  }
  const stops = new Map<string, Stop>();
  for (const entry of entries)
    for (const ref of entry.references) {
      if (ref.after !== checkpoint) continue;
      const { scene, paragraph, end } = ref.source;
      const id = [scene, paragraph, end ?? paragraph].join('/');
      const stop = stops.get(id) ?? ({ passage: ref, subjects: new Set<AtlasEntry>() } as Stop);
      if (entry.kind === 'place' && !ref.mention && !stop.site) stop.site = entry;
      else stop.subjects.add(entry);
      if (ref.text.length > stop.passage.text.length) stop.passage = ref;
      stops.set(id, stop);
    }
  for (const stop of [...stops.values()].sort(
    (a, b) =>
      a.passage.source.scene - b.passage.source.scene ||
      a.passage.source.paragraph - b.passage.source.paragraph,
  )) {
    const n = stop.passage.source.scene;
    if (!scenes.has(n)) scenes.set(n, []);
    scenes.get(n)!.push(stop);
  }
  return { title, scenes, people };
}
