import { openSeries } from '../../../reader/main.ts';
import { chartScene } from '../../../engine/terrain/chart.ts';
import { estuary } from './series.ts';
import { buildFord } from './bridge.ts';

export function open() {
  const common = {
    release: 'permanent',
    source: 'Illustrated test map',
    precision: 'schematic',
    importance: 'major',
  } as const;
  const scene = chartScene(estuary, {
    land: '#adbf90',
    sea: '#357785',
    highlights: ['chalk-ford', 'reed-lake'],
    framing: { 'chalk-ford': { scale: 0.18, streets: true } },
    water: [
      {
        ...common,
        id: 'reed-lake',
        kind: 'lake',
        geometry: {
          type: 'polygon',
          rings: [
            [
              [-24, 2],
              [-14, -2],
              [-5, 1],
              [1, 8],
              [-15, 13],
              [-24, 9],
            ],
          ],
        },
      },
      {
        ...common,
        id: 'ford-stream',
        kind: 'river',
        geometry: {
          type: 'line',
          points: [
            [-7, 6],
            [0, 9],
            [0, 14],
            [6, 29],
          ],
          width: 1.08,
        },
      },
    ],
    builders: { 'chalk-ford': (_, redraw) => buildFord(redraw) },
  });
  openSeries(estuary, scene);
}
