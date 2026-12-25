# How the atlas works

[Documentation](README.md) · [Engine extension guide](shared-engine.md) · [Source inventory](landmarks.md) · [Engineering review](engineering-review.md)

The reader is a local TypeScript and Three.js application. Snapshots and geography compile ahead of time. One canvas combines a physical chart, the selected reading state and the detail justified by the camera. A developer can build and review all four worlds from the committed source data.

## Directory ownership

| Change | Start here | Boundary |
| --- | --- | --- |
| Search, saved selection, cards and controls | [reader](../reader/) and [HTML shell](../index.html) | The shell selects a world and displays the released state. It owns browser storage. |
| Map interaction and rendering | [engine](../engine/) | Camera, reading contracts, terrain and rendering work across worlds. Avoid names or tests for a specific book here. |
| Reusable meshes, textures and shaders | [assets](../assets/) | Shared with the engine. Keep source and rights records beside materials. |
| Place coordinates, site plans, climate, special geology | [series](../series/) | Each series owns decisions about its world. Shared chart registration lives one level above the series directories. |
| Edition approval, registration and compilation | [importer](../importer/) | Offline only. Reviewed data is already in Git. Handbook and schema live beside these tools. |
| Build, validation, evidence and modelling | [scripts](../scripts/) | [Review](../scripts/review/) and [inventory](../scripts/inventory/) have separate entry points. Blender scripts are authoring aids. |
| Regression tests | [tests](../tests/) | Node tests use `*.test.ts`. Playwright runs `*.spec.ts` against its own dev server. |
| Static files and outputs | [public](../public/) | Track the icon and landscape manifest. Build the three subdirectories locally. Vite copies public content to `dist/`. Keep private inputs outside both. |
| Decision records and evidence | [docs](./), [references](../references/) | The application branch carries provenance and instructions. Original artwork, captures and catalogues have a [separate lifecycle](private-archive.md). |

`src/` used to mix reader code with forwarding exports. Use the owning paths above. [Boundary tests](../tests/engine-boundary.test.ts) check relative TypeScript imports, including type-only dependencies. The engine and assets are peers. Both are below the series layer. The reader can compose them all. Extending the public format starts in [ChartData](../engine/series/chart-data.ts), [SeriesPack](../engine/series/pack.ts) or [SceneProfile](../engine/series/scene.ts).

```mermaid
flowchart TD
  UI[Reader] --> S[Series recipes and packs]
  UI --> E[Engine]
  S --> E
  S --> A[Shared art assets]
  E <--> A
  B[Snapshot build] --> I[Offline importer]
  B --> S
  B --> E
  I --> E
  I --> S
  T[Browser studies] -->|observe on loopback| UI
```

## From reviewed data to a frame

```mermaid
flowchart LR
  R[Review and approval JSON] --> F[Verify and fit sheets]
  F --> W[World and landscape JSON]
  F --> C[Volume and checkpoint JSON]
  M[Malazan observations and plans] --> B[Build snapshots]
  B --> C
  P[Bundled Malazan pack] --> L[Reader library]
  W --> L
  L --> A[Mount atlas]
  C --> V[Validate selected release]
  V --> A
  A --> G[Compose geography and reading]
  G --> X[World map]
  X --> H[Chart and terrain]
  X --> N[Labels and story markers]
  G --> Q[Search and cards]
```

1. [Build snapshots](../scripts/build-snapshots.ts) uses the checked-in Malazan library, plans, physical sheets and story rows. [Checkpoint naming](../series/malazan/checkpoints.ts) belongs to that edition. [Snapshot assembly](../engine/reading/snapshots.ts) handles visibility, names, placements and links. This path also includes [mobile landmark observations](../series/malazan/scene/landmark-observations.ts).
2. For the [three other editions](../series/library.json), [published](../importer/files.ts) checks ID, title, version and SHA-256 of the parsed review against its approval. [Sheet fitting](../importer/sheet-fit.ts) applies [source-space river corrections](../series/river-controls.ts) before the transform. [Compilation](../importer/compile.ts) separates public chart and landscape data from book-specific checkpoints. Use [the review contract](../importer/review-format.md) when changing approved data. A checksum mismatch needs a reviewed change. Never rewrite approval hashes just to silence a failure.
3. [Library switching](../reader/library.ts) loads Malazan directly or fetches `worlds/<id>.json`. It cancels the previous selection, clears the old UI and validates the requested ID before saving a successful switch. [Chart recipe](../series/chart-recipe.ts) combines the chart, coast extensions, climate and one of the [Alagaësia](../series/inheritance/chart.ts), [Middle-earth](../series/middle-earth/chart.ts) or [Ice and Fire](../series/asoiaf/chart.ts) profiles. [Malazan](../series/malazan/scene/profile.ts) owns a separate scene adapter.
4. [Mount and load](../engine/renderer/atlas.ts) clears the visible snapshot, aborts the old request and increments a revision. The requested volume and section, released panels and reading references must validate. A late response cannot bring a former chapter back. Only then are location pins and approaches composed with the physical sheets. [Search](../reader/search.ts) caches normalized results by released object identity. [Preferences](../reader/preferences.ts) isolate browser persistence from these calculations.
5. [WorldMap](../engine/renderer/world-map.ts) coordinates size, pose, detail, resources and drawing. [Label placement](../engine/renderer/label-layout.ts) resolves screen-space conflicts. [Lettering](../engine/renderer/map-lettering.ts), [route ink](../engine/renderer/route-ink.ts) and [story markers](../engine/renderer/story-markers.ts) have different visibility and interaction needs.

