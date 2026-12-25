# Phase 3 · Courts, harbours and forest homes

[Open the local comparison](../.review/p3-courts/index.html) · [Four worlds side by side](../.review/p3b/all-worlds.jpg) · [The four original studies revisited](../.review/p3b/at-the-gates.jpg) · [First review](architecture-review.md)

The private gallery includes later reading positions. The left image uses `3fe48da` and the right image uses the changes through `44bc04c`. Both use the existing compiled series data. This pass covers 26 settlements and four observations of one mobile landmark. Lannisport is a check on shared buildings and still needs its own port. Work across all four worlds should continue together.

## What to look at

| World | Compare in the reader | Interpretation and limits |
| --- | --- | --- |
| Inheritance | [Ellesméra](../.review/p3-courts/index.html#ellesmera) uses a planted house around a living trunk. Follow the two walks, look through the brass screens and turn back toward the stair. Compare the [Ceris lookout](../.review/p3-courts/index.html#ceris), [Carvahall porches](../.review/p3-courts/index.html#carvahall), [Teirm terraces](../.review/p3-courts/index.html#teirm) and [sheltered citadel](../.review/p3-courts/index.html#uru-baen). | The [saved painting](../references/images/ellesmera.png) guided the turf, arched openings and pools of light. The glade is still more exposed and the canopy simpler than in the painting. The [Ellesméra site notes](../series/inheritance/SITE-PLANS.md#ellesméra) trace the chapter releases to the [edition data](../series/inheritance/review.json). |
| Malazan | Inspect [Mock’s Hold](../.review/p3-courts/index.html#malaz-city), the climb from the quays and the passage through the southern wall. Compare [Letheras](../.review/p3-courts/index.html#letheras) and [Darujhistan](../.review/p3-courts/index.html#darujhistan) up close. Turn underneath [Moon’s Spawn](../.review/p3-courts/index.html#moon-pale). | The ledges, hanging arcades, weathered underside and stair geometry are original interpretations. The four observation cameras target the mobile model for inspection. The reader still relies on confirmed chapter evidence and never interpolates a route between reports. The [three styles](../references/images/darujhistan-styles.png) are a target. Harbour roof repetition remains visible. |
| Middle-earth | Look through the crossings in the broken spur at [Minas Tirith](../.review/p3-courts/index.html#minas-tirith). Compare the [Rivendell river terrace](../.review/p3-courts/index.html#rivendell), [Golden Hall](../.review/p3-courts/index.html#edoras) and [Bree inn](../.review/p3-courts/index.html#bree). | The [site notes](../series/middle-earth/SITE-PLANS.md) informed the three-storey inn, covered way and wings behind the frontage. The form of the courtyard and trim is illustrative. The White City retains very regular outer levels. |
| Ice & Fire | Compare the new keep, walls, water and roadside houses at [Winterfell](../.review/p3-courts/index.html#winterfell) with the [three gardens above the Mander](../.review/p3-courts/index.html#highgarden). Check [Braavos](../.review/p3-courts/index.html#braavos) from Reverse. The selector also covers the Wall, the Eyrie, the Twins, Pyke, Riverrun, Storm’s End, Casterly Rock, Dragonstone, King’s Landing and Sunspear. | The opening chart carries illustrative architecture at existing public markers. Court dimensions, roofs, colours, harbour lots and garden layouts are artistic decisions. Dragonstone stays at the island’s actual size in the approach. Some cliffs, island outlines and garden rings still look geometric. |

## Shared rendering and reading boundaries

- The [series adapter](../series/chart-recipe.ts) attaches builders to chart geography or to a released site. The [shared builder](../engine/terrain/built-site.ts) supplies draped terrain, masonry batches, doors, roof forms, trees and ground contact. Unreleased chapter plans stay out of the physical chart. An illustrative marker never grants a later approach or a character position.
- The [glade shader](../engine/terrain/woodland-light.ts) integrates the density between eye and surface, using the chart sun to place shafts in the canopy. It fades with relief and adds no full-screen pass. Close finishes use [four new CC0 materials](../assets/materials/README.md) with local files and [catalogue entries](../assets/catalog.json). Source images, private art, books and review captures stay out of the reader.
- A separate visual review flagged repeated planted rims, a bright heart tree and an overly regular rock silhouette. The follow-up adjusted those shapes and colours. A geometry check caught a blocked doorway. Both leaves now open to the sides. Another caught dormers on tiny huts at Ceris. Its huts now have simple roofs with exposed timber.

## Evidence

The [before](../.review/p3-courts-before/frames.json) and [after](../.review/p3-courts-after/frames.json) manifests match on all 390 pairs, including the pose, scale, world, place, release, render layer and viewport. The 1280 px set has four lit and four untextured angles, two clay views and the live reader. The 680 px set has the lit approach and the reader. Clay isolates local standard materials. Water, the surrounding chart and some painted ground remain coloured. The local sheet boundary is especially visible in clay.

[Production build](../.review/p3b/build-final.log) and [release verification](../.review/p3b/release-final.log) passed. Vite flagged the main bundle size. [426 unit checks](../.review/p3b/unit-verified.log) passed. [44 browser checks](../.review/p3b/reader-final.log) passed including the narrow Halifirien view, water placement, chapter changes, rewind, mobile landmarks and material activation. Mott timed out once in an earlier run, then passed alone and in the full set. [Three relevant Inheritance and silhouette checks](../.review/p3b/reader-ceris.log) passed again after the Ceris fix.

## Motion and memory

The [browser check](../.review/p3b/gallery-final.log) decoded every pair, exercised the controls and checked video loading and a 375 px layout. The [eight recordings](../.review/p3-courts/flights/frames.json) show continuous zoom, orbit, tilt and return. Each ended at the same chapter and a north-up overview. A sample [during the orbit](../.review/p3b/mid-orbit.jpg) shows the two studies per world. Camera motion took a median 17 ms per frame and 17–18 ms at the 95th percentile. The slower regional entry frames are measured separately. The [deferred open terrain pause](../TODO.md) is a separate path.

| Recording | 1280 px lit draw calls before → after | Longest regional frame | Heap after three exits | Geometries / textures each exit |
| --- | ---: | ---: | ---: | ---: |
| [Ellesméra](../.review/p3-courts/flights/loft.mp4) | 23 → 20 | 910 ms | 57 MiB | 11 / 9 |
| [Teirm](../.review/p3-courts/flights/teirm.mp4) | 11 → 16 | 158 ms | 58 MiB | 11 / 17 |
| [Darujhistan](../.review/p3-courts/flights/city.mp4) | 30 → 30 | 491 ms | 74 MiB | 5 / 16 |
| [Malaz City](../.review/p3-courts/flights/malaz-city.mp4) | 16 → 17 | 278 ms | 74 MiB | 4 / 16 |
| [Minas Tirith](../.review/p3-courts/flights/white.mp4) | 20 → 21 | 217 ms | 58 MiB | 5 / 17 |
| [Rivendell](../.review/p3-courts/flights/rivendell.mp4) | 16 → 20 | 192 ms | 58 MiB | 5 / 17 |
| [Winterfell](../.review/p3-courts/flights/winter.mp4) | 21 → 22 | 209 ms | 65 MiB | 5 / 18 |
| [Highgarden](../.review/p3-courts/flights/highgarden.mp4) | 17 → 16 | 266 ms | 64 MiB | 5 / 16 |

Draw calls include the landscape. The [exit measurements](../.review/p3-courts/returns/exits.json) cover the JavaScript heap after explicit garbage collection and Three.js resource counts. Heap varied by up to 1 MiB across visits. GPU memory in bytes was unavailable.

### Repeat locally

Use fresh names for both sides. Capture `old-run` on the earlier revision and `new-run` with the same server settings on the new one. The script uses an isolated Chrome profile. The recordings require ffmpeg.

```sh
node scripts/review/study.mjs new-run 4263 cities
node scripts/review/study.mjs compare old-run new-run
node scripts/review/motion.mjs new-review 4263 flights loft teirm city malaz-city white rivendell winter highgarden
node scripts/review/motion.mjs new-review 4263 returns loft teirm city malaz-city white rivendell winter highgarden
node scripts/review/gallery.mjs old-run new-run .review/new-review/index.html
```
