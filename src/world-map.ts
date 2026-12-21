import * as THREE from 'three';
import type { AtlasEntry, MapPanel as Panel, Point, ReliefGrid, MapSnapshot as Snapshot } from './atlas-types.ts';
import { createWorldArt } from './world-art.ts';
import { makeClouds } from './reading-clouds.ts';
import { MapLettering } from './map-lettering.ts';
import { along, type MapName } from './chart-names.ts';
import { sampleElevation } from './relief-grid.ts';
import {
  buildingTop, buildOpenTerrain, buildRegionalTerrain, populateLandscape, sceneDepth, sceneWidth, signedDistance, worldGeometry, worldMaterial,
  type RegionalTerrain,
} from './terrain-scene.ts';

const worldWidth = 1000;
const worldDepth = 600;
const landscapeScale = 0.52;
const insetCenter: Point = [1500, 300];
const terrainThreshold = 155;
const principalPlaces = new Set(['malaz-city', 'itko-kan', 'unta', 'darujhistan', 'genabaris', 'pale',
  'letheras', 'aren', 'capustan', 'kolanse-city', 'ehrlitan', 'yghatan']);

type Pose = { x: number; y: number; z: number; distance: number; yaw: number };
type View = 'world' | 'region' | 'terrain' | 'inset';
type Flight = { from: Pose; to: Pose; started: number; duration: number; returning: boolean };
type ScreenPoint = { x: number; y: number };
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
  sheet?: Panel;
};

function hasTerrain(panel: Panel) {
  return Boolean(panel.terrain.length || panel.schematicTown);
}

function samplePath(points: readonly Point[], interval: number) {
  const samples: Point[] = [];
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1];
    const [tx, tz] = points[i];
    const count = Math.max(1, Math.ceil(Math.hypot(tx - x, tz - z) / interval));
    for (let step = 0; step < count; step++) {
      samples.push([THREE.MathUtils.lerp(x, tx, step / count), THREE.MathUtils.lerp(z, tz, step / count)]);
    }
  }
  if (points.length) samples.push(points[points.length - 1]);
  return samples;
}

function streetPlan(panel?:Panel) {
  return panel && ['malaz-city','darujhistan','letheras'].includes(panel.id);
}

function drawRoute(entry: AtlasEntry, height: (x: number, z: number) => number, street=false) {
  const regional=entry.route?.regional;
  const points = samplePath(regional?.path ?? entry.route?.points ?? [], regional ? .36 : street ? .45 : .92);
  const scale=regional ? .46 : street ? .68 : 1;
  const line = new THREE.BufferGeometry().setFromPoints(
    points.map(([x, z]) => new THREE.Vector3(x, Math.max(.035,height(x, z)) + 0.27*scale, z)),
  );
  const ink = 0xffe2a0;
  const material = entry.route?.certainty === 'stated'
    ? new THREE.LineBasicMaterial({ color: ink })
    : new THREE.LineDashedMaterial({ color: ink, dashSize: 1.12*scale, gapSize: .75*scale });
  const path = new THREE.Line(line, material);
  path.computeLineDistances();
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(.26, 10, 6), new THREE.MeshBasicMaterial({
    color: entry.route?.certainty === 'stated' ? 0xffefbf : 0xffc163,
  }), Math.ceil(points.length / 2));
  const edging = new THREE.InstancedMesh(new THREE.SphereGeometry(.37, 10, 6), new THREE.MeshBasicMaterial({
    color: 0x633b21,
  }), dots.count);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < points.length; i += 2) {
    const [x, z] = points[i];
    const y = Math.max(.035,height(x, z));
    edging.setMatrixAt(i / 2, matrix.makeScale(scale,.44*scale,scale).setPosition(x, y + .15*scale, z));
    dots.setMatrixAt(i / 2, matrix.makeScale(scale,scale,scale).setPosition(x, y + .33*scale, z));
  }
  const route = new THREE.Group();
  if(street) {
    // This is ink on a map. Illustrative roofs must not erase the course
    // through an alley. Sample the actual deck and road heights as before.
    [path,edging,dots].forEach((object,i)=>{
      object.material.depthTest=false;
      object.material.depthWrite=false;
      object.material.transparent=true;
      object.renderOrder=10+i;
    });
  }
  route.add(path, edging, dots);
  return route;
}

function drawFormation(entry: AtlasEntry, point: Point, height: (x: number, z: number) => number) {
  const figures = new THREE.Group();
  const traveller=entry.kind==='character';
  const coats = new THREE.MeshStandardMaterial({ color: entry.condition === 'fallen' ? 0x584c42 : traveller ? 0x215868 : 0x9c4439 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xcdab7a, roughness: .72 });
  const body = new THREE.CylinderGeometry(.3,.48,1.15,8);
  const head = new THREE.SphereGeometry(.31, 10, 8);
  const collar = new THREE.CylinderGeometry(.22,.43,.29,8);
  const base = new THREE.CylinderGeometry(.45,.52,.16,10);
  const count = traveller ? 1 : entry.figures ?? 3;
  for (let i = 0; i < count; i++) {
    const x = point[0] + (i - (count - 1) / 2) * 1.38;
    const z = point[1] + (traveller ? 1.24 : 2.45) + (i % 2) * .75;
    const soldier = new THREE.Group();
    const coat = new THREE.Mesh(body, coats);
    coat.position.y = .69;
    coat.castShadow = true;
    const helmet = new THREE.Mesh(head, silver);
    helmet.position.y = 1.48;
    const shoulder=new THREE.Mesh(collar,coats);
    shoulder.position.y=1.24;
    const stand=new THREE.Mesh(base,silver);
    stand.position.y=.08;
    soldier.add(coat,helmet,shoulder,stand);
    const ground=height(x,z);
    if(ground<0) continue;
    soldier.position.set(x,ground+.035,z);
    if (entry.condition === 'fallen') soldier.rotation.x = Math.PI / 2;
    figures.add(soldier);
  }
  return figures;
}

function drawArea([x, z]: Point, radius: number, height: (x: number, z: number) => number) {
  const ring = new THREE.RingGeometry(radius - .33, radius, 72);
  ring.rotateX(-Math.PI / 2);
  ring.translate(x, 0, z);
  const vertices = ring.getAttribute('position');
  for (let i = 0; i < vertices.count; i++) vertices.setY(i, height(vertices.getX(i), vertices.getZ(i)) + .12);
  const material = new THREE.MeshBasicMaterial({ color: 0xf2d291, opacity: .61, transparent: true, depthWrite: false });
  return new THREE.Mesh(ring, material);
}

function dispose(group: THREE.Group, retainedTexture?: THREE.Texture) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  group.traverse((object) => {
    if (object instanceof THREE.InstancedMesh) object.dispose();
    if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
      geometries.add(object.geometry);
      for (const material of [object.material].flat()) materials.add(material);
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) {
    if ('map' in material && material.map instanceof THREE.Texture && material.map !== retainedTexture) material.map.dispose();
    material.dispose();
  }
  group.clear();
}

function collides(a: Rect, b: Rect) {
  const gap = 4;
  return a.left < b.right + gap && a.right + gap > b.left && a.top < b.bottom + gap && a.bottom + gap > b.top;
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
    const px = x + i * dx / steps, py = y + i * dy / steps;
    marks.push({ left: px - 1, top: py - 1, right: px + 1, bottom: py + 1 });
  }
  return marks;
}

function pitchFor(distance: number) {
  return 1.02 * (1 - THREE.MathUtils.smoothstep(distance, 72, 158));
}

function distanceFor(width: number, depth: number, aspect: number) {
  return Math.max(depth, width / aspect) / (2 * Math.tan(THREE.MathUtils.degToRad(18)));
}


