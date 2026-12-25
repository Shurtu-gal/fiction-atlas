import * as THREE from 'three';
import { buildVegetation, scatterVegetation } from '../renderer/vegetation.ts';
import type { Point } from '../series/atlas-types.ts';
import { paperNoise } from './chart-art.ts';
import type { CoverField } from './cover.ts';
import { woodlandFloor } from './woodland-floor.ts';

const width = 120, depth = 90;
const { smoothstep } = THREE.MathUtils;
type TerrainSample = (x: number, z: number) => number;

function standAt(east: number, south: number) {
  const bend = paperNoise(east * .071 + 16, south * .071) * 5;
  return paperNoise((east + bend) * .087, (south - bend) * .124)
    + .34 * paperNoise(east * .23, south * .19);
}

export function buildChartWoods(origin: Point, scale: number, cover: CoverField,
  height: TerrainSample, dry: TerrainSample): THREE.Group {
  const woods = new THREE.Group();
  woods.name = 'Chart woodland';
  if (!Number.isFinite(scale) || scale <= 0) return woods;
  const [left, top] = origin;
  const clearance = (x: number, z: number) => Math.min(x,width-x,z,depth-z,dry(x,z));
  // Sample and size the forest in chart coordinates so overlapping terrain patches
  // share the same stand edges, clearings and trees at every regional scale.
  const trees = scatterVegetation({left, top, right: left + width * scale, bottom: top + depth * scale}, 1709, {
    spacing: 2,
    density(east,south) {
      const {kind,weight} = cover(east,south);
      if (kind !== 'forest') return 0;
      const stand = .235 + .66*smoothstep(standAt(east,south),-.32,.34);
      const glade = smoothstep(paperNoise(east*.136+18,south*.159),-.40,-.08);
      return smoothstep(weight,.16,.84) * stand * glade;
    },
    elevation: (east,south) => height((east-left)/scale,(south-top)/scale),
    excludes(east,south,radius) {
      const x = (east-left)/scale, z = (south-top)/scale;
      return clearance(x,z) <= radius * 1.51 / scale;
    },
    height(east,south,sample) {
      const age = smoothstep(paperNoise(east*.066-12,south*.082+29),-.29,.34);
      const edge = smoothstep(cover(east,south).weight,.24,.85);
      const height = .91 + sample ** .83 * 2.98 + age * (1.37 - .24*sample);
      return height * (.63 + .37*edge);
    },
    form(east,south,sample) {
      const climate = .14 + .48 * (1-smoothstep(south,75,275));
      const needles = Math.min(.82,climate+.36*smoothstep(paperNoise(east*.052+31,south*.062),-.31,.24));
      return sample < needles ? 1 : sample < .81 ? 0 : 2;
    },
  }).map(tree => ({ ...tree, x: (tree.x-left)/scale, z: (tree.z-top)/scale, height: tree.height/scale }));

  if (trees.length) {
    const { object } = buildVegetation(trees,[],height,false,{spread:.80});
    woods.add(object.children[0],woodlandFloor(trees,height,clearance,tree => Math.max(.019,tree.height*.019)));
  }
  return woods;
}
