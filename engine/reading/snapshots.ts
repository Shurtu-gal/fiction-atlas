import type { AtlasData, Fact, Reference, Snapshot } from '../series/atlas-types.ts';

function referenceFor(
  fact: Fact,
  latest: Fact | undefined,
  names: ReadonlyMap<string, string>,
  panels: ReadonlySet<string>,
): Reference {
  const defaultText = {
    name: 'Named in this scene.',
    mention: 'Mentioned in this scene.',
    placement: 'Relative position described in this scene.',
    affiliation: 'Affiliation established in this scene.',
    sighting: 'Seen in this scene.',
    route: 'Travel described in this scene.',
  };
  let certainty: Reference['certainty'] = 'stated';
  if (fact.kind === 'sighting' || fact.kind === 'route') certainty = fact.certainty;
  if (fact.kind === 'placement' && fact.radius) certainty = 'approximate';
  if (fact.reported) certainty = 'reported';
  return {
    source: fact.source,
    after: fact.after,
    text: fact.text ?? (fact.kind === 'affiliation' ? fact.label : defaultText[fact.kind]),
    certainty,
    ...(fact.kind === 'mention' ? { mention: true } : {}),
    ...(fact.kind === 'sighting'
      ? {
          when: fact.when,
          place: fact.place ? names.get(fact.place) : undefined,
          sighting: fact.certainty === 'reported' ? 'reported' : fact === latest ? 'last' : 'earlier',
          ...(fact !== latest && fact.certainty === 'stated' && fact.area && panels.has(fact.area)
            ? { area: fact.area }
            : {}),
          scope: fact.scope,
        }
      : {}),
  };
}

export function buildSnapshot(data: AtlasData, checkpoint: string): Snapshot {
  const checkpointIndex = data.checkpointIds.indexOf(checkpoint);
  if (checkpointIndex === -1) throw new Error('Unknown checkpoint ' + checkpoint);
  const visible = (item: { after: string }) => {
    const index = data.checkpointIds.indexOf(item.after);
    if (index === -1) throw new Error('Unknown reveal checkpoint ' + item.after);
    return index <= checkpointIndex;
  };

  // Choose one physical state before serialization. In particular, the dry
  // terrain carries no path, metadata or request for its later replacement.
  const surfaces = new Map(data.panels.filter(visible).map((panel) => [panel.id, panel]));
  for (const change of data.changes ?? []) {
    if (visible(change) && surfaces.has(change.id)) surfaces.set(change.id, change);
  }
  const panels = [...surfaces.values()].map(({ sightline, relief, ...panel }) => ({
    ...panel,
    ...(sightline && visible(sightline) ? { sightline } : {}),
    ...(relief && visible(relief) ? { relief } : {}),
    terrain: panel.terrain.filter((terrain) => visible({ after: terrain.after ?? panel.after })),
  }));
  const panelIds = new Set(panels.map((panel) => panel.id));
  // Resolve two already-public identities only in the snapshots where the
  // reader has learned the connection. Earlier snapshots stay independent.
  const redirects = new Map<string, string>();
  for (const { from, into } of data.identities?.filter(visible) ?? []) {
    if (redirects.has(into) || redirects.has(from) || from === into) throw new Error('Invalid identity link');
    for (const [key, id] of redirects) if (id === from) redirects.set(key, into);
    redirects.set(from, into);
  }
  const bySubject = Map.groupBy(
    data.facts.filter(visible),
    (fact) => redirects.get(fact.subject) ?? fact.subject,
  );
  const entries: Snapshot['entries'] = [];
  const names = new Map<string, string>();
  const placements = new Map<string, NonNullable<Snapshot['entries'][number]['plot']>>();

  for (const [id, facts] of bySubject) {
    const identity = facts.findLast((fact) => fact.kind === 'name');
    const placement = facts.findLast((fact) => fact.kind === 'placement');
    if (!identity) continue;
    names.set(id, identity.name);
    if (placement && panelIds.has(placement.panel)) {
      placements.set(id, {
        panel: placement.panel,
        at: placement.at,
        ...(placement.evidence ? { evidence: placement.evidence } : {}),
        ...(placement.radius ? { radius: placement.radius } : {}),
      });
    }
  }

  for (const subject of data.subjects) {
    const name = names.get(subject.id);
    if (!name) continue;
    const facts = bySubject.get(subject.id) ?? [];
    const aliases = new Set(
      facts.flatMap((fact) => (fact.kind === 'name' ? [fact.name, ...(fact.aliases ?? [])] : [])),
    );
    aliases.delete(name);
    const affiliation = facts.findLast((fact) => fact.kind === 'affiliation');
    const routeClaim = facts.findLast((fact) => fact.kind === 'route');
    const route = routeClaim && {
      panel: routeClaim.panel && panelIds.has(routeClaim.panel) ? routeClaim.panel : undefined,
      points: routeClaim.panel && panelIds.has(routeClaim.panel) ? routeClaim.points : undefined,
      ...(routeClaim.regional ? { regional: routeClaim.regional } : {}),
      certainty: routeClaim.certainty,
    };
    const latest = facts
      .filter((fact) => fact.kind === 'sighting')
      .filter((fact) => fact.certainty === 'stated')
      .sort((a, b) => b.event - a.event)[0];
    const place = latest?.place ? names.get(latest.place) : undefined;
    const plot = latest?.place ? placements.get(latest.place) : placements.get(subject.id);
    const area = latest ? latest.area : facts.findLast((f) => f.area)?.area;

    entries.push({
      ...subject,
      name,
      aliases: [...aliases],
      affiliation: affiliation?.kind === 'affiliation' ? affiliation.label : undefined,
      figures: latest?.figures,
      area: area && panelIds.has(area) ? area : undefined,
      plot,
      route,
      lastSeen: place && latest ? { place, when: latest.when, scope: latest.scope } : undefined,
      condition: latest?.condition,
      references: facts
        .filter(
          (fact) =>
            fact.kind !== 'name' ||
            fact.text ||
            !facts.some(
              (detail) =>
                detail.kind !== 'name' &&
                detail.source.section === fact.source.section &&
                detail.source.paragraph === fact.source.paragraph,
            ),
        )
        .reverse()
        .sort(
          (a, b) =>
            // Lead with the latest event witnessed. A later disclosure can describe an earlier event.
            Number(b === latest) - Number(a === latest) ||
            data.checkpointIds.indexOf(b.after) - data.checkpointIds.indexOf(a.after) ||
            b.source.scene - a.source.scene ||
            b.source.paragraph - a.source.paragraph,
        )
        .map((fact) => referenceFor(fact, latest, names, panelIds)),
    });
  }
  return { checkpoint, panels, entries };
}