export class WorldMap {
  private readonly scene = new THREE.Scene();
  private readonly clouds = makeClouds();
  private readonly lettering: MapLettering;
  private named = '';
  private clearPlaces?: ReadonlySet<string>;
  private readonly camera = new THREE.PerspectiveCamera(36, 1, .1, 4500);
  private readonly stage = new THREE.Group();
  private readonly anchorShapes = new THREE.Group();
  private readonly riverInk = new THREE.LineBasicMaterial({ color: 0x164b5a, transparent: true, depthWrite: false });
  private readonly light = new THREE.DirectionalLight(0xffeed1, 2.65);
  private readonly renderer: THREE.WebGLRenderer | undefined;
  private readonly motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly ray = new THREE.Raycaster();
  private readonly pointers = new Map<number, ScreenPoint>();
  private readonly world: THREE.Mesh;
  private readonly worldTexture: THREE.CanvasTexture;
  private readonly atlasGrid: ReliefGrid;
  private readonly cityCoast: ReturnType<typeof createWorldArt>['cityCoast'];
  private readonly hillside: ReturnType<typeof createWorldArt>['hillside'];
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
  private tokens:{object:THREE.Object3D;angle:number}[]=[];
  private appeared=0;
  private stopRing:THREE.Mesh|undefined;
  private localRoutes=new Map<string,THREE.Group>();
  private siteRings=new Map<THREE.Object3D,string[]>();
  private frame = 0;
  private hasSize = false;

  constructor(
    private viewport: HTMLElement,
    private labels: HTMLElement,
    private onEntry: (entry: AtlasEntry) => void,
    onName: (feature: MapName) => void,
    private onGroup: (places:AtlasEntry[], title:string)=>void,
  ) {
    this.lettering = new MapLettering(onName);
    const atlas = createWorldArt();
    const worldImage = atlas.canvas;
    this.atlasGrid = atlas.grid;
    this.cityCoast = atlas.cityCoast;
    this.hillside = atlas.hillside;
    this.worldTexture = new THREE.CanvasTexture(worldImage);
    this.worldTexture.colorSpace = THREE.SRGBColorSpace;
    this.worldTexture.anisotropy = 8;
    this.world = new THREE.Mesh(worldGeometry(this.atlasGrid), worldMaterial(this.worldTexture, this.cut));
    for (const points of atlas.channels) {
      const ink = new THREE.BufferGeometry().setFromPoints(
        points.map(({ x, y }) => new THREE.Vector3(x, this.worldHeight(x, y) + .12, y)));
      this.world.add(new THREE.Line(ink, this.riverInk));
    }
    this.scene.background = new THREE.Color(0x0b2232);
    this.camera.up.set(0, 0, -1);
    this.light.castShadow = true;
    this.light.position.set(433, 78, 250);
    this.light.target.position.set(500, 0, 300);
    this.light.shadow.mapSize.set(2048, 2048);
    this.light.shadow.normalBias = .055;
    this.light.shadow.bias = -.00015;
    const shadow = this.light.shadow.camera;
    shadow.left = shadow.bottom = -49;
    shadow.right = shadow.top = 49;
    shadow.near = 1;
    shadow.far = 230;
    shadow.updateProjectionMatrix();
    this.scene.add(
      new THREE.HemisphereLight(0xf3eccf, 0x41626a, 1.45),
      this.light, this.light.target, this.world, this.stage, this.anchorShapes, this.clouds.mesh,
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
      this.viewport.style.backgroundImage = 'url(' + worldImage.toDataURL() + ')';
      this.viewport.style.backgroundPosition = 'center';
      this.viewport.style.backgroundSize = 'contain';
      this.viewport.style.backgroundRepeat = 'no-repeat';
    }
    new ResizeObserver(() => {
      const centered = this.pose.x === worldWidth / 2 && this.pose.z === worldDepth / 2;
      if (this.mode === 'world' && !this.flight && (!this.hasSize || centered)) this.pose = this.fitWorld();
      this.queue();
    }).observe(viewport);
    const overlayResize = new ResizeObserver(() => this.queue());
    for (const element of document.querySelectorAll('.source-card, .map-caption')) overlayResize.observe(element);
    this.motion.addEventListener('change', () => {
      if(this.motion.matches && this.tokens.length) this.queue();
      if (this.motion.matches && this.flight) {
        this.pose = this.flight.to;
        if (this.flight.returning) this.clearDetail();
        this.flight = undefined;
        this.queue();
      }
    });
    this.attachInput();
    this.queue();
  }

  get available() {
    return Boolean(this.renderer);
  }

  setClouds(places?: ReadonlySet<string>) {
    this.clearPlaces = places;
    if (places && this.snapshot) this.clouds.clearAround(this.snapshot.panels, places);
    this.queue();
  }

  setSnapshot(snapshot: Snapshot | undefined, places?: ReadonlySet<string>) {
    const worldPose = this.returnPose ?? (this.flight?.returning ? this.flight.to : undefined);
    this.flight = undefined;
    this.snapshot = snapshot;
    this.setClouds(places);
    this.selection = '';
    this.pose = { ...(worldPose ?? (this.mode === 'world' ? this.pose : this.fitWorld())), yaw: 0 };
    this.returnPose = undefined;
    this.activePanel = undefined;
    this.height = undefined;
    this.mode = 'world';
    this.state();
    this.clearDetail();
    dispose(this.anchorShapes);
    this.labels.replaceChildren();
    this.named = '';
    this.lettering.reset(this.labels,snapshot?.names ?? [],new Set(snapshot?.panels.filter(p=>p.charted && !p.geography).map(p=>p.id)));
    this.anchors = [];
    this.landmarks = [];
    for (const panel of snapshot?.panels ?? []) {
      if (panel.anchor && !snapshot?.names?.some(f=>f.id===panel.id)) this.addAnchor(panel);
    }
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    // A rewind clears both chapter geometry and the old GPU frame before a later callback can paint.
    this.draw(performance.now());
  }

  focusPanel(id: string) {
    this.named = '';
    const guide=this.snapshot?.names?.find(f=>f.id===id);
    if (guide) { this.focusName(guide); return; }
    const panel = this.snapshot?.panels.find((candidate) => candidate.id === id);
    if (!panel || (!panel.anchor && !hasTerrain(panel))) return;
    this.selection = '';
    if (panel.anchor && this.activePanel === panel && this.mode === 'region' && !hasTerrain(panel)) {
      const [x, z] = panel.anchor.at;
      this.exploreGround(x, z, panel);
      this.flyTo({ x, z, distance: 74, yaw: 0, y: Math.max(0, this.worldHeight(x, z)) }, 690);
    } else if (!panel.anchor || ((this.activePanel === panel || this.openCenter) && this.mode !== 'world' && hasTerrain(panel))) {
      this.openTerrain(panel);
    } else {
      this.openRegion(panel);
    }
  }

  focusName(label: MapName) {
    if (!this.snapshot?.names?.includes(label)) return;
    const [x,z] = along(label.path,.5);
    this.selection = '';
    if (label.city) {
      const panel = this.snapshot.panels.find(p=>p.id===label.city);
      if (!panel) return;
      this.openTerrain(panel,[x,z]);
    } else {
      const inset = this.mode === 'inset';
      this.exploreGround(x,z);
      const span = label.path.reduce((d,[u,v])=>Math.max(d,Math.hypot(u-x,v-z)),0);
      const distance = THREE.MathUtils.clamp(span*3.7/Math.min(1,this.aspect()),42,109);
      this.flyTo({x,y:Math.max(0,this.height?.(x,z) ?? 0),z,distance,yaw:0},inset ? 0 : 744);
    }
    this.named = label.id;
  }

