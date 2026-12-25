# Engineering review and handoff evidence

[System walkthrough](architecture.md) · [Run a comparison](visual-review.md) · [Backlog](../TODO.md) · [Archive recovery](private-archive.md)

## Recovery points

The working tree was clean on `v4-codecleanup` at `dde2c53` when cleanup started. That commit saved the brief after the Kingsroad work at `1ec9db0`. The previous application branch `v3-multiseries` stays at `dde2c53`. The original `main` and `v1-malazan` shared `ba81682`. The retained `v2-malazan` points to `10ccfad`. Use `git log --graph --oneline --all` and `git diff dde2c53..v4-codecleanup --stat`. To inspect an old tree safely, run `git worktree add --detach ../atlas-baseline dde2c53` in a checkout where that destination is unused.

## Findings and decisions

| Finding | Change and reason | Remaining limit |
| --- | --- | --- |
| Dense handwritten source and inconsistent conventions | Pinned Prettier with EditorConfig, scoped npm scripts and compiler unused checks. Mechanical passes `2255da3` and `33e471b` stay separate for blame and review. | Structured geography, approval JSON, generated output, archived captures and material files retain their own formats. TypeScript checks cover TS. JS scripts also need execution tests. |
| The old `src` root mixed shell code, edition adapters and more than twenty exports forwarding another module | `f751e26` moved the browser entry to [reader](../reader/), generic snapshots to [reading](../engine/reading/) and edition adapters to [Malazan](../series/malazan/checkpoints.ts). Consumers and Vite capture hooks follow the owners directly. | Old experiments that intercept `/src/main.ts` require their original revision. Avoid restoring a compatibility tree for them. |
| The runtime reached into the publication pipeline for public chart types and water geometry | `3a03c96` put the [public contract](../engine/series/chart-data.ts) and [geometry](../engine/terrain/water-controls.ts) below both consumers. `926487f` assigned each chart world its own terrain and model registry. [Tests](../tests/engine-boundary.test.ts) guard dependency direction. | Independent Malazan projection, observation and compiler paths remain purposeful. A migration would need release-by-release equivalence. |
| Search, storage and world switching were mixed. A map class also performed collision layout and story grouping. | `01be002` separated reader responsibilities, caching normalized search by snapshot identity. `09302b5` extracted placement and marker logic. Tests cover release isolation and label priorities. | The reader controller and WorldMap remain large. Split further by resource lifetime and input ownership once transition tests cover those seams. |
| Review scripts and private captures depended on specific local paths | [Tracked presets](../scripts/review/presets.mjs), revision exports, frame matching and exclusive creation support fresh reviews. The [inventory](landmarks.md) shares release calculations in memory. Routine test output uses Playwright result folders. Private folders are denied by [Vite](../vite.config.ts). | Archived environment-driven scripts can still assume special servers or fixed paths. Run them in an isolated checkout. |
| Static “unused” results included independent tools | A TypeScript import scan found no missing explicit relative imports or byte-identical JS/TS files in the refactored tree. Keep the Vite and Playwright configs, [stager](../importer/stage.ts) and [catalogue scripts](../importer/catalogue/) reached by commands or HTML. | Static import tracing cannot prove runtime reachability through HTML, scripts, JSON IDs or shader hooks. Retain uncertain tools and documented source assets. |

Read individual changes with `git show <commit>`. Prefer the compiler, import tests, existing Node runner, Playwright and exact file comparisons for these checks. The only new package for cleanup was the formatter. The review did not attempt another source extraction, visual redesign or wholesale dependency upgrade.

## Verification against the baseline

Tests below describe this local pass. Use [README commands](../README.md) to repeat them and [the private guide](private-archive.md) for older evidence.

- Node 26.12.1 and npm 11.20.0. The isolated `dde2c53` build passed with 428 unit tests. At `93b7bac` formatting, TypeScript, build, production verification and 434 unit tests passed. The release verifier reported 273 Malazan checkpoints and 263 reviewed. Coverage remains partial.
- Compared built JSON by path and bytes. All 969 checkpoint files, three chart worlds and three landscapes matched. The production entry changed from 1,333.60 to 1,334.17 kB minified and from 451.58 to 452.35 kB gzip. Vite still flags the large chunk. Measure startup, critical textures and repeated world switching before introducing asynchronous loading.
- An isolated browser run at `926487f` passed 44 focused Chrome tests across all four worlds in 4.7 minutes. The selection covered switching, saved sections, late responses, visibility, history, camera, overview lettering, shorelines, wet/dry zoom and reported versus observed mobile landmarks. It included the Halifirien and Gods Walk regressions. This was a focused selection.
- The [five sites](../.review/v4-handoff/index.html) have 20 lit pairs. The [northern study](../.review/v4-north/index.html) has 23 chart, terrain, site and portrait pairs. All 43 pairs between `dde2c53` and `93b7bac` passed frame checks, browser decoding, slider input and exact PNG comparison. Also checked the older 390 frame pairs against their manifests. No visual improvement was intended.
- The [searchable local inventory](../.review/v4-places/index.html) combines 438 places, one mobile landmark and 509 unmatched private research leads. All records opened during a browser sweep. Name matches are leads and the records include contextual references. Individual rights, quality and every illustration have not been independently verified.

