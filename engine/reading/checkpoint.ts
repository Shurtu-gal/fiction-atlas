import type { AtlasEntry, Snapshot } from '../series/atlas-types.ts';
import { isReliefGrid, isTerrainMesh } from '../terrain/relief-grid.ts';

const kinds = ['place', 'character', 'army', 'route'];
const certainties = ['stated', 'reported', 'approximate'];
const tones = ['water', 'river', 'land', 'field', 'ridge', 'cliff', 'building', 'road'];

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function positiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function point(value: unknown) {
  return Array.isArray(value) && value.length === 2 && value.every(Number.isFinite);
}

export function validateSnapshot(
  legacy: import('../series/manifest.ts').Manifest['legacy'],
  value: unknown,
  id: string,
  checkpoints: readonly { id: string; completed: string }[],
  volume?: string,
): value is Snapshot {
  if (
    !record(value) ||
    value.checkpoint !== id ||
    !Array.isArray(value.panels) ||
    !Array.isArray(value.entries)
  ) {
    return false;
  }
  const limit = checkpoints.findIndex((checkpoint) => checkpoint.id === id);
  if (limit < 0) return false;
  const visible = checkpoints.slice(1, limit + 1);
  const source = (item: unknown): item is Record<string, unknown> =>
    record(item) &&
    positiveInteger(item.scene) &&
    positiveInteger(item.paragraph) &&
    (item.end === undefined || (positiveInteger(item.end) && item.end >= item.paragraph)) &&
    (item.table === undefined || (typeof item.table === 'string' && Boolean(item.table.trim()))) &&
    (volume === undefined ||
      item.volume === volume ||
      (item.volume === undefined &&
        volume === legacy?.volume &&
        checkpoints
          .slice(1, 1 + checkpoints.findIndex((c) => c.id === legacy.unscopedSourcesThrough))
          .some((c) => c.completed === item.section))) &&
    visible.some((checkpoint) => checkpoint.completed === item.section);
  const landmarks = value.landmarks;
  if (
    landmarks !== undefined &&
    (!Array.isArray(landmarks) ||
      landmarks.length > 12 ||
      !landmarks.every(
        (item) =>
          record(item) &&
          typeof item.model === 'string' &&
          /^[a-z][a-z0-9-]{0,63}$/.test(item.model) &&
          Array.isArray(item.at) &&
          point(item.at) &&
          item.at[0] >= 0 &&
          item.at[0] <= 1000 &&
          item.at[1] >= 0 &&
          item.at[1] <= 600 &&
          source(item.source) &&
          item.source.section === checkpoints[limit].completed,
      ))
  )
    return false;
  const revealed = (checkpoint: unknown) => visible.some(({ id: available }) => available === checkpoint);
  const scope = (value: unknown) => value === undefined || value === 'members' || value === 'remnants';
  function validReferences(refs: unknown, lastSeen: unknown) {
    if (!Array.isArray(refs) || !refs.length) return false;
    let last: Record<string, unknown> | undefined;
    for (const ref of refs) {
      if (
        !record(ref) ||
        !source(ref.source) ||
        !revealed(ref.after) ||
        typeof ref.text !== 'string' ||
        typeof ref.certainty !== 'string' ||
        !certainties.includes(ref.certainty)
      )
        return false;
      const section = ref.source.section;
      if (ref.storyTime !== undefined && typeof ref.storyTime !== 'string') return false;
      if (ref.mention !== undefined && (ref.mention !== true || ref.sighting !== undefined)) return false;
      if (ref.area !== undefined && (ref.sighting !== 'earlier' || !panels.has(ref.area))) return false;
      if (visible.findIndex((c) => c.completed === section) > visible.findIndex((c) => c.id === ref.after))
        return false;
      if (ref.sighting === undefined) {
        if (ref.when !== undefined || ref.place !== undefined || ref.scope !== undefined) return false;
        continue;
      }
      if (
        typeof ref.when !== 'string' ||
        !scope(ref.scope) ||
        (ref.place !== undefined && typeof ref.place !== 'string') ||
        (ref.sighting !== 'reported' && ref.sighting !== 'last' && ref.sighting !== 'earlier') ||
        ref.certainty !== (ref.sighting === 'reported' ? 'reported' : 'stated')
      )
        return false;
      if (ref.sighting === 'last') {
        if (last) return false;
        last = ref;
      }
    }
    return last?.place === undefined
      ? lastSeen === undefined
      : record(lastSeen) &&
          lastSeen.place === last.place &&
          lastSeen.when === last.when &&
          lastSeen.scope === last.scope;
  }
  const anchor = (item: unknown) =>
    record(item) &&
    point(item.at) &&
    typeof item.evidence === 'string' &&
    (item.certainty === 'mapped' || item.certainty === 'approximate') &&
    (item.radius === undefined ||
      (typeof item.radius === 'number' && item.radius > 0 && Number.isFinite(item.radius)));
  const sightline = (item: unknown) =>
    record(item) && point(item.from) && point(item.to) && revealed(item.after) && source(item.source);
  const relief = (item: unknown) =>
    record(item) &&
    revealed(item.after) &&
    source(item.source) &&
    isReliefGrid(item.field) &&
    (item.details === undefined || (Array.isArray(item.details) && item.details.every(isTerrainMesh)));

  if (
    !value.panels.every(
      (panel) =>
        record(panel) &&
        typeof panel.id === 'string' &&
        typeof panel.name === 'string' &&
        typeof panel.period === 'string' &&
        revealed(panel.after) &&
        source(panel.source) &&
        (panel.anchor === undefined || anchor(panel.anchor)) &&
        (panel.sightline === undefined || sightline(panel.sightline)) &&
        (panel.relief === undefined || relief(panel.relief)) &&
        (panel.profile === undefined ||
          panel.profile === 'coast' ||
          panel.profile === 'city' ||
          panel.profile === 'headland' ||
          panel.profile === 'approach' ||
          panel.profile === 'avenue') &&
        Array.isArray(panel.terrain) &&
        panel.terrain.every(
          (terrain) =>
            record(terrain) &&
            typeof terrain.tone === 'string' &&
            tones.includes(terrain.tone) &&
            Array.isArray(terrain.shape) &&
            terrain.shape.length >= 3 &&
            terrain.shape.every(point) &&
            (terrain.after === undefined || revealed(terrain.after)) &&
            (terrain.source === undefined || source(terrain.source)) &&
            (terrain.height === undefined || Number.isFinite(terrain.height)),
        ),
    )
  )
    return false;

  const panels = new Set(value.panels.map((panel) => panel.id));
  function regional(value: unknown) {
    if (
      !record(value) ||
      !Array.isArray(value.path) ||
      value.path.length < 2 ||
      typeof value.note !== 'string' ||
      !value.path.every((p) => point(p) && p[0] >= 0 && p[0] <= 1000 && p[1] >= 0 && p[1] <= 600)
    )
      return false;
    const count = value.path.length;
    return (
      Array.isArray(value.stops) &&
      value.stops.length >= 2 &&
      value.stops.every(
        (s) =>
          record(s) &&
          typeof s.name === 'string' &&
          typeof s.index === 'number' &&
          Number.isInteger(s.index) &&
          s.index >= 0 &&
          s.index < count,
      )
    );
  }
  const validEntries = value.entries.every(
    (entry) =>
      record(entry) &&
      (entry.area === undefined || panels.has(entry.area)) &&
      typeof entry.id === 'string' &&
      typeof entry.name === 'string' &&
      typeof entry.kind === 'string' &&
      kinds.includes(entry.kind) &&
      Array.isArray(entry.aliases) &&
      entry.aliases.every((alias) => typeof alias === 'string') &&
      (entry.affiliation === undefined || typeof entry.affiliation === 'string') &&
      (entry.figures === undefined || (positiveInteger(entry.figures) && entry.figures <= 6)) &&
      (entry.condition === undefined || entry.condition === 'fallen') &&
      (entry.plot === undefined ||
        (record(entry.plot) &&
          panels.has(entry.plot.panel) &&
          point(entry.plot.at) &&
          (entry.plot.evidence === undefined || typeof entry.plot.evidence === 'string') &&
          (entry.plot.radius === undefined ||
            (typeof entry.plot.radius === 'number' &&
              Number.isFinite(entry.plot.radius) &&
              entry.plot.radius > 0)))) &&
      (entry.route === undefined ||
        (record(entry.route) &&
          typeof entry.route.certainty === 'string' &&
          certainties.includes(entry.route.certainty) &&
          (entry.route.regional === undefined ||
            (entry.kind === 'route' &&
              entry.route.certainty === 'approximate' &&
              entry.route.points === undefined &&
              regional(entry.route.regional))) &&
          (entry.route.points === undefined ||
            (panels.has(entry.route.panel) &&
              Array.isArray(entry.route.points) &&
              entry.route.points.length >= 2 &&
              entry.route.points.every(point))))) &&
      validReferences(entry.references, entry.lastSeen) &&
      (entry.control === undefined ||
        (record(entry.control) &&
          entry.kind === 'place' &&
          typeof entry.area === 'string' &&
          typeof entry.control.holder === 'string' &&
          Boolean(entry.control.holder.trim()) &&
          positiveInteger(entry.control.order) &&
          Array.isArray(entry.references) &&
          entry.references.some((r) => r.certainty === 'stated' && !r.mention))) &&
      (entry.comparison === undefined ||
        (record(entry.comparison) &&
          entry.kind === 'route' &&
          record(entry.route) &&
          entry.route.regional !== undefined &&
          typeof entry.comparison.with === 'string' &&
          entry.comparison.with !== entry.id &&
          typeof entry.comparison.month === 'string' &&
          Boolean(entry.comparison.month.trim()) &&
          Array.isArray(entry.comparison.interval) &&
          entry.comparison.interval.length === 2 &&
          entry.comparison.interval.every((day) => positiveInteger(day) && day <= 31) &&
          entry.comparison.interval[0] <= entry.comparison.interval[1])),
  );
  if (!validEntries) return false;
  const entries = value.entries as AtlasEntry[];
  return entries.every(({ id, comparison, references }) => {
    if (!comparison) return true;
    const other = entries.find((entry) => entry.id === comparison.with);
    const source = references[0];
    const shared = other?.references[0];
    return (
      other?.comparison?.with === id &&
      other.comparison.month === comparison.month &&
      comparison.interval[0] <= other.comparison.interval[1] &&
      other.comparison.interval[0] <= comparison.interval[1] &&
      Boolean(source.source.table) &&
      shared !== undefined &&
      shared.source.table === source.source.table &&
      shared.source.section === source.source.section &&
      shared.source.paragraph === source.source.paragraph &&
      shared.source.volume === source.source.volume &&
      shared.after === source.after &&
      shared.storyTime === source.storyTime
    );
  });
}
