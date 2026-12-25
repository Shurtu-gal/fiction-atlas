# Phase 2 · Landscape Implementation Plan

> **For agentic workers** — Use `superpowers:executing-plans` or `superpowers:subagent-driven-development` task by task. Check a box only after looking at the rendered result.

> **Review status** · The [four-world landscape pass](../../landscape-review.md) reached visual review. Checked items record verified outcomes. Some paths, ports, commit boundaries and shader implementations changed during iteration. The baseline ran on 4262 and the revised reader on 4263. The last snow and road checks are in the [combined gallery](../../../.review/maps-3c/index.html). Unchecked items contain optional experiments or measurements that were only partly covered, including a mesh-spray comparison, isolated GPU timing and additional biome orbits.

**Goal** — Make a reader want to follow the same river from a hand-painted world map to a convincing, sunlit bank in any of the four worlds.

**Architecture** — Retain one camera, the current surveyed geometry and the existing terrain morph. Derive pigment, grass, tree placement, rock, wetness and snow from the same locations. Blend detail by projected size and load fine materials only where they can be seen.

**Tech stack** — Node 22.18+, TypeScript, Three.js, WebGL, GLSL, Vite, local Chrome, Playwright and FFmpeg.

**Spec** — [Initial brief](../../../INITIAL-PROMPT.md) · [Current sequence and art direction](../../redesign.md) · [Interactive studies](../../visual-direction.html) · [Phase 1 evidence](../../../.review/maps-3b/index.html)

## Global constraints

- Work in the existing `v3-multiseries` checkout. The 4,000 credits include earlier planning, research and all five phases. Check available usage at each visual delivery. Never subtract account activity as if it were a project invoice.
- Use the saved series and references. No EPUBs, repeat research or purchased assets. A targeted material download is allowed when a comparison demonstrates a gap. Keep all runtime assets local.
- Preserve projection, shoreline ownership, route heights, chapter cutoffs, bookmarks, cloud visibility and the existing world-to-ground controls. Keep geographical revision in Phase 4.
- Run on all four worlds from the first visible delivery. Use independent visual review before declaring the landscape finished. Keep private captures out of Git and production.

## Review focus

1. A wheel descent on empty land deserves the same care as a named destination.
2. The floor must stay fixed through a tilted pan, patch replacement and return.
3. A tree line needs to keep its glades when painted crowns become geometry.
4. The mouth of a river must stay open when water changes from ink to a lit surface.
5. Light must stay on the same side of a ridge during approach and rotation. Late resources must disappear after a rewind.

---

## The first result to show

