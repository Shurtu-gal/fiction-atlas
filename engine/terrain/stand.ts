import {MathUtils} from 'three';
import {paperNoise} from './engraving.ts';

const {smoothstep}=MathUtils;

// Discontinuous, modest stands in the open floodplain. The same belt
// is sampled from the valley wash on paper and from the bank on foot.
export function riversideGrove(x:number,z:number,bank:number){
  if(bank<=0 || bank>7)return 0;
  const grove=paperNoise(x*.115+19,z*.089+7)+.48*paperNoise(x*.32,z*.21);
  return .91*smoothstep(grove,-.07,.29)*smoothstep(bank,.3,1.6)*(1-smoothstep(bank,3.1,7));
}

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
