import * as THREE from 'three';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import {
  waterInkFragment,
  waterInkVertex,
  waterSymbolFragment,
  waterSymbolVertex,
} from '../../assets/shaders/water-ink.ts';
import {
  chooseWaterStyle,
  measureWater,
  simplifyWaterLine,
  type WaterStyle,
} from '../terrain/water-detail.ts';
import { basinField } from '../terrain/basin-field.ts';
import { waterSegmentDistanceSq, type WaterNetwork, type WaterPoint } from '../terrain/water.ts';
import type { SceneProfile } from '../series/scene.ts';

type Feature = WaterNetwork['features'][number];
type GroundHeight = (x: number, z: number) => number;
type Basin = {
  feature: Feature;
  ring: readonly WaterPoint[];
  mesh: THREE.Mesh;
  symbol: THREE.Points;
  style?: WaterStyle;
  levels: { kept: readonly number[]; geometry: THREE.BufferGeometry }[];
};
type Channel = {
  feature: Feature;
  points: WaterPoint[];
  width: number;
  heights: number[];
  styles: (WaterStyle | undefined)[];
  style?: WaterStyle;
};

const waterColor = 0x24556a;
const depthOffset = 0.06;
// Only the on-screen reaches crossing the paper-to-relief join need extra
// positions. This fixed reserve keeps allocation independent of zoom.
const nearSamples = 2048;

function sampleCourse(points: readonly WaterPoint[]) {
  const course = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [ex, ez] = points[i];
    const steps = Math.max(1, Math.ceil(Math.hypot(ex - x, ez - z) / 0.95));
    for (let n = 1; n <= steps; n++)
      course.push([THREE.MathUtils.lerp(x, ex, n / steps), THREE.MathUtils.lerp(z, ez, n / steps)]);
  }
  return course;
}

function fillGeometry(rings: readonly (readonly WaterPoint[])[], height: GroundHeight) {
  const [edge, ...holes] = rings.map((ring) => ring.map(([x, z]) => new THREE.Vector2(x, z)));
  const triangles = THREE.ShapeUtils.triangulateShape(edge, holes);
  const vertices = [edge, ...holes].flat();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      vertices.flatMap(({ x, y }) => [x, height(x, y), y]),
      3,
    ),
  );
  geometry.setIndex(triangles.flat());
  return geometry;
}

