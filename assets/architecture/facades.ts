import * as THREE from 'three';
import {
  acquireSurface,
  surfaceRepeat,
  type DetailTier,
  type SurfaceCache,
} from '../../engine/materials/catalog.ts';

export type Surface = 'Limestone' | 'Tile' | 'Paving' | 'Carpentry' | 'Gardens' | 'Plaster';
export type Vertex = readonly [number, number, number];

const surfaceIds: Partial<Record<Surface, string>> = {
  Carpentry: 'shared:material/timber',
  Plaster: 'shared:material/plaster',
  Limestone: 'shared:material/limestone',
  Tile: 'shared:material/clay-tile',
  Paving: 'shared:material/cobbles',
};

export interface FacadeOptions {
  tint?: THREE.ColorRepresentation;
  surfaceId?: string;
  tier?: DetailTier;
  cache?: SurfaceCache;
}

export function facadeMaterial(surface: Surface, redraw?: () => void, options: FacadeOptions = {}) {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: options.tint ?? 0xffffff,
    roughness: surface === 'Tile' ? 0.72 : 0.92,
    side: THREE.DoubleSide,
  });
  const id = options.surfaceId ?? surfaceIds[surface];
  if (!id) return material;
  const tier = options.tier ?? 'close';
  const lease = options.cache ? options.cache.acquire(id, tier) : acquireSurface(id, tier);
  material.userData.leased = true;
  lease.subscribe(() => {
    if (
      material.map === lease.map &&
      material.normalMap === lease.normalMap &&
      material.roughnessMap === lease.packed
    )
      return;
    material.roughnessMap = material.aoMap = lease.packed;
    material.aoMapIntensity = 0.62;
    material.map = lease.map;
    material.normalMap = lease.normalMap;
    if (material.normalMap) material.normalScale.setScalar(0.56);
    material.needsUpdate = true;
    redraw?.();
  });
  material.addEventListener('dispose', () => {
    lease.release();
    material.map = material.normalMap = material.roughnessMap = material.aoMap = null;
  });
  // Use the scan's luminance as weathering, so the pigment of a copper
  // ridge or a red tile roof remains legible in the coarsest mip level.
  const crag = id === 'shared:material/rock-face';
  const dressed = id === 'shared:material/castle-stone' || id === 'shared:material/roof-slate';
  material.customProgramCacheKey = () => 'facade-' + id;
  material.onBeforeCompile = (shader) => {
    if (crag) {
      // Keep softer sedimentary beds continuous even where the sculpted
      // face changes direction, with local faults and widening seams.
      const varying = 'varying vec3 ledgePosition;\n';
      shader.vertexShader =
        varying +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        ledgePosition=position;`,
        );
      shader.fragmentShader =
        varying +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec3 cliff=ledgePosition;
        float bedding=cliff.y+.067*cliff.x-.104*cliff.z+.17*sin(.84*cliff.x+.47*cliff.z)
          +.085*sin(2.*cliff.z-.7*cliff.x);
        float seam=abs(fract(bedding*.71)-.5);
        float edge=min(.45,.038+.6*fwidth(bedding));
        float fracture=(1.-smoothstep(.013,edge,seam))*(1.-smoothstep(.12,.41,edge));
        diffuseColor.rgb*=(.96+.131*sin(3.1*bedding)-.31*fracture)*vec3(1.,.982,.95);
      `,
        );
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #ifdef USE_MAP
        vec3 texel = texture2D(map, vMapUv).rgb;
        float value = dot(texel,vec3(.28,.56,.16));
        diffuseColor.rgb *= ${
          crag
            ? 'clamp(.41 + value * 2.56 + texel * .41, .43, 1.63)'
            : dressed
              ? 'clamp(.57 + value * 2.37 + texel * .26, .56, 1.58)'
              : 'clamp(.57 + value * 1.5 + texel * .32, .55, 1.46)'
        };
      #endif`,
    );
  };
  return material;
}

export const opaqueShadow: THREE.Mesh['onBeforeShadow'] = (
  _renderer,
  _object,
  _camera,
  _light,
  _geometry,
  depth,
) => {
  // The shadow pass needs the solid silhouette only. Three reuses the
  // depth material across scenes, including after this lease has ended.
  if ('map' in depth && !depth.alphaTest) depth.map = null;
};

// Planar faces keep their own corners so the normals stay crisp at the eaves.
// The first edge sets the direction of the masonry courses or roof tiles.
export class Facades {
  readonly surface: Surface;
  private points: number[] = [];
  private colours: number[] = [];
  private coords: number[] = [];
  private index: number[] = [];
  private tint = new THREE.Color();
  private readonly repeat: number;
  private readonly surfaceId?: string;
  private readonly details: ((redraw?: () => void) => THREE.Object3D)[] = [];
  constructor(surface: Surface, id = surfaceIds[surface]) {
    this.surface = surface;
    this.repeat = id ? surfaceRepeat(id) : 1;
    this.surfaceId = id;
  }
  addDetail(build: (redraw?: () => void) => THREE.Object3D) {
    this.details.push(build);
  }
  panel(colour: number, ...face: Vertex[]) {
    this.appendPanel(colour, face);
  }
  // Painted shading shares the same surface, normals and texture coordinates.
  shadedPanel(lower: number, upper: number, a: Vertex, b: Vertex, c: Vertex, d: Vertex) {
    this.appendPanel(lower, [a, b, c, d], [lower, lower, upper, upper]);
  }
  private appendPanel(colour: number, face: Vertex[], shades?: readonly number[]) {
    const offset = this.points.length / 3;
    const [a, b] = face;
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const length = Math.hypot(dx, dy, dz) || 1;
    this.tint.setHex(colour);
    for (let i = 0; i < face.length; i++) {
      const [x, y, z] = face[i];
      const u = ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / length;
      const v = Math.sqrt(Math.max(0, (x - a[0]) ** 2 + (y - a[1]) ** 2 + (z - a[2]) ** 2 - u * u));
      this.points.push(x, y, z);
      if (this.surfaceId === 'shared:material/lawn') this.coords.push(x / this.repeat, -z / this.repeat);
      else this.coords.push(u / this.repeat, v / this.repeat);
      if (shades) this.tint.setHex(shades[i]);
      this.colours.push(this.tint.r, this.tint.g, this.tint.b);
      if (i >= 2) this.index.push(offset, offset + i - 1, offset + i);
    }
  }
  geometry() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.points, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.coords, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colours, 3));
    geometry.setIndex(this.index);
    geometry.computeVertexNormals();
    return geometry;
  }
  draw(redraw?: () => void) {
    const mesh = new THREE.Mesh(
      this.geometry(),
      facadeMaterial(this.surface, redraw, { surfaceId: this.surfaceId }),
    );
    for (const build of this.details) mesh.add(build(redraw));
    mesh.onBeforeShadow = opaqueShadow;
    mesh.name = this.surface;
    mesh.castShadow = this.surface !== 'Paving';
    mesh.receiveShadow = true;
    return mesh;
  }
}
