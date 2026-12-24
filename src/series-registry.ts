import { malazan } from '../series/malazan/series.ts';

export const registeredSeries = [malazan] as const;
export const activeSeries = registeredSeries[0];
