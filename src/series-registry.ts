import catalog from '../series/library.json' with { type: 'json' };
import { malazan } from '../series/malazan/series.ts';

// Only the original pack is bundled. The chooser fetches the remaining charts
// by id, so changing the selected world never changes the legacy validators.
export const bundledSeries = malazan;
export const library = [{ id: bundledSeries.id, title: bundledSeries.title }, ...catalog];
