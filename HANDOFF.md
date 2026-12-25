# Fiction Atlas · start here

**Branch** `v3-multiseries` in `/Users/aspadhy/personal/fiction-atlas`. The previous branch `v2-malazan` remains at `10ccfad`. Work in the local checkout where the private references and captures are available.

**Implementation approved.** Start the [four-world redesign](https://chatgpt.com/space/page_b80e42ecdef0819187a5bd526a659c25) with the base maps. Use the existing parsed series data, local reference images and saved comparisons. Skip EPUB parsing and repeat research. The planning phase is closed. Implementation and visual acceptance are separate. Old goals and deadlines in the [archive](docs/archive/GOAL.md) have expired.

**Budget** — 4,000 credits total for this revision across all four series, including planning. A new chat does not restart the allowance. Check actual usage before reporting a balance. An early visual review after roughly 300–400 credits and a 2,000 / 2,000 split between maps and later work are proposals.

## What matters

Read the [short reference list](references/references.md) first. Its images are in `references/images/`. The broader `research/` catalogue is useful for specific gaps. The reader wants a visible improvement to all four maps before new textures and models. Compare with the supplied artwork at matching scales.

| World | Direction |
| --- | --- |
| Inheritance | Alagaësia only. Use the colour relief reference for the Spine, Du Weldenvarden, Hadarac and the Beors. Treat the annotated travel drawing as a lead for journeys. |
| Ice and Fire | Use published landmarks and plausible speculative terrain. Give eastern Essos enough space. Check straits, islands and continuous rivers. |
| Middle-earth | Use the Westlands parchment, Arda, LotrProject and both Vander Lugt maps. Check forests, passes and the Anduin basin. Separate geography by age. |
| Malazan | Review all continents, especially outside Genabackis and Seven Cities. Preserve source-backed chapter positions for mobile landmarks such as Moon’s Spawn. |

The current views can turn the end of a drawing into a false shoreline. Assess the projection, framing, terrain and forest shapes before adding more shading. Keep the same map through zoom, tilt, rotation and return. Preserve saved progress. A selected chapter means finished through that chapter. Keep reading order separate from story time, and distinct realms separate. Comprehensive story extraction comes after the visual work.

## Evidence at handoff

- Last atlas changes at `aa77e84`. Later reference notes, comparison tools and cleanup do not change the rendered atlas. Visual acceptance is still open.
- Open `.review/maps-2b/index.html` locally for 74 matched pairs at 1280 and 680 pixels. These are scripted map views. Check the actual reader separately. The ignored preview directory contains an experiment.
- Existing logs in `.review/maps-2b/` show a successful build and 343 passing unit tests. **Playwright had 99 passes and 2 failures.** Halifirien was hidden at 680 px in [overview lettering](tests/overview-lettering.spec.ts). The [shoreline check](tests/shorelines.spec.ts) found water on `godsWalk` at (714.3, 250.8). See `reader.log`. Neither failure has been resolved in this cleanup.
- The [README](README.md) covers setup. Use Node 22.18 or newer. The main commands are `npm run dev`, `npm run build`, `npm run test:unit` and `npm run test:e2e`. See the [shared engine](docs/shared-engine.md) and [map spaces](docs/map-spaces.md). Each series lives in `series/`.
