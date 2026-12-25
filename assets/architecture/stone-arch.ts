import { Mesh, type BufferGeometry } from 'three';
import { limestoneId } from '../../engine/materials/catalog.ts';
import { Facades, facadeMaterial, opaqueShadow, type FacadeOptions, type Vertex } from './facades.ts';

export interface ArchProfile {
  radius: number;
  rise: number;
  halfDepth: number;
}

export const stoneArchId = 'shared:architecture/stone-arch';
export const standardStoneArch: Readonly<ArchProfile> = Object.freeze({
  radius: 1.98,
  rise: 1.02,
  halfDepth: 0.94,
});
const steps = 17;
const alternatingStone = [0xf0d5a9, 0xffedc4];
type Frame = (along: number, height: number, across: number) => Vertex;

function archEdges({ radius, rise }: ArchProfile) {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = (index * Math.PI) / steps;
    return [radius * Math.cos(angle), rise * Math.sin(angle)] as const;
  });
}

/** Fit individually surveyed top edges to the reusable opening. */
export function addArchSpandrels(
  batch: Facades,
  profile: ArchProfile,
  at: Frame,
  spring: number,
  top: (u: number) => number,
  stone: number,
) {
  const edges = archEdges(profile);
  for (let index = 0; index < steps; index++) {
    const [x, a] = edges[index],
      [y, b] = edges[index + 1];
    for (const depth of [-profile.halfDepth, profile.halfDepth]) {
      batch.panel(
        stone,
        at(x, spring + a, depth),
        at(y, spring + b, depth),
        at(y, top(y), depth),
        at(x, top(x), depth),
      );
    }
  }
}

interface CachedArch {
  geometry: BufferGeometry;
  owners: number;
}

const archGeometry = new Map<string, CachedArch>();

function acquireArch(profile: ArchProfile, surfaceId: string) {
  const { radius, rise, halfDepth } = profile;
  if (![radius, rise, halfDepth].every((value) => Number.isFinite(value) && value > 0)) {
    throw new Error('Arch dimensions must be finite and positive');
  }
  const key = JSON.stringify([radius, rise, halfDepth, surfaceId]);
  let entry = archGeometry.get(key);
  if (!entry) {
    const batch = new Facades('Limestone', surfaceId);
    const edges = archEdges(profile);
    for (let index = 0; index < steps; index++) {
      const [x, a] = edges[index],
        [y, b] = edges[index + 1];
      batch.panel(0x876549, [x, a, -halfDepth], [y, b, -halfDepth], [y, b, halfDepth], [x, a, halfDepth]);
      const keyStone = index === (steps - 1) / 2;
      const trim = keyStone ? 0.24 : 0.15;
      for (const face of [-halfDepth * 1.025, halfDepth * 1.025]) {
        batch.panel(
          keyStone ? 0xd99549 : alternatingStone[index % 2],
          [x, a, face],
          [y, b, face],
          [y * (1 + trim / radius), b * (1 + trim / rise), face],
          [x * (1 + trim / radius), a * (1 + trim / rise), face],
        );
      }
    }
    const geometry = batch.geometry();
    geometry.userData.leased = true;
    entry = { geometry, owners: 0 };
    archGeometry.set(key, entry);
  }
  entry.owners++;
  const active = entry;
  return {
    geometry: active.geometry,
    release() {
      if (--active.owners > 0) return;
      archGeometry.delete(key);
      active.geometry.dispose();
    },
  };
}

export interface StoneArchOptions extends FacadeOptions {
  profile?: ArchProfile;
  position?: Vertex;
  bearing?: number;
  scale?: Vertex;
  textures?: boolean;
  redraw?: () => void;
}

/** Build one open span. Its origin is the middle of the opening at the spring line. */
export function buildStoneArch(options: StoneArchOptions = {}) {
  const surfaceId = options.surfaceId ?? limestoneId;
  const lease = acquireArch(options.profile ?? standardStoneArch, surfaceId);
  const material = facadeMaterial('Limestone', options.redraw, {
    tint: options.tint,
    surfaceId,
    cache: options.cache,
    tier: options.textures === false ? 'overview' : options.tier,
  });
  const mesh = new Mesh(lease.geometry, material);
  mesh.onBeforeShadow = opaqueShadow;
  mesh.name = stoneArchId;
  mesh.position.set(...(options.position ?? [0, 0, 0]));
  mesh.rotation.y = -(options.bearing ?? 0);
  mesh.scale.set(...(options.scale ?? [1, 1, 1]));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.updateMatrixWorld(true);
  const release = () => {
    material.removeEventListener('dispose', release);
    lease.release();
  };
  material.addEventListener('dispose', release);
  return mesh;
}
