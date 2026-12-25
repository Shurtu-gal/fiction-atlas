import type { SeriesSource } from './manifest.ts';
import type { Crest } from '../terrain/chart-relief.ts';
import type { LandCover } from '../terrain/cover.ts';
import type { PlateLine } from '../terrain/plate-lines.ts';
import type { SurveyBounds, SurveyEdge } from '../terrain/survey.ts';
import type { WaterFeature } from '../terrain/water.ts';

// Wire format of worlds/<id>.json. Source traces, approval metadata and
// unreleased reading records have no place in this public geography.
export interface ChartData {
  source: SeriesSource;
  northernEdge?: SurveyEdge;
  southernEdges?: SurveyEdge[];
  strokes?: PlateLine[];
  survey?: SurveyBounds[];
  overview?: string[];
  palette: { land: string; sea: string; mountain: string; roof: string };
  water: WaterFeature[];
  cover?: LandCover[];
  ridges: Crest[];
}
