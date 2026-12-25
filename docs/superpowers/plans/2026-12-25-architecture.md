# Phase 3 · Architecture and Landmarks Implementation Plan

> **For agentic workers** — Use `superpowers:executing-plans` or `superpowers:subagent-driven-development` for the implementation. Work from the reviewed landscape and keep the same camera poses for comparisons.

**Goal** — Recognize a place from how it occupies its land, the outline against the sky and the route through it, even with names, colour and textures removed.

**Architecture** — Establish the ground plan, elevation changes and dominant volumes before small details. Share structural parts and finishes across the renderer. Let each series supply the site layout, architectural proportions and chapter-specific stages. Keep the current reader and landscape.

**Tech stack** — Node 22.18+, TypeScript, Three.js, procedural mesh batches, optional original Blender models, local Chrome and Playwright.

**Spec** — [Initial brief](../../../INITIAL-PROMPT.md) · [Current phases](../../redesign.md) · [Visual guide](../../visual-direction.html) · [Landscape plan and asset policy](2026-12-25-landscapes.md)

## Global constraints

- Phase 3 follows Phase 2. Use the same checkout and remaining share of the 4,000-credit total. Start by inspecting the actual landscape, including its new light, vegetation and approaches.
- Use only the saved plates, parsed series data, evidence notes, local artwork and model studies. No EPUB work or new research pass. Keep the private archive outside the app. Separate a documented relationship from illustrative detail in every study.
- Preserve `120 × 90` local sheet coordinates where used, local scale, the registered position and camera. Keep historical settings, realms, city editions and released states distinct. A selected chapter is complete through that chapter.
- World-specific names and layouts belong in series data. A generic part may be shared. A later scene, silhouette, name or asset request may appear only after release.
- Review form without labels first, then materials in the Phase 2 light. Keep the atlas responsive through rotation, tilt, zoom, a chapter rewind and a change of series.

## Review focus

1. A distinct roof colour can conceal an identical underlying town plan.
2. A landing must meet both water and dry ground, and a road must pass through an actual opening.
3. Houses, galleries and towers must have observable support from the reverse bearing.
4. An earlier chapter must never reveal later construction, including through silhouettes, shadows or downloads.
5. Details must retain their size against doors, roads, trees and people as the camera descends.

---

## First four studies

These are the first four architectural questions to answer across the worlds. The Phase 1 flights show initial reading positions. Use the released checkpoint as a separate matched pair so an unlock cannot be mistaken for an art improvement.

| Study and local evidence | Keep fixed | First modelling decision | Look for in the plain model |
| --- | --- | --- | --- |
| [Darujhistan](../../../series/malazan/art/README.md) · physical city and Gardens of the Moon through Chapter 5 | Lake edge, Maiten crossing, printed gates and street approaches | Step blocks up from working piers to roof groups on higher ground. Preserve distinct courts and the hill sightline. | Follow a continuous path from wet piles to gate and uphill district. A high tower should rise above subordinate roofs. |
| [Ellesméra](../../../references/images/ellesmera.png) · initial wood, Eldest 26 and 27 | Existing wood, glade and loft releases | Model trunks and boughs as the carrying structure. Let a platform fit the fork and let elevated paths connect supported landings. | Trees dominate the skyline, light reaches the opening and a walk has two believable ends. |
| [Minas Tirith](../../../series/middle-earth/SITE-PLANS.md) · Return of the King V.1 | White Mountains, lower approach and released terrace plan | Shape the projecting rock, successive defensive tiers, offset changes of direction and one dominant upper mass. | The street climbs between levels and the citadel remains readable in profile, including from behind. |
| [Winterfell](../../../series/asoiaf/SITE-PLANS.md) · A Game of Thrones 8 and 24 | Road axis, outer and inner defences and distinct release times | Give the courts purpose, recess the gate passage, break up the roofline and fit the enclosed grove into the plan. | Nested walls and an uneven interior distinguish it from a single rectangular keep. The roadside settlement belongs to the later release. |

