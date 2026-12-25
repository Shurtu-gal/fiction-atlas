import type { Point } from '../../engine/series/atlas-types.ts';

// The broad line of each group is shared by the shaded and raised relief.
// The print establishes relative positions, never a surveyed height.
export const hillSpines = {
  kundesh: [
    [541, 108],
    [545.7, 106.9],
    [549.1, 105.6],
    [553, 104.6],
  ],
  lador: [
    [544, 118.1],
    [547, 116.9],
    [550.5, 116.5],
  ],
  saniphir: [
    [468.8, 142.2],
    [472.1, 140.2],
    [475.4, 140.7],
    [477, 141.6],
  ],
  benich: [
    [482.8, 137.6],
    [484.2, 137.1],
    [485.8, 137.4],
  ],
  bylansh: [
    [480.8, 143.6],
    [484.9, 141.2],
    [488.4, 139.5],
    [492.4, 138.4],
  ],
  kahr: [
    [468.9, 149.4],
    [470.6, 149.8],
    [472, 151.5],
    [473.4, 152.7],
  ],
  sephal: [
    [742, 203],
    [746.5, 203.7],
    [749.5, 205.3],
    [754.3, 205.8],
    [758.5, 207.7],
  ],
  // Leave a gorge for the Reath above the basin west of Bastion.
  godsWalkWest: [
    [710, 251.25],
    [711.9, 250.8],
    [713.1, 250.5],
  ],
  godsWalk: [
    [716, 250.8],
    [721, 251.4],
    [725.1, 250.2],
    [729.2, 250],
  ],
  twins: [
    [680.2, 262.1],
    [681, 262.9],
    [683.1, 262.2],
  ],
  vision: [
    [729, 236.7],
    [733.1, 238.6],
    [736, 238.35],
  ],
  hole: [
    [697.4, 175.3],
    [699, 174.9],
    [700.4, 175.6],
  ],
} as const satisfies Record<string, readonly Point[]>;