  focusEntry(entry: AtlasEntry) {
    this.named = '';
    const current = this.snapshot?.entries.find((candidate) => candidate.id === entry.id);
    if (!current) return;
    if (current.route?.regional) { this.focusJourney(current); return; }
    const panelId = current.plot?.panel ?? current.route?.panel ?? current.area;
    const guide=this.snapshot?.names?.find(f=>f.id===panelId);
    if (guide) { this.focusName(guide); return; }
    const panel = this.snapshot?.panels.find((candidate) => candidate.id === panelId);
    this.selection = current.id;
    if (!panel) {
      this.queue();
      return;
    }
    if (!hasTerrain(panel) || (panel.anchor && current.area && !current.plot && !current.route?.points && !panel.relief?.source?.volume)) {
      if (panel.anchor) this.openRegion(panel);
      return;
    }
    const points = current.route?.points;
    const location = current.plot?.at ?? (points?.length ? points[Math.floor(points.length / 2)] : undefined);
    this.openTerrain(panel, location, points);
  }

  focusJourney(entry:AtlasEntry,stop?:number) {
    const trace=entry.route?.regional;
    if(!trace || !this.snapshot?.entries.includes(entry)) return;
    const waypoint=stop===undefined ? undefined : trace.stops[stop];
    if(stop!==undefined && !waypoint) return;
    const xs=trace.path.map(p=>p[0]), zs=trace.path.map(p=>p[1]);
    const spanX=Math.max(...xs)-Math.min(...xs),spanZ=Math.max(...zs)-Math.min(...zs);
    const cx=Math.min(...xs)+spanX/2, cz=Math.min(...zs)+spanZ/2;
    const inset=this.mode==='inset';
    if(this.viewport.dataset.journey!==entry.id || !this.regional) {
      this.exploreGround(cx,cz);
      const height=this.height!;
      const floor=(x:number,z:number)=>Math.max(.035,height(x,z));
      this.regional!.details.add(drawRoute(entry,floor));
      for(const [i,s] of trace.stops.entries()) {
        const [x,z]=trace.path[s.index];
        const token=new THREE.Mesh(new THREE.CylinderGeometry(.3,.41,.21,20),
          new THREE.MeshStandardMaterial({color:0xffdf97,roughness:.58}));
        token.position.set(x,floor(x,z)+.14,z);
        this.regional!.details.add(token);
        const button=document.createElement('button');
        button.type='button';
        button.className='map-label journey-waypoint';
        button.dataset.waypoint=String(i);
        button.title=s.name;
        button.setAttribute('aria-label','Follow route to '+s.name);
        button.textContent=String(i+1);
        button.addEventListener('click',()=>this.focusJourney(entry,i));
        const stem=document.createElement('span');
        stem.className='map-label-stem';
        stem.hidden=true;
        this.labels.append(button,stem);
        this.landmarks.push({element:button,point:new THREE.Vector3(x,floor(x,z)+.34,z),
          ids:[entry.id],anchor:false,priority:10,stem});
      }
      this.stopRing=new THREE.Mesh(new THREE.RingGeometry(.69,.83,36),new THREE.MeshBasicMaterial({
        color:0xffdfa2,side:THREE.DoubleSide,transparent:true,opacity:.87,depthWrite:false}));
      this.stopRing.rotation.x=-Math.PI/2;
      this.regional!.details.add(this.stopRing);
    }
    const [x,z]=waypoint ? trace.path[waypoint.index] : [cx,cz];
    const y=Math.max(.035,this.height!(x,z));
    const distance=waypoint ? 29 : THREE.MathUtils.clamp(distanceFor(spanX*1.45,spanZ*2.25,this.aspect()),46,106);
    this.selection=entry.id;
    this.viewport.dataset.journey=entry.id;
    if(waypoint) this.viewport.dataset.stop=String(stop);
    else delete this.viewport.dataset.stop;
    this.stopRing!.visible=!!waypoint;
    this.stopRing!.position.set(x,y+.4,z);
    this.flyTo({x,z,y,distance,yaw:0},inset ? 0 : waypoint ? 600 : 830);
  }

  overview() {
    this.named = '';
    const returningFlight = this.flight?.returning ? this.flight : undefined;
    const target = this.returnPose ?? returningFlight?.to ?? this.fitWorld();
    const isInset = this.mode === 'inset';
    const returning = (this.mode === 'terrain' || this.mode === 'region' || Boolean(returningFlight))
      && this.stage.children.length > 0;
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
    return Math.max(.5, this.viewport.clientWidth / Math.max(1, this.viewport.clientHeight));
  }

  private fitWorld(): Pose {
    return {
      x: worldWidth / 2, y: 0, z: worldDepth / 2,
      distance: distanceFor(worldWidth * 1.03, worldDepth * 1.05, this.aspect()),
      yaw: 0,
    };
  }

  private fitScene() {
    return this.sceneScale * Math.max(148, distanceFor(sceneWidth * 1.1, sceneDepth, this.aspect()));
  }

  private detailDistance() {
    return Math.max(terrainThreshold * this.sceneScale / landscapeScale, this.fitScene() * 1.19);
  }

  private rememberWorld() {
    if (this.mode === 'world' && !this.returnPose) {
      this.returnPose = { ...(this.flight?.returning ? this.flight.to : this.pose), yaw: 0 };
    }
  }

  private openRegion(panel: Panel) {
    this.named = '';
    if (!panel.anchor) return;
    this.rememberWorld();
    const fromInset = this.mode === 'inset';
    this.selectPanel(panel, false);
    this.mode = 'region';
    this.state();
    const [x, z] = panel.anchor.at;
    const kind = panel.geography?.kind;
    const distance = kind === 'continent' || kind === 'sea'
      ? distanceFor(275, 184, this.aspect())
      : Math.max((panel.anchor.radius ?? 9) * 5, this.detailDistance() * 1.2);
    this.flyTo({ x, y: 0, z, distance, yaw: 0 }, fromInset ? 0 : 700);
  }

  private openTerrain(panel: Panel, point?: Point, course?:readonly Point[]) {
    this.named = '';
    if (!hasTerrain(panel)) {
      if (panel.anchor) this.openRegion(panel);
      return;
    }
    this.rememberWorld();
    const intoInset = !panel.anchor && this.mode !== 'inset';
    const outOfInset = Boolean(panel.anchor) && this.mode === 'inset';
    this.selectPanel(panel, !panel.anchor);
    this.mode = panel.anchor ? 'terrain' : 'inset';
    this.state();
    let distance = this.fitScene() * (panel.sightline ? .81 : panel.profile==='headland' ? (point ? .65 : .78) : panel.profile==='avenue' ? .89 : panel.id === 'letheras' ? (point ? .64 : .97)
      : panel.schematicTown ? .84 : panel.id === 'pale' && !point ? .76 : 1);
    const sceneScale = this.sceneScale;
    const sightline = course && streetPlan(panel) ? undefined : panel.sightline;
    let local: Point = point ?? (sightline ? [
      THREE.MathUtils.lerp(sightline.from[0], sightline.to[0], .63),
      THREE.MathUtils.lerp(sightline.from[1], sightline.to[1], .63),
    ] : panel.id === 'pale' ? [83, 41] : [sceneWidth / 2, sceneDepth / 2]);
    if(course?.length && streetPlan(panel)) {
      const xs=course.map(p=>p[0]),zs=course.map(p=>p[1]);
      const west=Math.min(...xs),east=Math.max(...xs),north=Math.min(...zs),south=Math.max(...zs);
      local=[(west+east)/2,(north+south)/2];
      // Keep a little more than one street of context around the endpoints.
      const fit=distanceFor(Math.max(27,(east-west)*1.55+11),Math.max(30,(south-north)*1.45+12),this.aspect());
      distance=Math.min(distance,fit*sceneScale);
    } else if (point && this.isolatedMarker()) {
      if(streetPlan(panel)) distance=this.fitScene()*.51;
      if(panel.profile==='avenue' && point[1]<16) distance=this.fitScene()*.42;
    }
    if(panel.profile==='headland' && !point) local=[55,44];
    if(panel.profile==='headland' && point && point[0]<50) local=[55,local[1]];
    const y = panel.profile==='headland' ? 8.5*sceneScale : point ? this.placementHeight(local) * sceneScale * .63
      : panel.schematicTown ? this.placementHeight(local) * sceneScale : 0;
    const target: Pose = {
      x: this.origin[0] + local[0] * sceneScale, y, z: this.origin[1] + local[1] * sceneScale, distance,
      yaw: sightline ? Math.atan2(sightline.from[0] - sightline.to[0], sightline.from[1] - sightline.to[1])
        : panel.profile==='approach' ? 2.8 : panel.profile==='avenue' ? -2.70 : 0,
    };
    if (intoInset) this.pose = { ...target, distance: Math.max(159, target.distance) };
    this.flyTo(target, outOfInset ? 0 : 810);
  }

