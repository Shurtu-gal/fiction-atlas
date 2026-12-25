import { acquireSurface, type SurfaceLease } from '../materials/catalog.ts';
import * as THREE from 'three';
import { groundColor, groundFragment, groundNormal, groundVaryings } from '../../assets/shaders/ground.ts';

type Scan = Readonly<{ color: string; normal: string }>;
export type GroundScans = Readonly<{ meadow: Scan; earth: Scan; cliff?: string }>;
type GroundTextures = readonly [THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture];

interface GroundTextureLease {
  ready: Promise<GroundTextures | undefined>;
  release(): void;
}

type LoadTexture = (
  url: string,
  color: boolean,
  anisotropy: number,
  signal: AbortSignal,
) => Promise<THREE.Texture>;

async function loadTexture(url: string, color: boolean, anisotropy: number, signal: AbortSignal) {
  const source = new URL(url, document.baseURI);
  if (source.origin !== location.origin) throw new Error('Ground scans must be local to the atlas');
  const response = await fetch(source, { signal });
  if (!response.ok) throw new Error('Ground scan unavailable');
  const image = await createImageBitmap(await response.blob(), {
    imageOrientation: 'flipY',
    colorSpaceConversion: 'none',
  });
  const texture = new THREE.Texture(image);
  texture.addEventListener('dispose', () => image.close());
  texture.flipY = false;
  texture.anisotropy = anisotropy;
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function createGroundTextureCache(load: LoadTexture = loadTexture) {
  const cache = new Map<
    string,
    {
      owners: number;
      controller: AbortController;
      ready: GroundTextureLease['ready'];
    }
  >();

  return (scans: GroundScans, maxAnisotropy: number): GroundTextureLease => {
    const { meadow, earth } = scans;
    const urls = [meadow.color, meadow.normal, earth.color, earth.normal] as const;
    const anisotropy = THREE.MathUtils.clamp(Math.floor(maxAnisotropy), 1, 4);
    const key = JSON.stringify([urls, anisotropy]);
    let entry = cache.get(key);
    if (!entry) {
      const controller = new AbortController();
      const { signal } = controller;
      const textures: THREE.Texture[] = [];
      const disposeTextures = () => textures.splice(0).forEach((texture) => texture.dispose());
      signal.addEventListener('abort', disposeTextures, { once: true });
      const ready = Promise.all(
        urls.map(async (url, index) => {
          const texture = await load(url, index % 2 === 0, anisotropy, signal);
          if (signal.aborted) texture.dispose();
          else textures.push(texture);
          return texture;
        }),
      )
        .then((result) =>
          signal.aborted ? undefined : ([result[0], result[1], result[2], result[3]] as const),
        )
        .catch(() => {
          controller.abort();
          if (cache.get(key)?.controller === controller) cache.delete(key);
          return undefined;
        });
      entry = { owners: 0, controller, ready };
      cache.set(key, entry);
    }
    entry.owners++;
    const current = entry;
    let released = false;
    return {
      ready: current.ready,
      release() {
        if (released) return;
        released = true;
        if (--current.owners) return;
        current.controller.abort();
        if (cache.get(key) === current) cache.delete(key);
      },
    };
  };
}

const acquire = createGroundTextureCache();

export interface GroundDetail {
  onReady(redraw: () => void): void;
  update(cssPixelsPerUnit: number, maxAnisotropy: number, enabled: boolean): void;
}

export function bindGroundMaterial(
  material: THREE.MeshStandardMaterial,
  scans: GroundScans,
  chartSize: THREE.Vector2,
  redraw: (() => void) | undefined,
  acquireScans = acquire,
  unitScale = 1,
  controls?: THREE.DataTexture,
): GroundDetail {
  const transform = new THREE.Vector4();
  let organic = !controls || controls.userData.needsOrganic === true;
  if (controls) {
    transform.set(controls.repeat.x, controls.repeat.y, controls.offset.x, controls.offset.y);
    const rgba = controls.userData.needsOrganic === undefined ? (controls.image.data ?? []) : [];
    for (let i = 0; i < rgba.length; i += 4) {
      if (rgba[i] + rgba[i + 1] < 190) {
        organic = true;
        break;
      }
    }
  }
  type TextureUniform = { value: THREE.Texture | null };
  const uniforms = {
    groundMeadowColor: { value: null } as TextureUniform,
    groundMeadowNormal: { value: null } as TextureUniform,
    groundEarthColor: { value: null } as TextureUniform,
    groundEarthNormal: { value: null } as TextureUniform,
    rockScan: { value: null } as TextureUniform,
    rockNormals: { value: null } as TextureUniform,
    rockPacked: { value: null } as TextureUniform,
    rockReady: { value: 0 },
    groundControls: { value: controls ?? null },
    groundTransform: { value: transform },
    groundUnitScale: { value: unitScale },
    groundPatternWeight: { value: 0 },
    groundScanWeight: { value: 0 },
    groundChartSize: { value: chartSize },
  };
  let cliff: SurfaceLease | undefined;
  let request: GroundTextureLease | undefined;
  let disposed = false;
  let ready = false;
  let weight = 0;
  let failures = 0;
  function release() {
    cliff?.release();
    cliff = undefined;
    uniforms.rockScan.value = uniforms.rockNormals.value = uniforms.rockPacked.value = null;
    uniforms.rockReady.value = 0;
    request?.release();
    request = undefined;
    ready = false;
    uniforms.groundMeadowColor.value = uniforms.groundMeadowNormal.value = null;
    uniforms.groundEarthColor.value = uniforms.groundEarthNormal.value = null;
    uniforms.groundScanWeight.value = 0;
  }
  material.addEventListener('dispose', () => {
    disposed = true;
    controls?.dispose();
    release();
  });

  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  const bedrock = controls?.userData.bedrock === true;
  material.customProgramCacheKey = () => key + (bedrock ? '/bedrock' : '/ground-scans');
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      'attribute vec4 terrainGround; attribute float terrainShade;\n' +
      groundVaryings +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvGroundMask = terrainGround; vCavity = terrainShade;',
      );
    shader.fragmentShader =
      groundFragment +
      shader.fragmentShader
        .replace('#include <color_fragment>', groundColor + '\n#include <color_fragment>')
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, groundRoughness, paintWeight);',
        )
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + groundNormal);
    if (bedrock) {
      shader.vertexShader =
        'attribute float bedrockTint; varying float vBedrock;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvBedrock=bedrockTint;',
        );
      shader.fragmentShader = '#define TINTED_ROCK\nvarying float vBedrock;\n' + shader.fragmentShader;
    }
  };

  return {
    onReady(callback) {
      redraw = callback;
    },
    update(pixels, anisotropy, enabled) {
      if (disposed) return;
      uniforms.groundPatternWeight.value = enabled ? THREE.MathUtils.smoothstep(pixels, 1.8, 10) : 0;
      if (!enabled || pixels < 5.5) {
        failures = 0;
        release();
        return;
      }
      weight = THREE.MathUtils.smoothstep(pixels, 6.5, 16);
      if (request || failures >= 2 || pixels < 7.5) {
        if (ready) uniforms.groundScanWeight.value = weight;
        return;
      }
      if (scans.cliff && !cliff && controls?.userData.needsRock !== false) {
        const stone = (cliff = acquireSurface(scans.cliff, 'close'));
        stone.subscribe(() => {
          if (!stone.map || !stone.normalMap || !stone.packed || cliff !== stone) return;
          uniforms.rockScan.value = stone.map;
          uniforms.rockNormals.value = stone.normalMap;
          uniforms.rockPacked.value = stone.packed;
          uniforms.rockReady.value = 1;
          redraw?.();
        });
      }
      if (!organic) return;
      const lease = acquireScans(scans, anisotropy);
      request = lease;
      void lease.ready.then((maps) => {
        if (request !== lease) return;
        if (!maps) {
          failures++;
          release();
          return;
        }
        failures = 0;
        [
          uniforms.groundMeadowColor.value,
          uniforms.groundMeadowNormal.value,
          uniforms.groundEarthColor.value,
          uniforms.groundEarthNormal.value,
        ] = maps;
        ready = true;
        uniforms.groundScanWeight.value = weight;
        redraw?.();
      });
    },
  };
}

