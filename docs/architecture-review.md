# Phase 3 · First four architectural studies

This is the original pilot review. See the [follow-up across the four worlds](architecture-courts.md) for the next revision, including the mobile landmark.

[Compare in the local gallery](../.review/p3-work/index.html) · [Lit approaches](../.review/p3-work/lit-pilots.jpg) · [680 px reader](../.review/p3-work/narrow.jpg) · [Site inventory](../.review/p3-base/sites.json)

The first four studies are in the reader. Visual acceptance and the wider architecture pass remain open. Use the divider to compare the same release, or switch to neutral clay to judge silhouette and support. The recordings and later chapter views reveal the geography available at those reading positions.

| Study | What to examine | Where the interpretation starts |
| --- | --- | --- |
| [Darujhistan](../.review/p3-work/index.html#darujhistan) · [flight](../.review/p3-work/flights/malazan.mp4) | Follow the wharf through the gate and up to the high court. Check the separate Maiten crossing and four Foss spans from behind. | The [saved city evidence](../series/malazan/art/README.md) guides the waterfront and approaches. Courts, dome proportions and anonymous buildings are illustrative. The physical city is present at the start. The Chapter 5 sightline remains separate. |
| [Ellesméra](../.review/p3-work/index.html#ellesmera) · [flight](../.review/p3-work/flights/inheritance.mp4) | Compare the standing wood, the glade through Eldest 26 and the climb to the crown rooms through 27. Check the entrance at the roots and the ends of the bowed bridge. | The [local woodland study](../references/images/ellesmera.png) suggests a building carried by a tree. Branches, gallery count and landing positions are illustrative. |
| [Minas Tirith](../.review/p3-work/index.html#minas-tirith) · [flight](../.review/p3-work/flights/middle-earth.mp4) | At Return V.1, find the east gate, alternating climbs, four street openings beneath the prow, the tower and the shoulder behind it. | The [site plan](../series/middle-earth/SITE-PLANS.md#minas-tirith) establishes the relationships. The pier spacing, spur profile, houses and court elevations are illustrative. The local grade replaces three proxy mounds and recedes two foothills along the burial road. |
| [Winterfell](../.review/p3-work/index.html#winterfell) · [flight](../.review/p3-work/flights/asoiaf.mp4) | Look through both gatehouses toward the uneven keep, great hall and grove. Compare A Game of Thrones 8 against 24 to check the roadside town. | The [site plan](../series/asoiaf/SITE-PLANS.md#winterfell) records the walls, pool, tree, broken tower and passage. Roof lines, service buildings and planted details are illustrative. |

## What changed in the engine

The released site plan still supplies local coordinates, roads, walls, building anchors and chapter state. The [series adapter](../series/chart-recipe.ts) can attach a site-specific grade and builder. The [terrain renderer](../engine/terrain/chart.ts) invokes these only for a panel carrying a released plan. It samples the same elevations as the ground mesh. The [shared parts](../assets/architecture/structure.ts) support a level sill, an open arch and stone faces. Turrets share [drums, corbels and roofs](../assets/architecture/turret.ts). The established Darujhistan and woodland builders keep their own releases. No imported book data, landscape controls, camera presets or checkpoint payloads changed. These are procedural meshes using the existing local surfaces.

## Evidence and limitations

- Baseline `6fc8146` in [p3-base](../.review/p3-base/frames.json) and candidate in [p3-review](../.review/p3-review/frames.json). All 260 pairs matched on world, place, volume, completed section, form, camera, viewport and layer. Each of ten states has four bearings at 1280 and 680 px in plain, clay and lit passes, plus the normal reader approach at both widths. The close view deliberately crops the skyline. Clay replaces diffuse colour on the local standard materials. The surrounding atlas and water retain colour, so the sheet boundary is especially visible there.
- An independent reviewer recognized all four unlabelled studies from two bearings, with lower confidence on the harbour and forest. Their feedback led to a second pass on the fortress roof rhythm, enclosed grove and spur. The pier test traces the climb over actual triangles. The crown walk test probes stair landings, supports and headroom. Rays detected a blocked upper road in the sixth curtain. The return now meets the abutment and all four crossings, the Great Gate and both northern gates pass.
- [404 unit checks](../.review/p3-work/unit-final.log) and [33 targeted Playwright checks](../.review/p3-work/reader-final.log) passed. These cover the release catalogue, chapter changes, held rewinds, mobile landmarks, material activation, navigation and series switching. [Production build](../.review/p3-work/build.log) and [release verification](../.review/p3-work/release.log) passed. Vite still warns about the main bundle size. The local gallery passed 32 site, layer and viewport combinations plus a narrow layout check.

### Performance

The table reports the entire 1280 px lit approach in Chrome. Draw counts include visible terrain, vegetation and other layers. The [recordings](../.review/p3-work/flights/frames.json) use the reader's camera operations and preserve presentation timing. The [three-exit check](../.review/p3-work/returns/exits.json) records JavaScript heap after explicit collection and Three.js resource counts. These local measurements cover JavaScript memory and object counts. GPU memory in bytes was unavailable.

| Place | Triangles before → after | Draw calls before → after | Longest regional entry frame | Heap after three exits | Geometries / textures after each exit |
| --- | ---: | ---: | ---: | ---: | ---: |
| Darujhistan | 1,707,280 → 1,701,183 | 29 → 30 | 510 ms | 74 MiB | 5 / 16 |
| Ellesméra | 1,543,903 → 1,552,412 | 23 → 23 | 914 ms | 57 MiB | 11 / 9 |
| Minas Tirith | 551,952 → 565,421 | 18 → 20 | 236 ms | 57 MiB | 5 / 17 |
| Winterfell | 571,372 → 625,164 | 16 → 21 | 153 ms | 64 MiB | 5 / 17 |

Median frame intervals during scripted zoom and orbit were 17 ms and the 95th percentiles were 17–18 ms. Entry stalls are measured separately. The regional flight is a different workload from the open-landscape pause in [TODO](../TODO.md). All four flights returned north-up to overview with the original reading selection. Resource counts after each exit stayed constant across the three visits.

## Next review

The [Phase 3 plan](superpowers/plans/2026-12-25-architecture.md) continues beyond these four. The inventory covers 438 browsable places including 164 catalogue cities. Reference-only names use exact normalized matches and need manual reconciliation where spellings or composite headings differ.

1. Refine the hard edge of the Minas Tirith spur, the slope and river transitions beyond the east fields, the repetitive harbour lots, and the forest rooms partly screened from behind. Check the scale of northern roofs against the service courts and improve the outer village.
2. Carry the structural language to other significant sites. Compare Rivendell and Carvahall on their riverbanks, King's Landing and the coastal cities, and the other Malazan continents. Keep terrain and streets visible through the smaller settlement studies.
3. Review close materials and distance-based detail across those places. Preserve chapter-specific changes and mobile landmark releases when remodelling Moon’s Spawn. Keep the existing [deferred landscape work](../TODO.md) separate.

For a new local capture, use a fresh run name with `node scripts/architecture-study.mjs <run> 4263 releases` against the running reader. Build a comparison using `node scripts/architecture-gallery.mjs p3-base <run> .review/<run>/index.html`. The gallery adds matching video links when the output folder contains `flights/<world>.mp4`. Keep these files and the private inventory outside Git.
