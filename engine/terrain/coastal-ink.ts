import * as THREE from 'three';
import { chartGrain, cutBlock } from '../../assets/shaders/chart-grain.ts';
import { reliefLight } from '../../assets/shaders/relief-light.ts';
import { horizonInk } from '../../assets/shaders/horizon.ts';
import { seaContours } from '../../assets/shaders/sea-contours.ts';

// Only the ocean and its inlets enter this mask. The sheet's lakes and
// channels have their own scale rules. The coastal strip spans 12 chart units.
export function shelfField(mask: Uint8ClampedArray, w: number, h: number, ratio: number) {
  if (mask.length !== w * h * 4 || ratio <= 0) throw Error('Invalid shelf mask');
  const field = new Uint16Array(w * h);
  const limit = Math.ceil(12 * ratio * 10) + 24;
  for (let k = 0; k < field.length; k++) field[k] = mask[k * 4 + 3] > 127 ? 0 : limit;
  // Two chamfer sweeps. Do not let a row's last column bleed onto the
  // opposite rim or assume the edge of the paper is a coastline.
  for (const sign of [1, -1]) {
    for (let j = 0; j < h; j++) {
      let i = sign === 1 ? j * w : (h - j) * w - 1;
      for (let x = 0; x < w; x++, i += sign) {
        if (!field[i]) continue;
        let v = field[i];
        if (x) v = Math.min(v, field[i - sign] + 10);
        if (j) {
          const prev = i - sign * w;
          v = Math.min(v, field[prev] + 10);
          if (x) v = Math.min(v, field[prev - sign] + 14);
          if (x + 1 < w) v = Math.min(v, field[prev + sign] + 14);
          if (x > 1) v = Math.min(v, field[prev - 2 * sign] + 22);
          if (x + 2 < w) v = Math.min(v, field[prev + 2 * sign] + 22);
          if (j > 1) {
            if (x) v = Math.min(v, field[prev - sign * w - sign] + 22);
            if (x + 1 < w) v = Math.min(v, field[prev - sign * w + sign] + 22);
          }
        }
        field[i] = v;
      }
    }
  }
  const distance = new Uint8Array(w * h);
  const scale = 255 / (120 * ratio);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      if (!field[i]) continue;
      if (field[i] === limit) {
        distance[i] = 255;
        continue;
      }
      // Smooth distance, never pre-rasterise the lines. The GPU picks their
      // width from screen derivatives after zoom, pitch and rotation.
      const a = x ? i - 1 : i,
        b = x < w - 1 ? i + 1 : i,
        l = y ? -w : 0,
        r = y < h - 1 ? w : 0;
      const blur =
        (field[a + l] +
          2 * field[i + l] +
          field[b + l] +
          2 * field[a] +
          4 * field[i] +
          2 * field[b] +
          field[a + r] +
          2 * field[i + r] +
          field[b + r]) /
        16;
      distance[i] = Math.min(255, Math.round((blur - 5) * scale));
    }
  return distance;
}

const margins = new WeakMap<HTMLCanvasElement, number>();
const fields = new WeakMap<HTMLCanvasElement, Uint8Array>();
const outsideFields = new WeakMap<THREE.Texture, THREE.DataTexture>();
export function registerOutside(
  texture: THREE.Texture,
  field: { data: Uint8Array; columns: number; rows: number },
) {
  const image = new THREE.DataTexture(field.data, field.columns, field.rows, THREE.RGFormat);
  image.minFilter = image.magFilter = THREE.LinearFilter;
  image.needsUpdate = true;
  outsideFields.set(texture, image);
  const dispose = () => {
    image.dispose();
    outsideFields.delete(texture);
    texture.removeEventListener('dispose', dispose);
  };
  texture.addEventListener('dispose', dispose);
}

const blocks = new WeakMap<THREE.Texture, THREE.DataTexture>();
const leases = new WeakMap<THREE.Texture, THREE.DataTexture>();
const elevations = new WeakMap<HTMLCanvasElement, THREE.DataTexture>();

// Keep the height samples used to light the paper. A single channel at
// two samples per chart unit is enough to recover the direction of fall.
// Both the chart and its moving insert borrow this field from the atlas.
export function registerRelief(
  canvas: HTMLCanvasElement,
  surface: Float32Array,
  width: number,
  height: number,
) {
  if (surface.length !== width * height) throw Error('Invalid relief field');
  const bytes = new Uint8Array(surface.length);
  for (let i = 0; i < surface.length; i++) bytes[i] = Math.min(255, Math.max(0, Math.round(surface[i] * 12)));
  const heightMap = new THREE.DataTexture(bytes, width, height, THREE.RedFormat);
  heightMap.flipY = true;
  heightMap.magFilter = heightMap.minFilter = THREE.LinearFilter;
  heightMap.needsUpdate = true;
  elevations.set(canvas, heightMap);
}

