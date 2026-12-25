import { bindGroundCover, groundCover } from './ground-cover.ts';
import { type SurveyBounds, type SurveyEdge } from './survey.ts';
import { bindGroundMaterial, pathMargins, type GroundDetail } from './ground.ts';
import { landscapeScreenScale } from './ground-view.ts';
import { temperateGroundScans } from '../../assets/materials/nature/surfaces.ts';
import { buildHillVillage, hillVillageRise } from './hill-village.ts';
import { buildTerracedPort } from './terraced-port.ts';
import { buildOuterCanopy } from './outer-canopy.ts';
import { buildWoodlandSite } from './woodland-site.ts';
import { lightGlade } from './woodland-light.ts';
import { surfaceControls } from './surface-field.ts';
import { updateForestView } from '../renderer/vegetation.ts';
import { buildChartWoods } from './chart-woods.ts';
import { chartStand, riversideGrove } from './stand.ts';
import { compileCover, type LandCover, type WinterStand } from './cover.ts';
import { registerShelf, shelfField, shorelineCoverage, withSeaContours } from './coastal-ink.ts';
import {
  strokePlate,
  rampart,
  nearbyRamparts,
  fadeRampartShadow,
  iceInk,
  type PlateLine,
} from './plate-lines.ts';
import { buildSettlement } from './settlement.ts';
import { bindPaperDetail, paintChartPaper, paperNoise, type Bedrock, type District } from './chart-art.ts';
import * as THREE from 'three';
import { chartWidth, chartDepth, frameFor } from '../camera/frame.ts';
import { compileWater, shoreBand, type WaterFeature } from './water.ts';
import { sheetWaterDistance } from './water-sheet.ts';
import { apronWeight, reliefNormals, sampleElevation } from './relief-grid.ts';
import { siteChannelBank, siteChannels, siteRelief } from './site-relief.ts';
import { dressInstances } from '../../assets/architecture/instance-surfaces.ts';
import { buildSite } from './built-site.ts';
import type { SiteArchitecture } from '../../assets/architecture/structure.ts';
import { buildPrintedTown } from './printed-town.ts';
import { signedDistance, worldGeometry } from './geometry.ts';
import { drawWater } from '../renderer/water-surface.ts';
import type { MapPanel, Point, ReliefGrid } from '../series/atlas-types.ts';
import type { Elevation, SceneProfile, RegionalTerrain } from '../series/scene.ts';
import type { SeriesPack } from '../series/pack.ts';

// This is the data-driven scene adapter for packs without bespoke terrain.
// Geography uses the edition frame. Local diagrams use their own sheet units.
export interface ChartRecipe {
  // Ring vertices and centreline points are in source coordinates. Line widths
  // are drawing units, independent of distortion in a source plate.
  water: readonly WaterFeature[];
  cover?: readonly LandCover[];
  winterStand?: WinterStand;
  forestClimate?: (east: number, south: number) => number;
  districts?: readonly District[];
  bedrock?: Bedrock;
  // A narrow rock gorge can rise much faster than an alluvial bank.
  confinement?: (east: number, south: number) => number;
  survey?: readonly SurveyBounds[];
  strokes?: PlateLine[];
  northernEdge?: SurveyEdge;
  southernEdges?: SurveyEdge[];
  land: string;
  sea: string;
  mountain?: string;
  roof?: string;
  highlights: readonly string[];
  framing?: SceneProfile['framing'];
  relief?: (x: number, z: number) => number;
  builders?: Record<string, (panel: MapPanel, redraw?: () => void) => THREE.Object3D>;
  architecture?: Record<string, SiteArchitecture>;
  // Physical landmarks at existing atlas markers. Never replace a released plan.
  standing?: Record<string, SiteArchitecture>;
}

function worldMaterial(texture: THREE.Texture, cut: THREE.Vector4) {
  const m = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.98 });
  m.onBeforeCompile = (s) => {
    s.uniforms.cut = { value: cut };
    s.vertexShader =
      'varying vec2 xy;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nxy=position.xz;');
    s.fragmentShader =
      'uniform vec4 cut; varying vec2 xy;\n' +
      s.fragmentShader.replace(
        '#include <alphatest_fragment>',
        'if (xy.x>cut.x+0.06 && xy.y>cut.y+0.06 && xy.x<cut.z-0.06 && xy.y<cut.w-0.06) discard;',
      );
  };
  return withSeaContours(m, texture);
}

