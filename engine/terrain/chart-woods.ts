import * as THREE from 'three';
import { buildVegetation, reedForm, scatterVegetation, strawForm, understory } from '../renderer/vegetation.ts';
import type { Point } from '../series/atlas-types.ts';
import { paperNoise } from './engraving.ts';
import { chartStand } from './stand.ts';
import type { CoverField } from './cover.ts';
import { woodlandFloor } from './woodland-floor.ts';

const width = 120, depth = 90;
const { smoothstep } = THREE.MathUtils;
type TerrainSample = (x: number, z: number) => number;

export function buildChartWoods(origin: Point, scale: number, cover: CoverField,
  height: TerrainSample, dry: TerrainSample, growth?: TerrainSample): THREE.Group {
  const woods = new THREE.Group();
  woods.name = 'Chart woodland';
  if (!Number.isFinite(scale) || scale <= 0) return woods;
  const [left, top] = origin;
  const clearance = (x: number, z: number) => Math.min(x,width-x,z,depth-z,dry(x,z));
  // Sample and size the forest in chart coordinates so overlapping terrain patches
  // share the same stand edges, clearings and trees at every regional scale.
  const bounds={left, top, right: left + width * scale, bottom: top + depth * scale};
  const trees = scatterVegetation(bounds, 1709, {
    spacing: 2,
    density(east,south) {
      const {kind,weight} = cover(east,south);
      if (kind !== 'forest') return 0;
      return chartStand(east,south,weight);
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

  const grass = understory(trees,height,(x,z,r)=>clearance(x,z)<=r || (growth?.(x,z)??1)<.018,12);
  // A separate lattice for sunlit gaps. A patch of meadow can continue
  // past its nearest grove, or across a tile with no canopy at all.
  if(growth){
    const meadow=scatterVegetation(bounds,2413,{
      spacing:.63,
      density(east,south){
        const light=growth((east-left)/scale,(south-top)/scale);
        if(light<.11)return 0;
        const patch=paperNoise(east*.57+11,south*.47);
        return light*(.05+.69*smoothstep(patch,-.08,.39));
      },
      excludes(east,south,radius){
        const x=(east-left)/scale, z=(south-top)/scale;
        return clearance(x,z)<=radius*1.52/scale || height(x,z)<=.04;
      },
      elevation:(east,south)=>height((east-left)/scale,(south-top)/scale),
      height:(_east,_south,sample)=>.09+.22*sample*sample,
      form(east,south){
        const {kind}=cover(east,south);
        if(kind==='marsh')return reedForm;
        return kind==='steppe'||kind==='desert' ? strawForm : 0;
      },
    });
    for(const plant of meadow)grass.push({...plant,x:(plant.x-left)/scale,z:(plant.z-top)/scale,height:plant.height/scale});
  }
  if(trees.length || grass.length){
    const forest=buildVegetation(trees,grass,height,false,{spread:.80});
    const [aerial,,tufts]=forest.object.children;
    if(trees.length)woods.add(aerial,woodlandFloor(trees,height,clearance,tree=>Math.max(.004,tree.height*.005)));
    if(grass.length){
      tufts.visible=true;
      woods.add(tufts);
    }
  }
  return woods;
}
