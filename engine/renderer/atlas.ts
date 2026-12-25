import { isPermanentMap } from '../reading/physical.ts';
import type { SeriesPack } from '../series/pack.ts';
import type { SceneProfile } from '../series/scene.ts';
import type { PhysicalSheet, MapSnapshot, AtlasEntry } from '../series/atlas-types.ts';
import type { MapName } from '../reading/chart-names.ts';
import type { CloudDiscovery } from '../reading/map-discovery.ts';
import { validateReading, checkpointsFor, clearPlaces, type Reading } from '../reading/reading.ts';
import { validateSnapshot } from '../reading/checkpoint.ts';
import { composeMap } from '../reading/geographic-atlas.ts';
import { frameFor } from '../camera/frame.ts';
import { WorldMap } from './world-map.ts';

interface AtlasEvents {
  entry?(entry: AtlasEntry): void;
  name?(name: MapName): void;
  group?(entries: AtlasEntry[], title: string): void;
  clouds?(): boolean;
  ready?(reading: Reading, snapshot: MapSnapshot, discovery: CloudDiscovery): void;
  failed?(): void;
}
export interface AtlasHandle {
  readonly map: WorldMap;
  load(volume: string, checkpoint: string): Promise<void>;
  dispose(): void;
}

// The only owner of chapter requests. Each mounted atlas owns a private neutral
// sheet and abort scope, including when two packs have the same volume IDs.
export function mountAtlas(
  root: HTMLElement,
  pack: SeriesPack,
  scene: SceneProfile,
  events: AtlasEvents = {},
): AtlasHandle {
  if (
    scene.id !== pack.id ||
    scene.bounds.length !== 4 ||
    scene.bounds.some((v, i) => v !== pack.bounds[i]) ||
    scene.assets.some((id) => !pack.requires.includes(id))
  )
    throw new Error('Scene does not belong to this pack');
  const frame = frameFor(pack.bounds);
  const geography = pack.geography.map((p) => ({ ...p, at: frame.toChart(p.at) }));
  const labels =
    root.querySelector<HTMLElement>('#labels') ?? root.appendChild(document.createElement('div'));
  const map = new WorldMap(
    scene,
    root,
    labels,
    (entry) => events.entry?.(entry),
    (name) => events.name?.(name),
    (entries, title) => events.group?.(entries, title),
  );
  const lifetime = new AbortController();
  let current: AbortController | undefined;
  let permanent: Promise<Record<string, PhysicalSheet>> | undefined;
  const base = import.meta.env.BASE_URL;
  const sheets = () =>
    (permanent ??= fetch(base + pack.landscapeUrl, { signal: lifetime.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Map unavailable');
        const content: unknown = await response.json();
        if (!isPermanentMap(content, pack)) throw new Error('Invalid permanent geography');
        return content;
      })
      .catch((error) => {
        permanent = undefined;
        throw error;
      }));
  let revision = 0;
  return {
    map,
    async load(volumeId, id) {
      if (lifetime.signal.aborted) return;
      const generation = ++revision;
      current?.abort();
      const request = (current = new AbortController());
      const hidden = (): CloudDiscovery | undefined =>
        events.clouds?.() ? { charted: new Set(), prior: [], mentioned: new Set() } : undefined;
      map.setSnapshot(undefined, hidden());
      try {
        const volume = pack.volumes.find((v) => v.id === volumeId);
        if (!volume) throw new Error('Unknown volume');
        const [response, land] = await Promise.all([
          fetch(base + pack.checkpointUrl(volumeId, id), { signal: request.signal, cache: 'no-store' }),
          sheets(),
        ]);
        if (!response.ok) throw new Error('Checkpoint unavailable');
        const loaded: unknown = await response.json();
        if (generation !== revision) return;
        if (
          !validateSnapshot(pack.legacy, loaded, id, checkpointsFor(volume), volumeId) ||
          !('reading' in loaded) ||
          !validateReading(pack, loaded.reading, volume, id, loaded.panels) ||
          !loaded.reading.scenes.every((s) => loaded.panels.some((p) => p.id === s.place))
        )
          throw new Error('Invalid snapshot');
        const reading = loaded.reading;
        // The base pack stays immutable. Pins and their visibility travel only
        // with this checkpoint and disappear with it on a rewind or load failure.
        const released = reading.locations?.map((p) => ({ ...p, at: frame.toChart(p.at) })) ?? [];
        const snapshot = composeMap([...geography, ...released], land, loaded);
        if (scene.preparePlans) snapshot.panels = scene.preparePlans(snapshot.panels, volumeId, id);
        if (reading.approaches) {
          const approaches = new Map(reading.approaches.map((a) => [a.place, a]));
          snapshot.panels = snapshot.panels.map((panel) => {
            const approach = approaches.get(panel.id);
            if (!approach) return panel;
            const road = (id: string) => reading.names.find((n) => n.id === id && n.roadRank)!.path;
            const junction = approach.crossing && {
              bridge: road(approach.crossing.bridge),
              southRoad: road(approach.crossing.southRoad),
            };
            return { ...panel, approach, junction, plan: { note: approach.note, source: approach.source } };
          });
        }
        if (reading.towns)
          snapshot.panels = snapshot.panels.map((panel) => {
            const sheet = reading.towns!.find((t) => t.city === panel.id);
            return sheet
              ? {
                  ...panel,
                  town: sheet.plan,
                  plan: {
                    source: sheet.source,
                    note: 'City plan · Printed walls, landmarks and streets. Individual buildings are illustrative.',
                  },
                }
              : panel;
          });
        snapshot.names = reading.names;
        const charted = clearPlaces(reading);
        const discovery = {
          charted,
          prior: reading.priorDiscovery,
          mentioned: new Set(reading.mentions.map((m) => m.place)),
        };
        for (const panel of snapshot.panels) panel.charted = charted.has(panel.id);
        map.setSnapshot(snapshot, events.clouds?.() ? discovery : undefined);
        events.ready?.(reading, snapshot, discovery);
      } catch {
        if (generation !== revision) return;
        map.setSnapshot(undefined, hidden());
        events.failed?.();
      }
    },
    dispose() {
      if (lifetime.signal.aborted) return;
      revision++;
      current?.abort();
      lifetime.abort();
      permanent = undefined;
      map.dispose();
    },
  };
}
