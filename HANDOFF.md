# Fiction Atlas · start here

**Branch** `v3-multiseries` in `/Users/aspadhy/personal/fiction-atlas`. The previous branch `v2-malazan` remains at `10ccfad`. Work in the local checkout where the private references and captures are available.

**Phase 3 architecture is in progress.** Start with the [four-world follow-up](docs/architecture-courts.md) and [390 matched comparisons](.review/p3-courts/index.html). The gallery includes later reading positions. Keep the [first four studies](docs/architecture-review.md) and [earlier gallery](.review/p3-work/index.html) for comparison. The 3D zoom pause and lake outlines are [deferred tasks](TODO.md). Read [INITIAL-PROMPT.md](INITIAL-PROMPT.md) each session, then the [current five phases](docs/redesign.md) and [landscape review](docs/landscape-review.md). Follow [AGENTS.md](AGENTS.md) for model selection. All changes are local on the existing branch.

The [54 landscape comparisons](.review/summits/index.html#near) and the [zoom into the Bones](.review/summits/zooms/asoiaf.mp4) preserve Phase 2. Check the [34 reader views](.review/p2-summits/index.html) at both widths. The [previous ten screenshots](.review/earth/index.html), [earlier 108 comparisons](.review/maps-3c/index.html) and [visual guide](docs/visual-direction.html) remain available. Keep the private captures local.

1. [Phase 2 · Landscape materials, vegetation, water and lighting](docs/superpowers/plans/2026-12-25-landscapes.md) includes custom terrain and progressive relief through `1ffa59f`. See [how a world reaches the renderer](docs/shared-engine.md#how-a-world-reaches-the-renderer) for each series’ inputs. Preserve earlier captures and use a fresh directory for future reviews.
2. [Phase 3 · Architecture and landmarks](docs/superpowers/plans/2026-12-25-architecture.md) builds on that landscape. Review silhouettes before finishes and compare like-for-like chapter releases. Then revisit full geographical proportions in Phase 4. Phase 5 deepens reading and chronology.

Preserve the [matched Kirtan treeline](.review/maps-3c/kirtan-approaches.jpg) when adding architecture. The forest continues through the approximate marker. Use the same stand and terrain masks to reserve future roads, gates and foundations. Work across the four series together. Check new sites against the [Rivendell terrace](.review/p3-courts/index.html#rivendell) and [Carvahall porches](.review/p3-courts/index.html#carvahall) for terrain contact.

Use the parsed series data and saved references. Skip EPUB parsing and repeat research. Download a free material only for a demonstrated gap, verify its individual licence and register it before use. Old goals and deadlines in the [archive](docs/archive/GOAL.md) have expired.

**Budget** — The user capped this Phase 3 follow-up at 1,000 credits. The earlier redesign ceiling was 4,000 including planning and research. The account meter includes other activity and cannot establish a project balance. Neither amount renews with a new session.

## What matters

Use the [short reference list](references/references.md) and its images in `references/images/`. The broader `research/` catalogue contains the saved place and model studies. Prioritize what the reader sees in all four worlds. Compare at matching camera positions, including free zoom away from a named place. Automated checks support the visual review.

| World | Direction |
| --- | --- |
| Inheritance | Alagaësia only. Use the colour relief reference for the Spine, Du Weldenvarden, Hadarac and the Beors. Treat the annotated travel drawing as a lead for journeys. |
| Ice and Fire | Use published landmarks and plausible speculative terrain. Give eastern Essos enough space. Check straits, islands and continuous rivers. |
| Middle-earth | Use the Westlands parchment, Arda, LotrProject and both Vander Lugt maps. Check forests, passes and the Anduin basin. Separate geography by age. |
| Malazan | Review all continents, especially outside Genabackis and Seven Cities. Preserve source-backed chapter positions for mobile landmarks such as Moon’s Spawn. |

The coast polygons and the outer terrain now continue land beyond inland survey edges. Fine ridges, vegetation and land outside those edges are illustrative. The projection change for Ice and Fire moves physical features and chapter locations together. Keep the same map through zoom, tilt, rotation and return. Preserve saved progress. A selected chapter means finished through that chapter. Keep reading order separate from story time, and distinct realms separate. Comprehensive story extraction comes after the visual work.

## Phase 1 evidence to preserve

- The starting checkout was `5dcd39e`. [The earlier review](.review/maps-2b/index.html) preserves the `aa77e84` map baseline. Its 74 revised PNGs are byte-identical to the new comparison’s originals. The archived experimental preview is separate from the live atlas.
- [World views](.review/maps-3b/after-overview.jpg), [regions](.review/maps-3b/after-region.jpg) and [reader openings](.review/maps-3b/openings.jpg) show originals on the left. The viewer covers 37 fixed physical views at two widths, eight real openings and four [reference comparisons](.review/maps-3b/saved-reference-pairs.jpg). Lettering and story layers are off in the physical views. The reference plates use their own scales.
- [Motion measurements](.review/maps-3b/motion-final/summary.json) accompany the four recorded approaches. Chrome returned to the original overview and checkpoint in every world. Inspect the first approach to Darujhistan and the descent to Carvahall for visible pauses. The peaks in these captures were 400 and 267 ms respectively. Heap figures exclude GPU memory.
- For Phase 4, revisit the sea lanes east of Genabackis and between Genabackis and Assail, the repeated crest lengths and valley widths in the Beors and Bone Mountains, and the local river bends. Preserve the current positions while developing surfaces and structures.
- The original [lettering](tests/overview-lettering.spec.ts) and [shoreline](tests/shorelines.spec.ts) faults were reproduced. Movable names now leave room for the unlocked Halifirien dot at 680 px. Gods Walk splits at the Reath gorge so the channel at (714.3, 250.8) stays wet and the flanking banks stay dry.
- [Build](.review/maps-3b/checks/final-build.log), [release verification](.review/maps-3b/checks/final-release.log) and [351 unit tests](.review/maps-3b/checks/units.log) passed. Vite still warns about the main bundle size. The [early full browser run](.review/maps-3/reader-live.log) had 151 passes, 21 optional skips and three site tour timeouts. After bounding shoreline queries, all [eight site tours](.review/maps-3/sites.log) passed. The [final 35 focused checks](.review/maps-3b/checks/reader.log) passed, including the original faults, site tours, chapter changes, delayed rewinds and series switching.
- Run `ATLAS_REVIEW_ROUND=3b node scripts/compare-base-maps.mjs` to check existing captures and rebuild the local viewer. Keep new captures in a fresh round directory. Leave the ignored evidence and saved references out of Git and the release.
- The [README](README.md) covers setup. Use Node 22.18 or newer. The main commands are `npm run dev`, `npm run build`, `npm run test:unit` and `npm run test:e2e`. See the [shared engine](docs/shared-engine.md) and [map spaces](docs/map-spaces.md). Each series lives in `series/`.