// A smoothed coverage field preserves the subpixel position of the inked
// edge. Its half-coverage contour can be resampled at the current zoom.
export function shorelineCoverage(mask: Uint8ClampedArray, width: number, height: number) {
  if (mask.length !== width * height * 4) throw Error('Invalid shoreline mask');
  const horizontal = new Uint16Array(width * height),
    result = new Uint8Array(width * height);
  for (let y = 0, i = 0; y < height; y++)
    for (let x = 0; x < width; x++, i++) {
      const k = 4 * i + 3;
      horizontal[i] = mask[x ? k - 4 : k] + mask[k] * 2 + mask[x + 1 < width ? k + 4 : k];
    }
  for (let y = 0, i = 0; y < height; y++)
    for (let x = 0; x < width; x++, i++) {
      result[i] = Math.round(
        (horizontal[y ? i - width : i] + 2 * horizontal[i] + horizontal[y + 1 < height ? i + width : i]) / 16,
      );
    }
  return result;
}

export function registerShelf(
  canvas: HTMLCanvasElement,
  field: Uint8Array,
  shore?: Uint8Array,
  unknown?: Uint8Array,
  forest?: Uint8Array,
  pad = 0,
) {
  margins.set(canvas, pad);
  if (!shore) {
    fields.set(canvas, field);
    return;
  }
  if (
    (forest && forest.length !== field.length) ||
    shore.length !== field.length ||
    (unknown && unknown.length !== field.length)
  )
    throw Error('Incompatible shelf channels');
  const stride = unknown || forest ? 4 : 2;
  const channels = new Uint8Array(stride * field.length);
  for (let i = 0; i < field.length; i++) {
    channels[stride * i] = field[i];
    channels[stride * i + 1] = shore[i];
    if (forest) channels[stride * i + 3] = forest[i];
    if (unknown) channels[stride * i + 2] = unknown[i];
  }
  fields.set(canvas, channels);
}

// The full sheet and nearby apron use one distance texture per world. An
// evicted detail tile cannot dispose the sheet that the overview still uses.
export function withSeaContours(
  material: THREE.MeshStandardMaterial,
  chart: THREE.Texture,
  local: boolean | 'regional' = false,
) {
  const image = chart.image as HTMLCanvasElement;
  const field = fields.get(image);
  if (!field) return material;
  const pad = margins.get(image) ?? 0;
  const stride = field.length / (image.width * image.height);
  const relief = elevations.get(image);
  let map = leases.get(chart);
  if (!map) {
    const format = stride === 4 ? THREE.RGBAFormat : stride === 2 ? THREE.RGFormat : THREE.RedFormat;
    map = new THREE.DataTexture(field, image.width, image.height, format);
    map.flipY = true;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.magFilter = THREE.LinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    leases.set(chart, map);
    if (stride === 4) {
      const block = new THREE.DataTexture(cutBlock(), 512, 512);
      block.wrapS = block.wrapT = THREE.RepeatWrapping;
      block.minFilter = THREE.LinearMipmapLinearFilter;
      block.magFilter = THREE.LinearFilter;
      block.generateMipmaps = true;
      block.needsUpdate = true;
      blocks.set(chart, block);
    }
    const dispose = () => {
      relief?.dispose();
      elevations.delete(image);
      blocks.get(chart)?.dispose();
      blocks.delete(chart);
      map!.dispose();
      leases.delete(chart);
      chart.removeEventListener('dispose', dispose);
    };
    chart.addEventListener('dispose', dispose);
  }
  const compile = material.onBeforeCompile,
    key = material.customProgramCacheKey();
  const ratio = { value: 1 };
  material.onBeforeRender = (renderer) => {
    ratio.value = renderer.getPixelRatio();
  };
  material.customProgramCacheKey = () => key + '/shelf-' + stride + '-' + local + '-' + Boolean(relief);
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.uniforms.sheetPad = { value: pad };
    shader.uniforms.coastField = { value: map };
    shader.uniforms.outerField = { value: outsideFields.get(chart) ?? null };
    shader.uniforms.coastPixelRatio = ratio;
    if (stride > 1) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        THREE.ShaderChunk.map_fragment.replaceAll('vMapUv', 'sheetUV(vMapUv)') +
          '\n diffuseColor.rgb=refineShore(diffuseColor.rgb, sheetUV(vMapUv), map);',
      );
    }
    const block = blocks.get(chart);
    const weight =
      local === 'regional' ? 'detailBlend * vPigment.a' : local ? 'detailBlend * paperCoverage' : '0.';
    if (block) shader.uniforms.blockPrint = { value: block };
    if (relief) shader.uniforms.reliefHeight = { value: relief };
    // Keep the last known woodcut density and the colour wash in register
    // over the open end of the sheet, before stamping individual crowns.
    shader.fragmentShader =
      horizonInk +
      seaContours +
      (relief ? reliefLight : '') +
      (block ? chartGrain : '') +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        [
          'vec4 inks=texture2D(coastField,sheetUV(vMapUv));',
          'diffuseColor.rgb=engraveCoast(diffuseColor.rgb,sheetUV(vMapUv));',
          'diffuseColor.rgb=chartHorizon(diffuseColor.rgb,vMapUv,map,coastField,inks);',
          block ? 'diffuseColor.rgb=inkWash(diffuseColor.rgb,vMapUv,' + weight + ',inks,map);' : '',
          '#include <color_fragment>',
        ].join('\n'),
      );
  };
  return material;
}
