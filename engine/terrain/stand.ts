import { MathUtils } from 'three';
import { paperNoise } from './engraving.ts';

const { smoothstep } = MathUtils;

// Discontinuous, modest stands in the open floodplain. The same belt
// is sampled from the valley wash on paper and from the bank on foot.
export function riversideGrove(x: number, z: number, bank: number) {
  if (bank <= 0 || bank > 7) return 0;
  const grove = paperNoise(x * 0.115 + 19, z * 0.089 + 7) + 0.48 * paperNoise(x * 0.32, z * 0.21);
  return 0.91 * smoothstep(grove, -0.07, 0.29) * smoothstep(bank, 0.3, 1.6) * (1 - smoothstep(bank, 3.1, 7));
}

// One set of glades for the chart, soil and individual trees.
function standAt(east: number, south: number) {
  const bend = paperNoise(east * 0.071 + 16, south * 0.071) * 5;
  return (
    paperNoise((east + bend) * 0.087, (south - bend) * 0.124) + 0.34 * paperNoise(east * 0.23, south * 0.19)
  );
}

export function chartStand(east: number, south: number, forestWeight: number) {
  const stand = 0.235 + 0.66 * smoothstep(standAt(east, south), -0.32, 0.34);
  const glade = smoothstep(paperNoise(east * 0.136 + 18, south * 0.159), -0.4, -0.08);
  return smoothstep(forestWeight, 0.16, 0.84) * stand * glade;
}
