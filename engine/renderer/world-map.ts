import { drawRoute } from './route-ink.ts';
import * as THREE from 'three';
import type {
  AtlasEntry,
  MapPanel as Panel,
  Point,
  ReliefGrid,
  MapSnapshot as Snapshot,
} from '../series/atlas-types.ts';
import type { SceneProfile, WorldArt, RegionalTerrain, SceneLandmark } from '../series/scene.ts';
import { WaterInk } from './water-ink.ts';
import { chartWidth as worldWidth, chartDepth as worldDepth } from '../camera/frame.ts';
import { bearing, pitchFor, distanceFor } from '../camera/pose.ts';
import { makeClouds } from '../reading/reading-clouds.ts';
import {
  discoveryAreas,
  insideDiscovery,
  mergeDiscovery,
  type CloudDiscovery,
  type DiscoveryArea,
} from '../reading/map-discovery.ts';
import { MapLettering } from './map-lettering.ts';
import { along, type MapName } from '../reading/chart-names.ts';
import { sampleElevation } from '../terrain/relief-grid.ts';
import { signedDistance, buildingTop } from '../terrain/geometry.ts';
import { outsideSurvey } from '../terrain/outside.ts';
import { registerOutside } from '../terrain/coastal-ink.ts';
import { horizonGeometry } from '../terrain/horizon.ts';
import { landscapeLight, shadowAnchor } from './landscape-light.ts';

const landscapeScale = 0.52;
const winterAir = new THREE.Color(0xa8bed9);
const insetCenter: Point = [1500, 300];
const terrainThreshold = 155;
type Pose = { x: number; y: number; z: number; distance: number; yaw: number; pitch?: number };
type View = 'world' | 'region' | 'terrain' | 'inset';
type Flight = {
  from: Pose;
  to: Pose;
  fromPitch: number;
  toPitch: number;
  started: number;
  duration: number;
  returning: boolean;
};
type ScreenPoint = { x: number; y: number };
type MapPointer = { point: ScreenPoint; orbit: boolean; touch: boolean };
type Rect = { left: number; top: number; right: number; bottom: number };

type Label = {
  element: HTMLElement;
  point: THREE.Vector3;
  ids: readonly string[];
  panel?: string;
  anchor: boolean;
  priority: number;
  stem?: HTMLElement;
  dot?: HTMLElement;
  pin?: boolean;
  secondary?: boolean;
  sheet?: Panel;
};

function hasTerrain(panel: Panel) {
  return Boolean(panel.terrain.length || panel.schematicTown || panel.approach?.site);
}

function drawFormation(entry: AtlasEntry, point: Point, height: (x: number, z: number) => number) {
  const figures = new THREE.Group();
  const traveller = entry.kind === 'character';
  const coats = new THREE.MeshStandardMaterial({
    color: entry.condition === 'fallen' ? 0x584c42 : traveller ? 0x215868 : 0x9c4439,
  });
  const silver = new THREE.MeshStandardMaterial({ color: 0xcdab7a, roughness: 0.72 });
  const body = new THREE.CylinderGeometry(0.3, 0.48, 1.15, 8);
  const head = new THREE.SphereGeometry(0.31, 10, 8);
  const collar = new THREE.CylinderGeometry(0.22, 0.43, 0.29, 8);
  const base = new THREE.CylinderGeometry(0.45, 0.52, 0.16, 10);
  const count = traveller ? 1 : (entry.figures ?? 3);
  for (let i = 0; i < count; i++) {
    const x = point[0] + (i - (count - 1) / 2) * 1.38;
    const z = point[1] + (traveller ? 1.24 : 2.45) + (i % 2) * 0.75;
    const soldier = new THREE.Group();
    const coat = new THREE.Mesh(body, coats);
    coat.position.y = 0.69;
    coat.castShadow = true;
    const helmet = new THREE.Mesh(head, silver);
    helmet.position.y = 1.48;
    const shoulder = new THREE.Mesh(collar, coats);
    shoulder.position.y = 1.24;
    const stand = new THREE.Mesh(base, silver);
    stand.position.y = 0.08;
    soldier.add(coat, helmet, shoulder, stand);
    const ground = height(x, z);
    if (ground < 0) continue;
    soldier.position.set(x, ground + 0.035, z);
    if (entry.condition === 'fallen') soldier.rotation.x = Math.PI / 2;
    figures.add(soldier);
  }
  return figures;
}

function drawArea([x, z]: Point, radius: number, height: (x: number, z: number) => number) {
  const ring = new THREE.RingGeometry(radius - 0.33, radius, 72);
  ring.rotateX(-Math.PI / 2);
  ring.translate(x, 0, z);
  const vertices = ring.getAttribute('position');
  for (let i = 0; i < vertices.count; i++)
    vertices.setY(i, height(vertices.getX(i), vertices.getZ(i)) + 0.12);
  const material = new THREE.MeshBasicMaterial({
    color: 0xf2d291,
    opacity: 0.61,
    transparent: true,
    depthWrite: false,
  });
  return new THREE.Mesh(ring, material);
}

function dispose(group: THREE.Object3D, retainedTexture?: THREE.Texture) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  group.traverse((object) => {
    if (object instanceof THREE.InstancedMesh) object.dispose();
    if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points) {
      if (!object.geometry.userData.leased) geometries.add(object.geometry);
      for (const material of [object.material].flat()) materials.add(material);
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) {
    if (
      !material.userData.leased &&
      'map' in material &&
      material.map instanceof THREE.Texture &&
      material.map !== retainedTexture
    )
      material.map.dispose();
    material.dispose();
  }
  group.clear();
}

function collides(a: Rect, b: Rect) {
  const gap = 4;
  return a.left < b.right + gap && a.right + gap > b.left && a.top < b.bottom + gap && a.bottom + gap > b.top;
}

// A fixed story dot can be the only indication of an unlocked site.
// Search one dot-width at a time near the region's centre, keeping the
// original caption if no free spot exists within two rows of its anchor.
function regionGap(
  x: number,
  y: number,
  box: Rect,
  width: number,
  height: number,
  obstacles: readonly Rect[],
) {
  const w = box.right - box.left,
    h = box.bottom - box.top;
  for (const dy of [0, 18, -18, 35, -35]) {
    for (const dx of [0, 12, -12, 24, -24, 36, -36, 48, -48, 60, -60, 72, -72]) {
      const left = x - w / 2 + dx,
        top = y - h / 2 + dy;
      const candidate = { left, top, right: left + w, bottom: top + h };
      if (left < 7 || candidate.right > width - 7 || top < 8 || candidate.bottom > height - 8) continue;
      if (!obstacles.some((r) => collides(r, candidate))) return candidate;
    }
  }
  return box;
}

// Reserve the actual ink of a displaced pin and its leader. Its button's
// layout box stays at the name and does not contain the translated dot.
function pinLeader(x: number, y: number, box: Rect): Rect[] {
  const dx = THREE.MathUtils.clamp(x, box.left, box.right) - x;
  const dy = THREE.MathUtils.clamp(y, box.top, box.bottom) - y;
  const marks = [{ left: x - 6, top: y - 6, right: x + 6, bottom: y + 6 }];
  // Trace the thin segment rather than blocking out a whole diagonal rectangle.
  const steps = Math.ceil(Math.hypot(dx, dy) / 6);
  for (let i = 1; i <= steps; i++) {
    const px = x + (i * dx) / steps,
      py = y + (i * dy) / steps;
    marks.push({ left: px - 1, top: py - 1, right: px + 1, bottom: py + 1 });
  }
  return marks;
}

export class WorldMap {
  private readonly scene = new THREE.Scene();
  private readonly clouds: ReturnType<typeof makeClouds>;
  private readonly lettering: MapLettering;
  private named = '';
  private clearPlaces?: ReadonlySet<string>;
  private cloudAreas: readonly DiscoveryArea[] = [];
  private mentioned?: ReadonlySet<string>;
  private exploringClouds = false;
  private readonly camera = new THREE.PerspectiveCamera(36, 1, 0.1, 4500);
  private readonly stage = new THREE.Group();
  // Regional journeys can span more than one close-range terrain patch.
  private readonly journeyLayer = new THREE.Group();
  private journeyInk?: THREE.Group;
  private readonly anchorShapes = new THREE.Group();
  private readonly mobileLayer = new THREE.Group();
  private mobileLandmarks: { model: string; at: Point; landmark: SceneLandmark }[] = [];
  private readonly waterInk: WaterInk;
  private readonly lifetime = new AbortController();
  private readonly observers: ResizeObserver[] = [];
  private get sceneWidth() {
    return this.profile.sheetSize[0];
  }
  private get sceneDepth() {
    return this.profile.sheetSize[1];
  }
  private panelFrame(panel: Panel) {
    return (
      this.profile.framing[panel.id] ??
      (panel.geography?.kind === 'city' ? this.profile.cityFrame?.(panel.geography.radius) : undefined)
    );
  }
  private streetPlan(panel?: Panel) {
    return !!panel && !!this.panelFrame(panel)?.streets;
  }
  private readonly light = new THREE.DirectionalLight(0xffebc9);
  private readonly sky = new THREE.HemisphereLight(0xdce9ff, 0x786555);
  private readonly air = new THREE.Fog(0xb3cad0, 1, 1e6);
  private readonly renderer: THREE.WebGLRenderer | undefined;
  private readonly motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly ray = new THREE.Raycaster();
  private readonly pointers = new Map<number, MapPointer>();
  private readonly compass = document.querySelector<HTMLButtonElement>('#compass');
  private readonly autoTilt = document.querySelector<HTMLButtonElement>('#auto-tilt');
  private readonly sightlineControl = document.querySelector<HTMLButtonElement>('#sightline');
  private readonly world: THREE.Mesh;
  private readonly worldTexture: THREE.CanvasTexture;
  private readonly atlasGrid: ReliefGrid;
  private readonly cityCoast: WorldArt['cityCoast'];
  private readonly hillside: WorldArt['hillside'];
  private openCenter: Point | undefined;
  private readonly cut = new THREE.Vector4(1, 1, 0, 0);
  private regional: RegionalTerrain | undefined;
  private anchors: Label[] = [];
  private landmarks: Label[] = [];
  private snapshot: Snapshot | undefined;
  private activePanel: Panel | undefined;
  private origin: Point = [0, 0];
  private sceneScale = landscapeScale;
  private height: ((x: number, z: number) => number) | undefined;
  private mode: View = 'world';
  private pose: Pose;
  private returnPose: Pose | undefined;
  private flight: Flight | undefined;
  private selection = '';
  private tokens: { object: THREE.Object3D; angle: number }[] = [];
  private appeared = 0;
  private stopRing: THREE.Mesh | undefined;
  private localRoutes = new Map<string, THREE.Group>();
  private siteRings = new Map<THREE.Object3D, string[]>();
  private frame = 0;
  private hasSize = false;
  private renderedPitch = 0;