function lineBatch(size: number, color: number, linewidth: number, worldUnits: boolean, projected: boolean) {
  const capacity = Math.max(1, size);
  const geometry = new LineSegmentsGeometry().setPositions(new Float32Array(capacity * 6));
  const buffer = (geometry.getAttribute('instanceStart') as THREE.InterleavedBufferAttribute).data;
  buffer.setUsage(THREE.DynamicDrawUsage);
  const parameters = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
  parameters.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('waterParameters', parameters);
  const material = new LineMaterial({
    color,
    linewidth,
    worldUnits,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  // Distant channels recede into the same haze as the terrain behind a site.
  material.fog = true;
  // Chart ink is a continuous overlay. The sampled relief may rise above a
  // chord between samples. The cut mask hands off to the depth-tested bed.
  const useChannelWidth = (shader: string) =>
    worldUnits
      ? shader.replace('uniform float linewidth;', '').replace(/\blinewidth\b/g, 'vWaterWidth')
      : shader;
  material.vertexShader =
    'attribute vec3 waterParameters; varying float vWaterWeight; varying float vWaterWidth;\n' +
    useChannelWidth(material.vertexShader).replace(
      'void main() {',
      `
      void main() {
        vWaterWeight = position.y < .5 ? waterParameters.x : waterParameters.y;
        vWaterWidth = waterParameters.z;
      `,
    );
  material.fragmentShader =
    'varying float vWaterWeight; varying float vWaterWidth;\n' +
    useChannelWidth(material.fragmentShader).replace(
      'gl_FragColor = vec4( diffuseColor.rgb, alpha );',
      'gl_FragColor = vec4( diffuseColor.rgb, alpha * vWaterWeight );',
    );
  if (projected) {
    // Project a continuous pen at each shared vertex. A section-by-section
    // switch between a hairline and a world-space tube leaves holes at bends.
    if (!worldUnits)
      material.vertexShader = material.vertexShader.replace(
        'offset *= linewidth;',
        `
      float clipDepth = position.y < .5 ? clipStart.w : clipEnd.w;
      float projectedWidth = vWaterWidth * .5 * resolution.y * projectionMatrix[1][1] / max(.001, clipDepth);
      // A cartographic stroke should never expand into a blunt-ended
      // river covering the terrain outside a close-up sheet.
      offset *= clamp(projectedWidth, linewidth, 6.0);
    `,
      );
  }
  // Keep derivative-based soft edges on both pens. Sending a partially
  // faded river to multisample coverage as well stipples the channel.
  material.defines.WATER_SOFT_EDGE = '';
  material.fragmentShader = material.fragmentShader.replace(/USE_ALPHA_TO_COVERAGE/g, 'WATER_SOFT_EDGE');
  const mesh = new LineSegments2(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return { mesh, buffer, geometry, material, parameters };
}

// Fade only once the close bed is established. Leave an overlap along
// the rectangular seam, where the terrain patch feathers into the chart.
function chartCoverage([x, z]: WaterPoint, cut: THREE.Vector4, blend: number) {
  const edge = Math.min(x - cut.x, cut.z - x, z - cut.y, cut.w - z);
  return 1 - THREE.MathUtils.smoothstep(blend, 0.55, 1) * THREE.MathUtils.smoothstep(edge, 0, 2.4);
}

export class WaterInk {
  readonly object = new THREE.Group();
  private basins: Basin[] = [];
  private channels: Channel[] = [];
  private readonly strokes: ReturnType<typeof lineBatch>;
  private readonly banks: ReturnType<typeof lineBatch>;
  private readonly depths: THREE.DataTexture;
  private readonly inkMaterial: THREE.ShaderMaterial;
  private readonly symbolMaterial: THREE.ShaderMaterial;
  private readonly cut = { value: new THREE.Vector4() };
  private readonly blend = { value: 0 };
  private readonly basinSurfaceBlend = { value: 0 };
  private readonly density = { value: 1 };
  private readonly vector = new THREE.Vector3();
  private readonly groundHeight: GroundHeight;
  private readonly projectedInk: boolean;
  private readonly channelCoverage: NonNullable<SceneProfile['channelCoverage']>;

  visibleMode(id: string) {
    const basin = this.basins.find((item) => item.feature.id === id);
    if (basin) return basin.mesh.visible ? 'fill' : basin.symbol.visible ? 'symbol' : basin.style?.mode;
    return this.channels.find((channel) => channel.feature.id === id)?.style?.mode;
  }

  constructor(
    network: WaterNetwork,
    groundHeight: GroundHeight,
    channelCoverage?: SceneProfile['channelCoverage'],
  ) {
    this.groundHeight = groundHeight;
    this.projectedInk = Boolean(channelCoverage);
    this.channelCoverage = channelCoverage ?? chartCoverage;
    const field = basinField(network.features);
    this.depths = new THREE.DataTexture(field.data, field.width, field.height, THREE.RedFormat);
    this.depths.minFilter = this.depths.magFilter = THREE.LinearFilter;
    this.depths.needsUpdate = true;
    const uniforms = {
      lakeField: { value: this.depths },
      waterPixelRatio: this.density,
      waterCut: this.cut,
      reliefBlend: this.blend,
      waterColour: { value: new THREE.Color(waterColor) },
    };
    this.inkMaterial = new THREE.ShaderMaterial({
      uniforms: { ...uniforms, basinSurfaceBlend: this.basinSurfaceBlend },
      vertexShader: waterInkVertex,
      fragmentShader: waterInkFragment,
      defines: this.projectedInk ? { BASIN_UNDERLAY: '' } : {},
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      forceSinglePass: true,
    });
    this.symbolMaterial = new THREE.ShaderMaterial({
      uniforms: { ...uniforms, waterPixelRatio: this.density },
      vertexShader: waterSymbolVertex,
      fragmentShader: waterSymbolFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    let segments = 0;
    const endpoints = network.features.flatMap(({ geometry }) =>
      geometry.type === 'line' ? [geometry.points[0], geometry.points[geometry.points.length - 1]] : [],
    );
    for (const feature of network.features) {
      const { geometry } = feature;
      if (geometry.type === 'line') {
        const points = sampleCourse(geometry.points);
        this.channels.push({
          feature,
          points,
          width: geometry.width,
          heights: points.map(([x, z]) => this.height(x, z)),
          styles: [],
        });
        segments += points.length - 1;
      } else if (feature.kind === 'lake') {
        const [ring, ...holes] = geometry.rings;
        const full = ring.map((_, i) => i);
        // Protect mouths and island holes in all tiers. The split at the
        // opposite shore makes the simplifier preserve the closed contour.
        const fixed = [Math.floor(ring.length / 2)];
        for (const [x, z] of endpoints) {
          let nearest = 0.75 ** 2,
            index = -1;
          for (const [i, [east, south]] of ring.entries()) {
            const distance = (east - x) ** 2 + (south - z) ** 2;
            if (distance < nearest) {
              nearest = distance;
              index = i;
            }
          }
          if (index >= 0) fixed.push(index);
        }
        const lod = [0.32, 0.12, 0].map((error) => (error ? simplifyWaterLine(ring, fixed, error) : full));
        const levels = lod
          .filter(
            (kept, i) => kept.length >= 3 && (i === lod.length - 1 || kept.length !== lod[i + 1].length),
          )
          .map((kept) => ({
            kept,
            geometry: fillGeometry([kept.map((index) => ring[index]), ...holes], (x, z) => this.height(x, z)),
          }));
        const tile = field.tiles.get(feature.id)!;
        for (const level of levels) {
          const positions = level.geometry.getAttribute('position');
          const uv = new THREE.BufferAttribute(new Float32Array(positions.count * 3), 3);
          for (let i = 0; i < positions.count; i++) {
            uv.setXYZ(
              i,
              tile.u + (positions.getX(i) - feature.bounds.left) * tile.du,
              tile.v + (positions.getZ(i) - feature.bounds.top) * tile.dv,
              tile.span,
            );
          }
          level.geometry.setAttribute('lakeUV', uv);
        }
        const mesh = new THREE.Mesh(levels[levels.length - 1].geometry, this.inkMaterial);
        const [x, z] = feature.anchor ?? [
          (feature.bounds.left + feature.bounds.right) / 2,
          (feature.bounds.top + feature.bounds.bottom) / 2,
        ];
        const symbol = new THREE.Points(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, this.height(x, z), z)]),
          this.symbolMaterial,
        );
        // Imported terrain draws the bed above an uninterrupted lake fill.
        // A pair of fading layers would expose the green ground between them.
        mesh.renderOrder = this.projectedInk ? 0 : 2;
        symbol.renderOrder = 2;
        mesh.visible = symbol.visible = false;
        this.basins.push({ feature, ring, mesh, symbol, levels });
        this.object.add(mesh, symbol);
      }
    }
    this.strokes = lineBatch(
      segments + (this.projectedInk ? nearSamples : 0),
      0x286075,
      1.45,
      false,
      Boolean(channelCoverage),
    );
    this.banks = lineBatch(this.projectedInk ? 0 : segments, waterColor, 1, true, Boolean(channelCoverage));
    // A line drawn to a control point just inside a lake disappears into
    // the filled basin. The terrain still hides strokes behind a ridge.
    if (this.projectedInk) this.strokes.mesh.renderOrder = -1;
    this.object.add(this.strokes.mesh, this.banks.mesh);
  }

  // The active geometry is released by the scene traversal. Alternate
  // levels are owned only here and may have GPU buffers from earlier views.
  dispose() {
    this.depths.dispose();
    for (const { mesh, levels } of this.basins) {
      for (const level of levels) if (level.geometry !== mesh.geometry) level.geometry.dispose();
    }
  }

  private height(x: number, z: number) {
    return this.groundHeight(x, z) + depthOffset;
  }

  private selectOutline(basin: Basin, projected: (WaterPoint | undefined)[]) {
    for (const { kept, geometry } of basin.levels) {
      let within = true;
      for (let j = 1; j < kept.length && within; j++) {
        const first = kept[j - 1],
          last = kept[j];
        const a = projected[first],
          b = projected[last];
        for (let i = first + 1; i < last; i++) {
          const point = projected[i];
          if (!a || !b || !point || waterSegmentDistanceSq(point[0], point[1], a, b) > 0.75 ** 2) {
            within = false;
            break;
          }
        }
      }
      if (within) {
        basin.mesh.geometry = geometry;
        return;
      }
    }
  }

  update(
    camera: THREE.Camera,
    width: number,
    height: number,
    cut: THREE.Vector4,
    blend: number,
    pixelRatio = 1,
    localBank = false,
    regionalHeight?: GroundHeight,
    columns?: number,
  ) {
    // On a tilted local shore, a chart-wide translucent lake can otherwise
    // paint over a tower, even when its whole shore lies behind the tower.
    const occluded = localBank && blend > 0.92;
    const closeRegional = Boolean(regionalHeight) && blend > 0.92;
    this.inkMaterial.depthTest = occluded || closeRegional;
    this.symbolMaterial.depthTest = occluded;
    // Once the regional surface is up, a distant channel can pass behind
    // either an authored rampart or an ordinary settlement's rooftops.
    const channelOccluded = occluded || closeRegional;
    this.strokes.material.depthTest = this.banks.material.depthTest = channelOccluded;
    this.cut.value.copy(cut);
    this.blend.value = blend;
    this.basinSurfaceBlend.value = this.projectedInk ? THREE.MathUtils.smoothstep(blend, 0.55, 0.92) : 0;
    this.density.value = pixelRatio;
    const viewport = { width, height };
    let nearClipped = false;
    const projectAtHeight = ([x, z]: WaterPoint, elevation: number): WaterPoint | undefined => {
      const p = this.vector.set(x, elevation, z).applyMatrix4(camera.matrixWorldInverse);
      const behindCamera = p.z >= 0;
      p.applyMatrix4(camera.projectionMatrix);
      if (behindCamera || p.z < -1) {
        nearClipped = true;
        return undefined;
      }
      return p.z > 1 ? undefined : [((p.x + 1) * width) / 2, ((1 - p.y) * height) / 2];
    };
    const project = (point: WaterPoint) => projectAtHeight(point, this.height(...point));

    for (const basin of this.basins) {
      nearClipped = false;
      const projected: (WaterPoint | undefined)[] = [];
      const sample = measureWater(
        basin.ring,
        (point) => {
          const position = projectAtHeight(point, this.height(...point) * (1 - this.basinSurfaceBlend.value));
          projected.push(position);
          return position;
        },
        viewport,
        { closed: true },
      );
      if (sample.visible && sample.projectedArea) {
        basin.style = chooseWaterStyle(
          { ...sample, kind: 'basin', importance: basin.feature.importance },
          basin.style,
        );
      }
      const useFullOutline = nearClipped && projected.some(Boolean);
      basin.mesh.visible = useFullOutline || (sample.visible && basin.style?.mode === 'fill');
      basin.symbol.visible = sample.visible && !useFullOutline && basin.style?.mode === 'symbol';
      if (useFullOutline) basin.mesh.geometry = basin.levels[basin.levels.length - 1].geometry;
      else if (basin.mesh.visible) this.selectOutline(basin, projected);
    }

    this.strokes.material.resolution.set(width, height);
    this.banks.material.resolution.set(width, height);
    const bankScale = 0.49 + 0.51 * THREE.MathUtils.smoothstep(blend, 0, 0.55);
    let strokeCount = 0,
      bankCount = 0;
    let remaining = this.projectedInk && regionalHeight && blend > 0.5 ? nearSamples : 0;
    const coverage = (p: WaterPoint, w: number) => this.channelCoverage(p, cut, blend, w, localBank, columns);
    for (const channel of this.channels) {
      const sample = measureWater(channel.points, project, viewport);
      if (!sample.visible || !sample.visibleLength) continue;
      const attached = Boolean(channel.feature.connections?.length);
      channel.style = chooseWaterStyle(
        { ...sample, kind: 'channel', importance: channel.feature.importance, attached },
        channel.style,
      );
      if (channel.style.mode === 'hidden') continue;
      for (let i = 1; i < channel.points.length; i++) {
        const a = channel.points[i - 1],
          b = channel.points[i];
        const local = measureWater(
          [a, b],
          project,
          viewport,
          this.projectedInk ? {} : { channelWidth: channel.width },
        );
        if (!local.visibleLength) continue;
        // At regional scale keep one narrow pen instead of a thick flat
        // ribbon. Let the actual banks take over at the relief handoff.
        const width = local.width * bankScale;
        const style = this.projectedInk
          ? undefined
          : chooseWaterStyle(
              { ...local, width, kind: 'channel', importance: 'major' },
              channel.styles[i - 1],
            );
        channel.styles[i - 1] = style;
        const bankWeight = style?.bankWeight ?? 0;
        // On a tilted sheet a long chord can pass below a shoulder even
        // when both endpoints sit above the river. Follow the surface at
        // screen resolution and feather the line into the modelled bed.
        let start = a;
        let startCoverage = coverage(a, channel.width);
        const endCoverage = coverage(b, channel.width);
        if (startCoverage <= 0 && endCoverage <= 0) continue;
        const extras = Math.min(remaining, 15, Math.floor(local.visibleLength / 4));
        remaining -= extras;
        let startHeight = channelHeight(start, channel.heights[i - 1]);
        for (let k = 1; k <= extras + 1; k++) {
          const t = k / (extras + 1);
          const end: WaterPoint = k > extras ? b : [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
          const alpha = k > extras ? endCoverage : coverage(end, channel.width);
          const y = channelHeight(end, k > extras ? channel.heights[i] : this.height(...end));
          if (startCoverage > 0 || alpha > 0) {
            if (bankWeight > 0) writeReach(this.banks, bankCount++, bankWeight, end, y, alpha);
            if (bankWeight < 1) writeReach(this.strokes, strokeCount++, 1 - bankWeight, end, y, alpha);
          }
          start = end;
          startCoverage = alpha;
          startHeight = y;
        }

        function writeReach(
          batch: ReturnType<typeof lineBatch>,
          index: number,
          opacity: number,
          end: WaterPoint,
          y: number,
          alpha: number,
        ) {
          const positions = batch.buffer.array;
          const at = index * 6;
          positions[at] = start[0];
          positions[at + 1] = startHeight;
          positions[at + 2] = start[1];
          positions[at + 3] = end[0];
          positions[at + 4] = y;
          positions[at + 5] = end[1];
          batch.parameters.setXYZ(index, startCoverage * opacity, alpha * opacity, channel.width * bankScale);
        }
      }
    }

    function channelHeight([x, z]: WaterPoint, chartHeight: number) {
      // Follow the apron where the chart still draws this course.
      if (!regionalHeight || x <= cut.x || x >= cut.z || z <= cut.y || z >= cut.w) return chartHeight;
      return regionalHeight(x, z) + depthOffset;
    }

    this.strokes.geometry.instanceCount = strokeCount;
    this.strokes.mesh.visible = strokeCount > 0;
    this.strokes.buffer.needsUpdate = strokeCount > 0;
    this.strokes.parameters.needsUpdate = strokeCount > 0;
    this.banks.geometry.instanceCount = bankCount;
    this.banks.mesh.visible = bankCount > 0;
    this.banks.buffer.needsUpdate = bankCount > 0;
    this.banks.parameters.needsUpdate = bankCount > 0;
  }
}