## Worked trace · Castle Black

Run `npm run atlas:build` and `node scripts/inventory/landmarks.mjs asoiaf/castle-black`. Follow its checkpoint paths. The [North plate](../series/asoiaf/MAP-CHECKS.md) and [site notes](../series/asoiaf/SITE-PLANS.md) support distinct claims.

| Step | Check |
| --- | --- |
| Author | Find `castle-black` and the barrier trace in [review.json](../series/asoiaf/review.json). A public marker can exist before the close plan. |
| Compile | Inspect `public/worlds/asoiaf.json`, `public/landscapes/asoiaf.json` and the two *A Game of Thrones* checkpoints at Chapters 18 and 19. Follow [location releases](../importer/location-releases.ts). |
| Resolve | [The profile](../series/asoiaf/chart.ts) assigns Castle Black to `architecture`. Compare Highgarden in `standing`. The former requires a released `panel.approach.site`. The latter can illustrate public geography. |
| Build | [Chart terrain](../engine/terrain/chart.ts) grades the site, builds the patch and samples the floor and crest. [The Night’s Watch recipe](../series/asoiaf/night-watch.ts) uses [shared construction](../engine/terrain/built-site.ts) and [plate lines](../engine/terrain/plate-lines.ts). |
| Verify | Complete Chapter 19, descend, rotate, return to Chapter 18 and switch series. The physical barrier remains available. The Jon III arrangement must disappear on rewind. Check [geography tests](../tests/ice-geography.test.ts), [approach releases](../tests/approach-releases.test.ts) and [23 viewpoints](visual-review.md). |

See [Constructing Castle Black](castle-black.md) for the modelling order and comparisons. Use a similar split for new landmarks. A later collapse, rebuilding or change of control requires its own evidence and release. A static model alone cannot communicate when it changed.

## Terrain, light and navigation

- [Coordinate spaces](map-spaces.md) distinguish source sheets, the chart and inset coordinates. [Frame transforms](../engine/camera/frame.ts) convert both ways. Register a river, name path, settlement, search hit and route in the same space. Inspect the surface on both sides of an inset edge.
- [Chart terrain](../engine/terrain/chart.ts) combines [relief](../engine/terrain/chart-relief.ts), [survey edges](../engine/terrain/survey.ts), [woodland](../engine/terrain/chart-woods.ts) and [water](../engine/terrain/water.ts). An inland survey boundary must continue land. Finer normals reveal creases. Geometry controls the skyline and waterline. [Regional terrain](shared-engine.md#regional-terrain-and-zoom) explains the common sampling model and where special geology belongs.
- [Ground shading](../assets/shaders/ground.ts) and [relief lighting](../assets/shaders/relief-light.ts) preserve large shapes at distance. [Vegetation](../engine/renderer/vegetation.ts) and [woodland sites](../engine/terrain/woodland-site.ts) need consistent coverage and ground contact. [Chart water](../engine/renderer/water-ink.ts) and [near water](../engine/renderer/water-surface.ts) share channel placement. Examine the intermediate scale for abrupt detail changes, patterns and aliasing. See [landscape lighting](../engine/renderer/landscape-light.ts).
- [Pose](../engine/camera/pose.ts) and the map coordinate chart travel, terrain exploration, focused site approaches, bearing and tilt. Measure actual first entry, manual orbit and return, including a narrow viewport. A correct posed screenshot can miss a stalled transition. See [motion checks](visual-review.md#live-reader-and-motion).
- [Architecture assets](../assets/architecture/README.md), [texture credits](../assets/materials/README.md), [ground credits](../assets/materials/nature/credits.md), [vegetation credits](../assets/vegetation/credits.md) and [asset catalogue](../assets/catalog.json) document runtime inputs. Record each new source, individual licence, modifications and distribution terms before inclusion. Reference art is private study material.

## Reading and chronology

A chosen chapter is finished through its end. Browsing geography never advances the bookmark. Previous books, current section, clouds and available historical states answer different questions. Keep counts, search, paths, scene choices and mobile landmarks on the same cutoff as the map. Moon’s Spawn uses supported observations at Pale, Darujhistan and Coral. A report cannot establish an intervening flight path. [Browser tests](../tests/mobile-landmark.spec.ts) check removal and switching.

[Reading and time](reading-and-time.md) includes future design. Check actual support in [the Middle-earth tests](../tests/middle-earth-chronology.spec.ts). Constrain history to what the reader has learned. Preserve separate realms and periods. The local spoiler system controls the reader experience. Raw compiled files, development tools and evidence can expose later content.
