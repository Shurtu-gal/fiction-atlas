import * as THREE from 'three';

const surfaces = {
  'shared:material/lawn': {
    repeat: 4.3,
    diffuse: new URL('../../assets/materials/grass001_diff.jpg', import.meta.url).href,
    normal: new URL('../../assets/materials/grass001_nor_gl.jpg', import.meta.url).href,
  },
  'shared:material/castle-stone': {
    repeat: 3.1,
    diffuse: new URL('../../assets/materials/castle_brick_07_diff.jpg', import.meta.url).href,
    normal: new URL('../../assets/materials/castle_brick_07_nor_gl.jpg', import.meta.url).href,
    packed: new URL('../../assets/materials/castle_brick_07_arm.jpg', import.meta.url).href,
  },
  'shared:material/roof-slate': {
    repeat: 2.65,
    diffuse: new URL('../../assets/materials/roof_slates_02_diff.jpg', import.meta.url).href,
    normal: new URL('../../assets/materials/roof_slates_02_nor_gl.jpg', import.meta.url).href,
    packed: new URL('../../assets/materials/roof_slates_02_arm.jpg', import.meta.url).href,
  },
  'shared:material/thatch': {
    repeat: 1.55,
    diffuse: new URL('../../assets/materials/thatch_roof_angled_diff.jpg', import.meta.url).href,
    normal: new URL('../../assets/materials/thatch_roof_angled_nor_gl.jpg', import.meta.url).href,
    packed: new URL('../../assets/materials/thatch_roof_angled_arm.jpg', import.meta.url).href,
  },
  'shared:material/rock-face': {
    repeat: 1.48,
    diffuse: new URL('../../assets/materials/rock_face_03_diff.jpg', import.meta.url).href,
    normal: new URL('../../assets/materials/rock_face_03_nor_gl.jpg', import.meta.url).href,
    packed: new URL('../../assets/materials/rock_face_03_arm.jpg', import.meta.url).href,
  },
  'shared:material/timber': {
    repeat: 1.95,
    diffuse: new URL('../../assets/materials/wood_planks_dirt_diff.jpg', import.meta.url).href,
    normal: new URL('../../assets/materials/wood_planks_dirt_nor_gl.jpg', import.meta.url).href,
    packed: new URL('../../assets/materials/wood_planks_dirt_arm.jpg', import.meta.url).href,
  },
  'shared:material/plaster': {
    repeat: 2.1,
    diffuse: new URL('../../assets/materials/rough_plaster_broken_diff.jpg', import.meta.url).href,
    normal: new URL('../../assets/materials/rough_plaster_broken_nor_gl.jpg', import.meta.url).href,
    packed: new URL('../../assets/materials/rough_plaster_broken_arm.jpg', import.meta.url).href,
  },
  'shared:material/limestone': {
    repeat: 2.2,
    diffuse: new URL('../../assets/materials/medieval_blocks_02_diff.jpg', import.meta.url).href,
    normal: new URL('../../assets/materials/medieval_blocks_02_nor_gl.jpg', import.meta.url).href,
  },
  'shared:material/clay-tile': {
    repeat: 1.35,
    diffuse: new URL('../../assets/materials/clay_roof_tiles_02_diff.jpg', import.meta.url).href,
    normal: new URL('../../assets/materials/clay_roof_tiles_02_nor_gl.jpg', import.meta.url).href,
  },
  'shared:material/cobbles': {
    repeat: 2.6,
    diffuse: new URL('../../assets/materials/cobblestone_color_diff.jpg', import.meta.url).href,
    normal: new URL('../../assets/materials/cobblestone_color_nor_gl.jpg', import.meta.url).href,
  },
} as const;

export const assetIds: ReadonlySet<string> = new Set([
  ...Object.keys(surfaces),
  'shared:architecture/stone-arch',
  'shared:shader/water',
]);

export const limestoneId = 'shared:material/limestone';
export type DetailTier = 'overview' | 'region' | 'close';
type MapSlot = 'map' | 'normalMap' | 'packed';
export type LoadSurfaceTexture = (
  url: string,
  loaded: (texture: THREE.Texture) => void,
  failed: () => void,
) => void;

export interface SurfaceLease {
  readonly map: THREE.Texture | null;
  readonly packed: THREE.Texture | null;
  readonly normalMap: THREE.Texture | null;
  subscribe(update: () => void): void;
  release(): void;
}

