import {MathUtils} from 'three';
import {paperNoise} from './engraving.ts';

const {smoothstep}=MathUtils;

// One set of glades for the chart, soil and individual trees.
function standAt(east: number, south: number) {
  const bend = paperNoise(east * .071 + 16, south * .071) * 5;
  return paperNoise((east + bend) * .087, (south - bend) * .124)
    + .34 * paperNoise(east * .23, south * .19);
}

export function chartStand(east: number, south: number, forestWeight: number) {
  const stand = .235 + .66*smoothstep(standAt(east,south),-.32,.34);
  const glade = smoothstep(paperNoise(east*.136+18,south*.159),-.40,-.08);
  return smoothstep(forestWeight,.16,.84) * stand * glade;
}