/** Distance from the edge of the closest strip, queried on a regular grid. */
export function pathMargins(
  paths: readonly { points: readonly (readonly [number, number])[]; halfWidth: number }[],
  range: number,
) {
  const cellSize = Math.max(range * 3, 0.5);
  const cells = new Map<
    string,
    { x: number; z: number; dx: number; dz: number; length: number; halfWidth: number }[]
  >();
  for (const { points, halfWidth } of paths) {
    const padding = halfWidth + range;
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [u, v] = points[i];
      const dx = u - x,
        dz = v - z,
        length = dx * dx + dz * dz;
      if (length === 0) continue;
      const segment = { x, z, dx, dz, length, halfWidth };
      for (
        let a = Math.floor((Math.min(x, u) - padding) / cellSize);
        a <= Math.floor((Math.max(x, u) + padding) / cellSize);
        a++
      ) {
        for (
          let b = Math.floor((Math.min(z, v) - padding) / cellSize);
          b <= Math.floor((Math.max(z, v) + padding) / cellSize);
          b++
        ) {
          const key = a + ',' + b;
          let cell = cells.get(key);
          if (!cell) cells.set(key, (cell = []));
          cell.push(segment);
        }
      }
    }
  }
  return (x: number, z: number) => {
    let nearest = Infinity;
    const cell = cells.get(Math.floor(x / cellSize) + ',' + Math.floor(z / cellSize));
    if (!cell) return nearest;
    for (const s of cell) {
      const t = THREE.MathUtils.clamp(((x - s.x) * s.dx + (z - s.z) * s.dz) / s.length, 0, 1);
      nearest = Math.min(nearest, Math.hypot(x - s.x - t * s.dx, z - s.z - t * s.dz) - s.halfWidth);
    }
    return nearest;
  };
}
