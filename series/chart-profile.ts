import type { Geography } from '../engine/series/atlas-types.ts';
import type { Elevation } from '../engine/series/scene.ts';
import type { ChartRecipe } from '../engine/terrain/chart.ts';

export type Geology = (
  ridges: Elevation,
  places: readonly Geography[],
) => { relief: Elevation } & Pick<ChartRecipe, 'bedrock' | 'confinement' | 'winterStand'>;

// Standing models can appear on the public chart. Architecture applies only
// after the checkpoint has released the corresponding site plan.
export interface ChartProfile extends Pick<ChartRecipe, 'architecture' | 'standing'> {
  terrain: Geology;
}
