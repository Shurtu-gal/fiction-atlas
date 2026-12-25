import type * as THREE from 'three';
import type { MapPanel, Point, ReliefGrid } from './atlas-types.ts';
import type { WaterNetwork } from '../terrain/water.ts';

export type Elevation = (x: number, z: number) => number;
export interface RegionalTerrain {
  surface: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  details: THREE.Group;
  water: THREE.Mesh;
  cut: THREE.Vector4;
  lake?: RegionalTerrain;
  isBasin?: boolean;
  skyline?: { x: number; y: number; z: number };
  pigment: { value: number };
  height: Elevation;
}
export type LocalField = (
  left: number,
  top: number,
  step: number,
  count: number,
) => (i: number, j: number) => number;
export interface WorldArt {
  canvas: HTMLCanvasElement;
  grid: ReliefGrid;
  relief?: Elevation;
  water: WaterNetwork;
  cityCoast(origin: Point, scale: number): ReliefGrid | undefined;
  hillside: LocalField;
}
export interface Framing {
  anchor?: Point;
  scale?: number;
  focus?: Point;
  fit?: number;
  pointFit?: number;
  pin?: boolean;
  streets?: boolean;
  reach?: number;
  region?: number | Point;
  localBounds?: readonly [number, number, number, number];
  crossings?: Readonly<Record<string, Point>>;
}
export interface SceneLandmark {
  object: THREE.Object3D;
  placeAbove(ground: Elevation): void;
}

export interface SceneProfile {
  id: string;
  bounds: readonly number[];
  // A partial chart can retain space for panning beyond its last sheet.
  overviewWidth?: number;
  sheetSize: Point;
  assets: readonly string[];
  principal: ReadonlySet<string>;
  cityPlans?: ReadonlySet<string>;
  preparePlans?(panels: readonly MapPanel[], volume: string, checkpoint: string): readonly MapPanel[];
  framing: Readonly<Record<string, Framing>>;
  // Chart units to include on first selection before showing local streets.
  cityContext?: Point;
  cityFrame?(radius?: number): Framing;
  waterfront?: { city: string; anchor: Point; scale: number; hill: string; relief: Point };
  alternateLabels?: Readonly<Record<string, string>>;
  buildLandmark?(model: string): SceneLandmark | undefined;
  createWorldArt(adaptive?: boolean): WorldArt;
  channelCoverage?(
    point: Point,
    cut: THREE.Vector4,
    blend: number,
    width?: number,
    localBank?: boolean,
    columns?: number,
  ): number;
  worldMaterial(texture: THREE.Texture, cut: THREE.Vector4): THREE.MeshStandardMaterial;
  buildOpenTerrain(
    x: number,
    z: number,
    grid: ReliefGrid,
    texture: THREE.Texture,
    sample: LocalField,
  ): RegionalTerrain;
  buildRegionalTerrain(
    panel: MapPanel,
    origin: Point,
    scale: number,
    grid: ReliefGrid,
    texture: THREE.Texture,
    inset: boolean,
    coast?: ReliefGrid,
    roads?: readonly (readonly Point[])[],
    redraw?: () => void,
  ): RegionalTerrain;
  populateLandscape(
    terrain: RegionalTerrain,
    places: readonly MapPanel[],
    context: {
      grid: ReliefGrid;
      texture: THREE.Texture;
      roads: readonly (readonly Point[])[];
      redraw: () => void;
    },
  ): void;
  routeHeight?(panel: MapPanel, height: Elevation): Elevation;
  markerHeight?(panel: MapPanel, at: Point, height: Elevation): Elevation;
  updateDetail?(
    patch: RegionalTerrain,
    camera: THREE.PerspectiveCamera,
    height: number,
    filter: number,
    textures: boolean,
  ): void;
}