Use one landscape per world. Make the first comparison immediately after Task 2. Reuse the same views as each layer improves. Compare the [four landscape layers at each scale](../../visual-direction.html#materials). The [A/B/C image](../../../references/images/darujhistan-styles.png) guides brush scale, lighting and material response. It supplies no geography.

| World | First descent | What should catch the eye | Difficult counterexample |
| --- | --- | --- | --- |
| Malazan | Lake Azur below Darujhistan | A pale, stony bank meets deep blue water. Dark, grouped trees frame the wet ground. | Seven Cities, where the grass should give way to dust and exposed stone. Check Falar, Lether, Korel, Assail, Quon Tali, Jacuruku and polar ice in the wider pass. |
| Inheritance | Southern Du Weldenvarden at [Kirtan](../../visual-direction.html#kirtan), then the Ardwen | Connected shade opens into pools, warm glades and a broken tree line. | Windswept Hadarac sand, the Spine coast and selective snow on the Beors. Stay within Alagaësia. |
| Middle-earth | Bruinen above Rivendell | Cool rock shadows and bright water separate the banks. The road remains clear on the way to the ford. | Open grass below the White Mountains, fog-free passes and the dry floor of Mordor. |
| Ice and Fire | Wolfswood toward Winterfell | Dark evergreens thin over damp earth. Bare paths cut through needles and low plants. | Frozen north, the Rhoyne’s wet margins, the dry interior of Essos and the Jade Sea. |

At each location, follow a single visible feature through the descent. A bright shore, stand of trees or scree slope should remain identifiable with labels hidden and while looking back from the opposite bearing.

## What already exists

Three packs use `engine/terrain/chart.ts`. Malazan has its own `series/malazan/scene/terrain-scene.ts`. Both feed `engine/renderer/world-map.ts`. Preserve this boundary. Keep world names and art direction in the packs. The shared engine already supports morphing ground, chart grain, terrain normals, instanced trees, water depth, local scans and a directional shadow map.

The largest opening is visible in `chart.ts`. The ground attribute depends on `mountain && panel`, while unmarked land calls `build(undefined, …)`. The same path also lacks the completion redraw used for named terrain. In the material itself, the meadow and forest-floor scans share a narrow temperate palette. Another issue sits in `world-map.ts`, where the sun’s north–south offset changes sign on some approaches. Address those discontinuities before increasing texture resolution.

## Task 1 · Capture the ground we actually have

**Files** — Add `scripts/scene-study.mjs` and `tests/scene-study.test.ts`. Reuse the frame definitions, reader steps and timing method in `scripts/base-map-{frames,review,motion}.mjs`. Keep the old tools and directories working.

- [x] Test the pair validator first. Match world, reading position, layer flags, width, height, pixel ratio, centre, distance, pitch, yaw and field of view. Reject a different yaw, a missing frame and a repeated output name. Run `node --test tests/scene-study.test.ts` before and after adding the validator.
- [x] Implement `node scripts/scene-study.mjs capture <run> <port>` and `node scripts/scene-study.mjs compare <before> <after>`. A capture refuses an existing run name and writes a new `.review/<run>/` with a JSON manifest and PNGs. Comparison validates the inputs and writes a local slider beside the later run. Store the exact poses and time the captured frames. Reuse them for every candidate. Allow different pixels to be inspected even if a specific control view stays unchanged.
- [x] Use the normal controls in a fresh browser profile. Record the four unmarked descents at 1280 × 800 and 680 × 800. Capture world, region and close with buildings, characters, labels and routes hidden. Hide only the relevant draw groups in the review harness. Retain water, canopy and their shadows. Also save the eight real reader openings. Keep the presentation flight separate from scripted stills.
- [x] Use the [supplied Kirtan screenshot](../../../references/images/kirtan-forest.png) to find the forest edge. Save a reproducible free-zoom pose northwest of the approximate site marker and a second sequence via search. The screenshot has no camera record. Match each new candidate to its own recorded baseline. Preserve the forest when hiding buildings. Never hide the whole settlement group if it also contains the trees.
- [x] Run `node scripts/scene-study.mjs capture p2-start 4263` against the unchanged Phase 1 app on a local development server. Expect 24 physical frames and eight reader views. If the port is occupied by a different service, use an unused loopback port. Inspect adjacent terrain tiles, including the one just outside each town. Commit the reproducible capture tool and test as `test(review): capture unmarked landscapes through the reader`.

## Task 2 · Establish continuous ground and readable light

**Files** — Change `engine/terrain/chart.ts`, `engine/terrain/chart-art.ts`, `engine/terrain/ground.ts`, `engine/renderer/world-map.ts`, `series/malazan/scene/{terrain-scene,world-art}.ts` and `assets/shaders/ground.ts`. Add `engine/terrain/surface-field.ts` and `tests/surface-field.test.ts`.

- [x] Add tests for the missing open-patch attribute, a sloping dry meadow, a wet hollow and the same point on two overlapping sheets. Confirm the missing case with `node --test tests/surface-field.test.ts tests/recipe-art.test.ts`.
- [x] Implement `sampleSurface(input: SurfaceInput): SurfaceWeights` in `surface-field.ts`. Use chart east and south, registered elevation, slope, exposure, positive dry-bank distance, local cover kind and weight, canopy, soil moisture and path clearance. Return normalized grass, soil, stone, sand, litter and snow weights plus separate wetness and plant density in [0,1]. Keep the wet side free of dry plants. Reuse bounded shoreline queries and coarse fields. Avoid full-network scans at every vertex.
- [x] Derive the broad world wash and local blends from the same chart coordinates. Pack sand, snow, litter and wetness into a linear RGBA control texture. Carry rock and soil through the existing ground mask, derive grass from the remaining dry fraction and retain density for CPU scattering. Normalize after interpolation. Keep field origins on a common chart lattice with a one-cell border for filtering and check the fragment sampler limit. Preserve `terrainGround` coverage, the existing normal morph, the cut apron and local road stamps. Use the redraw callback passed to `populateLandscape` for delayed open-patch material arrivals. Avoid a second acquisition when a named patch replaces it. Apply the same semantics to Malazan’s bespoke terrain.
- [x] At map scale, simplify competing grain, preserve river and ridge contrast, and break the brightest snow into dominant peaks and sheltered hollows. Keep broad shadows readable as the mesh rises. Start with one chart-relative northwest sun in both paths. Check the bright side of the same hill during a full orbit.
- [x] Repeat the tests. Capture `p2-ground`, then run `node scripts/scene-study.mjs compare p2-start p2-ground`. **Show all four before/after triptychs now.** Retain the version in which landforms are legible from a distance and a grass or stone patch holds its position on descent. Commit as `feat(terrain): connect painted relief and unmarked terrain`.

## Task 3 · Light, shade and atmosphere

**Files** — Create `engine/renderer/landscape-light.ts` and `tests/landscape-light.test.ts`. Integrate with `engine/terrain/engraving.ts`, `engine/renderer/world-map.ts` and `assets/shaders/horizon.ts`.

- [x] Test `landscapeLight(tiltDegrees: number, localWeight: number): LightState`. Its unit sun vector stays fixed in chart space. Assert a finite, continuous sky fill and haze factor through automatic tilt and on return. Run `node --test tests/landscape-light.test.ts` before wiring the new light.
- [x] Reconcile the engraved relief with the directional light. Reduce baked directional contrast as lit geometry takes over. Add low-frequency cavity darkening from the local height neighbourhood, plus short contact shading keyed to actual roots, rocks and foundations. Never darken a valley twice. Use the existing 2048 PCF map, stabilize its light-space bounds on shadow texels and tune bias at grazing angles.
- [x] Add distance haze only on oblique scenery. Keep route ink, clouds and UI independently readable. Compare the current output with a calibrated ACES filmic pass in linear light. Use the same sun and exposure across the pan. Inspect snow, foam, deep green, red roofs and the cream labels. Keep the rendering path that preserves detail and hue. Defer screen-space occlusion unless a close comparison reveals a contact problem that survives the cheaper treatment.
- [x] Run the light test and `npm run test:e2e -- tests/atlas-framing.spec.ts tests/water-zoom.spec.ts`. Record one orbit per world. Reject detached shadows, shadow crawl, crushed blacks and a colour jump at the transition. Commit as `feat(light): unify chart relief and local daylight`.

## Task 4 · Grass, soil, rock and snow

**Files** — Edit `assets/shaders/{ground,chart-grain}.ts`, `engine/terrain/{ground,ground-view,ground-cover}.ts`, `assets/materials/nature/surfaces.ts` and `tests/{ground-material,landscape-detail}.test.ts`.

- [x] Test that sand and snow do not request temperate grass by default, overlapping patches agree at the same chart point, and disabling textures or cancelling a request leaves a complete painted fallback. Run `node --test tests/ground-material.test.ts tests/landscape-detail.test.ts` to expose the gaps.
- [ ] For grass, generate broad variations in moisture and colour, directional swathes at middle distance and small broken tufts only near the eye. Use seeded, mipmapped brush marks at different frequencies. Let bare soil follow track wear, dry hollows and the edges of fields. Place litter beneath shade, exposed stone on steep faces and snow in high protected pockets. Snow and sand need their own roughness and grain. Treat metalness as zero.
- [x] Extend `bindGroundMaterial` with an optional final `controls?: THREE.DataTexture` packing the sampled cover weights for a patch, keeping existing callers valid. Use height-aware transitions, shared projection for cliff colour, roughness and tangent-correct normals, and explicit derivatives for warped sampling. Filter subpixel normals into roughness. Avoid displacing the registered waterline, paths or silhouettes. Start with the existing 1.8–10 CSS px per chart unit pigment fade, 7.5 entry and 5.5 release for scans. Recalibrate using local projected feature width on steep slopes.
- [x] Inspect a cliff in the Spine and a Beor basin at low tilt. In `assets/shaders/ground.ts` the colour uses three projections while the packed channels and normal use one slanted UV. Align the material channels and reorient each normal before blending. Let strata wrap around a face and collect scree at its foot. Preserve the surveyed relief. Limit expensive sampling to exposed stone.
- [x] Compare procedural only, current scans plus procedural variation, and one targeted candidate if needed. Reuse the registered grass-rock, forest floor and cliff sets first. Prioritize missing sand, scree or forest litter only if the near view shows a specific deficiency. The [local cost study](../../texture-cost.md) favours keeping JPEG until an equivalent-quality compression trial wins on residency, load and decode time.
- [ ] Repeat the tests plus `npm run test:e2e -- tests/terrain-art.spec.ts`. Compare a low orbit and a slow reverse zoom over the Hadarac, a southern meadow, a rocky bank and snow. Reject visible tiles, glitter, stretched cliffs, moss on snow and muddy roads. Commit as `feat(materials): blend terrain by slope, moisture and wear`.

## Task 5 · Make the same forest work at three scales

**Files** — Edit `engine/terrain/{chart-woods,woodland-floor,chart,outer-canopy,settlement,built-site}.ts`, `engine/renderer/vegetation.ts`, `assets/vegetation/forms.ts` and `series/malazan/scene/terrain-scene.ts`. Extend `tests/{chart-woods,vegetation-art,woodland-clearance,landscape-detail}.test.ts`.

**Art decision.** Close forests can use as much geometric detail as the visible area warrants. The angular, stacked crowns in the [Kirtan study](../../visual-direction.html#kirtan) are the defect to remove. A shader can break up colour, but only a change to the silhouette and the gaps between branches will fix that outline. Use the same seeded stand to compare the existing mesh, procedural shading alone, and richer branches with shaded leaf clusters. Inspect at actual size in motion before extending the preferred version.

| Distance | Representation | Evidence at Kirtan |
| --- | --- | --- |
| World · B | Generate a filtered canopy texture from stand density, crown heights, gaps and broad shadows. | The tree line reads as a forest with identifiable clearings at 680 px. |
| Region · A | Instance varied crown clusters with uneven heights, asymmetric conifer boughs, broken outlines and overlapping shadows. | No repeated cone stacks, floating foliage pads or identical tree spacing. |
| Close · C | Generate trunk forks, tapered limbs and branch-supported leaf or needle sprays for nearby trees. Bake several seeded variations into a small reusable mesh and texture library. | The nearest trees show daylight through branches, visible support, bark and dappled ground. Thin foliage admits backlight. No flat planes turn edge-on in the orbit. |

- [ ] Test identical tree IDs, locations, crown heights and clearings across overlapping patches. Assert dry roots, clear roads and gate approaches, and no detailed instances off screen. Run `node --test tests/chart-woods.test.ts tests/vegetation-art.test.ts tests/woodland-clearance.test.ts` before changing the drawing path.
- [x] Use one stand density field to drive distant crown masses, middle-distance clumps and near trunks. The chart path currently calls `buildVegetation` with close detail off, then takes only the first child. Retain its `VegetationDetail` controller and drive `update` with projected sizes. Restrict costly rooted forms to visible clusters close enough to resolve. Use stable per-cell thresholds and fade ranges so the stand does not flash or double its density.
- [x] Unify the two ways into Kirtan. `settlement.ts` creates local groves and leaves a circular gap at wooded markers. `built-site.ts` supplies no grass and sets `forest.update(14,0)` once. For an approximate forest site, carry the surrounding stand through the marker, reserving only supported paths and structures. Retain intentional glades at authored sites. Project tree and grass sizes every time the camera changes. Keep roots on the rendered triangles and check that free zoom and search preserve the same glades.
- [ ] Generate leaf-cluster colour, coverage, thickness and normals from the same branch pattern. Compare cutout foliage with small mesh sprays at grazing angles. Preserve coverage through mip levels and match the shadow cutout to the visible leaves. Check for shimmer, halos and excessive transparent overdraw. Drive soil and vegetation together. Dense shade gets litter, roots and moss, brighter gaps get grass of several heights, and exposed rock gets sparse tufts.
- [ ] Keep the current 90 and 500 triangle checks for the legacy tree variants while testing a separate near representation. Measure the visible stand’s frame time, shadow cost, memory and draw calls. Cull and batch by cluster, with finer geometry only where visible. Update implementation-specific assertions when replacing a representation and retain the checks for root position, silhouette continuity, exclusions and bounded cost.
- [ ] Use the existing broadleaf, riparian and conifer forms as a base. Vary age, crown overlap, edge exposure and understory. Place instanced tufts and reeds only on allowed ground, clip against road and foundation masks, and limit light transmission to thin leaves facing the sun. Give brush, dry grass, snow and wetlands different silhouettes. Check canopy floor shading from both sides.
- [x] Repeat the tests, then compare the Blackdog, Du Weldenvarden, Mirkwood and Wolfswood. Keep the contrasting glades and different crown masses legible in the first reader view. Commit as `feat(vegetation): carry forest stands into rooted trees and meadow tufts`.

## Task 6 · Let the water explain the land

**Files** — Edit `engine/terrain/water-detail.ts`, `engine/renderer/{water-ink,water-surface}.ts` and `assets/shaders/{water-ink,water-surface,sea-contours}.ts`. Test in `tests/water-detail.test.ts` and `tests/water-zoom.spec.ts`.

- [x] Add cases for a confluence, a narrow strait, a stationary lake and a partial morph. Verify unclipped flow, zero foam across an open join, the same shore at both pixel densities and no highlight on land. Run `node --test tests/water-detail.test.ts`.
- [x] Keep the shared bed, `detailBlend`, bank flag and projected-width ink. Give the shader chart-anchored coordinates and optional water-body type, flow tangent and exposure supplied by the water network. Reduce contour repetition offshore. Vary absorption with depth, break the reflection by roughness and viewing angle, and keep current lines parallel to river flow. Use a quiet lake, moving river and wind-exposed coast as separate checks.
- [ ] Start with an analytic sky reflection and filtered normals. Use a shallow substrate colour from the same terrain field for the visible bed. Trial genuine refraction only if a masked, reduced-resolution colour/depth pass improves the bank at close range. Clamp distortion to the wet side. Compare foam at rocks with a sheltered quay. Keep animation optional, respect reduced motion and preserve idle rendering.
- [x] Run `node scripts/audit-water.ts` and `npm run test:e2e -- tests/shorelines.spec.ts tests/water-zoom.spec.ts`. Inspect Lake Azur, Ardwen, the Bruinen, the Rhoyne and the Saffron Straits in both directions. Commit as `feat(water): separate river flow, lake reflections and coastal shallows`.

## Task 7 · Verify the continuous experience and hand off to architecture

**Files** — Use `scripts/{scene-study,base-map-review,base-map-motion}.mjs`, `tests/{series-switch,story-map,landscape-change}.spec.ts` and `HANDOFF.md`. Tune the owning renderer if measurements expose a regression.

- [x] Add a delayed scan and a delayed terrain draw to the series-switch and rewind cases. Confirm the issue or document the existing guard. Tie pending work to its patch and generation, release leases and dispose transient buffers on replacement. Skip hidden work and profile the first expensive draw before adding a worker, cache or incremental build.
- [x] Capture `p2-final` and compare with `p2-start`. Repeat the 74 physical pairs and eight openings with the [existing frame definitions](../../../scripts/base-map-frames.mjs) in a fresh lettered round. Use `maps-3b/after` and `maps-3b/reader` as the previous phase. Keep `maps-2b` and `maps-3b` unmodified. Re-record Darujhistan, Carvahall, Rivendell and Winterfell with `scripts/base-map-motion.mjs`. Compare fresh and warm runs, including wheel, drag, automatic and manual tilt, orbit and return. Record device, browser, viewport, draw intervals, longest stall, heap, texture dimensions, triangles, draw calls and retained resource counts after repeated trips. Include separate unrecorded timings to isolate capture overhead.
- [x] Compare with the [Phase 1 traces](../../../.review/maps-3b/motion-final/summary.json). Recorded draws averaged 49–55 fps. The 95th percentile was about 33 ms, the largest gaps 400 ms at Darujhistan and 267 ms at Carvahall. Peak JS heap ranged from 105 to 227 MiB, excluding GPU memory. Aim to reduce both pauses and hold the 95th percentile on the same hardware. If an effect costs a frame, show its on/off comparison and preserve a cheaper fallback. Report measured limitations.
- [x] Run `npm run build`, `node scripts/check-release.mjs`, `npm run test:unit` and `FICTION_ATLAS_BROWSER_CHANNEL=chrome npm run test:e2e -- tests/series-switch.spec.ts tests/story-map.spec.ts tests/landscape-change.spec.ts tests/overview-lettering.spec.ts`. Expect no unapproved files or newly visible story data. Ask an independent reviewer to spot the seam, identify the terrain from unlabelled images and name the weakest world. Fix and recapture visible defects before marking the pass ready. Commit the results and limitations as `docs(review): record four-world landscape results`.

### Targeted asset policy for both phases

**Technical references.** These are implementation leads. No external code, models or textures have been added by this plan.

| Need | Candidate and trial |
| --- | --- |
| Tree geometry | [EZ-Tree](https://github.com/dgreenheck/ez-tree) exposes separate branch and leaf geometry at different detail levels. Compare a few offline-grown trees with the atlas’s original forms. Verify code and texture rights separately before reuse. |
| Grass and foliage shaders | Study [instanced grass](https://al-ro.github.io/projects/grass/) for blade variation and [GPU Gems on vegetation](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis) for bending. Keep roots fixed. Test subtle wind only after the still image succeeds, with a stationary reduced-motion path. |
| Mountain rock, grass and soil | Use the projection principles in [GPU Gems on terrain](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-1-generating-complex-procedural-terrains-using-gpu). Start with the local derivatives of [Rock Face 03](https://polyhaven.com/a/rock_face_03), [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock) and [Forest Ground 04](https://polyhaven.com/a/forest_ground_04). Compare [Rocky Terrain](https://polyhaven.com/a/rocky_terrain) only if the scree transition still looks painted flat. |

Use original procedural fields for geographic variation, grass and distribution. Use photographs as measured, local detail. If a missing material survives the on/off comparison, obtain only that set, preferably CC0. Check each asset’s own terms for the private project, including attribution and any share-alike or noncommercial conditions for CC BY, CC BY-SA and CC BY-NC. Log author, source, version, licence, changes, physical size, colour space and file hash in `assets/catalog.json` and the appropriate material credits. Never turn study images or third-party model previews into assets.

The current release verifier checks 19 JPEGs, named source sets and CC0. If extending that inventory, update `engine/materials/catalog.ts`, `scripts/check-release.mjs` and `tests/material-library.test.ts` with an explicit reviewed entry and negative tests for unknown files, incorrect rights records or mismatched hashes. Preserve the allowlist and adjust the expected file count to match the reviewed set. Check offline loading and no close-only network requests from overview.
