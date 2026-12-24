import * as THREE from 'three';
import { buildVegetation, scatterVegetation, type PlantInstance } from '../renderer/vegetation.ts';
import type { Point } from '../series/atlas-types.ts';
import { paperNoise } from './chart-art.ts';
import type { CoverField } from './cover.ts';

type TerrainSample = (x: number, z: number) => number;

const width = 120;
const depth = 90;
const { smoothstep, lerp } = THREE.MathUtils;

function tileClearance(x: number, z: number) {
  return Math.min(x, z, width - x, depth - z);
}

function tier(x: number, z: number) {
  const east = (x - width / 2) / 146;
  const south = (z - depth / 2) / 112;
  // The land-cover boundary can cut through this softer, independently tapered edge.
  const taper = Math.hypot(east, south)
    + .17 * paperNoise(x * .027 + 17, z * .032)
    + .11 * paperNoise(x * .062, z * .058 + 41);
  return smoothstep(taper, .55, 1.04);
}

function foliageHeight(x: number, z: number, sample: number) {
  const growth = smoothstep(paperNoise(x * .07, z * .077) + .5, .23, .77);
  const far = tier(x, z);
  const foothills = .72 + .28 * smoothstep(paperNoise(x * .047 + 68, z * .055), -.31, .25);
  return (5.6 + growth * 2.3 + sample ** 1.24 * 4.7) * lerp(1, foothills * .49, far);
}

function woodlandShade(trees: readonly PlantInstance[], height: TerrainSample, dry: TerrainSample) {
  const positions: number[] = [], pigment: number[] = [];
  const forestFloor = new THREE.Color('#34483b');
  const groundMoss = new THREE.Color('#6a7751');
  const shade = new THREE.Color();
  const sides = 8;
  for (const tree of trees) {
    const { x, y, z, bearing } = tree;
    const far = tier(x, z), lift = .093;
    const radius = tree.height * lerp(.43, .67, far);
    const opacity = lerp(.29, .17, far) * lerp(1, .76, tree.shade);
    shade.copy(forestFloor).lerp(groundMoss, .22 + tree.shade * .39);
    const rim = Array.from({length: sides}, (_, i) => {
      const angle = bearing + i * 2 * Math.PI / sides;
      const reach = radius * (.91 + .09 * Math.cos(i * 1.707 + bearing));
      const a = x + Math.cos(angle) * reach;
      const b = z + Math.sin(angle) * reach * .88;
      return { x:a, z:b, dry:dry(a,b) > .06 };
    });
    for (const [i, edge] of rim.entries()) {
      const next = rim[(i+1) % sides];
      if (!edge.dry || !next.dry) continue;
      positions.push(x,y+lift,z,next.x,height(next.x,next.z)+lift,next.z,edge.x,height(edge.x,edge.z)+lift,edge.z);
      pigment.push(shade.r,shade.g,shade.b,opacity,shade.r,shade.g,shade.b,0,shade.r,shade.g,shade.b,0);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(pigment,4));
  const material = new THREE.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false,
    polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
  });
  const floor = new THREE.Mesh(geometry,material);
  floor.name = 'Outer woodland shade';
  return floor;
}

export function buildOuterCanopy(cover: CoverField, origin: Point, scale: number,
  height: TerrainSample, dry: TerrainSample): THREE.Group {
  const canopy = new THREE.Group();
  canopy.name = 'Outer woodland';
  if (!Number.isFinite(scale) || scale <= 0) return canopy;
  const [left,top] = origin;
  const trees = scatterVegetation({left:-114,top:-91,right:234,bottom:181},1461,{
    spacing:3.99,
    density(x,z) {
      const edge = tileClearance(x,z);
      if (edge > 6) return 0;
      const {kind,weight} = cover(left+x*scale,top+z*scale);
      if (kind !== 'forest') return 0;
      const copse = .54 + paperNoise(x*.084+37,z*.089)*.93 + .27*paperNoise(x*.21,z*.23);
      const stand = .57 + .42*smoothstep(copse,.29,.72);
      const fringe = 1 - tier(x,z);
      // Broader outlying stands leave room for wash between their crown clusters.
      const cluster = .72 + .28*smoothstep(paperNoise(x*.094+15,z*.098),-.34,.28);
      const land = smoothstep(weight,.19,.89);
      return stand*land*fringe**1.6*lerp(1,cluster,smoothstep(-edge,9,38));
    },
    elevation:height,
    excludes(x,z,radius) {
      // Keep the approach's own trees. Its matching grid leaves only a root-clearance
      // strip unoccupied, which these exterior stands can fill without doubling trees.
      const edge = tileClearance(x,z);
      return edge >= radius*1.16 || dry(x,z) <= radius*1.32;
    },
    height:foliageHeight,
    form(_x,_z,sample) { return sample < .93 ? 1 : sample < .985 ? 2 : 0; },
  });
  if (!trees.length) return canopy;

  const {object} = buildVegetation(trees,[],height,false);
  const crowns = object.children[0];
  const transform = new THREE.Matrix4(), scaleAt = new THREE.Vector3();
  const position = new THREE.Vector3(), rotation = new THREE.Quaternion();
  const ink = new THREE.Color(), distant = new THREE.Color().setRGB(.89,1.04,.89);
  for (const batch of crowns.children) if (batch instanceof THREE.InstancedMesh) {
    const vertices = batch.geometry.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      const y = vertices.getY(i);
      const spread = 1 + .43*smoothstep(y,.19,.51);
      vertices.setXYZ(i,vertices.getX(i)*spread,y,vertices.getZ(i)*spread);
    }
    for (let i = 0; i < batch.count; i++) {
      batch.getMatrixAt(i,transform);
      transform.decompose(position,rotation,scaleAt);
      const far = tier(position.x,position.z);
      const spread = 1 + far * .45;
      scaleAt.x *= spread;
      scaleAt.z *= spread;
      batch.setMatrixAt(i,transform.compose(position,rotation,scaleAt));
      batch.getColorAt(i,ink);
      batch.setColorAt(i,ink.lerp(distant,far*.72));
    }
    batch.geometry.computeVertexNormals();
    batch.geometry.computeBoundingSphere();
    batch.computeBoundingSphere();
  }
  canopy.add(crowns,woodlandShade(trees,height,dry));
  return canopy;
}