Use the [saved place and build index](../../../research/index.html#places) privately. Prefer the original textual and plate relationships already recorded in the project. Use a fan reconstruction to study a silhouette or construction technique. Never infer exact geometry from a single perspective or import its model from a preview.

## Task 1 · Inventory the plans and capture identical approaches

**Files** — Add `scripts/architecture-study.mjs` and `tests/architecture-study.test.ts`. Reuse `scripts/scene-study.mjs` from Phase 2 and the released examples in `tests/{atlas-sites,atlas-approaches,city-catalogue}.spec.ts`.

- [ ] Test that every browsable place has a study row, every row identifies its source or uncertainty, and the baseline and candidate use the same edition, checkpoint, scale and pose. Run `node --test tests/architecture-study.test.ts` before implementing the checks.
- [ ] Generate `.review/<run>/sites.json` keyed by world, place, edition and release. Store approach path, terrain setting, documented relationships, inferred parts, key silhouette and remaining defects. Reconcile the 38, 12 and 45 city records in the three imported packs with Malazan’s physical catalogue, plans and ordinary towns. Separately flag reference-only locations. The private research index and the live atlas have different coverage.
- [ ] Implement `node scripts/architecture-study.mjs <run> <port> <pilots|all>`. Capture the first four at the approach, three-quarter view, opposite bearing and closest safe view at 1280 and 680 px. Save the normal reader, a no-label/no-scan pass and a neutral matte pass preserving geometry and shadows. In the harness, keep alpha silhouettes, instance transforms, deformed ground and cut masks intact. Disable scans before navigation. Pause motion for matched stills.
- [ ] Run `node scripts/architecture-study.mjs p3-start 4263 all` before changing models. Include initial states and each released change. Compare against the local study notes and save the expected recognition cues privately. Commit as `test(review): compare settlement forms at matching releases`.

## Task 2 · Shared construction and ground contact

**Files** — Extend `assets/architecture/{facades,stone-arch,vernacular}.ts` and `engine/terrain/{built-site,frontage,ground-cover,road-surface}.ts`. Add `assets/architecture/structure.ts` and `tests/structure.test.ts`. Keep a series-specific plan out of the library.

- [ ] Test a sloping foundation, a riverbank quay, an arched road and a stair between terraces. Assert support at both ends, a clear passage, dry inhabited floors and level sills. Use `node --test tests/structure.test.ts tests/road-surface.test.ts` to record the missing behaviour.
- [ ] Implement `fitFoundation(outline: readonly Point[], height: Elevation, dry: Elevation, use: 'building' | 'pier' | 'bridge'): Foundation | undefined`. Return the floor datum and stepped support spans. Probe corners and edges. Reject a house crossing the wet side. Allow designed piers and spans with verified abutments. Stamp only accepted lots into the existing ground and planting exclusions.
- [ ] Make scale explicit in local units per site. Establish a doorway, storey, parapet, carriage path, stair and mature tree as reference dimensions. Compare ratios in a cross-section before adding decorative features. Use the existing stone arch for through-openings where appropriate. Add roof ridges, eaves, wall returns, landings and bridge decks as batched parts. Build openings into the structural mesh so they also appear in the shadow.
- [ ] Repeat the tests plus `node --test tests/built-site.test.ts tests/city-architecture.test.ts tests/ground-cover.test.ts`. Inspect the reverse side, the waterline and steep grades with plain materials. Commit as `feat(architecture): seat structures on slopes and connect traversable openings`.

## Task 3 · Build the four silhouettes before fine finishes

**Files** — Edit `series/malazan/scene/{daru-art,daru-crossing,daru-roads}.ts`, `engine/terrain/{woodland-site,built-site,ledge}.ts` and the released recipes in `series/{middle-earth,asoiaf}/review.json` only where the saved evidence warrants it. Use `engine/series/{approach,site-plan}.ts` for generic structural validation.

- [ ] Add a recognition check for each pilot in `tests/{daru-landscape,woodland-site,site-plan,approach-releases}.test.ts`. Pin the wharf-to-hill climb, supported platforms, ascending terraces and a gate between nested courts. Check the earlier version contains none of its later additions. Run these four files with `node --test`.
- [ ] Follow the first-four table. Work in three passes per place. Block out the skyline from two bearings, cut the negative spaces and routes, then articulate the dominant structures. Let the terrain determine the massing. Use original Blender meshes only where the silhouette warrants them. Apply transforms, check normals and pivots, map the local north axis and export only the required geometry. Verify size, bounds, licence, loading and disposal before adding any runtime asset.
- [ ] Use the currently released `Approach.site` or existing specialized builder. Keep a place-specific outline inside its released data. If a recipe must change, compile a local candidate using saved inventories. Compare all affected checkpoint payloads, preserve edition digests and unrelated chapter data, then follow the repository’s release verification. Do not widen a release to simplify the model.
- [ ] Run the four unit files again. Capture `node scripts/architecture-study.mjs p3-forms 4263 pilots`. Ask a reviewer to identify the harbour, canopy settlement, mountain city and northern stronghold from unlabelled silhouettes in randomized order. Ask which visible relationships support the answer. Revise any generic form and repeat from the other bearing. **Show all four plain models and their approaches before material polish.** Commit each reviewed place separately.

## Task 4 · Extend the architectural language to the other places

**Files** — Use `engine/terrain/{settlement,site-plan,printed-town,terraced-port,hill-village,woodland-site,built-site}.ts`, `series/malazan/scene/{city-art,city-plans,letheras-art,seven-ports,gate-towns}.ts`, `assets/architecture/vernacular.ts` and each pack’s existing plans. Preserve the priority of an authored sheet over generated infill.

- [ ] Extend `tests/settlement-style.test.ts` and `tests/settlement-roads.test.ts` with two settlements in the same climate but with different roles. Assert that a gate faces its road, a wharf follows the dry bank and anonymous buildings stay out of reserved areas. Run `node --test tests/settlement-style.test.ts tests/settlement-roads.test.ts` first.
- [ ] Work through every inventory row by setting. Author the main structures where the evidence supports them. Fit smaller buildings along streets, contours and shore normals, varying frontage, roof pitch, depth, spacing and courtyard access by regional practice. Use stable lot seeds. Keep the same foundations when ornaments, roofs or story layers appear.
- [ ] Apply the following distinctions. Include alternate approaches, sparse rural settlements and places outside the initial four. Mark a weakly evidenced layout as illustrative and retain the source-backed site relationship.

| Pack | Distinctions to model and review |
| --- | --- |
| [Malazan](../../../series/malazan/art-direction.md) | Letheras needs canal blocks, bridges and two riverbanks. Malaz City needs its channels, wharves and raised Hold. Contrast Capustan’s walled centre, Genabaris’s quay and the dry terraces of Seven Cities. Keep the historical city studies in their own periods. |
| [Inheritance](../../../series/inheritance/SITE-PLANS.md) | Follow the lower walls, rock shelf and rear citadel of Urû’baen using the [saved approach](../../../references/images/urubaen.png). Contrast Carvahall’s porches and fields with Teirm’s port, Tarnag’s stonework and Sílthrim’s wooded shore. |
| [Middle-earth](../../../series/middle-earth/SITE-PLANS.md) | Give Rivendell a steep ravine, supported house and east garden above the Bruinen at the proper releases. Compare Shire slopes, Bree’s frontage, Edoras’s high hall and the different approaches to Mithlond and Pelargir. |
| [Ice and Fire](../../../series/asoiaf/SITE-PLANS.md) | Protect the printed streets, hills, river gates and keep at King’s Landing. Compare Pyke’s separate rock supports, the Twins’ crossing, Braavos’s waterways and the scale of Meereen’s terraces. Give eastern cities their own architectural vocabulary. |

- [ ] Repeat the tests and `npm run test:e2e -- tests/atlas-approaches.spec.ts tests/city-catalogue.spec.ts`. Capture an unlabelled street or bank from each family. Compare settlements of the same type across worlds. Commit each coherent group with its evidence notes.

## Task 5 · Material scale, lighting and level of detail

**Files** — Edit `engine/series/style.ts`, `assets/architecture/{instance-surfaces,micro-surfaces,city-surfaces,facades}.ts`, `engine/materials/catalog.ts` and the active scene adapters. Reuse the Phase 2 light and material controls.

- [ ] Extend `tests/{city-surfaces,material-library,asset-reuse}.test.ts` for consistent masonry course spacing, a released landmark override, no close-only texture requests in overview and disposal on exit. Run those files with `node --test` before implementation.
- [ ] Reuse `resolveStyle(profile, context)` with a released landmark set. Keep stone courses, tiles, timber and plaster at a consistent physical size on scaled instances. Let the same local stone connect a wall to exposed rock. Use edge wear, damp masonry, rough tiles and timber grain sparingly. Add contact shading beneath eaves, stairs and overhangs. Avoid baking a second lighting direction into the colour.
- [ ] Make the distant form carry its skyline and largest voids. Add the roof groups and wall breaks at regional scale. Introduce structural trim, piers and recesses only while resolved. Switch on projected size with hysteresis, retain pivots and simplify shadow casters. Instance repeated parts by material and geometry. Avoid one draw call per window.
- [ ] Repeat the unit files and `npm run test:e2e -- tests/city-finishes.spec.ts tests/city-art.spec.ts tests/atlas-sites.spec.ts`. Compare the four plain studies with lit, textured results under the same sun. Check roof sparkle, overlarge bricks, moiré, vanishing openings and shadows crossing water. Commit as `feat(architecture): retain landmark character from skyline to street`.

## Task 6 · Mobile landmarks, releases and final review

**Files** — Use `series/malazan/scene/{moons-spawn,landmark-observations,profile}.ts`, `engine/renderer/world-map.ts`, `tests/moons-spawn.test.ts`, `tests/mobile-landmark.spec.ts`, `tests/atlas-sites.spec.ts` and `HANDOFF.md`.

- [ ] Before changing the silhouette, exercise confirmed, reported and rewound positions with `node --test tests/moons-spawn.test.ts` and `npm run test:e2e -- tests/mobile-landmark.spec.ts`. Add a delayed arrival case that verifies no mesh, shadow, label or new request survives a switch.
- [ ] Use the [saved Moon’s Spawn study](../../../references/images/moons-spawn.png) to develop the airborne mass and architecture. Place it from the permitted observation, including the supported altitude or uncertainty. Preserve bearing and period. Avoid invented travel between sightings. Keep character and plot extraction for Phase 5.
- [ ] For each changed approach, compare the preceding, selected and next available checkpoint. Verify book changes, delayed responses, rewind, reopen and independent progress across all four worlds. Include two different releases of the same city. Repeat the landmark tests, `npm run build`, `node scripts/check-release.mjs`, `npm run test:unit` and the focused browser checks for sites, chronology, story maps and series switching.
- [ ] Run `node scripts/architecture-study.mjs p3-final 4263 all`. Pair every row to `p3-start` and identify any missing or deferred site explicitly. Re-run the four Phase 2 ground flights with architecture enabled. Report identical-camera comparisons, recognition feedback, texture and geometry costs, stalls and retained resources after repeated exits. Inspect shadows and vegetation with buildings hidden again.
- [ ] Save the weakest approaches and any proportion questions for Phase 4. Commit the review summary as `docs(review): record architectural coverage and remaining scale issues`. Leave visual acceptance to the reader.