  constructor(
    private profile: SceneProfile,
    private viewport: HTMLElement,
    private labels: HTMLElement,
    private onEntry: (entry: AtlasEntry) => void,
    onName: (feature: MapName) => void,
    private onGroup: (places: AtlasEntry[], title: string) => void,
  ) {
    this.lettering = new MapLettering(onName);
    const atlas = profile.createWorldArt();
    const worldImage = atlas.canvas;
    this.atlasGrid = atlas.grid;
    this.clouds = makeClouds(this.atlasGrid);
    this.cityCoast = atlas.cityCoast;
    this.hillside = atlas.hillside;
    this.worldTexture = new THREE.CanvasTexture(worldImage);
    this.worldTexture.colorSpace = THREE.SRGBColorSpace;
    this.worldTexture.anisotropy = 8;
    const outside = outsideSurvey(atlas.water, atlas.relief);
    registerOutside(this.worldTexture, outside);
    this.world = new THREE.Mesh(
      horizonGeometry(this.atlasGrid, outside.height),
      profile.worldMaterial(this.worldTexture, this.cut),
    );
    this.waterInk = new WaterInk(atlas.water, (x, z) => this.worldHeight(x, z), profile.channelCoverage);
    this.world.add(this.waterInk.object);
    this.scene.background = new THREE.Color(0x0b2232);
    this.scene.fog = this.air;
    this.camera.up.set(0, 0, -1);
    this.light.castShadow = true;
    this.light.shadow.mapSize.set(2048, 2048);
    this.lightOverview();
    this.scene.add(
      this.sky,
      this.light,
      this.light.target,
      this.world,
      this.stage,
      this.journeyLayer,
      this.anchorShapes,
      this.mobileLayer,
      this.clouds.mesh,
    );
    this.pose = this.fitWorld();
    this.viewport.dataset.view = 'world';
    this.viewport.dataset.pitch = '0';
    this.viewport.dataset.yaw = '0';

    try {
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.domElement.className = 'map-canvas';
      renderer.domElement.setAttribute('aria-hidden', 'true');
      this.viewport.prepend(renderer.domElement);
      this.renderer = renderer;
    } catch {
      this.viewport.classList.add('webgl-unavailable');
      this.viewport.style.backgroundImage = 'url(' + profile.createWorldArt(false).canvas.toDataURL() + ')';
      this.viewport.style.backgroundPosition = 'center';
      this.viewport.style.backgroundSize = 'contain';
      this.viewport.style.backgroundRepeat = 'no-repeat';
    }
    const observer = new ResizeObserver(() => {
      const centered =
        this.pose.x === (this.profile.overviewWidth ?? worldWidth) / 2 && this.pose.z === worldDepth / 2;
      if (
        this.mode === 'world' &&
        !this.flight &&
        (!this.hasSize ||
          (centered && !this.returnPose && this.pose.yaw === 0 && this.pose.pitch === undefined))
      )
        this.pose = this.fitWorld();
      this.queue();
    });
    observer.observe(viewport);
    const overlayResize = new ResizeObserver(() => this.queue());
    for (const element of document.querySelectorAll('.source-card, .map-caption, .camera-help-panel'))
      overlayResize.observe(element);
    this.observers.push(observer, overlayResize);
    this.motion.addEventListener(
      'change',
      () => {
        if (this.motion.matches && this.tokens.length) this.queue();
        if (this.motion.matches && this.flight) {
          this.pose = this.flight.to;
          if (this.flight.returning) this.clearDetail();
          this.flight = undefined;
          this.queue();
        }
      },
      { signal: this.lifetime.signal },
    );
    this.attachInput();
    this.queue();
  }

  dispose() {
    if (this.lifetime.signal.aborted) return;
    this.lifetime.abort();
    this.observers.forEach((o) => o.disconnect());
    if (this.frame) cancelAnimationFrame(this.frame);
    this.flight = undefined;
    this.clearDetail();
    this.labels.replaceChildren();
    this.clouds.mesh.material.uniforms.coverage.value.dispose();
    this.clouds.mesh.material.uniforms.coastline.value.dispose();
    this.light.shadow.dispose();
    this.waterInk.dispose();
    dispose(this.scene);
    this.mobileLandmarks = [];
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    this.renderer?.domElement.remove();
    this.viewport.classList.remove('webgl-unavailable');
    this.viewport.style.backgroundImage = '';
    for (const key of [
      'view',
      'pitch',
      'yaw',
      'distance',
      'lakeDetail',
      'cityVertices',
      'relief',
      'town',
      'sightline',
      'journey',
      'street',
      'isolated',
      'stop',
      'selection',
      'sheet',
      'landmark',
    ])
      delete this.viewport.dataset[key];
  }

  get available() {
    return Boolean(this.renderer);
  }

  setClouds(discovery?: CloudDiscovery) {
    this.clearPlaces = undefined;
    this.cloudAreas = [];
    this.mentioned = discovery?.mentioned;
    if (discovery) {
      const panels = this.snapshot?.panels ?? [];
      this.clearPlaces = new Set([
        ...discovery.charted,
        ...panels
          .filter((panel) => panel.geography && insideDiscovery(panel.geography.at, discovery.prior))
          .map((panel) => panel.id),
      ]);
      this.cloudAreas = mergeDiscovery([
        ...discovery.prior,
        ...discoveryAreas(panels, discovery.charted, this.snapshot?.names),
      ]);
      this.clouds.clearAround(this.cloudAreas);
    }
    this.queue();
  }

  setSnapshot(snapshot: Snapshot | undefined, discovery?: CloudDiscovery) {
    const worldPose = this.returnPose ?? (this.flight?.returning ? this.flight.to : undefined);
    this.flight = undefined;
    this.snapshot = snapshot;
    this.exploringClouds = false;
    this.setClouds(discovery);
    this.selection = '';
    this.pose = { ...(worldPose ?? (this.mode === 'world' ? this.pose : this.fitWorld())) };
    this.returnPose = undefined;
    this.activePanel = undefined;
    this.height = undefined;
    this.mode = 'world';
    this.state();
    this.clearDetail();
    dispose(this.anchorShapes);
    dispose(this.mobileLayer);
    this.mobileLandmarks = [];
    if (this.renderer && this.profile.buildLandmark) {
      for (const { model, at } of snapshot?.landmarks ?? []) {
        const landmark = this.profile.buildLandmark(model);
        if (!landmark) continue;
        landmark.object.position.set(at[0], 0, at[1]);
        this.mobileLayer.add(landmark.object);
        this.mobileLandmarks.push({ model, at, landmark });
      }
    }
    this.labels.replaceChildren();
    this.named = '';
    this.lettering.reset(
      this.labels,
      snapshot?.names ?? [],
      new Set(snapshot?.panels.filter((p) => p.charted && !p.geography).map((p) => p.id)),
    );
    this.anchors = [];
    this.landmarks = [];
    for (const panel of snapshot?.panels ?? []) {
      if (panel.anchor && !snapshot?.names?.some((f) => f.id === panel.id)) this.addAnchor(panel);
    }
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    // A rewind clears both chapter geometry and the old GPU frame before a later callback can paint.
    this.draw(performance.now());
  }

  focusSheet(index: number, bounds: readonly [number, number, number, number]) {
    const [west, north, east, south] = bounds;
    this.rememberWorld();
    const fromInset = this.mode === 'inset';
    this.exploringClouds = false;
    this.named = '';
    this.selection = '';
    this.activePanel = undefined;
    this.height = undefined;
    this.mode = 'world';
    this.clearDetail();
    this.state();
    this.viewport.dataset.sheet = String(index);
    const distance = distanceFor((east - west) * 1.09, (south - north) * 1.19, this.aspect());
    this.flyTo({ x: (west + east) / 2, y: 0, z: (north + south) / 2, distance, yaw: 0 }, fromInset ? 0 : 660);
  }

  focusPanel(id: string) {
    this.named = '';
    const guide = this.snapshot?.names?.find((f) => f.id === id);
    if (guide) {
      this.focusName(guide);
      return;
    }
    const panel = this.snapshot?.panels.find((candidate) => candidate.id === id);
    if (!panel || (!panel.anchor && !hasTerrain(panel))) return;
    this.selection = '';
    if (panel.anchor && this.activePanel === panel && this.mode === 'region' && !hasTerrain(panel)) {
      const [x, z] = panel.anchor.at;
      this.exploreGround(x, z, panel);
      this.flyTo({ ...this.pose, x, z, distance: 74, y: Math.max(0, this.worldHeight(x, z)) }, 690);
    } else if (
      !panel.anchor ||
      ((this.activePanel === panel || this.openCenter) && this.mode !== 'world' && hasTerrain(panel))
    ) {
      this.openTerrain(panel);
    } else {
      this.openRegion(panel);
    }
  }

  focusCityPlan(id: string) {
    const panel = this.snapshot?.panels.find((candidate) => candidate.id === id);
    if (!this.profile.cityPlans?.has(id) && !panel?.town) return;
    if (!panel || (!panel.plan && panel.geography?.kind !== 'city') || !hasTerrain(panel)) return;
    this.selection = '';
    this.openTerrain(panel);
  }

  focusName(label: MapName) {
    if (!this.snapshot?.names?.includes(label)) return;
    const [x, z] = along(label.path, 0.5);
    this.selection = '';
    if (label.city) {
      const panel = this.snapshot.panels.find((p) => p.id === label.city);
      if (!panel) return;
      this.openTerrain(panel, [x, z], undefined, label);
    } else {
      const inset = this.mode === 'inset';
      this.exploreGround(x, z);
      const span = label.path.reduce((d, [u, v]) => Math.max(d, Math.hypot(u - x, v - z)), 0);
      const distance = THREE.MathUtils.clamp((span * 3.7) / Math.min(1, this.aspect()), 42, 109);
      this.flyTo({ ...this.pose, x, y: Math.max(0, this.height?.(x, z) ?? 0), z, distance }, inset ? 0 : 744);
    }
    this.named = label.id;
  }

  focusEntry(entry: AtlasEntry) {
    this.named = '';
    const current = this.snapshot?.entries.find((candidate) => candidate.id === entry.id);
    if (!current) return;
    if (current.route?.regional) {
      this.focusJourney(current);
      return;
    }
    const panelId = current.plot?.panel ?? current.route?.panel ?? current.area;
    const guide = this.snapshot?.names?.find((f) => f.id === panelId);
    if (guide) {
      this.focusName(guide);
      return;
    }
    const panel = this.snapshot?.panels.find((candidate) => candidate.id === panelId);
    this.selection = current.id;
    if (!panel) {
      this.queue();
      return;
    }
    if (
      !hasTerrain(panel) ||
      (panel.anchor &&
        current.area &&
        !current.plot &&
        !current.route?.points &&
        !panel.relief?.source?.volume)
    ) {
      if (panel.anchor) this.openRegion(panel);
      return;
    }
    const points = current.route?.points;
    const location = current.plot?.at ?? (points?.length ? points[Math.floor(points.length / 2)] : undefined);
    this.openTerrain(panel, location, points);
  }

  focusJourney(entry: AtlasEntry, stop?: number) {
    const trace = entry.route?.regional;
    if (!trace || !this.snapshot?.entries.includes(entry)) return;
    const waypoint = stop === undefined ? undefined : trace.stops[stop];
    if (stop !== undefined && !waypoint) return;
    const xs = trace.path.map((p) => p[0]),
      zs = trace.path.map((p) => p[1]);
    const spanX = Math.max(...xs) - Math.min(...xs),
      spanZ = Math.max(...zs) - Math.min(...zs);
    const cx = Math.min(...xs) + spanX / 2,
      cz = Math.min(...zs) + spanZ / 2;
    const inset = this.mode === 'inset';
    if (this.viewport.dataset.journey !== entry.id || !this.regional) {
      this.exploreGround(cx, cz);
      const height = this.height!;
      const floor = (x: number, z: number) => Math.max(0.035, height(x, z), this.worldHeight(x, z));
      this.journeyInk = drawRoute(entry, floor);
      this.journeyLayer.add(this.journeyInk);
      for (const [i, s] of trace.stops.entries()) {
        const [x, z] = trace.path[s.index];
        const token = new THREE.Mesh(
          new THREE.CylinderGeometry(0.3, 0.41, 0.21, 20),
          new THREE.MeshStandardMaterial({ color: 0xffdf97, roughness: 0.58 }),
        );
        token.position.set(x, floor(x, z) + 0.14, z);
        this.journeyLayer.add(token);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'map-label journey-waypoint';
        button.dataset.waypoint = String(i);
        button.title = s.name;
        button.setAttribute('aria-label', 'Follow route to ' + s.name);
        button.textContent = String(i + 1);
        button.addEventListener('click', () => this.focusJourney(entry, i));
        const stem = document.createElement('span');
        stem.className = 'map-label-stem';
        stem.hidden = true;
        this.labels.append(button, stem);
        this.landmarks.push({
          element: button,
          point: new THREE.Vector3(x, floor(x, z) + 0.34, z),
          ids: [entry.id],
          anchor: false,
          priority: 10,
          stem,
        });
      }
      this.stopRing = new THREE.Mesh(
        new THREE.RingGeometry(0.69, 0.83, 36),
        new THREE.MeshBasicMaterial({
          color: 0xffdfa2,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.87,
          depthWrite: false,
        }),
      );
      this.stopRing.rotation.x = -Math.PI / 2;
      this.journeyLayer.add(this.stopRing);
    }
    const [x, z] = waypoint ? trace.path[waypoint.index] : [cx, cz];
    const y = Math.max(0.035, this.height!(x, z));
    const c = Math.abs(Math.cos(this.pose.yaw)),
      s = Math.abs(Math.sin(this.pose.yaw));
    const across = spanX * c + spanZ * s,
      depth = spanZ * c + spanX * s;
    const distance = waypoint
      ? 29
      : Math.max(46, distanceFor(across * 1.55, depth * (depth > 50 ? 1.66 : 2.25), this.aspect()));
    this.selection = entry.id;
    this.viewport.dataset.journey = entry.id;
    if (waypoint) this.viewport.dataset.stop = String(stop);
    else delete this.viewport.dataset.stop;
    this.stopRing!.visible = !!waypoint;
    this.stopRing!.position.set(x, y + 0.4, z);
    this.flyTo({ ...this.pose, x, z, y, distance }, inset ? 0 : waypoint ? 600 : 830);
  }

