import * as THREE from 'three';
import { buildVegetation, scatterVegetation, type PlantInstance } from '../renderer/vegetation.ts';
import type { Point } from '../series/atlas-types.ts';
import { paperNoise } from './chart-art.ts';
import type { CoverField } from './cover.ts';

const width = 120, depth = 90;
const { smoothstep } = THREE.MathUtils;
type TerrainSample = (x: number, z: number) => number;

function standAt(east: number, south: number) {
  const bend = paperNoise(east * .071 + 16, south * .071) * 5;
  return paperNoise((east + bend) * .087, (south - bend) * .124)
    + .34 * paperNoise(east * .23, south * .19);
}

function woodlandFloor(trees: readonly PlantInstance[], height: TerrainSample, dry: TerrainSample) {
  const positions: number[] = [], colors: number[] = [];
  const fern = new THREE.Color('#58663e'), moss = new THREE.Color('#39482d');
  const pigment = new THREE.Color();
  const sides = 9;
  for (const tree of trees) {
    const { x, z, bearing, shade } = tree;
    const radius = tree.height * (tree.form === 1 ? .46 : .61);
    const opacity = .34 - shade * .09;
    pigment.copy(moss).lerp(fern, shade);
    const vertex = (a: number, b: number, alpha: number) => {
      positions.push(a, height(a,b) + Math.max(.025, tree.height * .018), b);
      colors.push(pigment.r, pigment.g, pigment.b, alpha);
    };
    const rim = Array.from({length: sides}, (_, i) => {
      const angle = bearing + i * 2 * Math.PI / sides;
      const reach = radius * (.88 + .12 * Math.cos(i * 2.8));
      const a = x + Math.cos(angle) * reach, b = z + Math.sin(angle) * reach * .83;
      return { a, b, onLand: a > 0 && b > 0 && a < width && b < depth && dry(a,b) > .06 };
    });
    for (const [i, edge] of rim.entries()) {
      const next = rim[(i + 1) % sides];
      if (!edge.onLand || !next.onLand) continue;
      vertex(x,z,opacity);
      vertex(next.a,next.b,0);
      vertex(edge.a,edge.b,0);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const floor = new THREE.Mesh(geometry, material);
  floor.name = 'Woodland floor';
  return floor;
}

export function buildChartWoods(origin: Point, scale: number, cover: CoverField,
  height: TerrainSample, dry: TerrainSample): THREE.Group {
  const woods = new THREE.Group();
  woods.name = 'Chart woodland';
  const [left, top] = origin;
  // Sample and size the forest in chart coordinates so overlapping terrain patches
  // share the same stand edges, clearings and trees at every regional scale.
  const trees = scatterVegetation({left, top, right: left + width * scale, bottom: top + depth * scale}, 1709, {
    spacing: 2,
    density(east,south) {
      const {kind,weight} = cover(east,south);
      return kind === 'forest' ? smoothstep(weight,.24,.97) * smoothstep(standAt(east,south),-.28,.25) * .92 : 0;
    },
    elevation: (east,south) => height((east-left)/scale,(south-top)/scale),
    excludes(east,south,radius) {
      const x = (east-left)/scale, z = (south-top)/scale;
      const clearance = radius * 1.48 / scale;
      return Math.min(x,width-x,z,depth-z,dry(x,z)) <= clearance;
    },
    height(east,south,sample) {
      const grown = smoothstep(standAt(east,south),-.17,.38);
      return 1.18 + grown * 1.55 + sample ** 1.15 * 2.4;
    },
    form(east,south,sample) {
      const needles = .17 + .36 * smoothstep(paperNoise(east * .04 + 31, south * .04),-.27,.24);
      return sample < needles ? 1 : sample < .82 ? 0 : 2;
    },
  }).map(tree => ({ ...tree, x: (tree.x-left)/scale, z: (tree.z-top)/scale, height: tree.height/scale }));

  if (trees.length) {
    const { object } = buildVegetation(trees, [], height, false);
    // The regional model is seen from above. Widen the leaf clusters
    // without thickening the trunk or lifting roots off the ground.
    for(const mesh of object.children[0].children)if(mesh instanceof THREE.InstancedMesh){
      const p=mesh.geometry.getAttribute('position');
      for(let i=0;i<p.count;i++){
        const y=p.getY(i);
        const spread=1+.57*smoothstep(y,.14,.48);
        p.setXYZ(i,p.getX(i)*spread,y>0?y*(.66+.34*smoothstep(y,.3,.93)):y,p.getZ(i)*spread);
      }
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingSphere();
      mesh.computeBoundingSphere();
    }
    woods.add(object.children[0], woodlandFloor(trees, height, dry));
  }
  return woods;
}
