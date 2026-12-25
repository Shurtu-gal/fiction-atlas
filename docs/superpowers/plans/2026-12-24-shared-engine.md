# Shared Fiction Atlas engine implementation plan

> **For agentic workers:** Use superpowers:executing-plans to implement approved milestones one at a time under the [sequencing and reserve rules](../../archive/ROADMAP.md#sequential-execution-and-credit-reserve). Mark the boxes as each check passes.

**Goal:** Preserve the running Malazan atlas while introducing a reusable engine, scale-aware water everywhere and a visible art upgrade in two contrasting landscapes.

**Architecture:** The application selects one series package. The package supplies edition data, source controls and artistic choices. The engine projects and draws released data, owns camera and resource lifetimes, and has no dependency on a particular fictional world.

**Tech stack:** TypeScript, Vite, Three.js, Node tests, Playwright, optional Blender and offline texture processing.

**Spec:** [Goal 2](../../archive/GOAL-2.md) · [Roadmap](../../archive/ROADMAP.md)

## Global constraints

- Start from the current working tree, including uncommitted fixes. Save local evidence in `.review/goal2/`. Keep old URLs, local storage keys, source references and chapter semantics intact.
- Use one continuous canvas. Preserve free pan, zoom, automatic tilt, manual rotation, overview restoration and reduced motion. Retain optional clouds and the distinction between permanent and changing geography.
- Keep private source files, research, fixture and future chapter assets out of the production reader. Reuse current snapshots. Keep the per-series compiler offline.
- Each milestone ends in a working build. Prefer a small compatibility wrapper over changing every caller at once. Retire temporary wrappers once callers and tests have migrated. No new series content in this goal.
- Use the [model and cost guidance](../../archive/ROADMAP.md#working-method). Use screenshots of the running product for art review. Avoid a separate paid visual review of every reading position.

## Review focus

1. Changing the library order must not lose the original first-book bookmark. Test in task 1.
2. A late asset callback from another world or a rewound chapter must not change the scene. Test in task 2.
3. A river passing from a regional sheet into a city must remain open under its bridge. Test in task 3.
4. A tilted view may contain a detailed near bank and a distant river line. Device pixel ratio must not determine visibility. Test in task 4.
5. Returning after a long pan must reproduce the forest and release offscreen resources. Test in tasks 5 and 6.

---

### Task 1 · Separate the series and reading contracts

**Files** Add `engine/series/pack.ts`, `engine/reading/progress.ts`, `series/malazan/series.ts`, `src/series-registry.ts`, `tests/fixtures/estuary/series.ts`, `tests/series-pack.test.ts` and `scripts/compare-readings.mjs`. Adapt `src/main.ts`, `src/reading.ts`, `src/atlas-types.ts`, `src/checkpoint.ts`, `src/coverage.ts`, `scripts/build-snapshots.ts` and `tsconfig.json`.

**Interfaces** Move generic AtlasBook, BookPlate and geography/reading types behind the engine entry point. Preserve existing type re-exports while extracting. The test world has different extents, two volumes, a ford, a lake and a future flooded crossing.

```ts
interface SeriesPack {
  id: string
  title: string
  volumes: readonly AtlasBook[]
  bounds: readonly [west: number, north: number, east: number, south: number]
  geography: readonly Geography[]
  landscapeUrl: string
  styleProfile: string
  assetCatalogVersion: number
  checkpointUrl(volumeId: string, positionId: string): string
  progressKey(volumeId: string): string
}
```

- [x] Capture the untouched build first. Run `npm run build && node scripts/check-release.mjs`. Copy the exported checkpoint directory and permanent sheet to the ignored baseline folder. Record the git revision and working changes, browser, GPU, frame timing, viewport, saved state and poses used for task 6.
- [x] In the new test, seed `fiction-atlas:malazan:volume`, `fiction-atlas:malazan:clouds`, `fiction-atlas:malazan:checkpoint` and `fiction-atlas:malazan:checkpoint:deadhouse-gates`. Reverse the volume order and assert `pack.progressKey('gardens-of-the-moon') === 'checkpoint'` and `pack.checkpointUrl('gardens-of-the-moon','start') === 'checkpoints/malazan/start.json'`. Assert the fixture uses its own namespace. Run `node --test tests/series-pack.test.ts` and confirm the missing contract fails first.
- [x] Define the data contract in `engine/series/manifest.ts`. Require a versioned `series/<id>/manifest.json`, a series-scoped geography index, a book list, a coordinate frame, a style profile and an asset catalogue version. Translate manifests into the runtime pack. Keep the existing Malazan source compiler behind its package adapter. Validate an invented pack in the same format. Test rejection of duplicate IDs, a reference to a different world's private assets, a missing required asset and an unsupported version.
- [x] Move the existing authored `malazan/` tree to `series/malazan/` as one source migration. Preserve the complete current working tree. Update imports in both directions, relative URLs in `scripts/build-snapshots.ts`, source paths in `scripts/check-release.mjs`, paths and embedded imports in Blender and evidence scripts, test fixtures, source notes and the temporary material loader. Keep the original runtime URLs for the reader. Run the build, checkpoint comparison and release checks before changing asset ownership.
- [x] Define `importer/` as an offline producer in its own design note. Reserve `series/inheritance/`, `series/middle-earth/` and `series/asoiaf/` as future destinations. Do not register an empty or unreviewed series. In Goal 4, emit staged candidates with stable IDs, evidence, first-safe positions and placement confidence. Keep source books outside the distribution and reviewed overrides outside regenerated files. Validate and diff candidates before promotion.
- [x] Implement the pack, register Malazan in the shell, and pass the selected pack to validation, reading and asset loading. Key caches and storage by series. Make the snapshot builder use the same URL function. Replace the old series include with `series` and add `engine` to the TypeScript include list. Keep the fixture restricted to tests.
- [x] Compare normalized exported chapter data with the baseline using `node scripts/compare-readings.mjs .review/goal2/baseline/checkpoints dist/checkpoints`. Compare by series, volume and section. Report missing positions and changed names, facts, references, affiliations, layers and cloud discovery. Expect 273 matches and no unintended changes. Rerun the pack test after building.

### Task 2 · Run two worlds through the same scene and reader

**Files** Extract generic code from `src/world-map.ts`, `src/terrain-scene.ts`, `src/world-art.ts`, `src/map-lettering.ts`, `src/route-ink.ts`, `src/map-discovery.ts` and `src/reading-clouds.ts` into `engine/camera/`, `engine/renderer/`, `engine/reading/` and `engine/terrain/`. After the source move, move the authored parts of `src/daru-*.ts`, `src/letheras-art.ts`, `src/city-art.ts` and the world controls into `series/malazan/scene/`. Add `tests/engine-boundary.test.ts` and `tests/series-switch.spec.ts`.

**Interfaces** In `engine/renderer/atlas.ts` export `mountAtlas(root: HTMLElement, pack: SeriesPack, scene: SceneProfile): AtlasHandle`. The handle exposes `load(volume: string, checkpoint: string): Promise<void>` and `dispose(): void`. Define `SceneProfile` in `engine/series/scene.ts` with bounds from the pack, authored landforms, local transforms, an asset manifest and a keyed registry of local detail builders. Prefer a shared parameterized builder. Use pack-local models for unique silhouettes. Use typed hooks for special city artwork and sightlines. Keep the common app unaware of the keys.

- [x] Add an import-boundary test rejecting dependencies from `engine/` on any world under the top-level `series/`, the importer, the shell or any test world. Allow the generic loader in `engine/series/`. Also reject hardcoded Malazan storage prefixes, place IDs, title strings and asset paths in shared code. In the browser switch to the fixture while the city is loading, reveal the flood, then rewind with a delayed response. Assert one canvas, no leaked caption, geometry, search match, delayed texture or old bookmark. Confirm the tests fail before extraction.
- [x] Separate camera math and coordinate conversion first, then generic terrain and rendering, then reader lifecycle. Convert assumptions about 1000×600 and local 120×90 coordinates into pack or sheet metadata. Move source-specific settings, place tests and visibility exceptions into the Malazan profile. Retain the first build's controls and selected-target framing.
- [x] Abort stale requests and check a monotonically increasing load ID before attaching any result. Clear earlier story layers synchronously and leave neutral geometry for retry. Dispose old scene resources, listeners and animation callbacks. A hidden later layer must never be prefetched.
- [x] Run `node --test tests/engine-boundary.test.ts` and `npm run test:e2e -- series-switch.spec.ts camera-goal1.spec.ts atlas.spec.ts`. Check the fixture uses no Malazan resources. Run request-count assertions against production preview when Vite development asset imports affect the counts.

### Task 3 · Give every water source the same geographic model

**Files** Add `engine/terrain/water.ts`, `series/malazan/scene/water.ts`, `scripts/audit-water.ts` and `tests/water-network.test.ts`. Migrate the cuts, shorelines, distance fields and water surfaces from `src/world-art.ts`, `src/lake-azur.ts` and `src/terrain-scene.ts`. Include `series/malazan/daru-water.ts`, `series/malazan/genabackis-water.ts`, `series/malazan/letheras-plan.ts` and all other local water controls. Extend `tests/shorelines.spec.ts`.

**Interfaces** `compileWater(features: readonly WaterFeature[]): WaterNetwork` accepts stable IDs, shape or centreline, water type, importance, optional surface elevation, transform, source evidence, release class and shared connection IDs. The returned network supplies simplified outlines, signed shore distance, channel samples and fixed junctions. Feed the engine only permanent and currently released inputs.

- [x] Build a source register before migration. Test `assert.deepEqual(audit.unassigned, [])` and `assert.deepEqual(audit.duplicateOwners, [])`. Seed a failed case where a label is present over dry ground and another where a crossing interrupts the water. Preexisting data paths must fail the global ownership check.
- [x] Move the full inventory through the registry, including oceans, inset water, canals and city overrides. Derive the mask, bed, ink, water mesh and feature picking from the same controls. Preserve bank splits, tributary junctions, bridge decks and island holes. Author a join only with evidence. Record ambiguous ends and schematic bends.
- [x] Replace the Genabackis-only distance field with bounded local fields for visible regions and a coarse overview. Use a shared overlap around tiles, stable chart coordinates and a bounded cache. Avoid one fine texture stretched over the planet. Retire the duplicate distant water strokes after confirming parity.
- [x] Run `node scripts/audit-water.ts`, `node --test tests/water-network.test.ts tests/daru-*.test.ts` and `npm run test:e2e -- shorelines.spec.ts`. Confirm both near and far samples of all supported river junctions and lake interiors are wet, settlement centres and dry controls stay dry, and openings pass a horizontal ray below each bridge. Report newly discovered missing features separately for Goal 3.

### Task 4 · Choose detail from the visible size of each feature

**Files** Add `engine/terrain/water-detail.ts`, `engine/renderer/water-ink.ts`, `tests/water-detail.test.ts` and `tests/water-zoom.spec.ts`. Wire the policy into the shared camera, map lettering and renderer from task 2.

**Interfaces** `chooseWaterStyle(sample: ProjectedWater, previous?: WaterStyle): WaterStyle` in `water-detail.ts`. The sample contains the authorized feature's importance, projected area, local channel width and connected visible length in CSS pixels. Return a style of `hidden`, `symbol`, `line`, `fill` or `banks` plus blend weights. Camera projection supplies geometry error and dictates refinement independently.

- [x] Write table tests for all thresholds in [the spec](../../archive/GOAL-2.md#b-apply-one-water-system-across-the-entire-existing-atlas). Include the same lake at 1× and 2× pixel density, a 2 px landmark, a 2 px pond and a long narrow channel. Check a sequence of widths 2, 4.2, 3.8, 4.1, 3.2, 2.8 produces line, banks, banks, banks, banks, line. Confirm the policy test fails before writing it.
- [x] Project segment widths across the stream normal using the camera and CSS viewport. Use the diameter of a circle of equal projected area for compact basins, keeping long narrow reaches eligible for a line. Keep significance and area distinct. Measure size before viewport clipping to avoid shrinking a lake as it leaves the screen. Clip actual draws and keep related tributaries connected.
- [x] Simplify shared boundaries together with locked junctions and islands. Choose the coarsest level under the projected error target. Carry the previous state per feature and camera, crossfade within a short transition and respect reduced motion. Reset hidden states on rewind and never crossfade future facts back onto the screen. Suppress subpixel detail in the base map, material and water mesh together. Render selection and lettering separately.
- [x] Run `node --test tests/water-detail.test.ts` and `npm run test:e2e -- water-zoom.spec.ts daru-navigation.spec.ts lettering.spec.ts`. Check a slow zoom reversal, mixed near and far reaches in an oblique view, split-window resize, a rotated return, and a hidden lake. Compare sampled screen pixels with predicted geometry, including the disappearance of decorative contours at world scale. Tune and record thresholds.

### Task 5 · Make the shared materials visible in real scenes

**Files** Add `assets/catalog.json`, `assets/shaders/`, `assets/vegetation/`, `assets/architecture/`, `engine/series/style.ts` and `tests/asset-reuse.test.ts`. Create `engine/materials/catalog.ts`, `engine/terrain/ground.ts`, `engine/renderer/vegetation.ts`, `assets/materials/credits.md`, `series/malazan/scene/style.ts`, `tests/materials.test.ts` and `tests/terrain-art.spec.ts`. Adapt `src/architectural-materials.ts` and the release checker. Keep sources and processed exports individually attributable.

**Interfaces** `resolveStyle(profile: StyleProfile, context: ReleasedContext): ResolvedStyle` resolves the shared defaults and increasingly local role overrides in the order in [the charter](../../archive/GOAL-2.md#how-a-series-uses-the-engine-and-library). Define the types in `engine/series/style.ts`. Resolved IDs point to typed, licensed catalogue entries. Only allow local resources with validated paths. `acquireSurface(id: string, tier: DetailTier): SurfaceLease` returns shared texture handles and `release(): void`. `DetailTier` is `overview`, `region` or `close`. `scatterVegetation(tile: TileBounds, seed: number, exclusions: GroundMask): PlantInstance[]` returns reproducible transforms in ground coordinates. Define the supporting types alongside each export.

- [x] Test that an overview requests no fine scans, entering one site twice reuses live assets, and a disposed lease ignores late deliveries. Assert seeded placements survive camera motion and exclude crossings, streets, water and roofs. Run the new tests and confirm missing implementations fail.
- [x] Add a reuse test that builds two bridge variants with the same arch and stone handles. Assert identical shared geometry and base texture identities, independent tint and scale, different rooflines, no cross-pack private requests and no access to a hidden replacement. Release the first lease and confirm the second still renders. After the last owner releases a resource it must be eligible for eviction. Run `node --test tests/asset-reuse.test.ts` before and after wiring the catalogue to the renderer.
- [x] Move the three existing diffuse and normal pairs to `assets/materials/` once, retaining credits and checking source hashes. Change the temporary texture loader and release verification together. Populate the other three asset folders with the shared shader source, vegetation models and modular architecture. Keep the source catalogue offline and compile a safe runtime subset. Add appropriately licensed soil, grass, rock, shore and vegetation assets on demand. Preserve source hashes and record export settings. Update the production allowlist explicitly, including any required texture decoder assets. Reject unknown bundles and avoid remote runtime dependencies.
- [x] Combine broad hand-authored tones with local tiled textures. Use slope, wetness, elevation and road masks at consistent real or diagram scale. Keep shared UVs through seams. Use mipmaps, view-dependent filtering, baked ambient occlusion, and restrained water normals. Compare a compressed variant on actual hardware before choosing the shipped format.
- [x] Use an aerial canopy, instanced crown and trunk groups, then nearby variants with detailed silhouettes and grounded shadows. Seed from stable world cells, independent of viewport and generation order. Use Blender for visible gate, bridge or vegetation silhouettes where it beats procedural geometry. Confirm both city entrances and the waterfront read without labels.
- [x] Run `node --test tests/materials.test.ts` and `npm run test:e2e -- terrain-art.spec.ts city-journey.spec.ts`. Review the two named landscapes in motion and in stills. Reject floating objects, uniform tree rows, blurred roads, swimming textures, grid repetition and obstructed routes. Inspect WebGL console errors in addition to DOM assertions.

### Task 6 · Verify the integrated build and stop

**Files** Adapt `scripts/capture-journey.mjs`, `scripts/check-release.mjs` and `tests/all-positions.spec.ts`. Add `tests/goal2-performance.spec.ts`, `tests/goal2-preview.config.ts` and `GOAL-2-REVIEW.md`. Store local media and numeric results in `.review/goal2/`.

**Interfaces** Record one row per camera pose with series, checkpoint, viewport, pixel ratio, position, target, pitch, bearing, active feature and detail tier. Use identical poses for both builds. Use a test-only renderer probe for draw counts, triangles and live textures.

- [x] Establish the failure checks before closing the work. Introduce one local mismatched checkpoint and one simulated retained texture in test fixtures. Confirm the comparison reports both. Restore valid fixtures. Attribute failures to the named dataset, camera pose or interaction.
- [x] Run `npm run test:unit && npm run build && node scripts/check-release.mjs`, then repeat the task 1 comparison. Expect all 273 positions, unchanged chapter visibility and valid asset provenance. Run the existing all-positions text and request tests without capturing hundreds of images.
- [x] Use the project development runner for tests importing source modules. For production-only browser checks, serve the fresh build on an unused local port with the preview configuration. Run `npx playwright test -c tests/goal2-preview.config.ts` against the production app. Cover city continuity, camera, routes, rewind, delayed loads, failed loads, search, spoiler isolation, materials and performance. Record failures by environment. A blank WebGL canvas with working labels fails.
- [x] Replay the same world, regional, city and natural landscape poses at 1440×900 and 680×870. Record a continuous approach and return at each width. Capture a threshold reversal at 1× and 2× pixel ratio. Compare visible results and geometry samples. Use matching hardware and browser settings. Mark software rendering separately.
- [x] Repeat ten journeys. Record the metrics in the charter, investigate sustained resource growth and fix regressions. Confirm idle rendering settles. Rerun the affected checks after every correction.
- [x] Write the review with actual pass counts, before and after evidence, remaining approximations, and work deferred to Goal 3. Leave this build running locally for review. Record Goal 2 as finished only when verified. Apply the [roadmap handoff](../../archive/ROADMAP.md#sequential-execution-and-credit-reserve) before starting a subsequent goal. Planning alone does not authorize execution.

[Completed run and adjustments](../../goal2-verification.md) · [Water ownership and projected detail](../../goal2-water.md). The vector boundaries and moving surface replace the proposed cache of high-resolution distance tiles. The production run used the existing local preview.