interface SurfaceEntry {
  maps: Record<MapSlot, THREE.Texture | null>;
  owners: Set<() => void>;
  pending: number;
  failed: boolean;
  evicted: boolean;
}

function definition(id: string) {
  if (!Object.hasOwn(surfaces, id)) throw new Error(`Unknown surface ${id}`);
  return surfaces[id as keyof typeof surfaces];
}

export function surfaceRepeat(id: string): number {
  return definition(id).repeat;
}

const blankLease: SurfaceLease = Object.freeze({
  map: null,
  normalMap: null,
  packed: null,
  subscribe() {},
  release() {},
});

function loadInBrowser(url: string, loaded: (texture: THREE.Texture) => void, failed: () => void) {
  new THREE.TextureLoader().load(url, loaded, undefined, failed);
}

export class SurfaceCache {
  private readonly entries = new Map<string, SurfaceEntry>();

  private readonly load?: LoadSurfaceTexture;
  private readonly maxIdle: number;

  constructor(load?: LoadSurfaceTexture, maxIdle = 3) {
    this.load = load;
    this.maxIdle = maxIdle;
  }

  acquire(id: string, tier: DetailTier): SurfaceLease {
    const spec = definition(id);
    const load = this.load ?? (typeof document === 'undefined' ? undefined : loadInBrowser);
    if (tier !== 'close' || !load) return blankLease;

    let entry = this.entries.get(id);
    if (!entry) {
      const fresh: SurfaceEntry = {
        maps: { map: null, normalMap: null, packed: null },
        owners: new Set(),
        pending: 'packed' in spec ? 3 : 2,
        failed: false,
        evicted: false,
      };
      this.entries.set(id, fresh);
      this.request(fresh, 'map', spec.diffuse, load);
      this.request(fresh, 'normalMap', spec.normal, load);
      if ('packed' in spec) this.request(fresh, 'packed', spec.packed, load);
      entry = fresh;
    }
    const active = entry;
    let listener: (() => void) | undefined;
    let released = false;
    const update = () => listener?.();
    active.owners.add(update);
    return {
      get map() {
        return released ? null : active.maps.map;
      },
      get packed() {
        return released ? null : active.maps.packed;
      },
      get normalMap() {
        return released ? null : active.maps.normalMap;
      },
      // Subscribers receive the current state even when a scan was already cached.
      subscribe(next) {
        if (released) return;
        listener = next;
        listener();
      },
      release: () => {
        if (released) return;
        released = true;
        listener = undefined;
        active.owners.delete(update);
        if (active.owners.size > 0) return;
        if (active.pending || active.failed) {
          this.evict(id, active);
          return;
        }
        // Keep recently viewed complete pairs for return visits. Only idle pairs count toward the limit.
        this.entries.delete(id);
        this.entries.set(id, active);
        const idle = [...this.entries].filter(([, candidate]) => !candidate.owners.size);
        for (const [key, candidate] of idle.slice(0, Math.max(0, idle.length - this.maxIdle))) {
          this.evict(key, candidate);
        }
      },
    };
  }

  evictUnused() {
    for (const [id, entry] of this.entries) {
      if (!entry.owners.size) this.evict(id, entry);
    }
  }

  private request(entry: SurfaceEntry, slot: MapSlot, url: string, load: LoadSurfaceTexture) {
    const failed = () => {
      entry.failed = true;
      entry.pending--;
    };
    try {
      load(
        url,
        (texture) => {
          if (entry.evicted) {
            texture.dispose();
            return;
          }
          texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
          texture.anisotropy = 4;
          if (slot === 'map') texture.colorSpace = THREE.SRGBColorSpace;
          entry.maps[slot] = texture;
          entry.pending--;
          for (const owner of entry.owners) owner();
        },
        failed,
      );
    } catch {
      failed();
    }
  }

  private evict(id: string, entry: SurfaceEntry) {
    this.entries.delete(id);
    entry.evicted = true;
    for (const texture of Object.values(entry.maps)) texture?.dispose();
    entry.maps.map = entry.maps.normalMap = entry.maps.packed = null;
  }
}

const surfacesInUse = new SurfaceCache();
export function acquireSurface(id: string, tier: DetailTier): SurfaceLease {
  return surfacesInUse.acquire(id, tier);
}

export function evictUnusedSurfaces() {
  surfacesInUse.evictUnused();
}
