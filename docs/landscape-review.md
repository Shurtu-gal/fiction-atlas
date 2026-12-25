# Phase 2 · Landscape review

## Follow-up to the ten screenshots

[Compare the 40 landscape views](../.review/earth/index.html) · [34 reader comparisons](../.review/p2-earth-fixed/index.html) · [Four-world preview](../.review/earth/four-worlds.jpg) · [Desktop](../.review/earth/openings.jpg) · [Narrow](../.review/earth/narrow.jpg)

The first views in the landscape gallery follow the numbered feedback. These are approximate reconstructions of the submitted framing. Each left and right pair has identical camera, window, cut, view and checkpoint records. Reader overlays are hidden for the landscape comparisons. The baseline is `ba2fdea`. After moving the terrain registration into the series layer, [all 40 revised PNGs](../.review/earth/checks/edition-compare.log) matched the preceding render byte for byte. The final rendering code is `ba40880`.

| Screenshot | What changed | What to inspect |
| --- | --- | --- |
| 1–4 | Stronger greens, warmer dry soil, directional grass, lowland relief and broken tree stands along banks. The White Knife tributary clears the King’s River and the lower Brandywine winds below Sarn Ford. | [North](../.review/earth/index.html#north) · [Bone Mountains](../.review/earth/index.html#bones) · [Brandywine from above](../.review/earth/index.html#brandy) and [in relief](../.review/earth/index.html#shire). Some open plains still have a soft mottled appearance. |
| 5 | [Mordor](../.review/earth/index.html#mordor) and [Orodruin](../.review/earth/index.html#doom) share one height and rock treatment. The cone follows its public map point. The ash basin, eroded rim and flows are illustrative and independent of story progress. | See [how terrain reaches the engine](shared-engine.md#how-a-world-reaches-the-renderer). Check the transition from basalt to fertile Nurn. |
| 6 | [Quon Tali and Falar](../.review/earth/index.html#quon) have more distinct headlands, inlets, upland and woodland, informed by the saved Empire and Falar plates. | Small islands and some more distant coasts still have simplified outlines. |
| 7 | The [Otataral approach](../.review/earth/index.html#ot-136) has eleven stops, including the [wide framing](../.review/earth/index.html#otataral). Beach pigment no longer spreads through the sea as terrain rises. Glints recede at small sizes. | The handover to three-dimensional stands and towns remains visible near the end of the tilt. |
| 8–10 | Greener slopes, brown soil, warmer ridge light and irregular shelf and lake lines. | [Lake Azur](../.review/earth/index.html#azur) · [Seven Cities](../.review/earth/index.html#seven) · [Genabackis](../.review/earth/index.html#chain). Compare the same camera by dragging the divider. |

All eight reader openings retain the default camera. The [natural run](../.review/p2-earth/frames.json) changed target height in six close views at Kirtan and the Wolfswood as the ground changed. Those six were [rendered again at the previous height](../.review/p2-earth-fixed/frames.json), with the natural height recorded too. To repeat, use `node scripts/scene-study.mjs capture <new-run> 4263 p2-polish` then `node scripts/scene-study.mjs compare p2-polish <new-run>`. The script still checks every camera component, layer and checkpoint.

### Flights and checks

The [four flights](../.review/earth/motion.jpg) cover zoom, pan, manual tilt and orbit, and return to the starting view, automatic tilt and checkpoint. The recording script used Chrome 159 on an Apple M4 Pro at 1280 × 800. The [new measurements](../.review/maps-3d/motion-final/summary.json) and [previous pass](../.review/maps-3c/motion-return/summary.json) both have a 95th percentile interval of 33.3 ms and longest intervals near 83 ms. Rates below describe active rendering during these trips. Video playback is 30 fps.

| Recorded approach | Mean fps, previous → revised | Peak JS heap, MiB | Peak triangles / draws |
| --- | ---: | ---: | ---: |
| [Darujhistan](../.review/maps-3d/motion-final/malazan.mp4) | 54.8 → 53.6 | 183 | 1,705,689 / 23 |
| [Carvahall](../.review/maps-3d/motion-final/inheritance.mp4) | 55.3 → 54.8 | 220 | 509,729 / 17 |
| [Rivendell](../.review/maps-3d/motion-final/middle-earth.mp4) | 55.1 → 55.1 | 230 | 487,873 / 16 |
| [Winterfell](../.review/maps-3d/motion-final/asoiaf.mp4) | 55.4 → 54.8 | 231 | 752,906 / 17 |

The Rivendell peak rose from 102 to 230 MiB on the first active frame. It fell to 88 MiB by frame 26 and finished around 90 MiB. [Three more trips without recording](../.review/maps-3d/rivendell-repeat/summary.json) peaked at 101, 115 and 127 MiB, retaining 14 geometries, 16 textures and six programs on each return. Heap sampling includes garbage awaiting collection and excludes GPU allocations.

[380 unit tests](../.review/earth/checks/units-pack.log), the [production build](../.review/earth/checks/build.log), [release checks](../.review/earth/checks/release.log) and the [water audit](../.review/earth/checks/audit.log) passed. The main script still triggers Vite’s size warning at 1,161 kB before gzip. [44 Chrome tests](../.review/earth/checks/reader.log) passed, with [19 repeated](../.review/earth/checks/edition-reader.log) after moving the geography into the series layer. They include Halifirien at 680 px, the Gods Walk terrain check, chapter and world changes, and spoiler cutoffs. The [gallery check](../.review/earth/checks/gallery-final.log) decoded all 80 landscape images and played each flight.

## Earlier Phase 2 review

[Open the four-world gallery](../.review/maps-3c/index.html) · [Four close views](../.review/maps-3c/landscapes.jpg) · [Opening the reader](../.review/maps-3c/openings.jpg) · [Split window](../.review/maps-3c/split-view.jpg)

The gallery works offline in the original checkout. Pick a world and drag the divider. Each of the 108 pairs has a 680 or 1280 px window, 800 px high. The 74 fixed map views and eight openings use the saved Phase 1 review. The 24 unmarked views and two Kirtan searches use the earlier reader at `6634322` and the final landscape at `3cb1dd5`. The [reader-only study](../.review/p2-polish/index.html) includes a second set of openings. The capture script checks the complete camera, display scale, layer flags and reading checkpoint. The private references, captures and recordings stay outside Git and the reader bundle.

## What to look for

| World | Strongest change | Still visible |
| --- | --- | --- |
| Malazan | [Lake Azur](../.review/p2-polish/malazan-close-1280.png) has a continuous western channel, quieter banks, exposed rock and a darker grove. The [overhead check](../.review/maps-3c/bank-pair.jpg) shows where an abrupt grade cast a false dam. | The mouth is angular. The smaller island groups around Quon Tali and Falar need more separation against the saved reconstruction. |
| Alagaësia | At [Kirtan](../.review/maps-3c/kirtan-marker.jpg) the forest now continues through the approximate marker. Compare [search and free exploration at one pose](../.review/maps-3c/kirtan-approaches.jpg). The glade and trunks line up while shadow resolution changes. | Some overlapping leaf sprays still read as flat at grazing angles. The southern Beor crests repeat more regularly than on the relief plate. |
| Middle-earth | The [Bruinen](../.review/p2-polish/middle-earth-close-1280.png) is visible from the original camera. Incised reaches have low shoulders. The Anduin valley separates the long Misty Mountain spine from Mirkwood. | The Bruinen still starts abruptly and some bends are angular. Rivendell is the least convincing named approach. The stock buildings and roads barely relate to the river valley. |
| A Song of Ice and Fire | [The Wolfswood](../.review/p2-polish/asoiaf-close-1280.png) has a cooler stand and more conifers than Kirtan. [Northern ice](../.review/maps-3c/ranges.jpg) now holds broad blue shadows without the grass stripes. | The far eastern shore and the northern river heads still need scale and drainage work. The available natural terrain plate covers only part of the east. |

### Rendering choices

- Ground and plant density follow a common grid in map coordinates. Sand, snow, litter, wetness, rock and soil change with elevation, slope, cover, proximity to banks and paths. The cliffs use the same three projections for pigment, roughness and normals. The [climate studies](../.review/p2-snow/frames.json) include the [Hadarac](../.review/p2-snow/inheritance-hadarac-1280.png), [Seven Cities](../.review/p2-snow/malazan-seven-cities-1280.png), [Jade Sea](../.review/p2-snow/asoiaf-jade-sea-1280.png) and [Beors](../.review/p2-snow/inheritance-beors-1280.png).
- Painted stands give way to instanced crowns, trunks, branches, cutout leaf sprays, understory and contact shade. Near detail depends on projected size. The existing local scans and original procedural shapes were sufficient. No new downloads or third-party licences were required.
- [Five waterways](../.review/maps-3c/waters.jpg) show the western inlet, Ardwen, Bruinen, Rhoyne and Saffron Straits. The shader separates currents, lakes and exposed shores, using the shared channel bed and analytical sky highlights. Wave marks stay fixed in the landscape. True refraction, moving water and wind remain optional.
- One northwest light, texel-aligned 2048 px shadow map, terrain occlusion and oblique haze carry the relief through rotation. In the [lighting study](../.review/maps-3c/season.jpg) the columns show the chosen light, detail disabled and ACES at 0.84 exposure. ACES made forest shadows dense and reduced detail on the shaded faces of the Beors. The chosen version retains the existing colour transform.
- Independent review exposed a gap at Kirtan's sheet edge, a mismatch between channel ink and mesh spacing, the inlet lip and the hidden Bruinen. Rechecking the films also exposed a standing road across Winterfell's roofs on return. The road now waits until the local model recedes. The final snow adjustment followed the flights. It only changed how ground marks and rock cuts show through snow.

## Motion and cost

Chrome 159.0.8154.113, Apple M4 Pro via ANGLE Metal, 1280 × 800 at device pixel ratio 1. The recordings show approach, wheel, pan, manual orbit and tilt, followed by return to the original camera, automatic tilt and checkpoint. Frame rates use active draw intervals. The MP4s play at 30 fps.

| Approach | Phase 1 → Phase 2 mean fps | Longest gap in recordings, ms | Peak JS heap, MiB | Peak triangles / draws |
| --- | ---: | ---: | ---: | ---: |
| [Darujhistan](../.review/maps-3c/motion-return/malazan.mp4) | 49.1 → 54.8 | 400 → 83 | 179 | 1,741,472 / 23 |
| [Carvahall](../.review/maps-3c/motion-return/inheritance.mp4) | 49.9 → 55.3 | 267 → 83 | 207 | 510,044 / 17 |
| [Rivendell](../.review/maps-3c/motion-return/middle-earth.mp4) | 55.1 → 55.1 | 83 → 83 | 102 | 488,359 / 16 |
| [Winterfell](../.review/maps-3c/motion-return/asoiaf.mp4) | 55.1 → 55.4 | 83 → 83 | 229 | 754,778 / 18 |

The 95th percentile stayed near 33 ms in both [Phase 1](../.review/maps-3b/motion-final/summary.json) and the [new recordings](../.review/maps-3c/motion-return/summary.json). Chrome can start linking terrain programs during a regional approach without requesting the close scans. The [first recording pass](../.review/maps-3c/motion-final/summary.json) is preserved separately. Driver caches and timing variability limit causal claims.

[Three unrecorded trips per world](../.review/maps-3c/motion-measure/summary.json) showed an occasional longer pause. Winterfell's first approach reached 283.5 ms as the detailed materials came into view. A [repeat in a fresh browser](../.review/maps-3c/winterfell-repeat/summary.json) measured 83.2 ms and two returns near 50 ms. The other first trips reached 83 ms. Warm gaps were 33–50 ms. The cold designation means the first trip in a page. Driver caches were left intact.

Repeated trips peaked at 306 MiB of JS heap in Malazan. Carvahall's recorded peak rose from 105 to 207 MiB. Heap samples include garbage awaiting collection and exclude GPU allocations. Across the last two returns, retained geometry, texture and program counts stayed level at 48/15/5, 19/16/6, 14/16/6 and 24/16/6 respectively. The traces include texture dimensions. They do not isolate GPU bytes or shadow-pass time. Measure again when introducing detailed architecture.

## Verification and reuse

- [Production build](../.review/maps-3c/checks/final-build.log), [release checks](../.review/maps-3c/checks/final-release.log) and [373 unit tests](../.review/maps-3c/checks/final-units.log) passed. Vite reports a 1,146 kB main chunk before gzip. The [water audit](../.review/maps-3c/checks/final-audit.log) checked 193 chart features, 21 local features and 16 connections without ownership, drainage classification or release errors.
- Overlapping Chrome runs covered [39 reader checks](../.review/maps-3c/checks/reader.log), [32 regressions after the bank fixes](../.review/maps-3c/checks/regression.log) and [road and camera tests](../.review/maps-3c/checks/road-green.log). Coverage includes the former Halifirien and Gods Walk failures, chapter rewind during decoding, delayed series changes and story cutoffs. The return test now waits for the rendered distance because the target view changes before the next draw. [Four repetitions](../.review/maps-3c/checks/road-repeated.log) exercise that guard. The [last six browser checks](../.review/maps-3c/checks/final-smoke.log) passed after the snow change and test correction.
- The [gallery check](../.review/maps-3c/checks/gallery.log) decoded both images in every pair, checked links, played each recording and checked the narrow layout. Rebuild the gallery with `ATLAS_REVIEW_ROUND=3c node scripts/compare-base-maps.mjs`. Capture new experiments with `node scripts/scene-study.mjs capture <fresh-name> 4263` and `node scripts/scene-study.mjs compare p2-start <fresh-name>`.
- [Phase 3](superpowers/plans/2026-12-25-architecture.md) starts with distinctive site layouts and silhouettes. Preserve river cuts, open forest roots, paths, terrain heights and approach tests. Keep broader drainage, coast and proportion changes in [Phase 4](redesign.md).
