import './styles.css';
import type { SeriesPack } from '../engine/series/pack.ts';
import type { SceneProfile } from '../engine/series/scene.ts';
import { mountAtlas } from '../engine/renderer/atlas.ts';
import { startLibrary, chooseWorld } from './library.ts';
import { storageKeys } from '../engine/reading/progress.ts';
import { nameKind, type MapName, type PrintedName } from './chart-names.ts';
import { checkpointsFor, type Reading } from '../engine/reading/reading.ts';
import type { CloudDiscovery } from './map-discovery.ts';
import type { AtlasEntry, MapPanel as Panel, MapSnapshot as Snapshot, SourceRef } from './atlas-types.ts';
import { storyCoverage } from './coverage.ts';
import { fieldNotes, type ChapterNotes } from './field-notes.ts';

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const match = document.getElementById(id);
  if (!match) throw new Error('Missing atlas element ' + id);
  return match as T;
}

function node<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) {
  const result = document.createElement(tag);
  result.className = className;
  if (text) result.textContent = text;
  return result;
}

const template = element('atlas').cloneNode(true) as HTMLElement;
let release: (() => void) | undefined;

export function openSeries(pack: SeriesPack, profile: SceneProfile) {
  release?.();
  chooseWorld(pack.id, openSeries);
  const library = pack.volumes;
  element('title').textContent = pack.title;
  element('series').textContent = pack.subtitle ?? 'Fiction Atlas';
  const shell = element('atlas');
  const viewport = element('map');
  const picker = element<HTMLSelectElement>('checkpoint');
  const volumePicker = element<HTMLSelectElement>('volume');
  const coverage = element<HTMLButtonElement>('coverage');
  const clouds = element<HTMLButtonElement>('clouds');
  const readingNote = element('reading-note');
  const notesButton = element<HTMLButtonElement>('field-notes');
  const plans = element<HTMLButtonElement>('plans');
  const cityMarkers = element<HTMLButtonElement>('city-markers');
  const search = element<HTMLInputElement>('search');
  const searchResults = element('search-results');
  const detail = element('details');
  const list = element('entries');
  const searchStatus = element('empty-search');
  const count = element('result-count');
  const loadError = element('load-error');
  const mapView = element('map-view');
  const mapTitle = element('map-title');
  const mapNote = element('map-note');
  const kindLabels = { place: 'Place', character: 'Character', army: 'Army', route: 'Route' };
  const keyFor = storageKeys(pack);
  function read(key: string) {
    try {
      return localStorage.getItem(keyFor(key));
    } catch {
      return null;
    }
  }
  function save(key: string, value: string) {
    try {
      localStorage.setItem(keyFor(key), value);
    } catch {
      /* Private, temporary session. */
    }
  }
  let volume = library[0];
  let positions = checkpointsFor(volume);
  let reading: Reading | undefined;
  let charted = new Set<string>();
  let cloudy = read('clouds') === 'on';
  let cloudDiscovery: CloudDiscovery | undefined;
  const progressKey = () => pack.progressKey(volume.id);

  let checkpointId = '';
  let snapshot: Snapshot | undefined;

  function chapterLabel(id: string, title: string) {
    const labels = reading?.viewpoints;
    return labels && Object.hasOwn(labels, id) ? title + ' · ' + labels[id] : title;
  }

  function checkpointLabel(id: string) {
    const position = positions.find((p) => p.id === id);
    return position && chapterLabel(id, position.completed);
  }

  function sourceLabel(source: SourceRef) {
    const section =
      reading?.viewpoints && source.volume === volume.id
        ? volume.sections.find((s) => s.name === source.section)
        : undefined;
    return section ? chapterLabel(section.id, source.section) : source.section;
  }

  function updateChapterLabels() {
    for (const [index, option] of Array.from(picker.options).entries()) {
      const position = positions[index];
      if (position) option.text = chapterLabel(position.id, position.completed);
    }
  }

  const mounted = mountAtlas(viewport, pack, profile, {
    entry: showDetails,
    name: showName,
    group: showSiteGroup,
    clouds: () => cloudy,
    ready(data, state, discovery) {
      reading = data;
      updateChapterLabels();
      snapshot = state;
      cloudDiscovery = discovery;
      charted = new Set(discovery.charted);
      scope = storyCoverage(volume, checkpointId, reading.coverage);
      coverage.textContent = scope.label;
      coverage.disabled = false;
      clouds.disabled = !atlas.available;
      search.disabled = false;
      updateCaption();
    },
    failed() {
      snapshot = undefined;
      reading = undefined;
      updateChapterLabels();
      cloudDiscovery = undefined;
      loadError.hidden = false;
      updateCaption();
    },
  });
  const atlas = mounted.map;

  for (const [index, entry] of library.entries())
    volumePicker.add(new Option(index + 1 + ' · ' + entry.title, entry.id));
  function selectVolume(id: string | null) {
    volume = library.find((v) => v.id === id) ?? library[0];
    positions = checkpointsFor(volume);
    volumePicker.value = volume.id;
    document.title = volume.title + ' · ' + pack.title + ' Atlas';
    save('volume', volume.id);
    picker.replaceChildren(...positions.map((c) => new Option(c.completed, c.id)));
    const last = read(progressKey());
    void selectCheckpoint(positions.find((c) => c.id === last)?.id ?? 'start', true);
  }
  volumePicker.addEventListener('change', () => selectVolume(volumePicker.value));
  clouds.setAttribute('aria-pressed', String(cloudy));
  clouds.addEventListener('click', () => {
    cloudy = !cloudy;
    save('clouds', cloudy ? 'on' : 'off');
    clouds.setAttribute('aria-pressed', String(cloudy));
    atlas.setClouds(cloudy ? cloudDiscovery : undefined);
    updateCaption();
  });

  picker.addEventListener('change', () => void selectCheckpoint(picker.value));
  element('overview').addEventListener('click', () => {
    hideDetails();
    hideIndex();
    atlas.overview();
  });
  element('zoom-in').addEventListener('click', () => atlas.zoom(1.4));
  element('zoom-out').addEventListener('click', () => atlas.zoom(1 / 1.4));
  element('retry').addEventListener('click', () => void selectCheckpoint(checkpointId, true));
  element('close-search').addEventListener('click', hideIndex);
  function availablePlans() {
    return reading?.towns ? new Set(reading.towns.map((t) => t.city)) : profile.cityPlans;
  }
  plans.addEventListener('click', () => {
    const plans = availablePlans();
    if (!snapshot || search.disabled || !plans) return;
    const city = currentPanel();
    if (viewport.dataset.view === 'region' && city && plans.has(city.id)) {
      visitPlan(city.id);
      return;
    }
    hideDetails();
    search.value = '';
    search.focus({ preventScroll: true });
    searchResults.hidden = false;
    list.replaceChildren();
    count.textContent = 'City plans';
    searchStatus.hidden = true;
    for (const id of plans) {
      const location = snapshot.panels.find((p) => p.id === id);
      if (!location || (!location.plan && location.geography?.kind !== 'city')) continue;
      addSearchRow(location.name, location.plan?.note ?? location.geography?.note ?? '', 'place', () =>
        visitPlan(id),
      );
    }
    list.scrollTop = 0;
  });
  function visitPlan(id: string) {
    hideDetails();
    hideIndex();
    search.value = '';
    atlas.focusCityPlan(id);
    viewport.focus({ preventScroll: true });
  }
  cityMarkers.addEventListener('click', () => {
    const city = currentPanel();
    if (!city || !viewport.dataset.isolated) return;
    hideDetails();
    hideIndex();
    atlas.focusPanel(city.id);
    viewport.focus({ preventScroll: true });
  });

  search.addEventListener('focus', openIndex);
  search.addEventListener('input', openIndex);
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      hideIndex();
      viewport.focus({ preventScroll: true });
    }
    if (event.key === 'ArrowDown') {
      const first = list.querySelector('button');
      if (!first) return;
      event.preventDefault();
      first.focus();
    }
  });
  element('lookup').addEventListener('focusout', (event) => {
    if (!element('lookup').contains(event.relatedTarget as Node | null)) hideIndex();
  });
  viewport.addEventListener('pointerdown', (event) => {
    if (!(event.target as HTMLElement).closest('button')) hideIndex();
  });
  const observer = new MutationObserver(updateCaption);
  observer.observe(viewport, {
    attributes: true,
    attributeFilter: [
      'data-view',
      'data-panel',
      'data-sheet',
      'data-feature',
      'data-journey',
      'data-stop',
      'data-street',
      'data-isolated',
      'data-sightline-active',
    ],
  });

  function currentPanel() {
    return snapshot?.panels.find((panel) => panel.id === viewport.dataset.panel);
  }

  let scope: ReturnType<typeof storyCoverage> | undefined;
  let notes: ChapterNotes | undefined;
  let noteKey = '';
  notesButton.addEventListener('click', () => {
    if (notes) showNotes(notes);
  });

  function refreshNotes(area?: string) {
    const key = [volume.id, checkpointId, area].join('/');
    if (!snapshot || !reading || checkpointId === 'start') {
      noteKey = '';
      notes = undefined;
      notesButton.textContent = '';
      notesButton.hidden = true;
      return;
    }
    if (key === noteKey) return;
    noteKey = key;
    const title = area ? snapshot.panels.find((p) => p.id === area)?.name : checkpointLabel(checkpointId);
    notes = fieldNotes(snapshot.entries, checkpointId, title ?? '', area);
    const n = notes.people.length,
      total = notes.scenes.size;
    if (n)
      notes.people.sort(
        (a, b) =>
          positions.findIndex((p) => p.id === b.references[0].after) -
          positions.findIndex((p) => p.id === a.references[0].after),
      );
    notesButton.hidden = !n && !total;
    notesButton.textContent = n
      ? n + ' last seen here'
      : total
        ? notes.title + ' · ' + total + (total === 1 ? ' scene' : ' scenes')
        : '';
  }

  function showSiteGroup(entries: AtlasEntry[], title: string, scroll = 0) {
    const at = snapshot;
    if (!at || !entries.every((e) => at.entries.includes(e))) return;
    openCard('At this map location', title);
    detail.append(
      node(
        'p',
        'reference-text',
        'These records share the same mapped area. They may come from different times.',
      ),
    );
    for (const kind of ['place', 'army', 'character'] as const) {
      const items = entries.filter((e) => e.kind === kind).sort((a, b) => a.name.localeCompare(b.name));
      if (!items.length) continue;
      detail.append(
        node(
          'h4',
          'scene-heading',
          kind === 'place' ? 'Places and rooms' : kind === 'army' ? 'Forces' : 'People',
        ),
      );
      for (const entry of items) {
        const source = entry.references[0].source;
        const button = node('button', 'local-sighting', entry.name);
        button.type = 'button';
        if (entry.lastSeen) button.append(node('span', '', sightingStatus(entry)));
        button.append(node('small', '', sourceLabel(source) + ' · Scene ' + source.scene));
        button.addEventListener('click', () => {
          if (snapshot !== at) return;
          const y = detail.scrollTop;
          atlas.focusEntry(entry);
          showDetails(entry);
          const back = node('button', 'notes-back', 'Back to ' + title);
          back.type = 'button';
          back.addEventListener('click', () => showSiteGroup(entries, title, y));
          detail.querySelector('.detail-heading')?.after(back);
        });
        detail.append(button);
      }
    }
    detail.scrollTop = scroll;
  }

  function showNotes(bookmark: ChapterNotes, scroll = 0) {
    if (!snapshot) return;
    const at = snapshot;
    const local = !!bookmark.people.length;
    openCard(local ? 'Last confirmed in this area' : 'Scenes in reading order', bookmark.title);
    if (scope?.warning) detail.append(node('p', 'location-note coverage-warning', scope.warning));
    const visit = (entry: AtlasEntry, style = 'note-person') => {
      const button = node('button', style, entry.name);
      button.type = 'button';
      button.addEventListener('click', () => {
        if (at !== snapshot) return;
        const y = detail.scrollTop;
        atlas.focusEntry(entry);
        showDetails(entry);
        const back = node('button', 'notes-back', 'Back to ' + bookmark.title);
        back.type = 'button';
        back.addEventListener('click', () => {
          if (at === snapshot) showNotes(bookmark, y);
        });
        detail.querySelector('.detail-heading')?.after(back);
      });
      return button;
    };
    for (const entry of bookmark.people) {
      const row = visit(entry, 'local-sighting');
      const ref = entry.references[0];
      row.append(
        node('span', '', sightingStatus(entry)),
        node('small', '', sourceLabel(ref.source) + ' · Scene ' + ref.source.scene),
      );
      detail.append(row);
    }
    for (const [scene, stops] of bookmark.scenes) {
      const section = node('section', 'notes-scene');
      section.append(node('h4', 'scene-heading', 'Scene ' + scene));
      for (const stop of stops) {
        const text = stop.passage;
        const block = node('div', 'notes-stop');
        if (stop.site) block.append(visit(stop.site, 'stop-name'));
        const range = '¶ ' + text.source.paragraph + (text.source.end ? '–' + text.source.end : '');
        block.append(node('small', '', (text.certainty === 'reported' ? 'Report · ' : '') + range));
        if (text.text !== 'Named in this scene.') block.append(node('p', 'reference-text', text.text));
        for (const entry of stop.subjects) if (entry !== stop.site) block.append(visit(entry));
        section.append(block);
      }
      detail.append(section);
    }
    detail.scrollTop = scroll;
  }
  coverage.addEventListener('click', () => {
    if (!scope) return;
    openCard('Story coverage', volume.title);
    if (scope.warning) detail.append(node('p', 'location-note coverage-warning', scope.warning));
    detail.append(
      node(
        'p',
        'reference-text',
        'Reviewed sections cover the main settings, encounters and movements. Smaller details may be missing. Partial sections cover selected scenes only.',
      ),
    );
    for (const group of scope.groups) {
      const row = node('div', 'reference coverage-row ' + group.status);
      const title = { reviewed: 'Reviewed', partial: 'Partial', pending: 'Maps only' }[group.status];
      row.append(node('span', '', group.label), node('strong', '', title));
      detail.append(row);
    }
  });

  function updateCaption() {
    const panel = currentPanel();
    const view = viewport.dataset.view ?? 'world';
    readingNote.textContent = '';
    const feature = view === 'terrain' && snapshot?.names?.find((f) => f.id === viewport.dataset.feature);
    const journey = view === 'terrain' && snapshot?.entries.find((e) => e.id === viewport.dataset.journey);
    const street = view === 'terrain' && panel && viewport.dataset.street;
    const localPlan = view === 'region' && panel && availablePlans()?.has(panel.id);
    plans.hidden =
      !snapshot || !atlas.available || !availablePlans()?.size || (view !== 'world' && !localPlan);
    plans.textContent = localPlan ? 'Explore city' : 'City plans';
    cityMarkers.hidden = !(panel && view === 'terrain' && viewport.dataset.isolated);
    if (!cityMarkers.hidden)
      cityMarkers.textContent =
        panel?.geography?.kind === 'city' ? 'Show city markers' : 'Show nearby markers';
    refreshNotes(view === 'world' ? undefined : feature && !feature.city ? feature.id : panel?.id);
    const sheet = reading?.plates[Number(viewport.dataset.sheet)];
    if (sheet && view === 'world') {
      mapView.textContent = volume.title;
      mapTitle.textContent = sheet.title;
      mapNote.textContent = 'Approximate sheet extent · Zoom in to explore.';
      readingNote.textContent = sheet.reference;
    } else if (street && panel) {
      mapView.textContent = 'City route';
      mapTitle.textContent = panel.name;
      mapNote.textContent = 'Dashed line · Approximate course through an illustrative city plan.';
    } else if (journey && journey.route?.regional) {
      const trace = journey.route.regional;
      const stop = trace.stops[Number(viewport.dataset.stop)];
      detail
        .querySelectorAll('.route-stop')
        .forEach((s, i) => s.setAttribute('aria-pressed', String(i === Number(viewport.dataset.stop))));
      mapView.textContent = stop
        ? 'Regional route · ' + (Number(viewport.dataset.stop) + 1) + ' of ' + trace.stops.length
        : 'Regional route';
      mapTitle.textContent = stop ? stop.name : journey.name;
      mapNote.textContent = 'Dashed line · Approximate course';
    } else if (feature) {
      mapView.textContent = nameKind[feature.kind];
      mapTitle.textContent = feature.name;
      mapNote.textContent = feature.note;
      readingNote.textContent =
        'Approximate placement · ' + (nameCitation(feature) || 'Published map series');
    } else if (!panel && view === 'terrain') {
      mapView.textContent = 'Terrain view';
      mapTitle.textContent = 'Open landscape';
      mapNote.textContent = 'Schematic relief · Drag to explore or select a city.';
    } else if (!panel || view === 'world') {
      mapView.textContent = volume.title;
      mapTitle.textContent =
        !pack.legacy && reading?.plates.length === 1 ? reading.plates[0].title : 'World overview';
      mapNote.textContent = !reading
        ? ''
        : cloudy
          ? 'Clouds lift over opening maps and confirmed scenes. Zoom in to explore farther.'
          : 'Select a place or zoom into the landscape.';
      if (reading) {
        readingNote.textContent =
          scope?.warning ||
          (cloudy ? '' : 'Gold rings mark the book’s geography. Red marks show story locations.');
      }
    } else {
      mapView.textContent =
        view === 'region' ? 'Regional view' : view === 'inset' ? 'Local inset' : 'Terrain view';
      mapTitle.textContent = panel.name;
      mapNote.textContent = panel.approach
        ? (panel.geography?.note ?? panel.name)
        : panel.schematicTown
          ? (panel.geography?.note ?? '') + ' Illustrative city layout.'
          : !panel.terrain.length
            ? (panel.geography?.note ?? panel.anchor?.evidence ?? 'Regional map · schematic scale')
            : panel.anchor?.certainty === 'approximate'
              ? 'Approximate world position · schematic relief'
              : panel.anchor
                ? 'Schematic relief'
                : 'World position unresolved · schematic relief';
      const maps = reading?.plates.flatMap((p, i) => (p.places.includes(panel.id) ? [i + 1] : [])) ?? [];
      const refs = mapReferences(maps);
      if (!maps.length && !pack.legacy && panel.geography) refs.push(panel.geography.source);
      const control = snapshot?.entries
        .filter((e) => e.area === panel.id && e.control)
        .sort((a, b) => b.control!.order - a.control!.order)[0];
      if (control?.control)
        refs.unshift(
          'Last recorded control · ' +
            control.control.holder +
            ' · ' +
            sourceLabel(control.references[0].source),
        );
      const mention = mentionAt(panel.id);
      if (mention) refs.unshift(mention);
      if (scope?.warning) refs.push(scope.warning);
      readingNote.textContent = refs.join('  ·  ');
      if (panel.geography?.kind === 'city' && !panel.schematicTown) {
        mapNote.textContent =
          panel.id === 'genabaris'
            ? 'West coast of Genabackis · Illustrative harbour and streets'
            : panel.geography.note + ' Illustrative city layout.';
      }
      if (panel.geography?.mark && !panel.approach && !panel.town) {
        const mark = panel.geography.mark;
        const key =
          mark === 'site'
            ? 'The map locates the site. Its layout is unknown.'
            : mark === 'tower'
              ? 'The tower marks the stronghold. Its layout is schematic.'
              : mark === 'castle'
                ? 'Illustrative castle layout.'
                : mark === 'village'
                  ? 'Illustrative village layout.'
                  : mark === 'town'
                    ? 'Illustrative town layout.'
                    : 'Illustrative city layout.';
        mapNote.textContent = panel.geography.note + ' ' + key;
      }
      if (panel.plan && (view === 'terrain' || view === 'inset')) {
        mapNote.textContent = panel.plan.note;
        readingNote.textContent = panel.plan.source;
      }
      if (panel.anchor && ['headland', 'avenue', 'approach'].includes(panel.profile ?? ''))
        mapNote.textContent = panel.anchor.evidence;
      if (panel.anchor && panel.relief?.source?.volume && view === 'terrain') {
        const r = panel.relief.source;
        readingNote.textContent =
          'Terrain · ' +
          sourceLabel(r) +
          ', scene ' +
          r.scene +
          ', ¶' +
          r.paragraph +
          (r.end ? '–' + r.end : '');
      }
      if (!panel.anchor && panel.relief && panel.relief.source?.volume) {
        const r = panel.relief.source;
        mapNote.textContent =
          'World position unresolved · Schematic relief · ' +
          sourceLabel(r) +
          ', scene ' +
          r.scene +
          ', ¶' +
          r.paragraph;
        if (panel.id === 'oasis-basin')
          readingNote.textContent = 'Opening map 3 · Local features only · Edges are approximate';
      }
      if (view === 'terrain' && panel.sightline && viewport.dataset.sightlineActive === panel.id) {
        const { from, to, source } = panel.sightline;
        const label = (at: readonly number[]) =>
          snapshot?.entries.find(
            (entry) =>
              entry.kind === 'place' &&
              entry.plot?.panel === panel.id &&
              entry.plot.at.every((v, i) => v === at[i]),
          )?.name;
        const low = label(from),
          high = label(to);
        if (low && high) {
          mapNote.textContent =
            'Looking uphill from ' + low + ' toward ' + high + ' · Illustrative city layout';
          readingNote.textContent =
            sourceLabel(source) +
            ' · Scene ' +
            source.scene +
            ' · ¶ ' +
            source.paragraph +
            (scope?.warning ? ' · ' + scope.warning : '');
        }
      }
    }
    if (!atlas.available)
      mapNote.textContent = 'Search and source cards are available while map rendering is unavailable.';
  }

  function mentionAt(place: string) {
    const mention = reading?.mentions.find((m) => m.place === place);
    if (!mention) return;
    const name = checkpointLabel(mention.section);
    return 'Mentioned in ' + name + (pack.legacy ? ' · Omnibus ¶ ' : ' · ¶ ') + mention.paragraph;
  }

  async function selectCheckpoint(id: string, retry = false) {
    if (!positions.some((checkpoint) => checkpoint.id === id) || (checkpointId === id && !retry)) return;
    checkpointId = id;
    picker.value = id;
    save(progressKey(), id);

    snapshot = undefined;
    reading = undefined;
    updateChapterLabels();
    cloudDiscovery = undefined;
    refreshNotes();
    scope = undefined;
    coverage.disabled = true;
    coverage.textContent = '';
    charted = new Set();
    clouds.disabled = true;
    hideDetails();
    hideIndex();
    search.value = '';
    search.disabled = true;
    plans.hidden = true;
    list.replaceChildren();
    count.textContent = 'Atlas index';
    search.placeholder = 'Find a place, character, or army';
    searchStatus.hidden = true;
    loadError.hidden = true;
    const loading = mounted.load(volume.id, id);
    updateCaption();
    await loading;
  }

  function searchable(value: string) {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .replace(/[’']/g, '')
      .replace(/[-‐‑–.()]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\bm(?:t|tn)s\b/g, 'mountains')
      .replace(/\brd\b/g, 'road')
      .replace(/^l blued$/, 'lake blued')
      .replace(
        /^([nsew]) (caravan road|inside tower|stick in hole)$/,
        (_, direction: string, site: string) =>
          (({ n: 'north', s: 'south', w: 'west', e: 'east' })[direction] ?? direction) + ' ' + site,
      );
  }

  function openIndex() {
    if (!snapshot || search.disabled) return;
    searchResults.hidden = false;
    drawIndex(snapshot);
  }

  function hideIndex() {
    searchResults.hidden = true;
  }

  function addSearchRow(name: string, kind: string, symbolKind: string, activate: () => void) {
    const row = node('li', 'index-row');
    const button = node('button', 'index-entry');
    button.type = 'button';
    const symbol = node('span', 'key ' + symbolKind);
    symbol.setAttribute('aria-hidden', 'true');
    const text = node('span', 'entry-text');
    text.append(node('span', 'entry-name', name), node('span', 'entry-kind', kind));
    const arrow = node('span', 'entry-arrow', '›');
    arrow.setAttribute('aria-hidden', 'true');
    button.append(symbol, text, arrow);
    button.addEventListener('click', activate);
    row.append(button);
    list.append(row);
  }

  function sightingStatus(entry: AtlasEntry) {
    if (entry.kind === 'place' && entry.references.every((r) => r.mention)) return 'Mention only';
    if (entry.kind === 'place' && entry.references.every((r) => r.mention || r.certainty === 'reported'))
      return 'Report only';
    if (entry.kind !== 'character' && entry.kind !== 'army') return '';
    const latest = entry.references.find((r) => r.sighting === 'last');
    if (!latest)
      return entry.references.some((r) => r.sighting === 'reported') ? 'Report only' : 'Mention only';
    const scope =
      latest.scope === 'members'
        ? 'Members last seen'
        : latest.scope === 'remnants'
          ? 'Remnants last seen'
          : 'Last seen';
    return scope + ' · ' + (latest.place ?? 'Location unresolved');
  }

  const searchKeys = new WeakMap<AtlasEntry, string>();
  function drawnCourse(entry: AtlasEntry) {
    return Boolean(entry.route?.points?.length || entry.route?.regional);
  }
  function routeDescription(entry: AtlasEntry) {
    const ref = entry.references.find((r) => r.certainty === 'approximate') ?? entry.references[0];
    const status = drawnCourse(entry)
      ? 'On map'
      : entry.route?.certainty === 'reported'
        ? 'Report only'
        : 'Text only';
    return status + ' · ' + sourceLabel(ref.source) + ' · scene ' + ref.source.scene;
  }
  function drawIndex(current: Snapshot) {
    const query = searchable(search.value.trim()).replace(/^r (.+)$/, '$1 river');
    const regional = currentPanel();
    const titles = new Map(current.panels.map((p) => [p.id, p.name]));
    const entries = current.entries.filter((entry) => {
      if (!query) return true;
      if (query === 'mapped routes') return drawnCourse(entry);
      let key = searchKeys.get(entry);
      if (key === undefined) {
        key = searchable(
          [
            entry.name,
            ...entry.aliases,
            entry.control?.holder,
            entry.affiliation,
            entry.lastSeen?.place,
            kindLabels[entry.kind],
            titles.get(entry.plot?.panel ?? entry.route?.panel ?? entry.area ?? ''),
          ].join(' '),
        );
        searchKeys.set(entry, key);
      }
      return key.includes(query);
    });
    const areaLabels = new Set(current.names?.map((f) => f.id));
    const areas = current.panels.filter(
      (panel) => !areaLabels.has(panel.id) && searchable(panel.name).includes(query),
    );
    const names = (current.names ?? []).filter((f) =>
      searchable([f.name, ...(f.aliases ?? []), nameKind[f.kind], f.region].join(' ')).includes(query),
    );
    const print = reading?.index.filter((f) => searchable(f.name).includes(query)) ?? [];
    const heard = reading?.heard?.filter((h) => searchable(h.name).includes(query)) ?? [];
    const total = entries.length + areas.length + names.length + print.length + heard.length;
    const score = (entry: AtlasEntry) => {
      const name = searchable(entry.name);
      if (query && (name === query || entry.aliases.some((a) => searchable(a) === query))) return 3;
      if (query && name.startsWith(query)) return 2;
      if (
        regional &&
        (entry.plot?.panel === regional.id ||
          entry.route?.panel === regional.id ||
          entry.area === regional.id)
      )
        return 1.5;
      return Number(entry.references.some((r) => r.after === checkpointId));
    };
    entries.sort((left, right) => score(right) - score(left));
    list.replaceChildren();
    const featured = new Set<string>();
    const directArea = query && areas.find((a) => searchable(a.name) === query);
    if (directArea) addAreaRow(directArea);
    count.textContent = query ? total + (total === 1 ? ' match' : ' matches') : 'Atlas index';
    searchStatus.hidden = total > 0;
    searchStatus.textContent = scope?.warning
      ? 'No matches. ' + scope.warning
      : 'No matches at this checkpoint.';
    if (!query) {
      const heading = (text: string) => list.append(node('li', 'entry-group', text));
      const now = checkpointLabel(checkpointId);
      const routes = entries.filter(drawnCourse);
      if (routes.length) {
        addSearchRow(
          'Mapped routes',
          routes.length + (routes.length === 1 ? ' course' : ' courses') + ' available here',
          'route',
          () => {
            search.value = 'Mapped routes';
            search.focus({ preventScroll: true });
            search.select();
            openIndex();
          },
        );
      }
      if (entries.length && now && !regional) {
        const sites = entries.filter(
          (e) =>
            e.kind === 'place' &&
            e.references.some((r) => r.after === checkpointId && !r.mention && r.certainty !== 'reported'),
        );
        if (sites.length) {
          heading('Places in ' + now);
          for (const site of sites) {
            featured.add(site.id);
            const ref = site.references.find(
              (r) => r.after === checkpointId && !r.mention && r.certainty !== 'reported',
            )!;
            addSearchRow(
              site.name,
              'Scene ' + ref.source.scene + ' · ¶ ' + ref.source.paragraph,
              'place',
              () => {
                atlas.focusEntry(site);
                showDetails(site);
              },
            );
          }
        }
      }
      if (reading?.plates.length) {
        heading(
          reading.plates.some((p) => p.reference.includes(' · Reference map '))
            ? 'Book maps'
            : 'Opening maps',
        );
        for (const [i, plate] of reading.plates.entries()) {
          addSearchRow(plate.title, plate.reference, 'place', () => {
            hideDetails();
            hideIndex();
            const town = reading?.towns?.find((t) => t.map === i + 1);
            if (town) atlas.focusCityPlan(town.city);
            else if (plate.bounds) atlas.focusSheet(i, plate.bounds);
            else atlas.focusPanel(plate.places[0]);
            viewport.focus({ preventScroll: true });
          });
        }
      }
      if (reading?.mentions.length) {
        heading('Mentioned so far');
        for (const m of reading.mentions) {
          const area = areas.find((a) => a.id === m.place);
          if (area) addAreaRow(area);
        }
      }
      if (entries.length) heading('Story index');
    }
    for (const entry of entries) {
      if (featured.has(entry.id)) continue;
      const description = [
        kindLabels[entry.kind],
        entry.route ? routeDescription(entry) : sightingStatus(entry),
      ]
        .filter(Boolean)
        .join(' · ');
      addSearchRow(entry.name, description, entry.kind, () => {
        const namedArea =
          entry.kind === 'place' && !entry.plot && !entry.route?.panel && !entry.area
            ? current.panels.find((panel) => searchable(panel.name) === searchable(entry.name))
            : undefined;
        if (namedArea) atlas.focusPanel(namedArea.id);
        else atlas.focusEntry(entry);
        showDetails(entry);
      });
    }
    if (!query && heard.length) list.append(node('li', 'entry-group', 'Mentioned without a mapped position'));
    for (const h of heard) {
      const book = pack.volumes.find((v) => v.id === h.volume)!;
      const section = book.sections.find((s) => s.id === h.section)!;
      addSearchRow(h.name, 'Mentioned · Location unresolved', 'place', () => {
        if (!reading?.heard?.includes(h)) return;
        openCard('Mentioned', h.name);
        detail.append(
          node(
            'p',
            'reference-text',
            'The name is known. Its position is still uncertain at this reading point.',
          ),
          node(
            'p',
            'citation',
            book.title +
              ' · ' +
              section.name +
              ' · Scene ' +
              h.scene +
              ' · ¶ ' +
              h.paragraph +
              (h.end ? '–' + h.end : ''),
          ),
        );
      });
    }
    const exact = print.filter((f) => searchable(f.name) === query);
    for (const f of exact) addPrintedRow(f);
    names.sort(
      (a, b) =>
        Number(searchable(b.name) === query) - Number(searchable(a.name) === query) ||
        Number(!!b.maps.length) - Number(!!a.maps.length) ||
        a.name.localeCompare(b.name),
    );
    if (!query && names.length) list.append(node('li', 'entry-group', 'Terrain, waterways and districts'));
    for (const f of names) {
      const scale = names.some((other) => other !== f && other.name === f.name)
        ? f.city
          ? ' · City plan'
          : ' · Regional map'
        : '';
      const region = f.region ? ' · ' + f.region : '';
      const citation = nameCitation(f);
      addSearchRow(
        f.name,
        nameKind[f.kind] + region + scale + (citation ? ' · ' + citation : ''),
        'place',
        () => showName(f),
      );
    }
    if (query) {
      for (const area of areas) if (area !== directArea) addAreaRow(area);
    } else {
      const remaining = areas.filter((area) => !mentionAt(area.id));
      for (const anchored of [true, false]) {
        const group = remaining.filter((area) => Boolean(area.anchor) === anchored);
        if (!group.length) continue;
        list.append(node('li', 'entry-group', anchored ? 'World geography' : 'Local insets'));
        group.forEach(addAreaRow);
      }
    }
    if (!query && print.length) list.append(node('li', 'entry-group', 'On the printed maps'));
    for (const f of print) if (!exact.includes(f)) addPrintedRow(f);
    list.scrollTop = 0;
  }

  function addPrintedRow(f: PrintedName) {
    const plate = reading?.plates[f.map - 1];
    if (!plate) return;
    const target = f.place ? snapshot?.panels.find((p) => p.id === f.place) : undefined;
    const location = target ? 'Also called ' + target.name : 'Position unresolved';
    addSearchRow(f.name, plate.title + ' · ' + location, 'place', () => {
      if (target) atlas.focusPanel(target.id);
      openCard('Printed name', f.name);
      detail.append(
        node(
          'p',
          'reference-text',
          target
            ? 'The ' + plate.title + ' map gives this name for ' + target.name + '.'
            : 'Look for this name on the printed map of ' +
                plate.title +
                '. Its position on the 3D map is unresolved.',
        ),
        node('p', 'citation', plate.reference),
      );
    });
  }

  function addAreaRow(area: Panel) {
    const type = area.geography?.kind;
    const title = type ? type[0].toUpperCase() + type.slice(1) : area.anchor ? 'Map area' : 'Local inset';
    const note =
      (!area.geography && area.hasStory ? 'Chapter location' : mentionAt(area.id)) ??
      area.plan?.source ??
      (charted.has(area.id) && reading?.plates.some((p) => p.places.includes(area.id))
        ? pack.legacy
          ? 'On the opening map'
          : 'On a book map'
        : undefined);
    addSearchRow(area.name, note ? title + ' · ' + note : title, 'place', () => {
      hideDetails();
      hideIndex();
      atlas.focusPanel(area.id);
      viewport.focus({ preventScroll: true });
    });
  }

  function hideDetails() {
    detail.replaceChildren();
    detail.hidden = true;
    delete shell.dataset.detailOpen;
  }

  function openCard(kind: string, name: string) {
    hideIndex();
    const heading = node('div', 'detail-heading');
    const title = node('div', '');
    title.append(node('p', 'eyebrow', kind), node('h3', '', name));
    const close = node('button', 'icon-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close source card');
    close.addEventListener('click', () => {
      hideDetails();
      viewport.focus({ preventScroll: true });
    });
    heading.append(title, close);
    detail.replaceChildren(heading);
    shell.dataset.detailOpen = 'true';
    detail.hidden = false;
    detail.scrollTop = 0;
    detail.focus({ preventScroll: true });
  }

  function nameCitation(feature: MapName) {
    if (!feature.passage) return mapReferences(feature.maps).join(' · ');
    const ref = feature.passage;
    const book = pack.volumes.find((b) => b.id === ref.volume);
    const section = book?.sections.find((s) => s.id === ref.section);
    if (!book || !section) return 'Chapter evidence';
    return (
      book.title +
      ' · ' +
      section.name +
      ' · Scene ' +
      ref.scene +
      ' · ¶ ' +
      ref.paragraph +
      (ref.end ? '–' + ref.end : '')
    );
  }

  function mapReferences(indices: readonly number[]) {
    const late = (i: number) => reading?.plates[i - 1]?.reference.includes(' · Reference map ');
    return [false, true].flatMap((reference) => {
      const maps = indices
        .filter((i) => Boolean(late(i)) === reference)
        .map((i) => {
          const number = reading?.plates[i - 1]?.reference.match(/ map (\d+)$/);
          return number ? Number(number[1]) : i;
        });
      return maps.length
        ? [
            (reference ? 'Reference' : 'Opening') +
              (maps.length === 1 ? ' map ' : ' maps ') +
              maps.join(' & '),
          ]
        : [];
    });
  }

  function showName(f: MapName) {
    if (!snapshot?.names?.includes(f)) return;
    atlas.focusName(f);
    openCard([nameKind[f.kind], f.region].filter(Boolean).join(' · '), f.name);
    detail.append(
      node('p', 'reference-text', f.note),
      node(
        'p',
        'location-note',
        'Approximate placement · ' +
          (f.passage ? 'Described in the text' : f.city ? 'City plan' : 'Regional map'),
      ),
    );
    const source = f.passage
      ? nameCitation(f)
      : f.maps.map((m) => reading?.plates[m - 1]?.reference).join(' · ') ||
        reading?.towns?.find((t) => t.city === f.city)?.source;
    const ref = node('div', 'reference');
    ref.append(node('p', 'citation', source || 'Physical atlas · Published map series'));
    detail.append(ref);
  }

  function showDetails(entry: AtlasEntry) {
    openCard(kindLabels[entry.kind], entry.name);
    if (scope?.warning) detail.append(node('p', 'location-note coverage-warning', scope.warning));
    if (entry.aliases.length)
      detail.append(node('p', 'affiliation', 'Also in the text as ' + entry.aliases.join(', ')));
    if (entry.control)
      detail.append(node('p', 'affiliation', 'Control at this scene · ' + entry.control.holder));
    if (entry.affiliation) detail.append(node('p', 'affiliation', entry.affiliation));
    if (entry.condition === 'fallen')
      detail.append(node('p', 'location-note', 'Fallen at the last sighting'));
    const status = sightingStatus(entry);
    if (status && entry.lastSeen) {
      detail.append(node('p', 'last-seen', status + ' · ' + entry.lastSeen.when));
      if (!entry.plot) detail.append(node('p', 'location-note', 'Exact position unresolved'));
    } else if (status && entry.kind === 'place') {
      detail.append(node('p', 'location-note', status + ' · No visit established'));
    } else if (status) {
      detail.append(
        node(
          'p',
          'location-note',
          status + (entry.references.some((r) => r.sighting === 'last') ? '' : ' · No confirmed sighting'),
        ),
      );
    } else if (!entry.plot && !entry.route?.points && !entry.route?.regional) {
      detail.append(
        node(
          'p',
          'location-note',
          entry.route?.certainty === 'reported'
            ? 'Reported route · No confirmed journey here'
            : entry.kind === 'route'
              ? 'Connection described in the text'
              : 'Local position unresolved',
        ),
      );
    }
    if (entry.plot?.radius) detail.append(node('p', 'location-note', 'Approximate area'));
    if (entry.route?.points) detail.append(node('p', 'location-note', 'Approximate course'));
    if (entry.plot?.evidence) detail.append(node('p', 'location-note plan-evidence', entry.plot.evidence));
    if (entry.route?.regional) {
      const trace = entry.route.regional;
      detail.append(
        node('p', 'location-note', 'Approximate course'),
        node('p', 'reference-text', trace.note),
      );
      const group = node('div', 'route-steps');
      const reset = node('button', 'route-all', 'Show full route');
      reset.type = 'button';
      const steps = trace.stops.map(({ name }, i) => {
        const step = node('button', 'route-stop', name);
        step.type = 'button';
        step.setAttribute('aria-pressed', 'false');
        step.addEventListener('click', () => {
          atlas.focusJourney(entry, i);
          steps.forEach((s, n) => s.setAttribute('aria-pressed', String(i === n)));
        });
        return step;
      });
      reset.addEventListener('click', () => {
        atlas.focusJourney(entry);
        steps.forEach((s) => s.setAttribute('aria-pressed', 'false'));
      });
      group.append(...steps, reset);
      detail.append(group);
    }
    const comparison = entry.comparison;
    const companion = comparison && snapshot?.entries.find((e) => e.id === comparison.with);
    if (comparison && companion?.comparison) {
      const days = (first: number, last: number) =>
        comparison.month + ' ' + first + (first === last ? '' : '–' + last);
      const first = Math.max(comparison.interval[0], companion.comparison.interval[0]);
      const last = Math.min(comparison.interval[1], companion.comparison.interval[1]);
      const group = node('section', 'reference');
      const show = node('button', 'source-link', 'Show ' + companion.name);
      show.type = 'button';
      show.addEventListener('click', () => {
        atlas.focusEntry(companion);
        showDetails(companion);
      });
      group.append(
        node('h4', 'evidence-label', 'Journey comparison'),
        node('p', 'reference-text', 'Overlap · ' + days(first, last)),
        node('p', 'citation', entry.name + ' · ' + days(...comparison.interval)),
        node('p', 'citation', companion.name + ' · ' + days(...companion.comparison.interval)),
        show,
      );
      detail.append(group);
    }
    const area = entry.area && snapshot?.panels.find((p) => p.id === entry.area);
    if (area && !entry.plot && !entry.route?.regional && !entry.route?.points) {
      const link = node('button', 'source-link location-note', 'Explore ' + area.name + ' · Area only');
      link.type = 'button';
      link.addEventListener('click', () => atlas.focusPanel(area.id));
      detail.append(link);
    }
    const previousAreas = new Set([entry.area, entry.plot?.panel]);
    for (const reference of entry.references) {
      const card = node('div', 'reference');
      if (reference.sighting) {
        const label = { last: 'Last confirmed sighting', earlier: 'Earlier sighting', reported: 'Reported' }[
          reference.sighting
        ];
        const location = reference.sighting !== 'last' && reference.place ? ' · ' + reference.place : '';
        card.append(node('p', 'evidence-label', label + location));
      } else if (reference.mention && reference.certainty !== 'reported') {
        card.append(node('p', 'evidence-label', 'Mention'));
      } else if (reference.certainty !== 'stated') {
        card.append(
          node('p', 'evidence-label', reference.certainty === 'reported' ? 'Reported' : 'Approximate'),
        );
      }
      card.append(
        node('p', 'reference-text', reference.text),
        node(
          'p',
          'citation',
          volume.title +
            ' · ' +
            sourceLabel(reference.source) +
            (reference.source.table
              ? ' · ' + reference.source.table + ' after ¶ ' + reference.source.paragraph
              : ' · scene ' +
                reference.source.scene +
                ' · ¶ ' +
                reference.source.paragraph +
                (reference.source.end ? '–' + reference.source.end : '')) +
            (reference.source.volume && pack.legacy ? ' · Omnibus' : '') +
            ' · Read through ' +
            checkpointLabel(reference.after),
        ),
      );
      if (reference.storyTime && !reference.when) card.append(node('p', 'citation', reference.storyTime));
      if (reference.when && reference.when !== entry.lastSeen?.when)
        card.append(node('p', 'citation', reference.when));
      if (reference.sighting === 'earlier' && reference.area && !previousAreas.has(reference.area)) {
        const earlier = snapshot?.panels.find((p) => p.id === reference.area);
        if (earlier) {
          const jump = node('button', 'source-link prior-area', 'View earlier area · ' + earlier.name);
          jump.type = 'button';
          jump.addEventListener('click', () => atlas.focusPanel(earlier.id));
          card.append(jump);
          previousAreas.add(earlier.id);
        }
      }
      detail.append(card);
    }
  }

  detail.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      hideDetails();
      viewport.focus({ preventScroll: true });
    }
  });

  release = () => {
    observer.disconnect();
    mounted.dispose();
    shell.replaceWith(template.cloneNode(true));
  };
  selectVolume(read('volume'));
}

startLibrary(openSeries, () => {
  if (release) release();
  else element('atlas').replaceWith(template.cloneNode(true));
  release = undefined;
});