export function chartScene(pack: SeriesPack, recipe: ChartRecipe): SceneProfile {
  const { toChart } = frameFor(pack.bounds);
  const water = compileWater(
    recipe.water.map((f) => ({
      ...f,
      anchor: f.anchor && toChart(f.anchor),
      geometry:
        f.geometry.type === 'polygon'
          ? { type: 'polygon', rings: f.geometry.rings.map((r) => r.map(toChart)) }
          : { ...f.geometry, points: f.geometry.points.map(toChart) },
    })),
  );
  const band = 12,
    terrainShore = shoreBand(water, band);
  const basins = compileWater(water.features.filter((feature) => feature.geometry.type === 'polygon'));
  const basinShore = shoreBand(basins, band);
  const riverBank = shoreBand({ ...water, features: water.features.filter((f) => f.kind === 'river') }, 26);
  const cover = recipe.cover?.length
    ? compileCover(
        recipe.cover.map((area) => ({
          ...area,
          points: area.points.map(toChart),
          holes: area.holes?.map((ring) => ring.map(toChart)),
        })),
        recipe.winterStand,
      )
    : undefined;
  const localCover: typeof cover =
    cover &&
    ((x: number, z: number) => {
      const zone = cover(x, z);
      if (zone.kind || zone.winter !== undefined) return zone;
      const weight = riversideGrove(x, z, -riverBank(x, z));
      return weight > 0 ? { kind: 'forest' as const, weight } : zone;
    });
  const [w, d] = [120, 90];
  function standingModel(architecture: SiteArchitecture, dry: Elevation, height: Elevation) {
    const colors = {
      stone: '#b9ab8b',
      wood: '#593b24',
      green: '#466433',
      light: '#f8dfa1',
      soil: '#a58359',
      roof: recipe.roof ?? '#634231',
    };
    const model = buildSite({ colors, pieces: [], paths: [] }, dry, height, architecture);
    model.name = 'Illustrated settlement';
    return model;
  }
  const mountain = recipe.mountain;
  const strokes = recipe.strokes?.map((line) => ({ ...line, points: line.points.map(toChart) }));
  const iceBuilt = { value: 0 };
  const barriers = new WeakSet<THREE.Group>();
  const undressed = new WeakMap<RegionalTerrain, () => void>();
  const groundLayers = new WeakMap<RegionalTerrain, { ground: GroundDetail; bounds: THREE.Box3 }>();
  const openWoods = new WeakMap<
    RegionalTerrain,
    (places: readonly MapPanel[], roads: readonly (readonly Point[])[]) => THREE.Group
  >();
  const heightAt = (x: number, z: number) => {
    const dry = -terrainShore(x, z);
    if (dry < 0) return Math.max(-1.5, 0.35 * dry);
    const bankWidth = dry >= 9 ? 9 : 9 - 7 * (recipe.confinement?.(x, z) ?? 0);
    return (
      Math.min(1, dry * 0.24) + (recipe.relief?.(x, z) ?? 0) * THREE.MathUtils.smoothstep(dry, 0, bankWidth)
    );
  };
  const gradients = new WeakMap<ReliefGrid, ReliefGrid[]>();
  function surfaceNormals(grid: ReliefGrid) {
    const cached = gradients.get(grid);
    if (cached) return cached;
    const surface = worldGeometry(grid);
    const normal = surface.getAttribute('normal');
    const fields = [0, 1, 2].map((component) => ({
      columns: grid.columns,
      rows: grid.rows,
      heights: grid.heights.map((_, i) => normal.getComponent(i, component)),
    }));
    surface.dispose();
    gradients.set(grid, fields);
    return fields;
  }
  function build(
    panel: MapPanel | undefined,
    origin: Point,
    scale: number,
    grid: ReliefGrid,
    texture: THREE.Texture,
    redraw?: () => void,
    roads?: readonly (readonly Point[])[],
  ): RegionalTerrain {
    const close = Boolean(panel?.approach || panel?.town || panel?.geography?.kind === 'city');
    // At the narrowest channels both columns of the coarse mesh can fall
    // on dry ground. Resolve the original signed bed on a finer lattice
    // near banks without increasing the cost of a city or an inland patch.
    let bankNearby = false;
    if (!panel && mountain) {
      for (let j = 9; j < d && !bankNearby; j += 12)
        for (let i = 6; i < w; i += 12) {
          if (Math.abs(terrainShore(origin[0] + i, origin[1] + j)) < 9) {
            bankNearby = true;
            break;
          }
        }
    }
    // Resolve small summits on a third-unit grid even when the sheet has
    // no river. Keep settlements and the low plains on their usual lattice.
    let highland = false;
    if (!panel && mountain && !bankNearby && recipe.relief) {
      for (let j = 6; j < d && !highland; j += 8)
        for (let i = 6; i < w; i += 8) {
          if (recipe.relief(origin[0] + i, origin[1] + j) > 4) {
            highland = true;
            break;
          }
        }
    }
    const columns = bankNearby || highland ? 360 : close ? 288 : 180;
    const mesh = new THREE.PlaneGeometry(w, d, columns, columns * 0.75)
      .rotateX(-Math.PI / 2)
      .translate(w / 2, 0, d / 2);
    const p = mesh.getAttribute('position'),
      target = p.clone();
    const attributes = new Float32Array(p.count * 4),
      uv = mesh.getAttribute('uv');
    let controls: THREE.DataTexture | undefined;
    const groundMask = mountain ? new Float32Array(p.count * 4) : undefined;
    const bank =
      panel?.terrain.some((shape) => shape.tone === 'river' || shape.tone === 'water') &&
      sheetWaterDistance(panel);
    const released = panel?.approach?.site;
    const architecture = released && recipe.architecture?.[panel.id];
    const site = released && architecture?.grade ? architecture.grade(released) : released;
    const town =
      panel &&
      recipe.roof &&
      !recipe.builders?.[panel.id] &&
      (panel.profile === 'city' || panel.geography?.kind === 'city' || panel.schematicTown);
    const center =
      (panel && recipe.framing?.[panel.id]?.anchor) ||
      ((panel?.profile === 'coast' ? [81, 45] : [w / 2, d / 2]) as Point);
    const setting = town && cover?.(origin[0] + center[0] * scale, origin[1] + center[1] * scale);
    const siteLevel =
      town || site ? heightAt(origin[0] + center[0] * scale, origin[1] + center[1] * scale) / scale : 0;
    const form = panel?.approach?.form;
    const printed = panel?.town;
    const port = form === 'citadel' || form === 'terraces';
    const tidal = printed?.waterReturn && [...printed.shore, ...printed.waterReturn];
    const summits = printed?.sites.filter((s) => s.kind !== 'gate');
    const chartHeight = (x: number, z: number) =>
      sampleElevation(grid, (origin[0] + x * scale) / chartWidth, (origin[1] + z * scale) / chartDepth) /
      scale;
    // A site mesh can have 62,713 vertices. Its beach and channel ramps
    // saturate within eight local units. Sample only that band for relief,
    // retaining exact, unrestricted distances for settlement placement.
    const bounded = 8 * scale <= band;
    const shore = bounded ? terrainShore : water.shoreDistance;
    const basin = bounded ? basinShore : basins.shoreDistance;
    const chartBank = (x: number, z: number) => -shore(origin[0] + x * scale, origin[1] + z * scale) / scale;
    const relief =
      site &&
      siteRelief(
        site,
        siteChannelBank(
          water,
          origin,
          scale,
          chartBank,
          (x, z) => -basin(origin[0] + x * scale, origin[1] + z * scale) / scale,
          w,
          d,
        ),
        siteLevel,
        recipe.sea,
      );
    const channels =
      mountain && !printed && !port && siteChannels(water, origin, scale, relief?.bank || chartBank, w, d);
    const channelInk = channels && new Float32Array(p.count);
    const apronLevel = (x: number, z: number, local: number) => {
      const parent = chartHeight(x, z);
      const apron = apronWeight(x, z, w, d);
      const joined = THREE.MathUtils.lerp(parent, local, apron);
      if (!channels || joined <= local || local >= 0 || apron === 1) return joined;
      // The low-resolution chart can miss the channel floor. Cut the
      // registered bed sooner than the adjacent dry hillsides.
      const edge = Math.min(x, w - x, z, d - z);
      const course = channels(x, z) * THREE.MathUtils.smoothstep(edge, 0, 6);
      return THREE.MathUtils.lerp(joined, local, course);
    };
    const height = (x: number, z: number) => {
      if (relief) return apronLevel(x, z, relief.level(x, z));
      const east = origin[0] + x * scale,
        south = origin[1] + z * scale;
      const parent = heightAt(east, south) / scale;
      const edge = Math.min(x, w - x, z, d - z);
      let local = bank
        ? THREE.MathUtils.lerp(
            parent,
            Math.max(-1.5, Math.min(1, bank(x, z) * 0.45)),
            THREE.MathUtils.smoothstep(edge, 0, 12),
          )
        : parent;
      if (port) {
        const coast = -shore(east, south) / scale;
        const rise = THREE.MathUtils.smoothstep(coast, 0, 8);
        const level =
          THREE.MathUtils.clamp(0.32 * coast, -1.8, 0.72) +
          rise *
            (Math.max(0.2, siteLevel - 0.85) +
              0.1 * paperNoise(x * 0.22, z * 0.22) +
              0.14 * paperNoise(x * 0.09, z * 0.09) +
              0.54 * Math.exp(-((x - 72) ** 2 + (z - 50) ** 2) / 220));
        return THREE.MathUtils.lerp(chartHeight(x, z), level, apronWeight(x, z, w, d));
      }
      if (printed) {
        // The broad chart bank is drawn for reading at a distance. Rebuild
        // the finer inlet and hill slopes together. Ease back to the chart
        // near the *tile* edge, never along the fortifications.
        const shore = tidal ? -signedDistance(tidal, x, z) : local;
        const coast = THREE.MathUtils.smoothstep(shore, 0, 2.1);
        let level =
          THREE.MathUtils.clamp(0.56 * shore, -2, 0.96) +
          coast * (0.12 * paperNoise(x * 0.23, z * 0.23) + 0.2 * paperNoise(x * 0.084, z * 0.084));
        for (const site of summits ?? []) {
          const dx = x - site.at[0],
            dz = z - site.at[1];
          level += Math.exp(-(dx * dx + dz * dz) / 83) * (site.kind === 'keep' ? 3.2 : 2.4) * coast;
        }
        const outside = -signedDistance(printed.wall, x, z);
        const settle = THREE.MathUtils.smoothstep(outside, 1, 25);
        if (shore > 0)
          level +=
            settle *
            THREE.MathUtils.smoothstep(shore, 1, 16) *
            Math.min(5, Math.max(0, chartHeight(x, z) - level));
        return THREE.MathUtils.lerp(chartHeight(x, z), level, THREE.MathUtils.smoothstep(edge, 0, 14));
      }
      if (mountain) {
        // Keep short, broken facets for rock. Open ground rolls in long
        // asymmetric swales, leaving individual stems to the material.
        const rock = THREE.MathUtils.smoothstep(parent * scale, 1.25, 3.7);
        const drift = paperNoise(east * 0.052 + 7, south * 0.068 - 3);
        const roll = paperNoise(east * 0.128 + drift, south * 0.173 - drift);
        const roughness =
          (0.53 * drift + 0.28 * roll + 0.068 * paperNoise(east * 0.46, south * 0.39)) * (1 - rock) +
          rock * (0.55 * paperNoise(east * 1.3, south * 1.3) + 0.16 * paperNoise(east * 3.2, south * 3.2));
        local += roughness * THREE.MathUtils.smoothstep(local, 0.08, 1.8);
        if (!panel && local > 0.08) {
          // Give an incised river a low alluvial bench and gentler spurs.
          // Leave the bed, registered ridges outside the valley, and all
          // authored site grades alone. Return to the parent at the rim.
          const distance = -riverBank(east, south);
          if (distance > 0 && distance < 26) {
            const shoulder =
              distance *
              (0.22 +
                0.008 * distance +
                0.076 * roll +
                0.068 * drift +
                5.8 * (recipe.confinement?.(east, south) ?? 0));
            const cut = Math.min(local, shoulder);
            local = THREE.MathUtils.lerp(cut, local, THREE.MathUtils.smoothstep(distance, 16, 26));
          }
        }
        // Soften the occupied hillside. Leave the bed and outer edge intact.
        if (town && panel?.geography?.mark !== 'site' && siteLevel > 0.5 && local > 0.5) {
          const radius = Math.hypot((x - center[0]) / 49, (z - center[1]) / 34);
          const grade =
            (1 - THREE.MathUtils.smoothstep(radius, 0.52, 1.12)) * THREE.MathUtils.smoothstep(local, 0.5, 3);
          local = THREE.MathUtils.lerp(local, siteLevel, grade * 0.84);
        }
        if (form === 'hill-village' || form === 'meadow') {
          const bankDistance = -shore(east, south) / scale;
          local +=
            hillVillageRise(x - center[0], z - center[1]) * THREE.MathUtils.smoothstep(bankDistance, 0, 7);
        }
        return apronLevel(x, z, local);
      }
      return local;
    };
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      p.setY(i, chartHeight(x, z));
      target.setY(i, height(x, z));
      attributes[i * 4 + 3] = printed
        ? THREE.MathUtils.smoothstep(Math.min(x, w - x, z, d - z), 0, 11)
        : mountain
          ? apronWeight(x, z, w, d)
          : 1;
      if (port) {
        const bank = chartBank(x, z);
        // Shore sand belongs on land only. Leave the chart sea intact
        // under the lip where the modeled water fades back to paper.
        const sand = new THREE.Color('#c99d70').lerp(
          new THREE.Color('#eecb8f'),
          1 - THREE.MathUtils.smoothstep(bank, 0.2, 3),
        );
        const warmer =
          THREE.MathUtils.smoothstep(bank, 0, 1.2) *
          (1 - THREE.MathUtils.smoothstep(Math.hypot((x - 69) / 51, (z - 52) / 32), 0.66, 1.25));
        const tint = new THREE.Color(bank < 0 ? recipe.sea : recipe.land);
        tint
          .lerp(sand, warmer * 0.86)
          .multiplyScalar(1 + 0.16 * paperNoise(x * 0.11, z * 0.11))
          .toArray(attributes, i * 4);
      }
      if (printed) {
        const shore = tidal ? -signedDistance(tidal, x, z) : height(x, z);
        const inside = THREE.MathUtils.smoothstep(signedDistance(printed.wall, x, z), -2.3, 2.1);
        const grain = paperNoise(x * 0.53, z * 0.53) * 0.12 + paperNoise(x * 0.123, z * 0.123) * 0.16;
        const ink = new THREE.Color('#979157')
          .lerp(new THREE.Color('#b89970'), inside)
          .lerp(new THREE.Color('#d8ba88'), 1 - THREE.MathUtils.smoothstep(shore, 0, 1.5))
          .multiplyScalar(1 + grain);
        ink.toArray(attributes, i * 4);
      }
      if (relief) relief.ink(x, z, target.getY(i)).toArray(attributes, i * 4);
      if (channels && channelInk) channelInk[i] = channels(x, z);
      if (groundMask) {
        const weight = attributes[i * 4 + 3];
        const wooded = form === 'wood' || form === 'glade' || form === 'loft';
        const inside = printed ? THREE.MathUtils.smoothstep(signedDistance(printed.wall, x, z), -1, 1) : 0;
        groundMask[i * 4] = weight * (1 - 0.8 * inside);
        groundMask[i * 4 + 2] = wooded ? 0.73 : site ? 0.55 : port ? 0.91 : printed ? 0.48 : 0.08;
        groundMask[i * 4 + 3] = 1 - THREE.MathUtils.smoothstep(target.getY(i), 0, 0.7);
      }
      if (mountain)
        uv.setXY(i, (origin[0] + x * scale) / chartWidth, 1 - (origin[1] + z * scale) / chartDepth);
    }
    mesh.morphAttributes.position = [target];
    mesh.setAttribute('terrainPigment', new THREE.BufferAttribute(attributes, 4));
    // Mountain charts copy the parent normals at every vertex below.
    if (!mountain) reliefNormals(mesh);
    const details = new THREE.Group(),
      pigment = { value: 0 };
    const material = new THREE.MeshStandardMaterial({
      color: mountain ? 'white' : recipe.land,
      map: mountain ? texture : null,
      roughness: mountain ? 0.98 : 1,
    });
    if (mountain) {
      // The textured apron meets the chart at both the base and the target.
      // Interior slopes also need target normals when the relief comes up.
      const normals = mesh.getAttribute('normal').clone();
      mesh.setAttribute('position', target);
      reliefNormals(mesh);
      // Match the parent triangles' interpolated lighting along all four
      // edges. Recomputing normals on the small triangles exposes the cut.
      const [nx, ny, nz] = surfaceNormals(grid);
      const detailNormals = mesh.getAttribute('normal');
      const coarse = new THREE.Vector3(),
        detailed = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        const u = uv.getX(i),
          v = 1 - uv.getY(i);
        coarse
          .set(sampleElevation(nx, u, v), sampleElevation(ny, u, v), sampleElevation(nz, u, v))
          .normalize();
        normals.setXYZ(i, coarse.x, coarse.y, coarse.z);
        detailed.fromBufferAttribute(detailNormals, i);
        coarse.lerp(detailed, attributes[4 * i + 3]).normalize();
        detailNormals.setXYZ(i, coarse.x, coarse.y, coarse.z);
      }
      if (groundMask) {
        for (let i = 0; i < p.count; i++)
          groundMask[i * 4 + 1] = THREE.MathUtils.smoothstep(1 - detailNormals.getY(i), 0.065, 0.45);
        const paths = roads?.length
          ? pathMargins(
              roads.map((points) => ({ points, halfWidth: 0.26 })),
              1,
            )
          : undefined;
        controls = surfaceControls(
          mesh,
          groundMask,
          new THREE.Vector2(chartWidth, chartDepth),
          scale,
          (east, south) => {
            const { kind, weight, winter } = localCover?.(east, south) ?? { weight: 0 };
            const canopy = winter ?? (kind === 'forest' ? chartStand(east, south, weight) : 0);
            return { kind, weight, canopy, bedrock: recipe.bedrock?.(east, south)?.weight };
          },
          paths,
        );
        mesh.setAttribute('terrainGround', new THREE.BufferAttribute(groundMask, 4));
      }
      mesh.morphAttributes.normal = [detailNormals];
      mesh.setAttribute('position', p);
      mesh.setAttribute('normal', normals);
      bindPaperDetail(material, pigment);
      withSeaContours(material, texture, true);
    }
    const surface = new THREE.Mesh(mesh, material);
    surface.receiveShadow = true;
    const landmark = panel && recipe.builders?.[panel.id]?.(panel, redraw);
    const dry = (x: number, z: number, shoreline = water.shoreDistance) => {
      const east = origin[0] + x * scale,
        south = origin[1] + z * scale;
      const chartDry =
        Math.min(east, chartWidth - east, south, chartDepth - south, -shoreline(east, south)) / scale;
      return Math.min(chartDry, x, w - x, z, d - z, bank ? bank(x, z) : Infinity);
    };
    const sampledHeight = () => {
      const samples = {
        columns: mesh.parameters.widthSegments + 1,
        rows: mesh.parameters.heightSegments + 1,
        heights: Array.from({ length: p.count }, (_, i) => target.getY(i)),
      };
      return (x: number, z: number) => sampleElevation(samples, x / w, z / d);
    };
    const woodlandClearance = (places: readonly MapPanel[], paths: readonly (readonly Point[])[]) => {
      const lanes = pathMargins(
        paths.map((points) => ({ points, halfWidth: 0.82 })),
        5,
      );
      const [left, top] = origin;
      const settlements = places.flatMap(({ geography: g }) =>
        g?.kind === 'city' &&
        !(g.mark === 'site' && g.approximate) &&
        g.at[0] >= left - 8 &&
        g.at[0] <= left + w * scale + 8 &&
        g.at[1] >= top - 8 &&
        g.at[1] <= top + d * scale + 8
          ? [g]
          : [],
      );
      return (x: number, z: number) => {
        const east = left + x * scale,
          south = top + z * scale;
        let margin = lanes(east, south);
        for (const {
          at: [a, b],
          radius,
        } of settlements) {
          const space = THREE.MathUtils.clamp((radius ?? 5) * 0.4, 1.6, 4.2);
          margin = Math.min(margin, Math.hypot(east - a, south - b) - space);
        }
        return margin / scale;
      };
    };
    const plantWoods =
      localCover &&
      ((places: readonly MapPanel[], paths: readonly (readonly Point[])[], canopyPad = 0) => {
        const clear = woodlandClearance(places, paths);
        const { widthSegments: nx, heightSegments: nz } = mesh.parameters;
        const localHeight = sampledHeight();
        const floor = (x: number, z: number) =>
          x < 0 || z < 0 || x > w || z > d ? chartHeight(x, z) : localHeight(x, z);
        const growth =
          groundMask &&
          ((x: number, z: number) => {
            if (x < 0 || z < 0 || x > w || z > d) return 0;
            const k = 4 * (Math.round((z / d) * nz) * (nx + 1) + Math.round((x / w) * nx));
            // The surface field already excludes snow and water. Keep grass off
            // mixed scree too, even when its nearest control still includes soil.
            return groundMask[k + 1] > 0.46 ? 0 : groundMask[k + 3];
          });
        // The parent terrain supports crowns that straddle a small sheet.
        // Only actual water, roads and settlements should cut this stand.
        return buildChartWoods(
          origin,
          scale,
          localCover,
          floor,
          (x, z) => Math.min(clear(x, z), canopyPad ? chartBank(x, z) : dry(x, z, terrainShore)),
          growth,
          recipe.forestClimate,
          canopyPad,
          recipe.winterStand,
        );
      });
    // The ice and everything fastened to it use the same sampled surface.
    const spans = strokes && !printed && nearbyRamparts(strokes, origin, scale, w, d);
    const localHeight = site || (spans && spans.length) ? sampledHeight() : height;
    const floor = (x: number, z: number) =>
      x < 0 || z < 0 || x > w || z > d ? chartHeight(x, z) : localHeight(x, z);
    const bankAt = (x: number, z: number) =>
      -water.shoreDistance(origin[0] + x * scale, origin[1] + z * scale) / scale;
    const wall = spans && spans.length ? rampart(spans, origin, scale, bankAt, floor) : undefined;
    if (printed && recipe.roof) details.add(buildPrintedTown(printed, recipe.roof, height));
    else if (landmark) details.add(landmark);
    else if (site && relief) {
      // Sample the same triangle heights the GPU sees. Thin raised paths can
      // otherwise sink behind an interpolated shoulder on a steep slope.
      details.add(buildSite(site, relief.bank, floor, architecture, { crest: wall?.crest }));
      if (architecture?.surroundings)
        details.add(architecture.surroundings({ height: floor, dry: bankAt, crest: wall?.crest }));
    } else if (port) details.add(buildTerracedPort(center, dry, height, form));
    else if (form === 'wood' || form === 'glade' || form === 'loft') {
      const rootHeight = sampledHeight();
      details.add(buildWoodlandSite(center, dry, rootHeight, form));
      if (cover) {
        const clear = woodlandClearance([], roads ?? []);
        const clearance = (x: number, z: number) => {
          const east = origin[0] + x * scale,
            south = origin[1] + z * scale;
          const bank =
            Math.min(east, chartWidth - east, south, chartDepth - south, -water.shoreDistance(east, south)) /
            scale;
          return Math.min(bank, clear(x, z));
        };
        details.add(
          buildOuterCanopy(
            cover,
            origin,
            scale,
            (x, z) => (x < 0 || x > w || z < 0 || z > d ? chartHeight(x, z) : rootHeight(x, z)),
            clearance,
          ),
        );
      }
    } else if (form === 'hill-village') {
      const local = ([x, z]: Point): Point => [(x - origin[0]) / scale, (z - origin[1]) / scale];
      const roads = panel?.junction;
      details.add(
        buildHillVillage(
          center,
          dry,
          height,
          roads && {
            bridge: roads.bridge.map(local),
            southRoad: roads.southRoad.map(local),
          },
        ),
      );
    } else if (form === 'meadow') {
      /* Site on the early chart, before the inhabited bank is described. */
    } else if (panel?.geography && !panel.approach && !printed && recipe.standing?.[panel.id]) {
      details.add(standingModel(recipe.standing[panel.id], dry, sampledHeight()));
    } else if (
      plantWoods &&
      panel?.geography?.mark === 'site' &&
      panel.geography.approximate &&
      setting &&
      setting.kind === 'forest'
    ) {
      // A printed woodland marker does not imply a town or a clearing.
      details.add(plantWoods([panel], roads ?? [], 6));
    } else if (panel && recipe.roof && town) {
      const streets = roads?.map((path) =>
        path.map(([x, z]): Point => [(x - origin[0]) / scale, (z - origin[1]) / scale]),
      );
      details.add(
        buildSettlement(
          panel.id,
          center,
          recipe.roof,
          dry,
          sampledHeight(),
          panel.geography?.mark,
          setting || undefined,
          streets,
          panel.geography?.vernacular,
        ),
      );
    } else if (plantWoods && (panel?.anchor || panel?.geography)) {
      const woods = plantWoods([panel], roads ?? []);
      if (woods.children.length) details.add(woods);
    }
    if (wall) {
      details.add(wall);
      barriers.add(details);
      if (mountain && !architecture?.crestRise) fadeRampartShadow(material);
    }
    const cut = new THREE.Vector4(...origin, origin[0] + w * scale, origin[1] + d * scale);
    const crestRise = architecture?.crestRise;
    const crest = wall?.crest(center[0]);
    const skyline = crest && crestRise ? { x: center[0], y: crest.y + crestRise, z: crest.z } : undefined;
    const patch = {
      surface,
      water: drawWater(mesh, pigment, {
        origin,
        scale,
        network: water,
        channelInk: channelInk || undefined,
        substrate: recipe.land,
      }),
      details,
      cut,
      pigment,
      height,
      skyline,
    };
    if (!panel && plantWoods) openWoods.set(patch, plantWoods);
    if (
      (site || details.children[0]?.name === 'Illustrated settlement') &&
      details.children[0] instanceof THREE.Group
    ) {
      const model = details.children[0];
      undressed.set(patch, () => dressInstances(model, redraw));
      const coverInk = mountain && groundCover(model, mesh);
      if (coverInk) {
        mesh.setAttribute('groundCover', coverInk);
        bindGroundCover(material);
      }
    }
    if (groundMask) {
      // Use the height of this site. A fixed atlas-wide altitude can be
      // above the eye during a descent and turn off the ground scans.
      const level = height(center[0], center[1]) * scale;
      const bounds = new THREE.Box3(
        new THREE.Vector3(cut.x, level - 1, cut.y),
        new THREE.Vector3(cut.z, level + 1, cut.w),
      );
      const ground = bindGroundMaterial(
        material,
        temperateGroundScans,
        new THREE.Vector2(chartWidth, chartDepth),
        redraw,
        undefined,
        scale,
        controls,
      );
      groundLayers.set(patch, { ground, bounds });
    }
    if (form === 'glade' || form === 'loft') {
      lightGlade(details, material, new THREE.Vector3(center[0], height(...center), center[1]), pigment);
    }
    if (strokes?.length) iceInk(material, strokes, iceBuilt, origin, scale);
    return patch;
  }
  return {
    overviewWidth: recipe.survey && Math.min(chartWidth, Math.max(...recipe.survey.map((b) => b[2])) + 40),
    id: pack.id,
    bounds: pack.bounds,
    assets: pack.requires,
    sheetSize: [w, d],
    framing: recipe.framing ?? {},
    cityContext: [112, 88],
    cityFrame: (radius = 10) => ({ fit: 0.7, streets: true, scale: Math.min(0.16, radius * 0.027) }),
    principal: new Set(recipe.highlights),
    worldMaterial(texture, cut) {
      const map = worldMaterial(texture, cut);
      return strokes?.length ? iceInk(map, strokes, iceBuilt) : map;
    },
    updateDetail(patch, camera, cssHeight, filter, enabled) {
      iceBuilt.value = cssHeight && patch.details.visible && barriers.has(patch.details) ? 1 : 0;
      if (enabled && cssHeight && patch.pigment.value > 0.98 && undressed.has(patch)) {
        undressed.get(patch)!();
        undressed.delete(patch);
      }
      updateForestView(patch.details, camera, cssHeight);
      const entry = groundLayers.get(patch);
      if (!entry) return;
      const pixels = landscapeScreenScale(camera, entry.bounds, cssHeight);
      entry.ground.update(pixels * patch.pigment.value, filter, enabled);
    },
    channelCoverage([x, z], cut, blend, width = Infinity, _localBank, columns = 180) {
      if (x <= cut.x || x >= cut.z || z <= cut.y || z >= cut.w) return 1;
      const coverage = apronWeight(x - cut.x, z - cut.y, cut.z - cut.x, cut.w - cut.y) * blend;
      // The bed's shader also feathers its coverage. Keep the chart stroke
      // solid until the regional water underneath is substantially opaque.
      // A creek narrower than one grid cell can miss every bed vertex.
      // Keep its drawn centreline until the patch resolves both banks.
      const cells = width / ((cut.z - cut.x) / columns);
      return 1 - THREE.MathUtils.smoothstep(coverage, 0.72, 0.94) * THREE.MathUtils.smoothstep(cells, 1.5, 3);
    },
    createWorldArt(adaptive = true) {
      const canvas = document.createElement('canvas');
      // Render the same continuous height, floodplain and forest fields
      // through the sheet edge. The extra band covers the desktop frame.
      const pad = adaptive && recipe.survey ? 128 : 0;
      canvas.width = (chartWidth + pad * 2) * 2;
      canvas.height = (chartDepth + pad * 2) * 2;
      const ctx = canvas.getContext('2d')!;
      ctx.scale(2, 2);
      ctx.translate(pad, pad);
      const coasts = water.features.filter((f) => f.kind === 'coast');
      ctx.fillStyle = coasts.length ? recipe.sea : recipe.land;
      ctx.fillRect(-pad, -pad, chartWidth + 2 * pad, chartDepth + 2 * pad);
      for (const f of water.features) {
        if (f.geometry.type !== 'polygon') {
          if (!adaptive) {
            ctx.beginPath();
            ctx.moveTo(...f.geometry.points[0]);
            for (const point of f.geometry.points.slice(1)) ctx.lineTo(...point);
            ctx.strokeStyle = recipe.sea;
            ctx.lineWidth = f.geometry.width;
            ctx.stroke();
          }
          continue;
        }
        if (adaptive && f.kind === 'lake') continue;
        ctx.fillStyle = f.kind === 'coast' || f.kind === 'island' ? recipe.land : recipe.sea;
        ctx.beginPath();
        for (const ring of f.geometry.rings) {
          ctx.moveTo(...ring[0]);
          for (const p of ring.slice(1)) ctx.lineTo(...p);
          ctx.closePath();
        }
        ctx.fill('evenodd');
      }
      let shelf: Uint8Array | undefined, shore: Uint8Array | undefined;
      if (coasts.length) {
        const mask = document.createElement('canvas');
        mask.width = canvas.width;
        mask.height = canvas.height;
        const ink = mask.getContext('2d')!;
        ink.scale(2, 2);
        ink.translate(pad, pad);
        for (const f of water.features) {
          if (f.geometry.type !== 'polygon' || f.kind === 'lake') continue;
          ink.globalCompositeOperation = f.kind === 'inlet' ? 'destination-out' : 'source-over';
          ink.beginPath();
          for (const ring of f.geometry.rings) {
            ink.moveTo(...ring[0]);
            for (const pt of ring.slice(1)) ink.lineTo(...pt);
            ink.closePath();
          }
          ink.fill('evenodd');
        }
        const raster = ink.getImageData(0, 0, mask.width, mask.height);
        shelf = shelfField(raster.data, mask.width, mask.height, 2);
        shore = shorelineCoverage(raster.data, mask.width, mask.height);
      }
      const forest = mountain
        ? paintChartPaper(
            ctx,
            {
              land: recipe.land,
              sea: recipe.sea,
              mountain,
              districts: recipe.districts,
              bedrock: recipe.bedrock,
              winterStand: recipe.winterStand,
            },
            recipe.relief ?? (() => 0),
            cover,
            water.features.map((f) => f.geometry),
            shelf,
            pad,
          )
        : undefined;
      if (strokes) strokePlate(ctx, strokes);
      if (shelf) registerShelf(canvas, shelf, shore, undefined, forest, pad);
      const grid = {
        columns: 321,
        rows: 193,
        heights: Array.from({ length: 321 * 193 }, (_, i) =>
          heightAt(((i % 321) * chartWidth) / 320, (Math.floor(i / 321) * chartDepth) / 192),
        ),
      };
      return {
        canvas,
        grid,
        water,
        relief: recipe.relief,
        cityCoast: () => undefined,
        hillside: (left, top, step) => (i, j) => heightAt(left + i * step, top + j * step),
      };
    },
    buildRegionalTerrain: (panel, origin, scale, grid, texture, _inset, _coast, roads, redraw) =>
      build(panel, origin, scale, grid, texture, redraw, roads),
    buildOpenTerrain: (x, z, grid, texture) => build(undefined, [x - w / 2, z - d / 2], 1, grid, texture),
    populateLandscape(terrain, places, { grid, roads, redraw }) {
      groundLayers.get(terrain)?.ground.onReady(redraw);
      const { x: left, y: top, z: right, w: bottom } = terrain.cut;
      const plant = openWoods.get(terrain);
      if (plant) {
        const woods = plant(places, roads);
        if (woods.children.length) terrain.details.add(woods);
        openWoods.delete(terrain);
      }
      for (const obj of [terrain.surface, terrain.water]) obj.position.set(left, 0, top);
      // A small island opens on the continuous landscape sheet. Its marker
      // and shoreline stay in chart coordinates as the sheet recentres.
      const islands: THREE.Group[] = [];
      for (const panel of places) {
        const arch = recipe.standing?.[panel.id];
        if (!arch || panel.geography?.kind !== 'island' || !panel.anchor || panel.approach || panel.town)
          continue;
        const [x, z] = panel.anchor.at;
        if (x < left + 4 || x > right - 4 || z < top + 4 || z > bottom - 4) continue;
        const scale = 0.52,
          u = x - (w / 2) * scale,
          v = z - (d / 2) * scale;
        const model = standingModel(
          arch,
          (a, b) => -water.shoreDistance(u + a * scale, v + b * scale) / scale,
          (a, b) => terrain.height(u + a * scale - left, v + b * scale - top) / scale,
        );
        model.position.set(u - left, 0, v - top);
        model.scale.setScalar(scale);
        islands.push(model);
        terrain.details.add(model);
      }
      if (islands.length)
        undressed.set(terrain, () => islands.forEach((model) => dressInstances(model, redraw)));
      // Routes and waypoints arrive in chart coordinates after this call.
      for (const obj of terrain.details.children) {
        obj.position.x += left;
        obj.position.z += top;
      }
      const height = terrain.height;
      terrain.height = (x, z) =>
        x < left || x > right || z < top || z > bottom
          ? sampleElevation(grid, x / chartWidth, z / chartDepth)
          : height(x - left, z - top);
    },
  };
}