### Cost of a lit quarter view

One sample from the revised 1280 × 800 study, with the landscape included. Check [raw frame data](../.review/v4-handoff-after/frames.json) by name because capture order can vary.

| Site | Calls | Triangles | Geometries | Textures |
| --- | ---: | ---: | ---: | ---: |
| Ellesméra | 17 | 1,174,806 | 35 | 21 |
| Darujhistan | 30 | 1,673,761 | 33 | 32 |
| Minas Tirith | 22 | 562,066 | 26 | 30 |
| Winterfell | 22 | 673,224 | 28 | 32 |
| Castle Black | 24 | 2,409,487 | 27 | 28 |

Draw calls and triangles matched by camera. The northern pass counted three more geometries in each frame, and one city frame counted six more textures. The images matched. Resource counts depend on retained and loaded objects. This comparison alone cannot establish a leak or assign a cause. Measure repeated exits, heap and frame times with the [motion workflow](visual-review.md#live-reader-and-motion). Three.js counts exclude actual GPU byte cost. Preserve the [previous eight flights and returns](architecture-courts.md#motion-and-memory).

## Historical evidence

- [74 base map pairs](../.review/maps-2b/index.html) preserve the earlier map implementation. The [next review](../.review/maps-3b/index.html) compared 37 physical views at two widths, eight reader openings and four trips. [Motion records](../.review/maps-3b/motion-final/summary.json) include earlier cold peaks of 400 ms into Darujhistan and 267 ms into Carvahall. The [3c viewer](../.review/maps-3c/index.html) adds regional comparisons. Review inland edges and proportions using fixed cameras before changing camera defaults.
- [Landscape evidence](landscape-review.md) includes the ten initial problem views, [54 matched views](../.review/summits/index.html), [34 reader captures](../.review/p2-summits/index.html) and [the Kirtan treeline](../.review/maps-3c/kirtan-approaches.jpg). Height shapes silhouette, a material adds visible surface detail and the same stand governs clearing across scales. Preserve the connected woods through approximate markers.
- [First studies](../.review/p3-work/index.html), [expanded courts](../.review/p3-courts/index.html), [winter study](../.review/black/index.html) and [supplied artwork](../.review/black/reference.html) document the change from repeated generic buildings to terrain-linked silhouettes. The [Castle Black history](castle-black.md#review-record-and-limits) records the discarded walled yard and weaker tower, effects and alternatives.
- Earlier full-suite results and interrupted site tours remain available in `git show dde2c53:HANDOFF.md`. The [original brief](../INITIAL-PROMPT.md), review reports and visible instructions establish the project direction. These notes preserve the decisions recoverable from that evidence. They are not a transcript of unavailable prior chats or a record of every artistic experiment.

## Fresh checkout and recovery rehearsal

The local main merge at `e2dab7f` was cloned with Git transport and no pre-existing dependencies or ignored data. Installation from the public npm registry, standalone snapshot compilation, formatting, TypeScript, build, release verification, 434 unit tests and 26 targeted Chrome checks passed. The production manifest matched the existing checkout. A fresh Castle Black tower comparison against `dde2c53` matched exactly. npm reported an fsevents install-script warning. The complete Playwright suite was not rerun.

An independent developer agent built a second clone, reproduced 12 same-revision Chrome pairs across the four worlds, verified 697 private checksums, recovered the inventory and found a gap in the Ellesméra site notes. The follow-up links the forest review to the wood, glade and loft states.

The original preservation check matched all 31,103 files and links. The optional [local recovery kit](../research/portable/review-v4/README.md) covers seven priority galleries. Space was insufficient for both a full ZIP and full extraction. Both selected ZIPs together contain 5,886 files and links. All 5,884 extracted items matched. Two absolute dependency links were preserved in the ZIP but refused by unzip. The restored winter, artwork, 2b, 3b, 3c, pilot and courts viewers all passed image checks and the six sliders responded. The 3c viewer also requires the p2-start and p2-polish folders in the second ZIP. The originals remain the complete archive.
