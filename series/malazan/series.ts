import { defineSeries } from '../../engine/series/pack.ts';
import manifest from './manifest.json' with { type: 'json' };
import { library } from './library.ts';
import { geography } from './geography.ts';

export const malazan = defineSeries({ ...manifest, volumes: library, geography });
