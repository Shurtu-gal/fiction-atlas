# Fiction Atlas · start here

**Branch** `v3-multiseries` in `/Users/aspadhy/personal/fiction-atlas`. The previous branch `v2-malazan` remains at `10ccfad`. Work in the local checkout where the private references and captures are available.

**Phase 1 is ready for visual review.** Open [the four-world comparison](.review/maps-3b/index.html) in a browser on this machine. Read the [five phases](docs/redesign.md) and the original [redesign brief](https://chatgpt.com/space/page_b80e42ecdef0819187a5bd526a659c25). Review the maps before new textures or models. Use the existing parsed series data and local references. Skip EPUB parsing and repeat research. Old goals and deadlines in the [archive](docs/archive/GOAL.md) have expired.

**Budget** — 4,000 credits total across all four series and all five phases, including prior planning and research. The account meter includes other activity. It cannot establish a project balance.

## What matters

Read the [short reference list](references/references.md) first. Its images are in `references/images/`. The broader `research/` catalogue is useful for specific gaps. The reader wants a visible improvement to all four maps before new textures and models. Compare with the supplied artwork at matching scales.

| World | Direction |
| --- | --- |
| Inheritance | Alagaësia only. Use the colour relief reference for the Spine, Du Weldenvarden, Hadarac and the Beors. Treat the annotated travel drawing as a lead for journeys. |
| Ice and Fire | Use published landmarks and plausible speculative terrain. Give eastern Essos enough space. Check straits, islands and continuous rivers. |
| Middle-earth | Use the Westlands parchment, Arda, LotrProject and both Vander Lugt maps. Check forests, passes and the Anduin basin. Separate geography by age. |
| Malazan | Review all continents, especially outside Genabackis and Seven Cities. Preserve source-backed chapter positions for mobile landmarks such as Moon’s Spawn. |

The coast polygons and the outer terrain now continue land beyond inland survey edges. Fine ridges, vegetation and land outside those edges are illustrative. The projection change for Ice and Fire moves physical features and chapter locations together. Keep the same map through zoom, tilt, rotation and return. Preserve saved progress. A selected chapter means finished through that chapter. Keep reading order separate from story time, and distinct realms separate. Comprehensive story extraction comes after the visual work.

## Evidence at handoff

- The starting checkout was `5dcd39e`. [The earlier review](.review/maps-2b/index.html) preserves the `aa77e84` map baseline. Its 74 revised PNGs are byte-identical to the new comparison’s originals. The archived experimental preview is separate from the live atlas.
- [World views](.review/maps-3b/after-overview.jpg), [regions](.review/maps-3b/after-region.jpg) and [reader openings](.review/maps-3b/openings.jpg) show originals on the left. The viewer covers 37 fixed physical views at two widths, eight real openings and four [reference comparisons](.review/maps-3b/saved-reference-pairs.jpg). Lettering and story layers are off in the physical views. The reference plates use their own scales.
- [Motion measurements](.review/maps-3b/motion-final/summary.json) accompany the four recorded approaches. Chrome returned to the original overview and checkpoint in every world. Inspect the first approach to Darujhistan and the descent to Carvahall for visible pauses. The peaks in these captures were 400 and 267 ms respectively. Heap figures exclude GPU memory.
- For the second phase, revisit the sea lanes east of Genabackis and between Genabackis and Assail. Compare the Beors and Bone Mountains for repetition in crest lengths, snow coverage and valley widths. Track the changes through the same camera positions. Check the local river bends and settlement transitions during the approach.
- The original [lettering](tests/overview-lettering.spec.ts) and [shoreline](tests/shorelines.spec.ts) faults were reproduced. Movable names now leave room for the unlocked Halifirien dot at 680 px. Gods Walk splits at the Reath gorge so the channel at (714.3, 250.8) stays wet and the flanking banks stay dry.
- [Build](.review/maps-3b/checks/final-build.log), [release verification](.review/maps-3b/checks/final-release.log) and [351 unit tests](.review/maps-3b/checks/units.log) passed. Vite still warns about the main bundle size. The [early full browser run](.review/maps-3/reader-live.log) had 151 passes, 21 optional skips and three site tour timeouts. After bounding shoreline queries, all [eight site tours](.review/maps-3/sites.log) passed. The [final 35 focused checks](.review/maps-3b/checks/reader.log) passed, including the original faults, site tours, chapter changes, delayed rewinds and series switching.
- Run `ATLAS_REVIEW_ROUND=3b node scripts/compare-base-maps.mjs` to check existing captures and rebuild the local viewer. Keep new captures in a fresh round directory. Leave the ignored evidence and saved references out of Git and the release.
- The [README](README.md) covers setup. Use Node 22.18 or newer. The main commands are `npm run dev`, `npm run build`, `npm run test:unit` and `npm run test:e2e`. See the [shared engine](docs/shared-engine.md) and [map spaces](docs/map-spaces.md). Each series lives in `series/`.
