import { chartRecipe } from '../series/chart-recipe.ts';
import { preferences } from './preferences.ts';
import { malazan as bundledSeries } from '../series/malazan/series.ts';
import catalog from '../series/library.json' with { type: 'json' };
import { profile } from '../series/malazan/scene/profile.ts';
import { defineSeries, type SeriesPack } from '../engine/series/pack.ts';
import { chartScene } from '../engine/terrain/chart.ts';
import type { SceneProfile } from '../engine/series/scene.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

// Only the original pack is bundled. The other charts load by ID on selection.
const library = [{ id: bundledSeries.id, title: bundledSeries.title }, ...catalog];
const { read, save } = preferences();
const storageKey = 'fiction-atlas:library';
type Launch = (pack: SeriesPack, scene: SceneProfile) => void;
let request: AbortController | undefined;
let reset: () => void;

export function chooseWorld(id: string, launch: Launch) {
  const picker = document.querySelector<HTMLSelectElement>('#library')!;
  picker.replaceChildren(...library.map((w) => new Option(w.title, w.id)));
  picker.value = id;
  picker.onchange = () => void switchTo(picker.value, launch);
}

export function startLibrary(launch: Launch, clear: () => void) {
  reset = clear;
  const requested = new URL(location.href).searchParams.get('world') ?? read(storageKey);
  void switchTo(library.find((item) => item.id === requested)?.id ?? bundledSeries.id, launch);
}

async function switchTo(id: string, launch: Launch) {
  request?.abort();
  request = new AbortController();
  const { signal } = request;
  reset();
  chooseWorld(id, launch);
  const current = document.querySelector<HTMLElement>('#atlas')!;
  const choice = library.find((item) => item.id === id)!;
  current.querySelector('#title')!.textContent = id === bundledSeries.id ? bundledSeries.title : 'Loading…';
  current.querySelector('#series')!.textContent = 'Fiction Atlas';
  const error = current.querySelector<HTMLElement>('#load-error')!;
  error.hidden = true;
  current.dataset.switching = id;
  current.setAttribute('aria-busy', 'true');
  // Only store a choice once the chart belongs to this world.
  const persist = () => {
    save(storageKey, id);
    const url = new URL(location.href);
    if (url.searchParams.has('world')) {
      url.searchParams.set('world', id);
      history.replaceState(null, '', url);
    }
  };
  try {
    if (id === bundledSeries.id) launch(bundledSeries, profile);
    else {
      const response = await fetch(import.meta.env.BASE_URL + 'worlds/' + id + '.json', { signal });
      if (!response.ok) throw new Error('World data unavailable');
      const chart: ChartData = await response.json();
      if (signal.aborted) return;
      if (chart.source.id !== choice.id || chart.source.landscapeUrl !== 'landscapes/' + id + '.json')
        throw new Error('Different world');
      const pack = defineSeries(chart.source);
      launch(pack, chartScene(pack, chartRecipe(chart)));
    }
    persist();
  } catch (e) {
    if (signal.aborted) return;
    console.error(e);
    current.querySelector('#title')!.textContent = 'Atlas library';
    current.dataset.unavailable = 'true';
    error.hidden = false;
    error.querySelector('span')!.textContent = 'Couldn’t load ' + choice.title + '.';
    error.querySelector('button')!.onclick = () => void switchTo(id, launch);
  } finally {
    if (!signal.aborted) {
      current.removeAttribute('aria-busy');
      delete current.dataset.switching;
    }
  }
}