  overview() {
    this.exploringClouds = false;
    this.named = '';
    const returningFlight = this.flight?.returning ? this.flight : undefined;
    const target = this.returnPose ?? returningFlight?.to ?? this.fitWorld();
    const isInset = this.mode === 'inset';
    const returning =
      (this.mode === 'terrain' || this.mode === 'region' || Boolean(returningFlight)) &&
      this.stage.children.length > 0;
    this.returnPose = undefined;
    this.activePanel = undefined;
    this.height = undefined;
    this.selection = '';
    this.mode = 'world';
    this.state();
    if (!returning) this.clearDetail();
    this.flyTo(target, isInset ? 0 : 660, returning);
  }

  zoom(factor: number) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    this.zoomAt(factor, { x: this.viewport.clientWidth / 2, y: this.viewport.clientHeight / 2 });
  }

  private aspect() {
    return Math.max(0.5, this.viewport.clientWidth / Math.max(1, this.viewport.clientHeight));
  }

  private fitWorld(): Pose {
    const width = this.profile.overviewWidth ?? worldWidth;
    return {
      x: width / 2,
      y: 0,
      z: worldDepth / 2,
      // Keep the survey and its uncharted margins inside the opening frame.
      // Tall and wide windows constrain different axes.
      distance: distanceFor(width * 1.22, worldDepth * 1.28, this.aspect()),
      yaw: 0,
    };
  }

  private fitScene() {
    return (
      this.sceneScale * Math.max(148, distanceFor(this.sceneWidth * 1.1, this.sceneDepth, this.aspect()))
    );
  }

  private detailDistance() {
    return Math.max((terrainThreshold * this.sceneScale) / landscapeScale, this.fitScene() * 1.19);
  }

  private rememberWorld() {
    if (this.mode === 'world' && !this.returnPose) {
      this.returnPose = { ...(this.flight?.returning ? this.flight.to : this.pose) };
    }
  }

  private openRegion(panel: Panel) {
    this.exploringClouds = false;
    this.named = '';
    if (!panel.anchor) return;
    this.rememberWorld();
    const fromInset = this.mode === 'inset';
    const region = this.panelFrame(panel)?.region;
    if (region) {
      const [x, z] = panel.anchor.at;
      this.exploreGround(x, z, panel);
      this.mode = 'region';
      this.state();
      const distance =
        typeof region === 'number' ? region : Math.min(109, distanceFor(...region, this.aspect()));
      this.flyTo({ ...this.pose, x, y: 0, z, distance }, fromInset ? 0 : 700);
      return;
    }
    this.selectPanel(panel, false);
    this.mode = 'region';
    this.state();
    // Issue the link requests while the camera is still above the chart.
    // This uses the current patch only, starts no scan requests and leaves
    // no readiness callback that could outlive a chapter or series change.
    if (this.regional && this.renderer?.extensions.has('KHR_parallel_shader_compile')) {
      this.renderer.compile(this.stage, this.camera, this.scene);
    }
    const [x, z] = panel.anchor.at;
    const kind = panel.geography?.kind;
    const distance =
      kind === 'continent' || kind === 'sea'
        ? distanceFor(275, 184, this.aspect())
        : kind === 'city' && this.profile.cityContext
          ? distanceFor(...this.profile.cityContext, this.aspect())
          : Math.max(
              (panel.anchor.radius ?? (panel.profile === 'city' ? 7 : 9)) * 5,
              this.detailDistance() * 1.2,
            );
    this.flyTo({ ...this.pose, x, y: 0, z, distance }, fromInset ? 0 : 700);
  }

  private openTerrain(panel: Panel, point?: Point, course?: readonly Point[], feature?: MapName) {
    this.named = '';
    if (!hasTerrain(panel)) {
      if (panel.anchor) this.openRegion(panel);
      return;
    }
    const intoInset = !panel.anchor && this.mode !== 'inset';
    const outOfInset = Boolean(panel.anchor) && this.mode === 'inset';
    this.enterTerrain(panel);
    const frame = this.panelFrame(panel);
    const approachFit = panel.approach && (panel.approach.fit ?? 0.54);
    let distance =
      this.fitScene() *
      ((point ? frame?.pointFit : (approachFit ?? frame?.fit)) ??
        (panel.town
          ? 0.6
          : panel.profile === 'headland'
            ? point
              ? 0.65
              : 0.78
            : panel.profile === 'avenue'
              ? 0.89
              : panel.schematicTown
                ? 0.84
                : 1));
    const sceneScale = this.sceneScale;
    let local: Point = point ??
      panel.approach?.focus ??
      frame?.focus ?? [this.sceneWidth / 2, this.sceneDepth / 2];
    if (course?.length && this.streetPlan(panel)) {
      const xs = course.map((p) => p[0]),
        zs = course.map((p) => p[1]);
      const west = Math.min(...xs),
        east = Math.max(...xs),
        north = Math.min(...zs),
        south = Math.max(...zs);
      local = [(west + east) / 2, (north + south) / 2];
      // Keep a little more than one street of context around the endpoints.
      const fit = distanceFor(
        Math.max(27, (east - west) * 1.55 + 11),
        Math.max(30, (south - north) * 1.45 + 12),
        this.aspect(),
      );
      distance = Math.min(distance, fit * sceneScale);
    } else if (point && panel.town && feature?.city) {
      const reach = Math.max(...feature.path.map(([a, b]) => Math.hypot(a - point[0], b - point[1])));
      distance = Math.min(
        distance,
        distanceFor(2.4 * reach + 28, 1.9 * reach + 26, this.aspect()) * sceneScale,
      );
    } else if (point && feature?.city && feature.city === this.profile.waterfront?.city) {
      const reach = Math.max(...feature.path.map(([a, b]) => Math.hypot(a - point[0], b - point[1])));
      distance = Math.min(
        distance,
        Math.max(5.1, distanceFor(2.4 * reach + 12, 1.9 * reach + 10, this.aspect()) * sceneScale),
      );
    } else if (point && this.crossingSelected()) {
      // Keep both the arch and the river approach in frame. Preserve the
      // reader's bearing and let the regular tilt control handle the pitch.
      local = frame!.crossings![this.selection];
      distance = Math.max(3.85, distanceFor(19, 22, this.aspect()) * sceneScale);
    } else if (point && this.isolatedMarker()) {
      if (this.streetPlan(panel)) distance = this.fitScene() * 0.51;
      if (panel.profile === 'avenue' && point[1] < 16) distance = this.fitScene() * 0.42;
    }
    if (panel.profile === 'headland' && !point) local = [55, 44];
    if (panel.profile === 'headland' && point && point[0] < 50) local = [55, local[1]];
    const skyline = this.regional?.skyline;
    let y =
      panel.approach?.site && !point
        ? (this.placementHeight(local) + 4) * sceneScale
        : panel.profile === 'headland'
          ? 8.5 * sceneScale
          : point
            ? this.placementHeight(local) * sceneScale * 0.63
            : panel.schematicTown
              ? this.placementHeight(local) * sceneScale
              : 0;
    if (panel.approach?.site && !point) {
      if (skyline) y = THREE.MathUtils.lerp(this.placementHeight(local), skyline.y, 0.44) * sceneScale;
      distance = Math.max(
        distance,
        this.fitApproach(panel.approach.site, local, y / sceneScale) * sceneScale,
      );
    }
    const target: Pose = {
      ...this.pose,
      x: this.origin[0] + local[0] * sceneScale,
      y,
      z: this.origin[1] + local[1] * sceneScale,
      distance,
    };
    if (intoInset) this.pose = { ...target, distance: Math.max(159, target.distance) };
    this.flyTo(target, outOfInset ? 0 : 810);
  }

  // Preserve the authored centre and reserve space for tall landmarks above
  // the skyline and the reading controls. Fit the group in camera coordinates.
  private fitApproach(site: import('../series/site-plan.ts').SitePlan, focus: Point, level: number) {
    const angle = this.pose.pitch ?? (site.shelves?.length ? 0.87 : 0.66),
      s = Math.sin(angle),
      c = Math.cos(angle);
    const yaw = this.pose.yaw,
      cy = Math.cos(yaw),
      sy = Math.sin(yaw);
    const slope = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    let reach = 0;
    // A tall backdrop can extend well beyond the last building in plan.
    // Reserve headroom for the top of it under the reader controls.
    const top = this.regional?.skyline;
    if (top) {
      const dy = top.y - level,
        ahead = (top.z - focus[1]) * cy + (top.x - focus[0]) * sy;
      reach = c * dy + s * ahead + Math.max(0, s * dy - c * ahead) / (0.765 * slope);
    }
    for (const [kind, x, z, w, d, h] of site.pieces) {
      if (['tree', 'pine', 'orchard', 'rock', 'field', 'pool'].includes(kind)) continue;
      const lateral = (x - focus[0]) * cy - (z - focus[1]) * sy;
      const ahead = (z - focus[1]) * cy + (x - focus[0]) * sy;
      const ground = (this.height?.(x, z) ?? 0) - level;
      for (const dy of [ground, ground + (kind === 'statue' ? 1.6 : 1) * h]) {
        const depth = s * ahead + c * dy,
          up = c * dy - s * ahead;
        reach = Math.max(
          reach,
          depth +
            Math.max(
              (Math.abs(lateral) + w * 0.5) / (this.aspect() * 0.94),
              (Math.abs(up) + d * 0.25) / (up > 0 ? 0.7 : 0.9),
            ) /
              slope,
        );
      }
    }
    for (const [outline, floor, thickness, deck] of site.shelves ?? []) {
      for (const [x, z] of outline) {
        const dy = floor + thickness - level;
        const ahead = (z - focus[1]) * cy + (x - focus[0]) * sy;
        reach = Math.max(reach, s * ahead + c * dy + (c * dy - s * ahead) / (0.76 * slope));
      }
      for (const [, x, z, , , h] of deck?.pieces ?? []) {
        const dy = floor + thickness + h - level;
        const ahead = (z - focus[1]) * cy + (x - focus[0]) * sy;
        reach = Math.max(reach, s * ahead + c * dy + (c * dy - s * ahead) / (0.71 * slope));
      }
    }
    return reach;
  }

  private enterTerrain(panel: Panel) {
    this.rememberWorld();
    this.selectPanel(panel, !panel.anchor);
    this.mode = panel.anchor ? 'terrain' : 'inset';
    this.state();
  }

  private viewSightline() {
    const panel = this.activePanel;
    const sightline = panel?.sightline;
    if (this.mode !== 'terrain' || !panel || !sightline) return;
    const { from, to } = sightline;
    this.selection = '';
    this.named = '';
    this.viewport.dataset.sightlineActive = panel.id;
    this.flyTo(
      {
        ...this.pose,
        x: this.origin[0] + THREE.MathUtils.lerp(from[0], to[0], 0.63) * this.sceneScale,
        y: 0,
        z: this.origin[1] + THREE.MathUtils.lerp(from[1], to[1], 0.63) * this.sceneScale,
        distance: this.fitScene() * 0.81,
        yaw: Math.atan2(from[0] - to[0], from[1] - to[1]),
        pitch: undefined,
      },
      670,
    );
  }

  private leaveSightline() {
    if (this.viewport.dataset.sightlineActive) delete this.viewport.dataset.sightlineActive;
  }

  private interruptFlight() {
    delete this.viewport.dataset.sheet;
    if (this.flight?.returning) this.clearDetail();
    this.flight = undefined;
  }

  private orbit(dx: number, dy: number) {
    const pitch = this.flight ? this.renderedPitch : this.pitch(this.pose);
    this.interruptFlight();
    this.leaveSightline();
    this.pose.yaw = bearing(this.pose.yaw - dx * 0.008);
    if (dy) this.pose.pitch = THREE.MathUtils.clamp(pitch - dy * 0.006, 0, THREE.MathUtils.degToRad(67));
    this.queue();
  }

  private resetNorth() {
    this.interruptFlight();
    this.leaveSightline();
    this.flyTo({ ...this.pose, yaw: 0 }, 290);
  }

  private toggleAutoTilt() {
    const target = this.flight?.to ?? this.pose;
    const pitch = target.pitch === undefined ? this.renderedPitch : undefined;
    this.interruptFlight();
    this.leaveSightline();
    this.flyTo({ ...this.pose, pitch }, 340);
  }

  private selectPanel(panel: Panel, inset: boolean) {
    if (this.activePanel === panel && !this.openCenter) return;
    this.clearDetail();
    this.activePanel = panel;
    this.height = undefined;
    if (!hasTerrain(panel)) return;
    const center = panel.anchor?.at ?? insetCenter;
    const framing = this.panelFrame(panel);
    const localAnchor =
      panel.approach?.anchor ??
      panel.town?.anchor ??
      framing?.anchor ??
      (panel.profile === 'coast' ? [81, 45] : [this.sceneWidth / 2, this.sceneDepth / 2]);
    const sceneScale =
      framing?.scale ??
      (panel.approach?.site
        ? 0.16
        : panel.profile === 'headland' || panel.profile === 'avenue'
          ? 0.065
          : panel.profile === 'approach'
            ? 0.085
            : panel.schematicTown
              ? 0.125
              : panel.profile === 'coast'
                ? 0.44
                : panel.geography?.kind === 'city'
                  ? 0.22
                  : landscapeScale);
    this.sceneScale = sceneScale;
    this.origin = [center[0] - localAnchor[0] * sceneScale, center[1] - localAnchor[1] * sceneScale];
    this.stage.position.set(this.origin[0], 0, this.origin[1]);
    this.stage.scale.setScalar(sceneScale);
    const coast =
      panel.schematicTown || panel.profile === 'headland'
        ? this.cityCoast(this.origin, sceneScale)
        : undefined;
    // Only the selected snapshot may supply approaches to a town.
    const roads = this.snapshot?.names
      ?.filter((f) =>
        this.profile.cityFrame ? Boolean(f.roadRank) : f.city === panel.id && f.kind === 'road',
      )
      .map((f) => f.path);
    const surface = this.profile.buildRegionalTerrain(
      panel,
      this.origin,
      sceneScale,
      this.atlasGrid,
      this.worldTexture,
      inset,
      coast,
      roads,
      () => this.queue(),
    );
    this.regional = surface;
    // Outlying roofs, trees and the approach road straddle the detailed
    // sheet. Receive their shadows on the coarser hillside as well.
    this.lightSheet(center[0], center[1], sceneScale * (surface.skyline ? 121 : 80));
    this.height = surface.height;
    if (inset) this.drawInsetFrame();
    this.stage.add(surface.surface, surface.water, surface.details);
    if (panel.relief) this.viewport.dataset.relief = 'authored';
    if (panel.sightline) this.viewport.dataset.sightline = panel.id;
    if (panel.schematicTown) this.viewport.dataset.town = panel.id;
    if (panel.approach) this.viewport.dataset.approach = panel.approach.form;
    if (panel.geography?.kind === 'city' || panel.plan) {
      let vertices = 0;
      surface.details.traverse((mesh) => {
        if (mesh instanceof THREE.Mesh && mesh.castShadow)
          vertices += mesh.geometry.getAttribute('position').count;
      });
      this.viewport.dataset.cityVertices = String(vertices);
    }
    const groups = new Map<string, { at: Point; entries: AtlasEntry[] }>();
    for (const entry of this.snapshot?.entries ?? []) {
      if (entry.route?.panel === panel.id && entry.route.points && entry.route.points.length > 1) {
        const points = entry.route.points;
        // The passage follows the upper deck of the bridge, not the dry bed.
        const trail = this.profile.routeHeight?.(panel, surface.height) ?? surface.height;
        const line = drawRoute(entry, trail, this.streetPlan(panel));
        this.localRoutes.set(entry.id, line);
        surface.details.add(line);
        this.addLandmark(points[Math.floor(points.length / 2)], [entry], true);
      }
      if (entry.plot?.panel !== panel.id) continue;
      const at = entry.plot.at;
      const key = at.join(',');
      if (!groups.has(key)) groups.set(key, { at, entries: [] });
      groups.get(key)?.entries.push(entry);
    }
    for (const { at, entries } of groups.values()) {
      const troop =
        entries.find((e) => e.kind === 'army') ??
        entries.find((e) => e.kind === 'character' && e.condition !== 'fallen');
      if (troop) {
        const ground = this.profile.markerHeight?.(panel, at, surface.height) ?? surface.height;
        const formation = drawFormation(troop, at, ground);
        surface.details.add(formation);
        for (const object of formation.children) this.tokens.push({ object, angle: object.rotation.x });
      }
      const radius = entries.find((entry) => entry.plot?.radius)?.plot?.radius;
      if (radius) {
        const ring = drawArea(at, radius, surface.height);
        this.siteRings.set(
          ring,
          entries.map((entry) => entry.id),
        );
        surface.details.add(ring);
      }
      this.addLandmark(at, entries, false);
    }
  }

  private drawInsetFrame() {
    const geometry = new THREE.BoxGeometry(this.sceneWidth + 2.6, 2.8, this.sceneDepth + 2.6);
    const inset = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ color: 0x7b7354, roughness: 0.88 }),
    );
    inset.position.set(this.sceneWidth / 2, -2.8, this.sceneDepth / 2);
    this.stage.add(inset);
  }

  private exploreGround(x: number, z: number, panel?: Panel) {
    this.rememberWorld();
    this.clearDetail();
    this.lightSheet(x, z, 68);
    this.stage.position.set(0, 0, 0);
    this.stage.scale.setScalar(1);
    this.activePanel = panel;
    this.selection = '';
    this.mode = 'terrain';
    this.openCenter = [x, z];
    this.regional = this.profile.buildOpenTerrain(x, z, this.atlasGrid, this.worldTexture, this.hillside);
    this.profile.populateLandscape(this.regional, this.snapshot?.panels ?? [], {
      grid: this.atlasGrid,
      texture: this.worldTexture,
      redraw: () => this.queue(),
      roads:
        this.snapshot?.names
          ?.filter((f) =>
            this.profile.cityFrame
              ? Boolean(f.roadRank)
              : f.city && f.city === this.profile.waterfront?.city && f.kind === 'road',
          )
          .map((f) => f.path) ?? [],
    });
    this.height = this.regional.height;
    this.stage.add(this.regional.surface, this.regional.water, this.regional.details);
    this.viewport.dataset.relief = 'landscape';
    this.state();
  }

  private lightOverview() {
    this.lightSheet(500, 300, 49);
  }

  private lightSheet(x: number, z: number, extent: number) {
    const target = shadowAnchor(new THREE.Vector3(x, 0, z), extent, this.light.shadow.mapSize.x);
    const reach = extent + 44;
    this.light.target.position.copy(target);
    this.light.position.fromArray(landscapeLight(0, 0).sun).multiplyScalar(reach).add(target);
    this.light.shadow.normalBias = 0.55 * ((extent * 2) / this.light.shadow.mapSize.x);
    this.light.shadow.bias = -0.000045;
    this.light.shadow.radius = 1.65;
    const shadow = this.light.shadow.camera;
    shadow.left = shadow.bottom = -extent;
    shadow.right = shadow.top = extent;
    shadow.near = reach - extent - 24;
    shadow.far = reach + extent + 12;
    shadow.updateProjectionMatrix();
    this.light.target.updateMatrixWorld();
  }

  private clearDetail() {
    this.lightOverview();
    this.leaveSightline();
    this.localRoutes.clear();
    this.siteRings.clear();
    delete this.viewport.dataset.isolated;
    delete this.viewport.dataset.street;
    this.tokens = [];
    this.appeared = 0;
    dispose(this.journeyLayer);
    this.journeyInk = undefined;
    this.stopRing = undefined;
    delete this.viewport.dataset.stop;
    delete this.viewport.dataset.journey;
    delete this.viewport.dataset.figures;
    delete this.viewport.dataset.motion;
    dispose(this.stage, this.worldTexture);
    this.openCenter = undefined;
    this.sceneScale = landscapeScale;
    this.regional = undefined;
    this.cut.set(1, 1, 0, 0);
    delete this.viewport.dataset.relief;
    delete this.viewport.dataset.sightline;
    delete this.viewport.dataset.town;
    delete this.viewport.dataset.approach;
    delete this.viewport.dataset.cityVertices;
    delete this.viewport.dataset.lakeDetail;
    for (const landmark of this.landmarks) {
      landmark.element.remove();
      landmark.stem?.remove();
    }
    this.landmarks = [];
  }

  private placementHeight([x, z]: Point) {
    let height = Math.max(0, this.height?.(x, z) ?? 0);
    if (
      this.regional &&
      (this.activePanel?.relief?.details?.length ||
        (this.activePanel && this.activePanel.id === this.profile.waterfront?.city))
    ) {
      // A plate's building footprint can contain a whole cluster of roofs.
      // End the leader on the actual model immediately below its anchor.
      this.stage.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(
        new THREE.Vector3(this.origin[0] + x * this.sceneScale, 100, this.origin[1] + z * this.sceneScale),
        new THREE.Vector3(0, -1, 0),
      );
      const roofs = this.regional.details.children.filter(
        (item) => item instanceof THREE.Mesh && item.castShadow,
      );
      const hit = ray.intersectObjects(roofs, false)[0];
      return hit ? Math.max(height, hit.point.y / this.sceneScale) : height;
    }
    for (const terrain of this.activePanel?.terrain ?? []) {
      if (
        terrain.tone === 'building' &&
        terrain.height &&
        this.height &&
        signedDistance(terrain.shape, x, z) >= 0
      ) {
        height = Math.max(height, buildingTop(terrain, this.height));
      }
    }
    return height;
  }

  private state() {
    delete this.viewport.dataset.sheet;
    this.leaveSightline();
    this.viewport.dataset.view = this.mode;
    if (this.activePanel) this.viewport.dataset.panel = this.activePanel.id;
    else delete this.viewport.dataset.panel;
    this.world.visible = this.mode !== 'inset';
    if (this.sightlineControl)
      this.sightlineControl.hidden = this.mode !== 'terrain' || !this.activePanel?.sightline;
  }

  private worldHeight(x: number, z: number) {
    return sampleElevation(this.atlasGrid, x / worldWidth, z / worldDepth);
  }

  private addAnchor(panel: Panel) {
    const anchor = panel.anchor;
    if (!anchor) return;
    const [x, z] = anchor.at;
    const kind = panel.geography?.kind;
    const principal = panel.geography?.prominent || this.profile.principal.has(panel.id);
    const principalCity = kind === 'city' && principal && (panel.charted || panel.geography?.mark);
    // Uncharted story locations are useful at regional scale, but do not
    // carry the same overview weight as a city or a printed place.
    const secondary = panel.hasStory && !panel.geography && !panel.charted && !principal;
    const pin = kind === 'city' || secondary || !!this.profile.framing[panel.id]?.pin;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'map-anchor' + (anchor.certainty === 'approximate' ? ' approximate' : '');
    button.dataset.geographic = panel.geography?.kind ?? 'city';
    if (panel.geography?.mark) button.dataset.mark = panel.geography.mark;
    if (kind === 'region' && !pin && !panel.hasStory) button.classList.add('area-name');
    if (panel.hasStory) button.classList.add('active-story');
    if (panel.charted) button.classList.add('charted');
    if (principal) button.classList.add('principal');
    button.dataset.mapPanel = panel.id;
    button.setAttribute('aria-label', 'Explore ' + panel.name);
    const dot = document.createElement('span');
    dot.className = 'anchor-dot';
    dot.setAttribute('aria-hidden', 'true');
    const caption = document.createElement('span');
    caption.className = 'anchor-text';
    caption.textContent = panel.name;
    button.append(dot, caption);
    button.addEventListener('click', () => this.focusPanel(panel.id));
    this.labels.append(button);
    const chartedCity = panel.charted && kind === 'city';
    const priority = secondary
      ? 3
      : panel.hasStory
        ? 7
        : principalCity
          ? 6.5
          : kind === 'continent'
            ? 6
            : chartedCity
              ? 5.5
              : principal
                ? 5
                : kind === 'sea'
                  ? 4
                  : kind === 'city'
                    ? 3
                    : 2;
    const stem = document.createElement('span');
    stem.className = 'map-label-stem geographic-stem';
    stem.setAttribute('aria-hidden', 'true');
    stem.hidden = true;
    this.labels.prepend(stem);
    this.anchors.push({
      element: button,
      point: new THREE.Vector3(x, this.worldHeight(x, z) + 0.18, z),
      ids: [],
      panel: panel.id,
      anchor: true,
      priority,
      sheet: panel,
      stem,
      dot,
      pin,
      secondary,
    });
    if (anchor.certainty === 'approximate' && anchor.radius) {
      const material = new THREE.MeshBasicMaterial({
        color: 0xe7b87a,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
      });
      const geometry = new THREE.RingGeometry(anchor.radius * 0.975, anchor.radius, 96);
      geometry.rotateX(-Math.PI / 2);
      const points = geometry.getAttribute('position');
      for (let i = 0; i < points.count; i++) {
        points.setY(i, this.worldHeight(x + points.getX(i), z + points.getZ(i)) + 0.09);
      }
      const representedArea = new THREE.Mesh(geometry, material);
      representedArea.renderOrder = 2;
      representedArea.userData.panel = panel.id;
      representedArea.position.set(x, 0, z);
      this.anchorShapes.add(representedArea);
    }
  }

  private marker(entry: AtlasEntry, showName: boolean) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'map-marker ' + entry.kind + (entry.plot?.radius ? ' area' : '');
    button.dataset.mapMarker = entry.id;
    if (entry.kind === 'place' && / Hill$/.test(entry.name)) button.classList.add('named-hill');
    button.setAttribute('aria-label', 'Open ' + entry.name + ' on the map');
    button.setAttribute('aria-pressed', 'false');
    button.title = entry.name;
    const symbol = document.createElement('span');
    symbol.setAttribute('aria-hidden', 'true');
    symbol.className = 'key ' + entry.kind;
    button.append(symbol);
    if (showName) button.append(document.createTextNode(entry.name));
    button.addEventListener('click', () => {
      this.named = '';
      this.selection = entry.id;
      if (this.onStreet() || this.isolatedMarker()) this.focusEntry(entry);
      this.onEntry(entry);
      this.queue();
    });
    return button;
  }

  private addLandmark(at: Point, entries: AtlasEntry[], route: boolean) {
    const element = document.createElement('div');
    element.className = 'map-label ' + (route ? 'route-label' : 'place-label');
    const stem = document.createElement('span');
    stem.className = 'map-label-stem';
    stem.setAttribute('aria-hidden', 'true');
    stem.hidden = true;
    const places = entries.filter((e) => e.kind === 'place').sort((a, b) => a.name.length - b.name.length);
    if (!route && (places.length > 1 || entries.length > 5)) {
      const title = places[0]?.name ?? entries[0].lastSeen?.place ?? 'Local sightings';
      element.classList.add('grouped-site');
      element.dataset.primary = (places[0] ?? entries[0]).id;
      for (const entry of entries) {
        const mark = this.marker(entry, true);
        mark.hidden = entry.id !== element.dataset.primary;
        element.append(mark);
      }
      const count = document.createElement('button');
      count.type = 'button';
      count.textContent = '+' + (entries.length - 1);
      count.setAttribute('aria-label', 'Browse ' + entries.length + ' records at ' + title);
      count.className = 'site-count';
      count.addEventListener('click', () => this.onGroup(entries, title));
      element.append(count);
    } else {
      const badges = document.createElement('div');
      badges.className = 'sighting-markers';
      for (const entry of entries) {
        if (entry.kind === 'place' || route) element.append(this.marker(entry, true));
        else badges.append(this.marker(entry, false));
      }
      if (badges.childElementCount) element.append(badges);
    }
    this.labels.append(stem, element);
    this.landmarks.push({
      element,
      stem,
      point: new THREE.Vector3(
        this.origin[0] + at[0] * this.sceneScale,
        ((route ? Math.max(0.035, this.placementHeight(at)) : this.placementHeight(at)) + 0.46) *
          this.sceneScale,
        this.origin[1] + at[1] * this.sceneScale,
      ),
      ids: entries.map((entry) => entry.id),
      anchor: false,
      priority: route ? 3 : 2,
    });
  }

  private pitch(pose: Pose) {
    if (pose.pitch !== undefined) return pose.pitch;
    if (this.mode === 'world' || this.mode === 'region') return 0;
    const scale = Math.max(this.sceneScale / landscapeScale, this.fitScene() / 94);
    const detail = this.detailDistance();
    const site = this.activePanel?.approach?.site;
    // In a small settlement the edge of the next ridge can be much
    // closer than the default camera setback. Check the whole foreground,
    // including its flanks, before choosing the automatic pitch.
    const marked = this.activePanel?.geography?.mark;
    const sketch = marked && !this.activePanel?.approach && !this.activePanel?.town;
    const cap = site ? (site.shelves?.length ? 0.87 : 0.66) : sketch ? this.townPitch(pose) : 1.02;
    return (
      Math.min(cap, pitchFor(pose.distance / scale)) *
      (1 - THREE.MathUtils.smoothstep(pose.distance, detail * 0.84, detail))
    );
  }

  private townPitch(pose: Pose) {
    const dx = Math.sin(pose.yaw),
      dz = Math.cos(pose.yaw);
    const distance = pose.distance;
    let grade = 0;
    for (const t of [0.22, 0.32, 0.43, 0.56, 0.7, 0.84]) {
      const run = distance * t;
      for (const cross of [-0.2, 0, 0.2]) {
        const side = distance * (1 - t) * cross;
        const x = pose.x + dx * run + dz * side,
          z = pose.z + dz * run - dx * side;
        grade = Math.max(grade, (this.surfaceHeight(x, z, distance) - pose.y) / run);
      }
    }
    return THREE.MathUtils.clamp(Math.atan2(1, grade + 0.48), 0.39, 0.88);
  }

  private applyCamera(pose: Pose, pitch = this.pitch(pose)) {
    const yaw = pose.yaw;
    const horizontal = Math.sin(pitch) * pose.distance;
    this.camera.aspect = this.aspect();
    this.camera.up.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    this.camera.position.set(
      pose.x + Math.sin(yaw) * horizontal,
      pose.y + Math.cos(pitch) * pose.distance,
      pose.z + Math.cos(yaw) * horizontal,
    );
    this.camera.lookAt(pose.x, pose.y, pose.z);
    // Leave the full itinerary on the unobstructed portion of the canvas.
    // View offsets keep the selected point fixed when the card closes.
    const card =
      (this.viewport.dataset.journey ||
        this.onStreet() ||
        this.crossingSelected() ||
        (this.named && this.activePanel && this.activePanel.id === this.profile.waterfront?.city) ||
        this.isolatedMarker()) &&
      this.mode === 'terrain'
        ? document.querySelector<HTMLElement>('.source-card:not([hidden])')
        : null;
    this.camera.zoom = 1;
    if (card) {
      const w = this.viewport.clientWidth,
        h = this.viewport.clientHeight;
      const bounds = card.getBoundingClientRect();
      const bottom = w <= 565;
      const covered = bottom ? h - bounds.top : w - bounds.left;
      const full = this.viewport.dataset.stop === undefined;
      this.camera.zoom = full ? (bottom ? 0.8 : Math.min(1, 1.26 * (1 - covered / w))) : 1;
      this.camera.setViewOffset(
        w,
        h,
        bottom ? 0 : covered / 2,
        bottom ? Math.max(0, (covered - 106) / 2) : 0,
        w,
        h,
      );
    } else if (this.camera.view?.enabled) this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  private flyTo(target: Pose, duration: number, returning = false) {
    if (!duration || this.motion.matches) {
      this.flight = undefined;
      this.pose = target;
      if (returning) this.clearDetail();
    } else {
      this.flight = {
        from: this.pose,
        to: target,
        fromPitch: this.renderedPitch,
        toPitch: this.pitch(target),
        started: performance.now(),
        duration,
        returning,
      };
    }
    this.queue();
  }

  private queue() {
    if (!this.lifetime.signal.aborted && !this.frame)
      this.frame = requestAnimationFrame((time) => this.draw(time));
  }

  private draw(time: number) {
    this.frame = 0;
    const width = this.viewport.clientWidth;
    const height = this.viewport.clientHeight;
    if (!width || !height) return;
    if (!this.hasSize && this.mode === 'world') this.pose = this.fitWorld();
    this.hasSize = true;
    let pitch = this.pitch(this.pose);
    if (this.flight) {
      const { from, to, fromPitch, toPitch, started, duration, returning } = this.flight;
      const fraction = THREE.MathUtils.smoothstep(time - started, 0, duration);
      const distance = Math.exp(
        THREE.MathUtils.lerp(Math.log(from.distance), Math.log(to.distance), fraction),
      );
      // Projected offsets grow as distance shrinks. Keep the closer focus
      // inside the frame by scaling the remaining pan with the field of view.
      const travel =
        from.distance > to.distance
          ? 1 - ((1 - fraction) * distance) / from.distance
          : (fraction * distance) / to.distance;
      this.pose = {
        ...to,
        x: THREE.MathUtils.lerp(from.x, to.x, travel),
        y: THREE.MathUtils.lerp(from.y, to.y, travel),
        z: THREE.MathUtils.lerp(from.z, to.z, travel),
        distance,
        yaw: bearing(from.yaw + bearing(to.yaw - from.yaw) * fraction),
      };
      pitch = THREE.MathUtils.lerp(fromPitch, toPitch, fraction);
      if (fraction >= 1) {
        this.flight = undefined;
        if (returning) this.clearDetail();
      }
    }
    if (
      this.openCenter &&
      !this.flight &&
      !this.viewport.dataset.journey &&
      (this.mode === 'terrain' || this.mode === 'region') &&
      Math.max(Math.abs(this.pose.x - this.openCenter[0]), Math.abs(this.pose.z - this.openCenter[1])) > 25
    ) {
      this.exploreGround(this.pose.x, this.pose.z);
    }
    this.renderedPitch = pitch;
    this.applyCamera(this.pose, pitch);
    if (this.named && this.mode === 'terrain') {
      if (this.viewport.dataset.feature !== this.named) this.viewport.dataset.feature = this.named;
    } else if (this.viewport.hasAttribute('data-feature')) delete this.viewport.dataset.feature;
    this.viewport.dataset.pitch = THREE.MathUtils.radToDeg(pitch).toFixed(1);
    const yaw = THREE.MathUtils.radToDeg(this.pose.yaw);
    this.viewport.dataset.yaw = yaw.toFixed(1);
    this.viewport.dataset.distance = this.pose.distance.toFixed(3);
    this.compass?.style.setProperty('--map-bearing', yaw + 'deg');
    this.autoTilt?.setAttribute('aria-pressed', String(this.pose.pitch === undefined));
    const nearby = this.pose.distance < this.detailDistance();
    this.updateSurface();
    const daylight = landscapeLight(
      THREE.MathUtils.radToDeg(pitch),
      this.stage.visible ? this.surfaceBlend(this.pose.distance) : 0,
    );
    const ice =
      this.regional?.skyline && this.stage.visible
        ? 1 -
          THREE.MathUtils.smoothstep(
            this.pose.distance,
            this.detailDistance() * 0.8,
            this.detailDistance() * 1.42,
          )
        : 0;
    this.world.receiveShadow = Boolean(this.regional?.skyline && this.stage.visible);
    if (this.regional?.skyline) {
      // Raking light picks out the relief and casts the stair and hoist
      // across the face. Ease back to the chart's azimuth on departure.
      this.light.position.fromArray(daylight.sun);
      this.light.position.z += ice * 0.95;
      this.light.position.y -= ice * 0.145;
      this.light.position.setLength(this.sceneScale * 121 + 44).add(this.light.target.position);
    }
    this.light.intensity = daylight.direct * (1 - 0.14 * ice);
    this.sky.intensity = daylight.sky * (1 - 0.09 * ice);
    // The focus and foreground stay clear. Air separates the receding
    // slopes only when looking obliquely across the landscape.
    this.air.color.set(0xb3cad0).lerp(winterAir, ice);
    this.air.near = this.pose.distance * (0.94 - 0.24 * ice);
    this.air.far =
      this.air.near + (this.pose.distance * (3.45 - 1.74 * ice)) / Math.max(0.001, daylight.haze);
    if (this.journeyInk) {
      // On a flat, distant chart the ink must survive very small depth
      // differences. Restore occlusion by hills and buildings during descent.
      for (const line of this.journeyInk.children) {
        if (line instanceof THREE.Mesh) line.material.depthTest = pitch > 0.04;
      }
    }
    const channelHeight =
      this.profile.channelCoverage && this.stage.visible && this.mode !== 'inset'
        ? (x: number, z: number) => this.surfaceHeight(x, z, this.pose.distance)
        : undefined;
    this.waterInk.update(
      this.camera,
      width,
      height,
      this.cut,
      this.stage.visible ? this.surfaceBlend(this.pose.distance) : 0,
      this.renderer?.getPixelRatio() ?? 1,
      Boolean(this.activePanel?.town?.waterReturn || this.activePanel?.approach?.site),
      channelHeight,
      this.regional?.surface.geometry.parameters.widthSegments,
    );
    const animating = this.settleFigures(time);
    const seeingThrough = this.exploringClouds || this.mode === 'terrain' || this.flight?.returning;
    const mist =
      this.clearPlaces && this.mode !== 'inset'
        ? seeingThrough
          ? THREE.MathUtils.smoothstep(this.pose.distance, 135, 460)
          : 1
        : 0;
    this.clouds.mesh.visible = mist > 0;
    this.clouds.strength.value = mist;
    this.viewport.dataset.clouds = mist > 0 ? 'on' : 'off';
    this.placeMobileLandmarks(mist);
    this.anchorShapes.visible = this.mode === 'region' && !nearby;
    for (const area of this.anchorShapes.children)
      area.visible = area.userData.panel === this.activePanel?.id;
    this.positionLabels(width, height);
    if (this.renderer) {
      const size = this.renderer.getSize(new THREE.Vector2());
      if (width !== size.x || height !== size.y) this.renderer.setSize(width, height, false);
      this.renderer.render(this.scene, this.camera);
    }
    if (this.flight || animating) this.queue();
  }

  private settleFigures(time: number) {
    if (!this.tokens.length || !this.regional?.details.visible || !this.stage.visible) return false;
    if (!this.appeared) this.appeared = time;
    const elapsed = time - this.appeared;
    const animate = !this.motion.matches && elapsed < 940;
    this.viewport.dataset.figures = String(this.tokens.length);
    this.viewport.dataset.motion = animate ? 'arriving' : 'still';
    for (const [i, { object, angle }] of this.tokens.entries()) {
      const t = animate ? THREE.MathUtils.smoothstep(elapsed - (i % 3) * 80, 0, 770) : 1;
      object.rotation.x = angle || -0.14 * Math.sin(Math.PI * t);
      object.scale.y = angle ? 1 : 0.82 + 0.18 * t + 0.035 * Math.sin(t * Math.PI * 2);
    }
    return animate;
  }

  private surfaceBlend(at: number) {
    const distance = this.detailDistance();
    // Finish the shoreline and relief before the regional stop. The tilt then
    // changes only the view of this same physical surface.
    // A named range is framed at up to 109 units. Finish cutting the riverbed
    // before then so the coarser, dry parent mesh never fills its channels.
    return this.openCenter || this.regional?.isBasin
      ? 1 - THREE.MathUtils.smoothstep(at, 110, 157)
      : this.mode === 'inset'
        ? 1
        : 1 - THREE.MathUtils.smoothstep(at, distance * 1.42, distance * 2.65);
  }

  private updateSurface() {
    const scene = this.regional;
    const inset = this.mode === 'inset';
    const active = inset || this.mode === 'terrain' || this.mode === 'region' || this.flight?.returning;
    const distance = this.detailDistance();
    const blend = this.surfaceBlend(this.pose.distance);
    this.stage.visible = Boolean(scene && active && blend > 0);
    const updateDetail = (patch: RegionalTerrain) =>
      this.profile.updateDetail?.(
        patch,
        this.camera,
        this.stage.visible ? this.viewport.clientHeight : 0,
        this.renderer?.capabilities.getMaxAnisotropy() ?? 1,
        !document.documentElement.hasAttribute('data-no-textures'),
      );
    if (!scene || !this.stage.visible) {
      if (scene) updateDetail(scene);
      if (scene?.lake) updateDetail(scene.lake);
      delete this.viewport.dataset.lakeDetail;
      this.cut.set(1, 1, 0, 0);
      return;
    }
    const update = (patch: RegionalTerrain) => {
      patch.pigment.value = blend;
      if (patch.surface.morphTargetInfluences) patch.surface.morphTargetInfluences[0] = blend;
      patch.details.visible =
        this.openCenter || patch.isBasin ? blend > 0.985 : inset || this.pose.distance < distance * 1.37;
      updateDetail(patch);
    };
    update(scene);
    if (scene.lake) update(scene.lake);
    if ((scene.lake ?? scene).isBasin && scene.details.visible)
      this.viewport.dataset.lakeDetail = this.profile.waterfront?.city ?? '';
    else delete this.viewport.dataset.lakeDetail;
    if (inset) this.cut.set(1, 1, 0, 0);
    else this.cut.copy(scene.cut);
  }

  private crossingSelected() {
    return this.activePanel && this.profile.framing[this.activePanel.id]?.crossings?.[this.selection];
  }

  private onStreet() {
    return (
      this.mode === 'terrain' && this.streetPlan(this.activePanel) && this.localRoutes.has(this.selection)
    );
  }

  private isolatedMarker() {
    if (this.mode !== 'terrain' || !this.selection || !this.activePanel) return false;
    if (this.activePanel.profile === 'headland') return this.landmarks.length > 3;
    if (this.landmarks.length < 8) return false;
    const dense =
      (this.streetPlan(this.activePanel) && !this.activePanel.sightline) ||
      ['avenue', 'approach', 'headland'].includes(this.activePanel.profile ?? '');
    // A broad sighting on a detailed promontory can focus the whole model
    // without a pin. Its own area-specific caption remains the only cue.
    return dense && this.landmarks.some((label) => label.ids.includes(this.selection));
  }

  private positionLabels(width: number, height: number) {
    const follow = this.localRoutes.has(this.selection);
    const street = this.onStreet();
    const isolate = this.isolatedMarker() || street;
    if (isolate) {
      if (this.viewport.dataset.isolated !== this.selection) this.viewport.dataset.isolated = this.selection;
    } else if (this.viewport.dataset.isolated) delete this.viewport.dataset.isolated;
    if (street) {
      if (this.viewport.dataset.street !== this.selection) this.viewport.dataset.street = this.selection;
    } else if (this.viewport.dataset.street) delete this.viewport.dataset.street;
    for (const [ring, ids] of this.siteRings) ring.visible = !isolate || ids.includes(this.selection);
    for (const [id, line] of this.localRoutes) {
      line.visible = isolate
        ? id === this.selection
        : this.localRoutes.size < 3 || (follow ? this.selection === id : this.localRoutes.size < 5);
    }
    const projected = new THREE.Vector3();
    const labels = [...this.anchors, ...this.landmarks];
    const zoom = this.fitWorld().distance / this.pose.distance;
    const nearby = this.pose.distance < this.detailDistance();
    const sceneMode = this.mode === 'terrain' || this.mode === 'inset' || this.flight?.returning;
    const localCity =
      this.activePanel?.geography?.kind === 'city' &&
      !this.openCenter &&
      this.stage.visible &&
      this.regional?.details.visible
        ? this.activePanel.id
        : undefined;
    const lakeAnchor = this.regional?.lake?.details.visible
      ? this.snapshot?.panels.find((p) => p.id === this.profile.waterfront?.city)?.anchor?.at
      : undefined;
    // These two printed names share one basin. Prefer the current sheet's
    // name unless the reader explicitly picked the other spelling.
    const superseded = (id?: string) => {
      const alias = id && this.profile.alternateLabels?.[id];
      return (
        alias && (this.named === alias || this.snapshot?.names?.some((f) => f.id === alias && f.maps.length))
      );
    };
    const ranked = labels.sort((a, b) => this.labelPriority(b) - this.labelPriority(a));
    const occupied: Rect[] = Array.from(
      document.querySelectorAll<HTMLElement>(
        '.book-heading, .reading-control, .search-bar, .map-controls, .map-caption, .source-card:not([hidden]), .camera-help[open] .camera-help-panel',
      ),
      (element) => element.getBoundingClientRect(),
    );
    // At this tilt the far horizon fades behind the book controls.
    if (this.openCenter) occupied.push({ left: 0, top: 0, right: width, bottom: height * 0.09 });
    // Neighbouring pins may be closer than a label height. A leader
    // must clear the actual words, not the layout padding of another dot.
    const ink = occupied.slice();
    const visible: { label: Label; x: number; y: number; active: boolean; broad: boolean; pin: boolean }[] =
      [];
    const pins = new Map<Label, Rect>();
    const storyDots: Rect[] = [];
    for (const label of ranked) {
      const kind = label.sheet?.geography?.kind;
      const active = label.anchor && label.panel === this.activePanel?.id;
      const broad = kind === 'continent' || kind === 'sea';
      const detailed =
        label.sheet?.hasStory ||
        label.sheet?.geography?.prominent ||
        this.profile.principal.has(label.panel ?? '');
      const underCloud = Boolean(
        this.clouds.strength.value > 0.34 && this.clearPlaces && !this.clearPlaces.has(label.panel ?? ''),
      );
      const broadInFog =
        kind === 'continent' || (kind === 'region' && this.mentioned?.has(label.panel ?? ''));
      // The city is deliberately enlarged on its local plate. Regional
      // coordinates are valid on the parent map, not on its streets.
      const hillName =
        this.profile.waterfront &&
        label.panel === this.profile.waterfront.hill &&
        (lakeAnchor || (localCity === this.profile.waterfront.city && this.mode === 'region'));
      const onSheet =
        !hillName &&
        label.point.x >= this.origin[0] &&
        label.point.x <= this.origin[0] + this.sceneWidth * this.sceneScale &&
        label.point.z >= this.origin[1] &&
        label.point.z <= this.origin[1] + this.sceneDepth * this.sceneScale;
      const regionalContext = this.mode === 'region' && (kind === 'region' || kind === 'lake');
      const regionalOnCity = localCity && !active && (onSheet || (kind !== 'city' && !regionalContext));
      const show = label.anchor
        ? !(superseded(label.panel) && !active) &&
          this.mode !== 'inset' &&
          !regionalOnCity &&
          (!(sceneMode && nearby) || Boolean(this.openCenter)) &&
          (active ||
            (underCloud
              ? broadInFog && zoom < 5
              : broad
                ? zoom < 3.8
                : kind === 'city' || detailed || zoom > 1.55))
        : Boolean(
            sceneMode &&
            (label.element.dataset.waypoint !== undefined || (nearby && this.stage.visible)) &&
            (!isolate || label.ids.includes(this.selection)),
          );
      if (label.stem) label.stem.hidden = true;
      label.element.hidden = !show;
      if (!show) continue;
      if (label.anchor) {
        label.element.classList.toggle('covered-region', underCloud && Boolean(broadInFog));
        // A marked principal city keeps its caption when the current book's
        // printed plates cover another part of the world.
        const showPrincipal =
          detailed && (label.sheet?.charted || (kind === 'city' && label.sheet?.geography?.mark));
        const dotOnly =
          !active &&
          !broad &&
          (label.secondary
            ? zoom < 1.55
            : !label.sheet?.hasStory &&
              !showPrincipal &&
              (kind === 'city' || detailed) &&
              zoom < (detailed ? (width < 860 ? 1.4 : 0.8) : 2.25));
        label.element.classList.toggle('dot-only', dotOnly);
        label.element.classList.toggle('focused', active);
      }
      if (!label.anchor) {
        // Keep the bridge, road and grounded figures visible. Secondary
        // stops remain pressable, and take the full caption when selected.
        const crowded =
          this.landmarks.length > 5 &&
          (['approach', 'avenue', 'headland'].includes(this.activePanel?.profile ?? '') ||
            this.localRoutes.size >= 5);
        label.element.classList.toggle('quiet-stop', crowded && !label.ids.includes(this.selection));
        if (label.element.dataset.waypoint !== undefined)
          label.element.setAttribute(
            'aria-pressed',
            String(label.element.dataset.waypoint === this.viewport.dataset.stop),
          );
        const primary = label.element.dataset.primary;
        const focus = primary && label.ids.includes(this.selection) ? this.selection : primary;
        for (const marker of label.element.querySelectorAll<HTMLButtonElement>('[data-map-marker]')) {
          if (primary) marker.hidden = marker.dataset.mapMarker !== focus;
          marker.setAttribute('aria-pressed', String(marker.dataset.mapMarker === this.selection));
        }
      }
      projected.copy(label.point);
      if (hillName) {
        // Centre the regional name over the visible ridge within its
        // mapped area. The regional anchor itself stays on the parent plate.
        const {
          relief: [east, south],
          anchor,
          scale,
        } = this.profile.waterfront!;
        if (lakeAnchor) {
          projected.set(
            lakeAnchor[0] + (east - anchor[0]) * scale,
            0,
            lakeAnchor[1] + (south - anchor[1]) * scale,
          );
        } else {
          projected.set(
            this.origin[0] + east * this.sceneScale,
            (this.height?.(east, south) ?? 0) * this.sceneScale,
            this.origin[1] + south * this.sceneScale,
          );
        }
      }
      if (this.openCenter && this.height && label.anchor) {
        projected.y = Math.max(0, this.height(projected.x, projected.z)) + 0.18;
      }
      projected.project(this.camera);
      const x = ((1 + projected.x) * width) / 2;
      const y = ((1 - projected.y) * height) / 2;
      if (x < 0 || x > width || y < 0 || y > height || projected.z > 1 || projected.z < -1) {
        label.element.hidden = true;
        continue;
      }
      const pin = !active && !!label.pin;
      visible.push({ label, x, y, active, broad, pin });
      if (pin && detailed && !label.secondary && !label.element.classList.contains('dot-only')) {
        pins.set(label, { left: x - 6, top: y - 6, right: x + 6, bottom: y + 6 });
      } else if (pin && label.secondary && label.element.classList.contains('dot-only')) {
        storyDots.push({ left: x - 6, top: y - 6, right: x + 6, bottom: y + 6 });
      }
    }

    // Set type around the principal cities before their captions are laid out.
    // Once placed, a city's button and leader take over its reservation.
    for (const { label, x, y, active, broad, pin } of visible) {
      // A selected islet can be much smaller than its caption. Keep the
      // centre and its immediate shoreline clear of every label.
      if (
        active &&
        this.mode === 'region' &&
        (label.sheet?.geography?.kind === 'island' || label.sheet?.geography?.kind === 'lake')
      ) {
        const half = Math.min(46, width * 0.11);
        occupied.push({ left: x - half, top: y - half, right: x + half, bottom: y + half });
      }
      pins.delete(label);
      const obstacles = pins.size && !active ? [...occupied, ...pins.values()] : occupied;
      const size = label.element.getBoundingClientRect();
      const box = this.labelBox(label, x, y, size.width, size.height, width, height, obstacles, ink);
      if (!box) {
        label.element.hidden = true;
        continue;
      }
      const placement =
        label.anchor && !pin && !active && !broad && storyDots.some((dot) => collides(dot, box))
          ? regionGap(x, y, box, width, height, [...obstacles, ...storyDots])
          : box;
      occupied.push(placement);
      label.element.style.left = placement.left + 'px';
      label.element.style.top = placement.top + 'px';
      if (label.dot) label.dot.style.translate = '';
      if (!pin) ink.push(placement);
      else if (!label.element.classList.contains('dot-only')) {
        ink.push(label.element.querySelector('.anchor-text')!.getBoundingClientRect());
      }
      if (!label.stem || (label.anchor && (broad || label.element.classList.contains('dot-only')))) continue;
      const dx = THREE.MathUtils.clamp(x, placement.left, placement.right) - x;
      const dy = THREE.MathUtils.clamp(y, placement.top, placement.bottom) - y;
      const length = Math.hypot(dx, dy);
      if (pin && label.dot && length > 0) {
        occupied.push(...pinLeader(x, y, placement));
        const dot = label.dot.getBoundingClientRect();
        // Keep the offset in screen coordinates even for a rotated castle.
        label.dot.style.translate =
          x - dot.left - dot.width / 2 + 'px ' + (y - dot.top - dot.height / 2) + 'px';
      }
      if (length < 9) continue;
      label.stem.hidden = false;
      label.stem.style.left = x + 'px';
      label.stem.style.top = y + 'px';
      label.stem.style.width = length + 'px';
      label.stem.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
    }
    const city =
      this.mode === 'region' &&
      (this.activePanel?.junction || (!nearby && this.pose.distance > this.detailDistance() * 1.55))
        ? undefined
        : (localCity ??
          (this.activePanel && !this.openCenter && this.mode === 'terrain'
            ? this.activePanel.id
            : undefined));
    // Reserve the selected lane for the route. A district or road caption
    // crossing the line can look like a missing section of the journey.
    if (street || this.crossingSelected()) {
      const path = street
        ? this.snapshot?.entries.find((e) => e.id === this.selection)?.route?.points
        : ([
            [18, 42],
            [22, 45],
            [25, 47],
            [27, 48.5],
          ] as const);
      for (let i = 1; path && i < path.length; i++) {
        const [a, b] = path[i - 1],
          [c, d] = path[i];
        const steps = Math.max(1, Math.ceil(Math.hypot(c - a, d - b)));
        for (let j = 0; j <= steps; j++) {
          const x = THREE.MathUtils.lerp(a, c, j / steps),
            z = THREE.MathUtils.lerp(b, d, j / steps);
          projected
            .set(
              this.origin[0] + x * this.sceneScale,
              ((this.height?.(x, z) ?? 0) + 0.15) * this.sceneScale,
              this.origin[1] + z * this.sceneScale,
            )
            .project(this.camera);
          const u = ((projected.x + 1) * width) / 2,
            v = ((1 - projected.y) * height) / 2;
          occupied.push({ left: u - 6, right: u + 6, top: v - 6, bottom: v + 6 });
        }
      }
    }
    // Overview clears the selection immediately, but the withdrawing camera
    // still sees the town. Keep chart roads and names off the roofs until
    // the local geometry has receded, just as on the way in.
    const leavingSite =
      this.flight?.returning && !this.openCenter && this.stage.visible && this.regional?.details.visible;
    this.lettering.draw(
      width,
      height,
      zoom,
      this.mode === 'inset' || leavingSite ? 'inset' : city,
      this.clouds.strength.value > 0.34 ? (point) => insideDiscovery(point, this.cloudAreas) : undefined,
      this.named,
      ([x, z], local) => {
        const y = local
          ? (this.height?.(x, z) ?? 0) * this.sceneScale
          : this.surfaceHeight(x, z, this.pose.distance);
        projected
          .set(
            local ? this.origin[0] + x * this.sceneScale : x,
            Math.max(0, y) + 0.08,
            local ? this.origin[1] + z * this.sceneScale : z,
          )
          .project(this.camera);
        if (!Number.isFinite(projected.x + projected.y) || Math.abs(projected.z) > 1) return;
        return [((projected.x + 1) * width) / 2, ((1 - projected.y) * height) / 2];
      },
      occupied,
    );
  }

  private labelPriority(label: Label) {
    if (label.ids.includes(this.selection)) return 10;
    if (label.panel && label.panel === this.activePanel?.id) return 8;
    return label.priority;
  }

  private labelBox(
    label: Label,
    x: number,
    y: number,
    itemWidth: number,
    itemHeight: number,
    width: number,
    height: number,
    occupied: readonly Rect[],
    ink: readonly Rect[],
  ) {
    const gap = label.element.classList.contains('quiet-stop')
      ? 5
      : label.element.dataset.waypoint !== undefined
        ? 7
        : label.ids.includes('crest-walk')
          ? 54
          : label.element.classList.contains('route-label')
            ? 35
            : 15;
    const preferredTop = label.anchor ? y - itemHeight / 2 : y - itemHeight - gap;
    const pin = label.pin;
    const preferredLeft = label.anchor && pin && itemWidth > 24 ? x - 8 : x - itemWidth / 2;
    if (label.anchor && pin) {
      label.element.classList.remove('pin-right');
      for (const right of [false, true]) {
        const left = right ? x - itemWidth + 8 : preferredLeft;
        const box = { left, top: preferredTop, right: left + itemWidth, bottom: preferredTop + itemHeight };
        if (
          left < 2 ||
          box.right > width - 2 ||
          box.top < 3 ||
          box.bottom > height - 3 ||
          occupied.some((other) => collides(other, box))
        )
          continue;
        label.element.classList.toggle('pin-right', right);
        return box;
      }
      if (label.element.classList.contains('dot-only')) return;
    }
    if (label.anchor && label.priority < 5 && label.panel !== this.activePanel?.id) {
      const box = {
        left: preferredLeft,
        top: preferredTop,
        right: preferredLeft + itemWidth,
        bottom: preferredTop + itemHeight,
      };
      if (
        box.left < 2 ||
        box.right > width - 2 ||
        box.top < 3 ||
        box.bottom > height - 3 ||
        occupied.some((other) => collides(other, box))
      )
        return;
      return box;
    }
    const continent = label.sheet?.geography?.kind === 'continent';
    const street = (this.onStreet() || this.isolatedMarker()) && label.ids.includes(this.selection);
    const trace =
      label.element.classList.contains('route-label') &&
      label.ids.includes(this.selection) &&
      (!this.activePanel?.geography || street);
    const shore =
      label.anchor &&
      this.mode === 'region' &&
      label.panel === this.activePanel?.id &&
      (label.sheet?.geography?.kind === 'lake' || label.sheet?.geography?.kind === 'island');
    const offsets = shore
      ? [itemWidth / 2 + 60, -itemWidth / 2 - 60, 0]
      : continent
        ? [0, 17, -17, 37, -37]
        : trace
          ? [-(itemWidth / 2 + 34), itemWidth / 2 + 34, -92, 92, 0]
          : [0, 17, -17, 37, -37, 58, -58, 84, -84, 108, -108, -itemWidth - 16, -itemWidth - 42];
    const crossing = this.crossingSelected() && !label.anchor;
    const rows = shore
      ? [0, -28, 28, -72, 72, -105, 105]
      : crossing
        ? [-74, -103, -54, 79, -123, -32, 0]
        : street
          ? [-100, -83, -67, -39, 0, itemHeight + 110]
          : continent
            ? [0, -18, 18, -31, 31, -46, 46, -64, 64]
            : [0, -18, itemHeight + 29, -35, 35, -57, 57, -79, 79];
    // Moving a name a few pixels off the row is better than running a
    // leader across a second city. Search by distance to the ink edge,
    // retaining the usual horizontal preference for equally short stems.
    const nearby = label.anchor && !continent && !shore && label.panel !== this.activePanel?.id;
    let best: Rect | undefined,
      score = Infinity;
    for (const dy of rows) {
      if (nearby && Math.abs(dy) - itemHeight / 2 > score) continue;
      for (const dx of offsets) {
        const left = THREE.MathUtils.clamp(preferredLeft + dx, 7, Math.max(7, width - itemWidth - 7));
        const top = THREE.MathUtils.clamp(preferredTop + dy, 8, Math.max(8, height - itemHeight - 8));
        const placement = { left, top, right: left + itemWidth, bottom: top + itemHeight };
        const length = Math.hypot(
          Math.max(0, left - x, x - placement.right),
          Math.max(0, top - y, y - placement.bottom),
        );
        const cost = length + 0.16 * Math.abs(dy) + 0.085 * Math.abs(left + itemWidth / 2 - x);
        if ((nearby && cost >= score) || occupied.some((other) => collides(other, placement))) continue;
        // The two flush positions above are the only ones where a city's
        // dot is already aligned. Never put the true point under its name.
        if (pin && nearby && length === 0) continue;
        // A displaced regional name can point across a different region
        // on a narrow overview. Defer it until there is room or it is selected.
        if (nearby && length > 56 && label.element.classList.contains('area-name')) continue;
        if (nearby && (pin || length >= 9)) {
          const leader = pinLeader(x, y, placement);
          if (leader.some((mark, i) => (pin || i > 0) && ink.some((other) => collides(other, mark))))
            continue;
        }
        if (!nearby || cost === 0) return placement;
        score = cost;
        best = placement;
      }
    }
    return best;
  }

  private ground(point: ScreenPoint, y: number) {
    const width = Math.max(1, this.viewport.clientWidth);
    const height = Math.max(1, this.viewport.clientHeight);
    this.ray.setFromCamera(
      new THREE.Vector2((2 * point.x) / width - 1, 1 - (2 * point.y) / height),
      this.camera,
    );
    return this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3());
  }

  private placeMobileLandmarks(mist: number) {
    const visible: string[] = [];
    for (const { model, at, landmark } of this.mobileLandmarks) {
      landmark.object.visible =
        this.mode !== 'inset' && (mist < 0.34 || insideDiscovery(at, this.cloudAreas));
      if (!landmark.object.visible) continue;
      landmark.placeAbove((x, z) => this.surfaceHeight(at[0] + x, at[1] + z, this.pose.distance));
      visible.push(model);
    }
    const name = visible.join(' ');
    if (name && this.viewport.dataset.landmark !== name) this.viewport.dataset.landmark = name;
    if (!name && this.viewport.dataset.landmark) delete this.viewport.dataset.landmark;
  }

  private surfaceHeight(x: number, z: number, distance: number) {
    const parent = this.mode === 'inset' ? 0 : this.worldHeight(x, z);
    const cut = this.regional?.cut;
    if (
      !cut ||
      !this.height ||
      (this.mode !== 'inset' && (x < cut.x || x > cut.z || z < cut.y || z > cut.w))
    ) {
      return Math.max(0, parent);
    }
    const y = this.openCenter
      ? this.height(x, z)
      : this.height((x - this.origin[0]) / this.sceneScale, (z - this.origin[1]) / this.sceneScale) *
        this.sceneScale;
    return Math.max(0, THREE.MathUtils.lerp(parent, y, this.surfaceBlend(distance)));
  }

  private groundUnderCursor(point: ScreenPoint) {
    let hit = this.ground(point, this.pose.y);
    // Refine the plane intersection on the chart's actual relief. A ray
    // grazing the horizon can miss that relief, so keep the bounded estimate.
    for (let step = 0; hit && step < 4; step++) {
      const height = this.surfaceHeight(hit.x, hit.z, this.pose.distance);
      if (Math.abs(hit.y - height) < 0.015) break;
      const next = this.ground(point, height);
      if (!next || next.distanceTo(hit) > this.pose.distance * 0.65) break;
      hit = next;
    }
    return hit;
  }

  private bounded(pose: Pose) {
    if (this.mode === 'inset') {
      pose.x = THREE.MathUtils.clamp(
        pose.x,
        this.origin[0] - 18,
        this.origin[0] + this.sceneWidth * this.sceneScale + 18,
      );
      pose.z = THREE.MathUtils.clamp(
        pose.z,
        this.origin[1] - 17,
        this.origin[1] + this.sceneDepth * this.sceneScale + 17,
      );
    } else {
      pose.x = THREE.MathUtils.clamp(pose.x, 0, worldWidth);
      pose.z = THREE.MathUtils.clamp(pose.z, 0, worldDepth);
    }
    return pose;
  }

  private zoomAt(factor: number, point: ScreenPoint) {
    if (factor > 1) this.exploringClouds = true;
    if (factor > 1 && this.mode === 'world' && this.pose.distance >= this.fitWorld().distance * 0.8)
      this.rememberWorld();
    this.interruptFlight();
    this.applyCamera(this.pose);
    const groundBefore = this.groundUnderCursor(point);
    // A regional model can be smaller than the old 28-unit world limit.
    // It must be possible to cross its own terrain threshold by scrolling.
    const basin = this.regional?.lake?.cut;
    const overLake =
      basin &&
      groundBefore &&
      groundBefore.x > basin.x &&
      groundBefore.x < basin.z &&
      groundBefore.z > basin.y &&
      groundBefore.z < basin.w;
    const min = this.openCenter
      ? overLake && !this.viewport.dataset.journey
        ? (this.profile.waterfront?.scale ?? landscapeScale) * 31
        : 23
      : this.regional
        ? this.sceneScale * 31
        : 28;
    const max = this.mode === 'inset' ? 168 : this.fitWorld().distance * 1.36;
    const requested = this.pose.distance / factor;
    let distance = THREE.MathUtils.clamp(requested, Math.min(min, this.pose.distance), max);
    if (factor > 1 && distance < this.detailDistance() && this.snapshot && !this.viewport.dataset.journey) {
      if (groundBefore && (this.mode === 'world' || this.mode === 'region' || this.openCenter)) {
        const box = this.viewport.getBoundingClientRect();
        const pin = document
          .elementFromPoint(box.left + point.x, box.top + point.y)
          ?.closest<HTMLElement>('[data-map-panel]');
        const pointed = this.snapshot.panels.find((panel) => panel.id === pin?.dataset.mapPanel);
        const separation = (panel: Panel) =>
          panel.anchor
            ? Math.hypot(panel.anchor.at[0] - groundBefore.x, panel.anchor.at[1] - groundBefore.z)
            : Infinity;
        const selected = this.activePanel;
        const withinSheet =
          selected &&
          hasTerrain(selected) &&
          this.mode === 'region' &&
          this.regional &&
          groundBefore.x >= this.origin[0] &&
          groundBefore.x <= this.origin[0] + this.sceneWidth * this.sceneScale &&
          groundBefore.z >= this.origin[1] &&
          groundBefore.z <= this.origin[1] + this.sceneDepth * this.sceneScale;
        const nearby = this.snapshot.panels
          .filter((panel) => {
            if (!hasTerrain(panel)) return false;
            const frame = this.panelFrame(panel);
            if (panel.anchor && frame?.localBounds && frame.scale && frame.anchor) {
              const [l, t, r, b] = frame.localBounds;
              const x = (groundBefore.x - panel.anchor.at[0]) / frame.scale + frame.anchor[0];
              const z = (groundBefore.z - panel.anchor.at[1]) / frame.scale + frame.anchor[1];
              if (x >= l && x <= r && z >= t && z <= b) return true;
            }
            return (
              separation(panel) <
              (panel === selected ? Math.max(6, panel.anchor?.radius ?? 0) : (frame?.reach ?? 3.75))
            );
          })
          .sort((a, b) => separation(a) - separation(b))[0];
        const target = pointed && hasTerrain(pointed) ? pointed : withinSheet ? selected : nearby;
        if (target) {
          this.named = '';
          this.rememberWorld();
          this.selectPanel(target, false);
          // The destination can use a much smaller scale than the parent map.
          // Apply its zoom limit on the same wheel step that opens the sheet.
          distance = THREE.MathUtils.clamp(
            requested,
            Math.min(this.sceneScale * 31, this.pose.distance),
            max,
          );
          this.mode = distance < this.detailDistance() ? 'terrain' : 'region';
          this.state();
          if (distance === this.pose.distance) this.queue();
        } else if (!this.openCenter && distance !== this.pose.distance) {
          this.exploreGround(
            groundBefore.x,
            groundBefore.z,
            selected && !hasTerrain(selected) ? selected : undefined,
          );
        }
      }
    }
    if (distance === this.pose.distance) return;
    this.leaveSightline();
    if (
      factor < 1 &&
      this.mode === 'terrain' &&
      distance > this.detailDistance() * (this.openCenter ? 1.02 : 1.51)
    ) {
      this.named = '';
      this.mode = this.activePanel ? 'region' : 'world';
      if (this.openCenter) {
        this.clearDetail();
        this.height = undefined;
      }
      this.state();
    }
    if (this.mode === 'region' && distance > this.fitWorld().distance * 0.82) {
      this.mode = 'world';
      this.activePanel = undefined;
      this.height = undefined;
      this.clearDetail();
      this.state();
    }
    const next = { ...this.pose, distance };
    if (this.openCenter)
      next.y =
        this.surfaceHeight(this.pose.x, this.pose.z, distance) *
        (1 - THREE.MathUtils.smoothstep(distance, 54, 155));
    else if (this.mode === 'world' || this.mode === 'region') next.y = 0;
    this.applyCamera(next);
    const groundAfter =
      groundBefore && this.ground(point, this.surfaceHeight(groundBefore.x, groundBefore.z, distance));
    if (groundBefore && groundAfter) {
      next.x += groundBefore.x - groundAfter.x;
      next.z += groundBefore.z - groundAfter.z;
    }
    this.pose = this.bounded(next);
    this.queue();
  }

  private pan(from: ScreenPoint, to: ScreenPoint) {
    this.interruptFlight();
    this.applyCamera(this.pose);
    const start = this.ground(from, this.pose.y);
    const end = this.ground(to, this.pose.y);
    if (!start || !end) return;
    this.named = '';
    this.leaveSightline();
    const next = { ...this.pose, x: this.pose.x + start.x - end.x, z: this.pose.z + start.z - end.z };
    if (this.mode === 'terrain' && !this.openCenter && this.activePanel?.anchor) {
      const dx = Math.abs(next.x - this.origin[0] - this.sceneWidth * this.sceneScale * 0.5);
      const dz = Math.abs(next.z - this.origin[1] - this.sceneDepth * this.sceneScale * 0.5);
      if (dx > 76 * this.sceneScale || dz > 61 * this.sceneScale) {
        this.exploreGround(next.x, next.z);
      }
    }
    if (this.openCenter)
      next.y =
        this.surfaceHeight(next.x, next.z, next.distance) *
        (1 - THREE.MathUtils.smoothstep(next.distance, 54, 155));
    this.pose = this.bounded(next);
    this.queue();
  }

  private point(event: PointerEvent | WheelEvent): ScreenPoint {
    const box = this.viewport.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  private attachInput() {
    const signal = this.lifetime.signal;
    this.compass?.addEventListener('click', () => this.resetNorth(), { signal });
    this.autoTilt?.addEventListener('click', () => this.toggleAutoTilt(), { signal });
    this.sightlineControl?.addEventListener('click', () => this.viewSightline(), { signal });
    const help = document.querySelector<HTMLDetailsElement>('.camera-help');
    help?.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape' || !help.open) return;
        help.open = false;
        help.querySelector('summary')?.focus();
      },
      { signal },
    );
    this.viewport.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
    this.viewport.addEventListener(
      'pointerdown',
      (event) => {
        const touch = event.pointerType === 'touch';
        const orbit = !touch && (event.button === 2 || event.shiftKey);
        if (event.button !== 0 && event.button !== 2) return;
        if (!orbit && (event.target as HTMLElement).closest('button, input, select, a, text')) return;
        if (orbit) event.preventDefault();
        this.viewport.focus({ preventScroll: true });
        this.viewport.setPointerCapture(event.pointerId);
        this.pointers.set(event.pointerId, { point: this.point(event), orbit, touch });
        if (orbit) this.viewport.dataset.orbiting = 'true';
      },
      { signal },
    );
    this.viewport.addEventListener(
      'pointermove',
      (event) => {
        const current = this.pointers.get(event.pointerId);
        if (!current) return;
        const before = current.point;
        const after = this.point(event);
        current.point = after;
        if (current.orbit || (!current.touch && event.shiftKey)) {
          this.orbit(after.x - before.x, after.y - before.y);
          return;
        }
        const other = current.touch
          ? Array.from(this.pointers).find(([id, pointer]) => id !== event.pointerId && pointer.touch)?.[1]
              .point
          : undefined;
        if (!other) {
          this.pan(before, after);
          return;
        }
        const from = { x: (before.x + other.x) / 2, y: (before.y + other.y) / 2 };
        const to = { x: (after.x + other.x) / 2, y: (after.y + other.y) / 2 };
        const previousDistance = Math.hypot(before.x - other.x, before.y - other.y);
        const newDistance = Math.hypot(after.x - other.x, after.y - other.y);
        this.pan(from, to);
        if (previousDistance > 8 && newDistance > 8) this.zoomAt(newDistance / previousDistance, to);
      },
      { signal },
    );
    const release = (event: PointerEvent) => {
      this.pointers.delete(event.pointerId);
      if (!Array.from(this.pointers.values()).some((pointer) => pointer.orbit))
        delete this.viewport.dataset.orbiting;
    };
    this.viewport.addEventListener('pointerup', release, { signal });
    this.viewport.addEventListener('pointercancel', release, { signal });
    this.viewport.addEventListener('lostpointercapture', release, { signal });
    this.viewport.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        const change = THREE.MathUtils.clamp(event.deltaY * (event.deltaMode ? 10 : 1), -160, 160);
        this.zoomAt(Math.exp(-change * 0.004), this.point(event));
      },
      { passive: false, signal },
    );
    this.viewport.addEventListener(
      'keydown',
      (event) => {
        if (event.target !== this.viewport || event.metaKey || event.ctrlKey || event.altKey) return;
        const directions: Record<string, ScreenPoint> = {
          ArrowLeft: { x: 42, y: 0 },
          ArrowRight: { x: -42, y: 0 },
          ArrowUp: { x: 0, y: 42 },
          ArrowDown: { x: 0, y: -42 },
        };
        const movement = directions[event.key];
        if (movement && event.shiftKey) this.orbit(-movement.x * 0.55, movement.y * 0.55);
        else if (movement) {
          this.pan(
            { x: this.viewport.clientWidth / 2, y: this.viewport.clientHeight / 2 },
            {
              x: this.viewport.clientWidth / 2 + movement.x,
              y: this.viewport.clientHeight / 2 + movement.y,
            },
          );
        } else if (event.key === '+' || event.key === '=') this.zoom(1.25);
        else if (event.key === '-') this.zoom(0.8);
        else if (event.key.toLowerCase() === 'n') this.resetNorth();
        else if (event.key.toLowerCase() === 't') this.toggleAutoTilt();
        else if (event.key === 'Home' || event.key === 'Escape') this.overview();
        else return;
        event.preventDefault();
      },
      { signal },
    );
  }
}
