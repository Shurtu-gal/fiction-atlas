# Fiction Atlas backlog

[Phase status](ROADMAP.md) · [Place-by-place priorities](docs/landmarks.md) · [How to compare](docs/visual-review.md)

P1 covers the next visual pass or a reader regression. P2 is follow-up work. P3 depends on later evidence or scope. These are proposals for the next session. Preserve every old capture and compare on new paths.

## Phase 3 · next coordinated architecture pass

Start by capturing `draft loft malaz-city white winter highgarden`. Study the [Castle Black construction sequence](docs/castle-black.md) and [previous courts](docs/architecture-courts.md). For each row, check both bearings, lit and plain views, 680 and 1280 px, grade contact, approach and return. Keep public and chapter-dependent states separate.

| Priority · state | Next action and implementation | Accept when |
| --- | --- | --- |
| P1 · partial | [Ellesméra](engine/terrain/woodland-site.ts) — compare the supplied canopy artwork. Vary trunk support, vertical layering, screens and walks. | Rooms read as supported by living timber. Walks meet at both ends. No detached floors or clearing when reversing. Earlier glade and wood releases remain intact. |
| P1 · partial | [Malaz City, Letheras and Darujhistan](series/malazan/scene/) — check the rise to Mock’s Hold, canal frontage and harbour skyline. Break repetition along quays. | Buildings meet dry terrain. Harbour traffic and canal crossings have continuous approaches. Verify landmarks by silhouette with materials off. |
| P1 · partial | [Minas Tirith](series/middle-earth/minas-tirith.ts) — break regular rock and terrace edges. Retain readable gate progression and scale. Compare [Rivendell](series/middle-earth/rivendell.ts) for grade contact. | Spur joins the slope on the reverse side. Roads clear occupied ranges and thresholds. Streets and the high court remain distinguishable without labels. |
| P1 · partial | [Winterfell](series/asoiaf/winterfell.ts) and [Highgarden](series/asoiaf/garden-courts.ts) — compare the supplied plans. Vary roof and court cadence, service yards and garden edges. | Recognizable plans, coherent gate-to-hall paths, grounded masonry and distinguishable gardens. Verify Winterfell at start and Chapters 8 and 24. |
| P2 · partial | [Castle Black](series/asoiaf/night-watch.ts) — inspect repeated roofs, ice contact, switchback landings, snow and approach cost. Keep the intact Jon III scene tied to its release. | Compare all 23 views. Test the cage, stair, road and treeline at oblique angles. Introduce later changes only with evidence and rewind tests. |
| P2 · partial | [Other settlements](docs/landmarks.md) — prioritize shared silhouettes such as Lannisport and extend regional forms where needed. Check [Moon’s Spawn](series/malazan/scene/landmark-observations.ts) alongside new sites. | Track reviewed, standing, released and proposed cases separately. Four supported sightings render. No invented position on reports, rewind or world switch. |

## Landscape, performance and geography

| Priority · state | Next action and implementation | Accept when |
| --- | --- | --- |
| P1 · deferred | Profile first open-terrain entry across all worlds. Split CPU work, shader compilation and texture uploads in [WorldMap](engine/renderer/world-map.ts). [Earlier peak intervals](docs/landscape-review.md#motion-and-checks) were 216–248 ms. | Repeat cold and warm descents under identical conditions. Report worst pause, p95, heap, draw calls and resources. Reduce the cold peak in every world without a detail pop or stale patch on return. |
| P1 · deferred | Revisit [lake outlines](engine/terrain/water.ts), bays, islands and river joins against source plates for all four series. | Shores agree between chart, tilt and close approach. Islands remain dry and channels connected. Repeat [shoreline tests](tests/shorelines.spec.ts). |
| P2 · partial | Inspect [grass and rock](assets/shaders/ground.ts), green canopies with light snow, [water glare](assets/shaders/water-surface.ts) and [light transitions](engine/renderer/landscape-light.ts) during gradual zoom. | Repeat the Bones, Brandywine, Kirtan and Seven Cities approaches. No coarse pixels, tiled ground, abrupt glints or vegetation switches. Measure cost on narrow and full windows. |
| P2 · Phase 4 | Recheck sea lanes east of Genabackis toward Assail, Beor and Bone ridge spacing, east Essos, the Ford of Bruinen and regional channel width. Start with [map spaces](docs/map-spaces.md) and [registration](importer/sheet-fit.ts). | Overlay matched landmarks on the saved plates. Align roads, settlements, labels and story positions after each correction. Keep inland survey limits open. |
| P2 · technical debt | Profile the large reader bundle and lifetime of scene resources. Separate loading, input and cache ownership in [WorldMap](engine/renderer/world-map.ts) as tests allow. | Compare gzip bytes, actual first view, cold/warm frame times and repeated switch/return memory. Failures release the old scene. No unmatched visual differences. |

## Reading, evidence and release

| Priority · state | Next action and implementation | Accept when |
| --- | --- | --- |
| P1 · continuous | Verify [reader state](engine/renderer/atlas.ts) after chapter or asset changes. | Switch series, volumes and chapters during delayed requests. Reopen bookmarks. Earlier states reveal no future names, models, counts, links or observations. |
| P2 · Phase 5 | Extend [chronology and realms](docs/reading-and-time.md) from reviewed cases. Keep reading order independent of event dates. | History is bounded by the active checkpoint. Rewinding discards later controls. Changing historical view never moves the bookmark. |
| P3 · later | Use [coverage](COVERAGE.md), [source notes](series/malazan/SOURCES.md) and the [catalogue](docs/landmarks.md) to identify missing story and visual evidence. Check existing material first. | Each new claim has edition, chapter, source and confidence. Human review distinguishes reconstruction, direct evidence and unsupported detail. Rebuild and test both sides of each release. |
| P2 · unverified | Review privacy, rights, archive recovery and branch destinations before a future publication. [Archive guide](docs/private-archive.md) | Verify manifests in separate locations. Confirm repository access and intended branches. No raw research, source books or private galleries in app artifacts. |

Obsolete instructions and superseded budgets live in [historical plans](docs/archive/). Completed work and verification limits are recorded in the [roadmap](ROADMAP.md) and [review](docs/engineering-review.md).
