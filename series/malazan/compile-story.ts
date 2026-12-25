import type { AtlasData, EntryKind, Fact, Panel, Point, SourceRef } from '../../engine/series/atlas-types.ts';
import type { Coverage, SceneSetting } from '../../engine/reading/reading.ts';
import { chartKey } from '../../engine/reading/chart-names.ts';
import type { AtlasBook } from './library.ts';
import { geography } from './geography.ts';
import { guideAreas } from './regional-guides.ts';
import { hiddenSites, changes } from './story-sites.ts';
import { cityEvidence } from './city-evidence.ts';
import { cityJourney, regionalJourney } from './journeys.ts';

export interface Observation {
  s: number;
  p: number;
  end?: number;
  site: string;
  text: string;
  at?: string;
  when?: string;
  order?: number;
  pin?: [number, number, number];
  path?: Point[];
  seen?: string[];
  units?: string[];
  reports?: string[];
  reportedUnits?: string[];
  mentions?: string[];
  mentionedUnits?: string[];
  mentionedPlaces?: string[];
  aff?: Record<string, string>;
  rename?: Record<string, string>;
  link?: Record<string, string>;
  aliases?: Record<string, string[]>;
  fallen?: string[];
  route?: string;
  reportedRoute?: string;
  partial?: boolean;
}
export type StoryRows = Record<string, Observation[]>;
const areas = new Map(geography.map((p) => [p.id, p]));
const groups = ['seen', 'units', 'reports', 'reportedUnits', 'mentions', 'mentionedUnits'] as const;
const keys = new Set([
  's',
  'p',
  'end',
  'site',
  'text',
  'at',
  'when',
  'order',
  'pin',
  'path',
  ...groups,
  'aff',
  'rename',
  'link',
  'route',
  'reportedRoute',
  'partial',
  'aliases',
  'fallen',
  'mentionedPlaces',
]);
const nonempty = (value: unknown): value is string => typeof value === 'string' && !!value.trim();
const number = (v: number) => Number.isSafeInteger(v) && v >= 1;
const validPoint = ([x, z]: readonly number[]) => x >= 0 && x <= 120 && z >= 0 && z <= 90;

function validate(row: Observation, where: string) {
  const fail = (reason: string) => {
    throw new Error(where + ' ¶' + row.p + ' ' + reason);
  };
  const extra = Object.keys(row).filter((k) => !keys.has(k));
  if (extra.length) fail('Unrecognized fields ' + extra.join(', '));
  if (
    !number(row.s) ||
    !number(row.p) ||
    (row.end !== undefined && (!number(row.end) || row.end < row.p)) ||
    !nonempty(row.site) ||
    !nonempty(row.text) ||
    (row.order !== undefined && !Number.isFinite(row.order))
  )
    fail('Invalid citation or chronology');
  for (const key of [...groups, 'mentionedPlaces'] as const) {
    const names = row[key];
    if (names !== undefined && (!Array.isArray(names) || !names.every(nonempty))) fail('Check ' + key);
  }
  if (row.at !== undefined && !areas.has(row.at) && !guideAreas.has(row.at) && !hiddenSites.has(row.at))
    fail('Unknown map area ' + row.at);
  if (row.at && guideAreas.has(row.at) && (row.pin || row.path))
    fail('An area guide cannot establish a pin or trail');
  if (
    row.at &&
    !row.seen?.length &&
    !row.units?.length &&
    (row.reports?.length || row.reportedUnits?.length || row.reportedRoute)
  )
    fail('A report cannot establish a scene');
  if (row.pin && (!row.at || !validPoint(row.pin) || !(row.pin[2] > 0))) fail('Unsupported pin');
  if (row.path && (!row.route || !row.at || row.path.length < 2 || !row.path.every(validPoint)))
    fail('Unsupported route');
  if (row.route && row.reportedRoute) fail('Separate reported and travelled routes');
  for (const [name, aliases] of Object.entries(row.aliases ?? {})) {
    if (!groups.some((g) => row[g]?.includes(name)) || !aliases.length || !aliases.every(nonempty))
      fail('Invalid alias');
  }
  if (row.fallen?.some((n) => !row.seen?.includes(n) && !row.units?.includes(n)))
    fail('No direct sighting for condition');
  for (const record of [row.aff, row.rename, row.link])
    for (const [key, value] of Object.entries(record ?? {})) {
      if (!groups.some((g) => row[g]?.includes(key)) || !nonempty(value)) fail('Unreferenced name ' + key);
    }
}