  private selectPanel(panel: Panel, inset: boolean) {
    if (this.activePanel === panel) return;
    this.clearDetail();
    this.activePanel = panel;
    this.height = undefined;
    if (!hasTerrain(panel)) return;
    const center = panel.anchor?.at ?? insetCenter;
    // The two city plates cover a much smaller area than the coastal landscape.
    // Tie the local waterfront to the city mark on the lake's southern shore.
    const lake = panel.profile === 'city';
    const localAnchor = lake ? [52, 32] : panel.id === 'malaz-city' ? [28, 45] : panel.profile === 'coast' ? [81, 45]
      : panel.id === 'pale' ? [95, 38] : [sceneWidth / 2, sceneDepth / 2];
    const sceneScale = lake ? .235 : panel.profile==='headland' || panel.profile==='avenue' ? .065 : panel.profile==='approach' ? .085 : panel.schematicTown ? .125 : panel.id === 'malaz-city' ? .079
      : panel.id === 'pale' ? .108 : panel.profile === 'coast' ? .44 : panel.geography?.kind === 'city' ? .22 : landscapeScale;
    this.sceneScale = sceneScale;
    this.origin = [center[0] - localAnchor[0] * sceneScale, center[1] - localAnchor[1] * sceneScale];
    this.stage.position.set(this.origin[0], 0, this.origin[1]);
    this.stage.scale.setScalar(sceneScale);
    this.light.position.set(center[0] - 53, 69, center[1] - 72);
    const shadow = this.light.shadow.camera;
    const extent = sceneScale * 80;
    shadow.left = shadow.bottom = -extent;
    shadow.right = shadow.top = extent;
    shadow.near = 108 - extent;
    shadow.far = 118 + extent;
    shadow.updateProjectionMatrix();
    this.light.shadow.normalBias = .048 * sceneScale;
    this.light.shadow.bias = -.00007;
    this.light.target.position.set(center[0], 1, center[1]);
    this.light.target.updateMatrixWorld();
    const coast = panel.schematicTown || panel.profile==='headland' ? this.cityCoast(this.origin, sceneScale) : undefined;
    const roads = this.snapshot?.names?.filter(f=>f.city === panel.id && f.kind === 'road').map(f=>f.path);
    const surface = buildRegionalTerrain(panel, this.origin, sceneScale, this.atlasGrid, this.worldTexture, inset, coast, roads);
    this.regional = surface;
    this.height = surface.height;
    if (inset) this.drawInsetFrame();
    this.stage.add(surface.surface, surface.water, surface.details);
    if (panel.relief) this.viewport.dataset.relief = 'authored';
    if (panel.sightline) this.viewport.dataset.sightline = panel.id;
    if (panel.schematicTown) this.viewport.dataset.town = panel.id;
    if (panel.geography?.kind === 'city') {
      let vertices = 0;
      surface.details.traverse((mesh) => {
        if (mesh instanceof THREE.Mesh && mesh.castShadow) vertices += mesh.geometry.getAttribute('position').count;
      });
      this.viewport.dataset.cityVertices = String(vertices);
    }
    const groups = new Map<string, { at: Point; entries: AtlasEntry[] }>();
    for (const entry of this.snapshot?.entries ?? []) {
      if (entry.route?.panel === panel.id && entry.route.points && entry.route.points.length > 1) {
        const points = entry.route.points;
        // The passage follows the upper deck of the bridge, not the dry bed.
        const trail=(x:number,z:number)=>{
          if(panel.profile==='approach' && z>61.5 && z<74.2 && Math.abs(x-60)<1.6) return 3.42+(z-62)*.07;
          if(panel.id==='malaz-city' && ((Math.abs(x-60)<.75 && z>50.7 && z<57.45)
            || (Math.abs(x-75.9)<.75 && z>35.6 && z<42.65))) return Math.max(surface.height(x,z),1.25);
          return surface.height(x,z);
        };
        const line=drawRoute(entry,trail,streetPlan(panel));
        this.localRoutes.set(entry.id,line);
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
      const troop=entries.find(e=>e.kind==='army') ?? entries.find(e=>e.kind==='character' && e.condition!=='fallen');
      if(troop) {
        const ground=panel.id==='malaz-city' && at[0]===60 && at[1]===54.1 ? ()=>1.18 : surface.height;
        const formation=drawFormation(troop,at,ground);
        surface.details.add(formation);
        for(const object of formation.children) this.tokens.push({object,angle:object.rotation.x});
      }
      const radius = entries.find((entry) => entry.plot?.radius)?.plot?.radius;
      if (radius) {
        const ring=drawArea(at,radius,surface.height);
        this.siteRings.set(ring,entries.map(entry=>entry.id));
        surface.details.add(ring);
      }
      this.addLandmark(at, entries, false);
    }
  }

  private drawInsetFrame() {
    const geometry = new THREE.BoxGeometry(sceneWidth + 2.6, 2.8, sceneDepth + 2.6);
    const inset = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0x7b7354, roughness: .88 }));
    inset.position.set(sceneWidth / 2, -2.8, sceneDepth / 2);
    this.stage.add(inset);
  }

  private exploreGround(x: number, z: number, panel?: Panel) {
    this.rememberWorld();
    this.clearDetail();
    this.light.position.set(x - 53, 69, z - 72);
    this.light.target.position.set(x, 0, z);
    const shadow = this.light.shadow.camera;
    shadow.left = shadow.bottom = -68;
    shadow.right = shadow.top = 68;
    shadow.near = 32;
    shadow.far = 200;
    shadow.updateProjectionMatrix();
    this.light.shadow.normalBias = .03;
    this.light.shadow.bias = -.0001;
    this.light.target.updateMatrixWorld();
    this.stage.position.set(0, 0, 0);
    this.stage.scale.setScalar(1);
    this.activePanel = panel;
    this.selection = '';
    this.mode = 'terrain';
    this.openCenter = [x, z];
    this.regional = buildOpenTerrain(x, z, this.atlasGrid, this.worldTexture, this.hillside);
    this.height = this.regional.height;
    populateLandscape(this.regional, this.snapshot?.panels ?? []);
    this.stage.add(this.regional.surface, this.regional.water, this.regional.details);
    this.viewport.dataset.relief = 'landscape';
    this.state();
  }

  private clearDetail() {
    this.localRoutes.clear();
    this.siteRings.clear();
    delete this.viewport.dataset.isolated;
    delete this.viewport.dataset.street;
    this.tokens=[];
    this.appeared=0;
    this.stopRing=undefined;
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
    delete this.viewport.dataset.cityVertices;
    for (const landmark of this.landmarks) {
      landmark.element.remove();
      landmark.stem?.remove();
    }
    this.landmarks = [];
  }

  private placementHeight([x, z]: Point) {
    let height = Math.max(0, this.height?.(x, z) ?? 0);
    if (this.regional && this.activePanel?.relief?.details?.length) {
      // A plate's building footprint can contain a whole cluster of roofs.
      // End the leader on the actual model immediately below its anchor.
      this.stage.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(
        new THREE.Vector3(this.origin[0] + x * this.sceneScale, 100, this.origin[1] + z * this.sceneScale),
        new THREE.Vector3(0, -1, 0),
      );
      const roofs = this.regional.details.children.filter((item) => item instanceof THREE.Mesh && item.castShadow);
      const hit = ray.intersectObjects(roofs, false)[0];
      return hit ? Math.max(height, hit.point.y / this.sceneScale) : height;
    }
    for (const terrain of this.activePanel?.terrain ?? []) {
      if (terrain.tone === 'building' && terrain.height && this.height && signedDistance(terrain.shape, x, z) >= 0) {
        height = Math.max(height, buildingTop(terrain, this.height));
      }
    }
    return height;
  }

  private state() {
    this.viewport.dataset.view = this.mode;
    if (this.activePanel) this.viewport.dataset.panel = this.activePanel.id;
    else delete this.viewport.dataset.panel;
    this.world.visible = this.mode !== 'inset';
  }

  private worldHeight(x: number, z: number) {
    return sampleElevation(this.atlasGrid, x / worldWidth, z / worldDepth);
  }

  private addAnchor(panel: Panel) {
    const anchor = panel.anchor;
    if (!anchor) return;
    const [x, z] = anchor.at;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'map-anchor' + (anchor.certainty === 'approximate' ? ' approximate' : '');
    button.dataset.geographic = panel.geography?.kind ?? 'city';
    if (panel.hasStory) button.classList.add('active-story');
    if (panel.charted) button.classList.add('charted');
    if (principalPlaces.has(panel.id)) button.classList.add('principal');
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
    const kind = panel.geography?.kind;
    const chartedCity = panel.charted && kind === 'city';
    const principal = principalPlaces.has(panel.id);
    const priority = panel.hasStory ? 7 : chartedCity && principal ? 6.5 : kind === 'continent' ? 6
      : chartedCity ? 5.5 : principal ? 5 : kind === 'sea' ? 4 : kind === 'city' ? 3 : 2;
    const stem = document.createElement('span');
    stem.className = 'map-label-stem geographic-stem';
    stem.setAttribute('aria-hidden', 'true');
    stem.hidden = true;
    this.labels.prepend(stem);
    this.anchors.push({ element: button, point: new THREE.Vector3(x, this.worldHeight(x, z) + .18, z),
      ids: [], panel: panel.id, anchor: true, priority, sheet: panel, stem, dot });
    if (anchor.certainty === 'approximate' && anchor.radius) {
      const material = new THREE.MeshBasicMaterial({
        color: 0xe7b87a, transparent: true, opacity: .42, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
      });
      const geometry = new THREE.RingGeometry(anchor.radius * .975, anchor.radius, 96);
      geometry.rotateX(-Math.PI / 2);
      const points = geometry.getAttribute('position');
      for (let i = 0; i < points.count; i++) {
        points.setY(i, this.worldHeight(x + points.getX(i), z + points.getZ(i)) + .09);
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
      if(this.onStreet() || this.isolatedMarker()) this.focusEntry(entry);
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
    const places=entries.filter(e=>e.kind==='place').sort((a,b)=>a.name.length-b.name.length);
    if (!route && (places.length>1 || entries.length>5)) {
      const title=places[0]?.name ?? entries[0].lastSeen?.place ?? 'Local sightings';
      element.classList.add('grouped-site');
      element.dataset.primary=(places[0] ?? entries[0]).id;
      for(const entry of entries) {
        const mark=this.marker(entry,true);
        mark.hidden=entry.id!==element.dataset.primary;
        element.append(mark);
      }
      const count=document.createElement('button');
      count.type='button';
      count.textContent='+'+(entries.length-1);
      count.setAttribute('aria-label','Browse '+entries.length+' records at '+title);
      count.className='site-count';
      count.addEventListener('click',()=>this.onGroup(entries,title));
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
      element, stem,
      point: new THREE.Vector3(
        this.origin[0] + at[0] * this.sceneScale,
        ((route ? Math.max(.035,this.placementHeight(at)) : this.placementHeight(at)) + .46) * this.sceneScale,
        this.origin[1] + at[1] * this.sceneScale,
      ),
      ids: entries.map((entry) => entry.id),
      anchor: false,
      priority: route ? 3 : 2,
    });
  }

  private pitch(pose: Pose) {
    // Both named sites and open country descend from a north-up overview.
    if ((this.mode === 'world' && !this.flight?.returning) || this.mode === 'region') return 0;
    return pitchFor(pose.distance / Math.max(this.sceneScale / landscapeScale, this.fitScene() / 94));
  }

  private yaw(pose: Pose, pitch: number) {
    return pose.yaw * THREE.MathUtils.smoothstep(pitch, 0, .76);
  }

  private applyCamera(pose: Pose) {
    const pitch = this.pitch(pose);
    const yaw = this.yaw(pose, pitch);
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
    const card=(this.viewport.dataset.journey || this.onStreet() || this.isolatedMarker()) && this.mode==='terrain' ?
      document.querySelector<HTMLElement>('.source-card:not([hidden])') : null;
    this.camera.zoom=1;
    if(card) {
      const w=this.viewport.clientWidth,h=this.viewport.clientHeight;
      const bounds=card.getBoundingClientRect();
      const bottom=w<=565;
      const covered=bottom ? h-bounds.top : w-bounds.left;
      const full=this.viewport.dataset.stop===undefined;
      this.camera.zoom=full ? (bottom ? .80 : Math.min(1,1.26*(1-covered/w))) : 1;
      this.camera.setViewOffset(w,h,bottom ? 0 : covered/2,bottom ? Math.max(0,(covered-106)/2) : 0,w,h);
    } else if(this.camera.view?.enabled) this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  private flyTo(target: Pose, duration: number, returning = false) {
    if (!duration || this.motion.matches) {
      this.flight = undefined;
      this.pose = target;
      if (returning) this.clearDetail();
    } else {
      this.flight = { from: this.pose, to: target, started: performance.now(), duration, returning };
    }
    this.queue();
  }

  private queue() {
    if (!this.frame) this.frame = requestAnimationFrame((time) => this.draw(time));
  }

  private draw(time: number) {
    this.frame = 0;
    const width = this.viewport.clientWidth;
    const height = this.viewport.clientHeight;
    if (!width || !height) return;
    if (!this.hasSize && this.mode === 'world') this.pose = this.fitWorld();
    this.hasSize = true;
    if (this.flight) {
      const { from, to, started, duration, returning } = this.flight;
      const fraction = THREE.MathUtils.smoothstep(time - started, 0, duration);
      const change = to.yaw - from.yaw;
      const distance = Math.exp(THREE.MathUtils.lerp(Math.log(from.distance), Math.log(to.distance), fraction));
      // Projected offsets grow as distance shrinks. Keep the closer focus
      // inside the frame by scaling the remaining pan with the field of view.
      const travel = from.distance > to.distance
        ? 1 - (1 - fraction) * distance / from.distance
        : fraction * distance / to.distance;
      this.pose = {
        x: THREE.MathUtils.lerp(from.x, to.x, travel),
        y: THREE.MathUtils.lerp(from.y, to.y, travel),
        z: THREE.MathUtils.lerp(from.z, to.z, travel),
        distance,
        yaw: from.yaw + Math.atan2(Math.sin(change), Math.cos(change)) * fraction,
      };
      if (fraction >= 1) {
        this.flight = undefined;
        if (returning) this.clearDetail();
      }
    }
    if (this.openCenter && !this.flight && this.mode === 'terrain' &&
      Math.max(Math.abs(this.pose.x - this.openCenter[0]), Math.abs(this.pose.z - this.openCenter[1])) > 25) {
      this.exploreGround(this.pose.x, this.pose.z);
    }
    this.applyCamera(this.pose);
    const pitch = this.pitch(this.pose);
    if (this.named && this.mode === 'terrain') {
      if (this.viewport.dataset.feature !== this.named) this.viewport.dataset.feature = this.named;
    } else if (this.viewport.hasAttribute('data-feature')) delete this.viewport.dataset.feature;
    this.viewport.dataset.pitch = THREE.MathUtils.radToDeg(pitch).toFixed(1);
    this.viewport.dataset.yaw = THREE.MathUtils.radToDeg(this.yaw(this.pose, pitch)).toFixed(1);
    this.riverInk.opacity = .82 * THREE.MathUtils.smoothstep(this.pose.distance, 127, 338);
    const nearby = this.pose.distance < this.detailDistance();
    this.updateSurface();
    const animating=this.settleFigures(time);
    const mist = this.clearPlaces && this.mode !== 'inset' ? THREE.MathUtils.smoothstep(this.pose.distance, 135, 460) : 0;
    this.clouds.mesh.visible = mist > 0;
    this.clouds.strength.value = mist;
    this.viewport.dataset.clouds = mist > 0 ? 'on' : 'off';
    this.anchorShapes.visible = this.mode === 'region' && !nearby;
    for (const area of this.anchorShapes.children) area.visible = area.userData.panel === this.activePanel?.id;
    this.positionLabels(width, height);
    if (this.renderer) {
      const size = this.renderer.getSize(new THREE.Vector2());
      if (width !== size.x || height !== size.y) this.renderer.setSize(width, height, false);
      this.renderer.render(this.scene, this.camera);
    }
    if (this.flight || animating) this.queue();
  }

  private settleFigures(time:number) {
    if(!this.tokens.length || !this.regional?.details.visible || !this.stage.visible) return false;
    if(!this.appeared) this.appeared=time;
    const elapsed=time-this.appeared;
    const animate=!this.motion.matches && elapsed<940;
    this.viewport.dataset.figures=String(this.tokens.length);
    this.viewport.dataset.motion=animate?'arriving':'still';
    for(const [i,{object,angle}] of this.tokens.entries()) {
      const t=animate ? THREE.MathUtils.smoothstep(elapsed-(i%3)*80,0,770) : 1;
      object.rotation.x=angle || -.14*Math.sin(Math.PI*t);
      object.scale.y=angle ? 1 : .82+.18*t+.035*Math.sin(t*Math.PI*2);
    }
    return animate;
  }

  private updateSurface() {
    const scene = this.regional;
    const inset = this.mode === 'inset';
    const active = inset || this.mode === 'terrain' || this.mode === 'region' || this.flight?.returning;
    const distance = this.detailDistance();
    // Finish the shoreline and relief before the regional stop. The tilt then
    // changes only the view of this same physical surface.
    // A named range is framed at up to 109 units. Finish cutting the riverbed
    // before then so the coarser, dry parent mesh never fills its channels.
    const blend = this.openCenter ? 1 - THREE.MathUtils.smoothstep(this.pose.distance, 110, 157)
      : inset ? 1 : 1 - THREE.MathUtils.smoothstep(this.pose.distance, distance * 1.42, distance * 2.65);
    this.stage.visible = Boolean(scene && active && blend > 0);
    if (!scene || !this.stage.visible) {
      this.cut.set(1, 1, 0, 0);
      return;
    }
    scene.pigment.value = blend;
    if (scene.surface.morphTargetInfluences) scene.surface.morphTargetInfluences[0] = blend;
    scene.details.visible = this.openCenter ? blend > .985 : inset || this.pose.distance < distance * 1.37;
    if (inset) this.cut.set(1, 1, 0, 0);
    else this.cut.copy(scene.cut);
  }

  private onStreet() {
    return this.mode==='terrain' && streetPlan(this.activePanel) && this.localRoutes.has(this.selection);
  }

  private isolatedMarker() {
    if(this.mode!=='terrain' || !this.selection || !this.activePanel) return false;
    if(this.activePanel.profile==='headland') return this.landmarks.length>3;
    if(this.landmarks.length<8) return false;
    const dense=streetPlan(this.activePanel) && !this.activePanel.sightline
      || ['avenue','approach','headland'].includes(this.activePanel.profile ?? '');
    // A broad sighting on a detailed promontory can focus the whole model
    // without a pin. Its own area-specific caption remains the only cue.
    return dense && this.landmarks.some(label=>label.ids.includes(this.selection));
  }

  private positionLabels(width: number, height: number) {
    const follow=this.localRoutes.has(this.selection);
    const street=this.onStreet();
    const isolate=this.isolatedMarker() || street;
    if(isolate) {
      if(this.viewport.dataset.isolated!==this.selection) this.viewport.dataset.isolated=this.selection;
    } else if(this.viewport.dataset.isolated) delete this.viewport.dataset.isolated;
    if(street) {
      if(this.viewport.dataset.street!==this.selection) this.viewport.dataset.street=this.selection;
    } else if(this.viewport.dataset.street) delete this.viewport.dataset.street;
    for(const [ring,ids] of this.siteRings) ring.visible=!isolate || ids.includes(this.selection);
    for(const [id,line] of this.localRoutes) {
      line.visible=isolate ? id===this.selection : this.localRoutes.size<3 || (follow ? this.selection===id : this.localRoutes.size<5);
    }
    const projected = new THREE.Vector3();
    const labels = [...this.anchors, ...this.landmarks];
    const zoom = this.fitWorld().distance / this.pose.distance;
    const ranked = labels.sort((a, b) => this.labelPriority(b) - this.labelPriority(a));
    const occupied: Rect[] = Array.from(document.querySelectorAll<HTMLElement>(
      '.book-heading, .reading-control, .search-bar, .map-controls, .map-caption, .source-card:not([hidden])',
    ), (element) => element.getBoundingClientRect());
    // At this tilt the far horizon fades behind the book controls.
    if (this.openCenter) occupied.push({left:0,top:0,right:width,bottom:height*.09});
    // Neighbouring pins may be closer than a label height. A leader
    // must clear the actual words, not the layout padding of another dot.
    const ink = occupied.slice();
    const visible: {label: Label; x: number; y: number; active: boolean; broad: boolean; pin: boolean}[] = [];
    const pins = new Map<Label, Rect>();
    for (const label of ranked) {
      const sceneMode = this.mode === 'terrain' || this.mode === 'inset' || this.flight?.returning;
      const nearby = this.pose.distance < this.detailDistance();
      const kind = label.sheet?.geography?.kind;
      const active = label.anchor && label.panel === this.activePanel?.id;
      const broad = kind === 'continent' || kind === 'sea';
      const detailed = label.sheet?.hasStory || principalPlaces.has(label.panel ?? '');
      const underCloud = this.clouds.strength.value > .34 && this.clearPlaces && !this.clearPlaces.has(label.panel ?? '');
      const show = label.anchor
        ? this.mode !== 'inset' && (!(sceneMode && nearby) || Boolean(this.openCenter)) && (active ||
          (!underCloud && (broad ? zoom < 3.8 : kind === 'city' || detailed || zoom > 1.55)))
        : Boolean(sceneMode && nearby && this.stage.visible && (!isolate || label.ids.includes(this.selection)));
      if (label.stem) label.stem.hidden = true;
      label.element.hidden = !show;
      if (!show) continue;
      if (label.anchor) {
        const dotOnly = !active && !broad && !label.sheet?.hasStory && !(detailed && label.sheet?.charted) && (kind === 'city' || detailed)
          && zoom < (detailed ? (width < 860 ? 1.4 : .8) : 2.25);
        label.element.classList.toggle('dot-only', dotOnly);
        label.element.classList.toggle('focused', active);
      }
      if (!label.anchor) {
        // Keep the bridge, road and grounded figures visible. Secondary
        // stops remain pressable, and take the full caption when selected.
        const crowded=this.landmarks.length>5 && (['approach','avenue','headland'].includes(this.activePanel?.profile ?? '')
          || this.localRoutes.size>=5);
        label.element.classList.toggle('quiet-stop',crowded && !label.ids.includes(this.selection));
        if(label.element.dataset.waypoint!==undefined)
          label.element.setAttribute('aria-pressed',String(label.element.dataset.waypoint===this.viewport.dataset.stop));
        const primary=label.element.dataset.primary;
        const focus=primary && label.ids.includes(this.selection) ? this.selection : primary;
        for (const marker of label.element.querySelectorAll<HTMLButtonElement>('[data-map-marker]')) {
          if (primary) marker.hidden=marker.dataset.mapMarker!==focus;
          marker.setAttribute('aria-pressed', String(marker.dataset.mapMarker === this.selection));
        }
      }
      projected.copy(label.point);
      if (this.openCenter && this.height && label.anchor) {
        projected.y = Math.max(0, this.height(projected.x, projected.z)) + .18;
      }
      projected.project(this.camera);
      const x = (1 + projected.x) * width / 2;
      const y = (1 - projected.y) * height / 2;
      if (x < 0 || x > width || y < 0 || y > height || projected.z > 1 || projected.z < -1) {
        label.element.hidden = true;
        continue;
      }
      const pin = label.anchor && !active && (kind === 'city' || label.panel === 'itko-kan');
      visible.push({ label, x, y, active, broad, pin });
      if (pin && detailed && !label.element.classList.contains('dot-only')) {
        pins.set(label, { left: x - 6, top: y - 6, right: x + 6, bottom: y + 6 });
      }
    }

    // Set type around the principal cities before their captions are laid out.
    // Once placed, a city's button and leader take over its reservation.
    for (const { label, x, y, active, broad, pin } of visible) {
      pins.delete(label);
      const obstacles = pins.size && !active ? [...occupied, ...pins.values()] : occupied;
      const size = label.element.getBoundingClientRect();
      const placement = this.labelBox(label, x, y, size.width, size.height, width, height, obstacles, ink);
      if (!placement) {
        label.element.hidden = true;
        continue;
      }
      occupied.push(placement);
      label.element.style.left = placement.left + 'px';
      label.element.style.top = placement.top + 'px';
      if (label.dot) label.dot.style.transform = '';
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
        label.dot.style.transform = 'translate(' + (x - dot.left - dot.width / 2)
          + 'px,' + (y - dot.top - dot.height / 2) + 'px)';
      }
      if (length < 9) continue;
      label.stem.hidden = false;
      label.stem.style.left = x + 'px';
      label.stem.style.top = y + 'px';
      label.stem.style.width = length + 'px';
      label.stem.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
    }
    const city = this.activePanel && !this.openCenter && this.mode === 'terrain' ? this.activePanel.id : undefined;
    this.lettering.draw(width, height, zoom, this.mode === 'inset' ? 'inset' : city,
      this.clouds.strength.value > .34, this.named, ([x,z],local) => {
        const y = local ? (this.height?.(x,z) ?? 0) * this.sceneScale
          : this.openCenter ? this.height?.(x,z) ?? 0 : this.worldHeight(x,z);
        projected.set(local ? this.origin[0]+x*this.sceneScale : x, Math.max(0,y)+.08,
          local ? this.origin[1]+z*this.sceneScale : z).project(this.camera);
        if (!Number.isFinite(projected.x+projected.y) || Math.abs(projected.z)>1) return;
        return [(projected.x+1)*width/2,(1-projected.y)*height/2];
      },occupied);
  }

  private labelPriority(label: Label) {
    if (label.ids.includes(this.selection)) return 10;
    if (label.panel && label.panel === this.activePanel?.id) return 8;
    return label.priority;
  }

  private labelBox(
    label: Label, x: number, y: number, itemWidth: number, itemHeight: number,
    width: number, height: number, occupied: readonly Rect[], ink: readonly Rect[],
  ) {
    const gap = label.element.classList.contains('quiet-stop') ? 5 : label.element.dataset.waypoint!==undefined ? 7 : label.ids.includes('crest-walk') ? 54 : label.element.classList.contains('route-label') ? 35 : 15;
    const preferredTop = label.anchor ? y - itemHeight / 2 : y - itemHeight - gap;
    const pin = label.sheet?.geography?.kind === 'city' || label.sheet?.id === 'itko-kan';
    const preferredLeft = label.anchor && pin && itemWidth > 24 ? x - 8 : x - itemWidth / 2;
    if (label.anchor && pin) {
      label.element.classList.remove('pin-right');
      for (const right of [false, true]) {
        const left = right ? x - itemWidth + 8 : preferredLeft;
        const box = { left, top: preferredTop, right: left + itemWidth, bottom: preferredTop + itemHeight };
        if (left < 2 || box.right > width - 2 || box.top < 3 || box.bottom > height - 3
          || occupied.some((other) => collides(other, box))) continue;
        label.element.classList.toggle('pin-right', right);
        return box;
      }
      if (label.element.classList.contains('dot-only')) return;
    }
    if (label.anchor && label.priority < 5 && label.panel !== this.activePanel?.id) {
      const box = { left: preferredLeft, top: preferredTop, right: preferredLeft + itemWidth, bottom: preferredTop + itemHeight };
      if (box.left < 2 || box.right > width - 2 || box.top < 3 || box.bottom > height - 3
        || occupied.some((other) => collides(other, box))) return;
      return box;
    }
    const continent = label.sheet?.geography?.kind === 'continent';
    const street=(this.onStreet() || this.isolatedMarker()) && label.ids.includes(this.selection);
    const trace=label.element.classList.contains('route-label') && label.ids.includes(this.selection) && (!this.activePanel?.geography || street);
    const offsets = continent ? [0, 17, -17, 37, -37] : trace
      ? [-(itemWidth/2+34), itemWidth/2+34, -92, 92, 0]
      : [0, 17, -17, 37, -37, 58, -58, 84, -84, 108, -108, -itemWidth - 16, -itemWidth - 42];
    const rows = street ? [-100,-83,-67,-39,0,itemHeight+110] : continent ? [0, -18, 18, -31, 31, -46, 46, -64, 64] : [0, -18, itemHeight + 29, -35, 35, -57, 57, -79, 79];
    for (const dy of rows) {
      for (const dx of offsets) {
        const left = THREE.MathUtils.clamp(preferredLeft + dx, 7, Math.max(7, width - itemWidth - 7));
        const top = THREE.MathUtils.clamp(preferredTop + dy, 8, Math.max(8, height - itemHeight - 8));
        const placement = { left, top, right: left + itemWidth, bottom: top + itemHeight };
        if (occupied.some(other => collides(other, placement))) continue;
        if (pin && label.panel !== this.activePanel?.id) {
          const leader = pinLeader(x, y, placement);
          if (leader.some(mark => ink.some(other => collides(other, mark)))) continue;
        }
        return placement;
      }
    }
  }

  private ground(point: ScreenPoint, y: number) {
    const width = Math.max(1, this.viewport.clientWidth);
    const height = Math.max(1, this.viewport.clientHeight);
    this.ray.setFromCamera(new THREE.Vector2(2 * point.x / width - 1, 1 - 2 * point.y / height), this.camera);
    return this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3());
  }

  private bounded(pose: Pose) {
    if (this.mode === 'inset' || (this.mode === 'terrain' && !this.openCenter)) {
      pose.x = THREE.MathUtils.clamp(pose.x, this.origin[0] - 18, this.origin[0] + sceneWidth * this.sceneScale + 18);
      pose.z = THREE.MathUtils.clamp(pose.z, this.origin[1] - 17, this.origin[1] + sceneDepth * this.sceneScale + 17);
    } else {
      pose.x = THREE.MathUtils.clamp(pose.x, 0, worldWidth);
      pose.z = THREE.MathUtils.clamp(pose.z, 0, worldDepth);
    }
    return pose;
  }

  private zoomAt(factor: number, point: ScreenPoint) {
    if (factor > 1 && this.mode === 'world' && this.pose.distance >= this.fitWorld().distance * .8) this.rememberWorld();
    if (this.flight?.returning) this.clearDetail();
    this.flight = undefined;
    this.applyCamera(this.pose);
    const groundBefore = this.ground(point, this.pose.y);
    const min = this.openCenter ? 23 : this.mode === 'terrain' || this.mode === 'inset' ? this.sceneScale * 31 : 28;
    const max = this.mode === 'inset' ? 168 : this.fitWorld().distance * 1.36;
    const distance = THREE.MathUtils.clamp(this.pose.distance / factor, min, max);
    if (factor > 1 && distance < this.detailDistance() && this.snapshot) {
      if (groundBefore && (this.mode === 'world' || this.mode === 'region' || this.openCenter)) {
        const box = this.viewport.getBoundingClientRect();
        const pin = document.elementFromPoint(box.left + point.x, box.top + point.y)?.closest<HTMLElement>('[data-map-panel]');
        const pointed = this.snapshot.panels.find((panel) => panel.id === pin?.dataset.mapPanel);
        const separation = (panel: Panel) => panel.anchor
          ? Math.hypot(panel.anchor.at[0] - groundBefore.x, panel.anchor.at[1] - groundBefore.z) : Infinity;
        const selected = this.activePanel;
        const nearby = this.snapshot.panels.filter((panel) => hasTerrain(panel) && separation(panel) <
          (panel === selected ? Math.max(6, panel.anchor?.radius ?? 0) : panel.id === 'itko-kan' ? 8 : 3.75))
          .sort((a, b) => separation(a) - separation(b))[0];
        const target = pointed && hasTerrain(pointed) ? pointed : nearby;
        if (target) {
          this.openTerrain(target);
          return;
        }
        if (!this.openCenter) {
          this.exploreGround(groundBefore.x, groundBefore.z, selected && !hasTerrain(selected) ? selected : undefined);
        }
      }
    }
    if (factor < 1 && this.mode === 'terrain' && distance > this.detailDistance() * (this.openCenter ? 1.02 : 1.51)) {
      this.named = '';
      this.mode = this.activePanel ? 'region' : 'world';
      if (this.openCenter) {
        this.clearDetail();
        this.height = undefined;
      }
      this.pose.y = 0;
      this.pose.yaw = 0;
      this.state();
    }
    if (this.mode === 'region' && distance > this.fitWorld().distance * .82) {
      this.mode = 'world';
      this.activePanel = undefined;
      this.height = undefined;
      this.returnPose = undefined;
      this.clearDetail();
      this.state();
    }
    const next = { ...this.pose, distance };
    if (this.openCenter) next.y = Math.max(0, this.worldHeight(this.pose.x, this.pose.z)) * (1 - THREE.MathUtils.smoothstep(distance, 54, 155));
    this.applyCamera(next);
    const groundAfter = this.ground(point, next.y);
    if (groundBefore && groundAfter) {
      next.x += groundBefore.x - groundAfter.x;
      next.z += groundBefore.z - groundAfter.z;
    }
    this.pose = this.bounded(next);
    this.queue();
  }

  private pan(from: ScreenPoint, to: ScreenPoint) {
    if (this.flight?.returning) this.clearDetail();
    this.flight = undefined;
    this.applyCamera(this.pose);
    const start = this.ground(from, this.pose.y);
    const end = this.ground(to, this.pose.y);
    if (!start || !end) return;
    this.named = '';
    const next = { ...this.pose, x: this.pose.x + start.x - end.x, z: this.pose.z + start.z - end.z };
    if (this.mode === 'terrain' && !this.openCenter && this.activePanel?.anchor) {
      const dx = Math.abs(next.x - this.origin[0] - sceneWidth * this.sceneScale * .5);
      const dz = Math.abs(next.z - this.origin[1] - sceneDepth * this.sceneScale * .5);
      if (dx > 76 * this.sceneScale || dz > 61 * this.sceneScale) {
        next.distance = Math.max(23, next.distance);
        this.exploreGround(next.x, next.z);
      }
    }
    if (this.openCenter) next.y = Math.max(0, this.worldHeight(next.x, next.z)) *
      (1 - THREE.MathUtils.smoothstep(next.distance, 54, 155));
    this.pose = this.bounded(next);
    this.queue();
  }

  private point(event: PointerEvent | WheelEvent): ScreenPoint {
    const box = this.viewport.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  private attachInput() {
    this.viewport.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || (event.target as HTMLElement).closest('button, input, select, a')) return;
      this.viewport.focus({ preventScroll: true });
      this.viewport.setPointerCapture(event.pointerId);
      this.pointers.set(event.pointerId, this.point(event));
    });
    this.viewport.addEventListener('pointermove', (event) => {
      const before = this.pointers.get(event.pointerId);
      if (!before) return;
      const after = this.point(event);
      const other = Array.from(this.pointers).find(([id]) => id !== event.pointerId)?.[1];
      this.pointers.set(event.pointerId, after);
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
    });
    const release = (event: PointerEvent) => this.pointers.delete(event.pointerId);
    this.viewport.addEventListener('pointerup', release);
    this.viewport.addEventListener('pointercancel', release);
    this.viewport.addEventListener('lostpointercapture', release);
    this.viewport.addEventListener('wheel', (event) => {
      event.preventDefault();
      const change = THREE.MathUtils.clamp(event.deltaY * (event.deltaMode ? 10 : 1), -160, 160);
      this.zoomAt(Math.exp(-change * .004), this.point(event));
    }, { passive: false });
    this.viewport.addEventListener('keydown', (event) => {
      if (event.target !== this.viewport) return;
      const directions: Record<string, ScreenPoint> = {
        ArrowLeft: { x: 42, y: 0 }, ArrowRight: { x: -42, y: 0 },
        ArrowUp: { x: 0, y: 42 }, ArrowDown: { x: 0, y: -42 },
      };
      const movement = directions[event.key];
      if (movement) {
        this.pan({ x: this.viewport.clientWidth / 2, y: this.viewport.clientHeight / 2 }, {
          x: this.viewport.clientWidth / 2 + movement.x, y: this.viewport.clientHeight / 2 + movement.y,
        });
      } else if (event.key === '+' || event.key === '=') this.zoom(1.25);
      else if (event.key === '-') this.zoom(.8);
      else if (event.key === 'Home' || event.key === 'Escape') this.overview();
      else return;
      event.preventDefault();
    });
  }
}