/** Build a book in isolation. There is no previous-volume state to inherit. */
export function compileStory(volume: AtlasBook, rows: StoryRows, base?: AtlasData) {
  const facts: Fact[] = [...(base?.facts ?? [])];
  const panels: Panel[] = [...(base?.panels ?? [])];
  const subjects = [...(base?.subjects ?? [])];
  const identities = [...(base?.identities ?? [])];
  const scenes: SceneSetting[] = [];
  const coverage: Coverage = { reviewed: base?.checkpointIds.slice(1) ?? [], partial: [] };
  const chapterIds = volume.sections.map((s) => s.id);
  for (const key of Object.keys(rows)) {
    if (
      !chapterIds.includes(key) ||
      coverage.reviewed.includes(key) ||
      !Array.isArray(rows[key]) ||
      !rows[key].length
    )
      throw new Error(volume.id + ' invalid, empty or duplicate section ' + key);
  }
  const names = new Map<string, string>();
  const displayNames = new Map<string, string>();
  const keyFor = (kind: EntryKind, name: string) => kind + '-' + chartKey(name);
  for (const fact of facts)
    if (fact.kind === 'name') {
      displayNames.set(fact.subject, fact.name);
      const kind = subjects.find((s) => s.id === fact.subject)!.kind;
      for (const name of [fact.name, ...(fact.aliases ?? [])]) names.set(keyFor(kind, name), fact.subject);
    }
  for (const [i, section] of volume.sections.entries()) {
    const after = section.id;
    const lines = rows[after];
    if (!lines) continue;
    (lines.some((r) => r.partial) ? coverage.partial : coverage.reviewed).push(after);
    for (const row of lines) {
      validate(row, volume.id + ' ' + after);
      const source: SourceRef = {
        volume: volume.id,
        section: section.name,
        scene: row.s,
        paragraph: row.p,
        ...(row.end && row.end > row.p ? { end: row.end } : {}),
      };
      const at = row.at;
      const guide = at && guideAreas.get(at);
      const special = at && hiddenSites.get(at);
      if (
        special &&
        (special.source.volume !== volume.id ||
          chapterIds.indexOf(special.after) > i ||
          (special.after === after && special.source.paragraph > row.p))
      )
        throw new Error('Protected terrain precedes its source: ' + at);
      const anchor = at && (areas.get(at) ?? guide ?? special);
      if (anchor) {
        if (!panels.some((p) => p.id === anchor.id)) {
          panels.push(
            special || {
              id: anchor.id,
              name: anchor.name,
              period: row.when || section.name,
              after,
              source,
              terrain: [],
              ...(guide ? { anchor: guide.anchor } : {}),
            },
          );
        }
        if (!scenes.some((s) => s.place === anchor.id && s.section === after && s.scene === row.s)) {
          scenes.push({ place: anchor.id, section: after, scene: row.s, paragraph: row.p });
        }
      }
      function subjectFor(kind: EntryKind, name: string) {
        const key = keyFor(kind, name);
        const existing = names.get(key);
        if (existing) return existing;
        const subject = 'story-' + (subjects.length + 1);
        subjects.push({ id: subject, kind });
        names.set(key, subject);
        displayNames.set(subject, name);
        if (kind !== 'place') facts.push({ kind: 'name', subject, after, source, name });
        return subject;
      }
      const site = subjectFor('place', row.site);
      const reported =
        !!(row.reportedRoute || row.reports?.length || row.reportedUnits?.length) &&
        !row.seen?.length &&
        !row.units?.length;
      const plan =
        at && !reported && (row.seen?.length || row.units?.length) ? cityEvidence(at, row.site) : undefined;
      const position = row.pin
        ? { at: [row.pin[0], row.pin[1]] as Point, radius: row.pin[2], evidence: plan?.evidence }
        : plan;
      facts.push({
        kind: 'name',
        subject: site,
        after,
        source,
        name: row.site,
        area: at,
        text: position ? undefined : row.text,
        reported,
      });
      if (position && at) {
        facts.push({
          kind: 'placement',
          subject: site,
          panel: at,
          ...position,
          source,
          after,
          text: row.text,
        });
      }
      for (const name of row.mentionedPlaces ?? []) {
        const subject = subjectFor('place', name);
        facts.push({ kind: 'name', subject, name, source, after });
        facts.push({ kind: 'mention', subject, source, after, text: row.text });
      }
      // Chart references and story order are different dimensions. In volume
      // one, legacy events use 115xxx and 116xxx. The new sequence starts later.
      const ordinal =
        after === 'prologue' ? 0 : after.startsWith('chapter-') ? Number(after.slice(8)) : i + 1;
      const event = row.order ?? ordinal * 100000 + row.p;
      for (const group of groups)
        for (const name of row[group] ?? []) {
          const kind =
            group === 'units' || group === 'reportedUnits' || group === 'mentionedUnits'
              ? 'army'
              : 'character';
          const subject = subjectFor(kind, name);
          const linked = row.link?.[name];
          if (linked) {
            const from = names.get(keyFor(kind, linked));
            if (from && from !== subject) {
              identities.push({ from, into: subject, source, after });
              for (const [key, id] of names) if (id === from) names.set(key, subject);
            }
            names.set(keyFor(kind, linked), subject);
            facts.push({
              kind: 'name',
              subject,
              after,
              source,
              name: displayNames.get(subject)!,
              aliases: [linked],
            });
          }
          const renamed = row.rename?.[name];
          const aliases = row.aliases?.[name];
          if (renamed || aliases) {
            for (const value of [...(renamed ? [renamed] : []), ...(aliases ?? [])]) {
              const target = keyFor(kind, value);
              if (names.has(target) && names.get(target) !== subject)
                throw new Error(
                  'Conflicting identities in ' +
                    volume.id +
                    ' ' +
                    after +
                    ' ¶' +
                    row.p +
                    ' between ' +
                    name +
                    ' and ' +
                    value,
                );
              names.set(target, subject);
            }
            if (renamed) displayNames.set(subject, renamed);
            facts.push({ kind: 'name', subject, after, source, name: displayNames.get(subject)!, aliases });
          }
          if (row.aff?.[name])
            facts.push({ kind: 'affiliation', subject, after, source, label: row.aff[name] });
          if (group === 'mentions' || group === 'mentionedUnits') {
            facts.push({ kind: 'mention', subject, after, source, text: row.text });
            continue;
          }
          const direct = group === 'seen' || group === 'units';
          // A speaker's own position is not the position of a reported subject.
          facts.push({
            kind: 'sighting',
            subject,
            source,
            after,
            event,
            when: row.when ?? section.name,
            place: direct || reported ? site : undefined,
            certainty: direct ? 'stated' : 'reported',
            area: direct ? at : undefined,
            text: row.text,
            condition: row.fallen?.includes(name) ? 'fallen' : undefined,
            ...(kind === 'army' && direct ? { scope: 'members', figures: 3 } : {}),
          });
        }
      const journey = row.route || row.reportedRoute;
      if (journey) {
        const subject = subjectFor('route', journey);
        const regional =
          row.route && !row.reportedRoute && !row.path
            ? regionalJourney(volume.id, after, row.p, row.route)
            : undefined;
        const trace =
          row.route && !row.reportedRoute && !row.path
            ? cityJourney(volume.id, after, row.p, row.route, at)
            : undefined;
        const points = row.path ?? trace?.path;
        facts.push({
          kind: 'route',
          subject,
          source,
          after,
          text: trace ? row.text + ' ' + trace.note : row.text,
          area: at,
          panel: at,
          points,
          regional,
          certainty: row.reportedRoute ? 'reported' : points || regional ? 'approximate' : 'stated',
        });
      }
    }
  }
  const updates = changes.filter(
    (change) =>
      change.source.volume === volume.id &&
      panels.some((p) => p.id === change.id) &&
      rows[change.after]?.some(
        (r) => r.at === change.id && r.s === change.source.scene && r.p === change.source.paragraph,
      ),
  );
  const data: AtlasData = {
    checkpointIds: ['start', ...chapterIds],
    subjects,
    panels,
    facts,
    identities,
    changes: updates,
  };
  return { data, scenes, coverage };
}
