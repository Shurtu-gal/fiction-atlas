# Adding a world to Fiction Atlas

The reader handles one series at a time. [The roadmap](archive/ROADMAP.md) lists the publication order. Use the [Estuary test world](../tests/fixtures/estuary/) as a small example and [the Malazan pack](../series/malazan/) as the worked example.

## How a world reaches the renderer

The engine receives a [series pack](../engine/series/pack.ts) and a [scene profile](../engine/series/scene.ts). The pack identifies the edition, its coordinate system, public places, books, reading positions and assets. The profile tells the engine how to draw that geography.

| Input | Owner | What happens |
| --- | --- | --- |
| Reviewed geography | [Published editions](../importer/files.ts) | For Alagaësia, Middle-earth and Ice & Fire, the build applies [river corrections](../series/river-controls.ts) before fitting the source sheet. It writes public geography, ridges, water, cover and the palette to `public/worlds/<id>.json`. Original traces stay in each series’ review data. |
| Local terrain | [Chart recipe](../series/chart-recipe.ts) | The recipe adds the series’ outer shores, forest climate, regional colours and optional relief and rock. The [chart adapter](../engine/terrain/chart.ts) uses these inputs to build a scene profile. Malazan supplies its [own profile](../series/malazan/scene/profile.ts) directly. |
| Reading progress | [Mounted atlas](../engine/renderer/atlas.ts) | The atlas validates the profile against the pack. It combines permanent sheets with the selected book and chapter snapshot, clears the previous snapshot on a change and rejects stale responses. Locations learned through reading live in that snapshot. |

For example, [Orodruin](../series/middle-earth/mordor.ts) uses the summit point from the public map after registration. The ash boundary and the shapes of the crater, gullies and old flows are artistic interpretations. Both the illustrated map and close terrain sample elevation, rock coverage and colour in the same coordinates. The shared renderer has no place-specific branch. If the public summit is absent, the original ridges remain. An eruption or another story event would belong in the chapter snapshot.

Most terrain only needs ridges, water, cover and palette data. Reserve procedural code in the owning series for shapes or materials those inputs cannot describe. Keep new reusable rendering techniques in the shared engine and shaders.

### Regional terrain and zoom

The chart recipe looks up a geology function by series ID. It receives the edition’s fitted ridges and public geography. It returns elevation and can also supply exposed rock colour and a measure of how tightly steep banks enclose a channel. This last value narrows the shelf beside the water. The existing water geometry still defines the bed.

- [Middle-earth](../series/middle-earth/highlands.ts) combines the Mordor profile with Erebor and the Misty Mountains. [Alagaësia](../series/inheritance/highlands.ts) ties the isolated peaks, basin and dunes to public place coordinates.
- [Ice & Fire](../series/asoiaf/highlands.ts) uses the fitted physical sheet for the Bones, Red Waste, Frostfangs and Valyrian remnants. The renderer needs no later chapter names to show these landforms.
- [Malazan](../series/malazan/highlands.ts) works in the same units on its own map. Its adapter samples the coarse grid and finer painted grid separately, then the local mesh samples that finer elevation. The mineral mask also feeds the ground material.

[Shared landforms](../engine/terrain/landforms.ts) join uneven ridge stations and shape asymmetric dunes. At runtime, [relief light](../assets/shaders/relief-light.ts) follows the elevation gradient and fades in progressively smaller ridges as they become resolvable. A single height texture belongs to the chart and is shared with its terrain patches. The [near material](../assets/shaders/ground.ts) uses three projections and height-dependent fractures on cliff faces. These marks affect light and texture. Only the elevation profile changes the silhouette, and only a released snapshot can change the story.

## What belongs in a pack

1. Define the versioned manifest, coordinate limits, approved assets, book order, chapter IDs and a public gazetteer. Use stable IDs for the lifetime of a bookmark. Coordinates run east and south. A book-specific physical plate or a confirmed scene can clear a cloud. A mention alone does not establish a visit.
2. Put enduring features in the physical sheet. Keep later terrain, identities, routes, affiliations and political changes in the relevant reading snapshots. The reader checks the cutoff on every request and clears the preceding scene immediately on a change.
3. Choose the shared style roles and override the features that make the city distinctive. For example, the Estuary ford and the Maiten crossing share one arch and limestone scan pair. Their position, span, height, bearing and pigment are independent. A landmark override requires a released ID. The [asset register](../assets/catalog.json) lists provenance and dependencies. The build checks the files against their digests.
4. Select a scene profile. The [data-based adapter](../engine/terrain/chart.ts) converts source coordinates into a common 1000 by 600 illustration. A channel width is measured in illustration units. A local inset has its own frame. Specialised scenes can supply original terrain and buildings through the same [scene interface](../engine/series/scene.ts). Do not add a world-specific import or place name to the engine.
5. Compile a candidate in staging, compare the released data with the last approved version and test switches, late responses and rewinds. Only register a reviewed pack. Empty series folders and the fictional test data stay outside the production build.

## Running checks

Use Node 22.18 or newer. During development the shoreline and cross-series tests import modules directly. The production suite checks actual file requests, camera moves, and the rendered pixels. It uses a local preview on port 4173. Run only one browser suite at a time.

```sh
npm run test:unit
npm run build
node scripts/check-release.mjs
node scripts/audit-water.ts
FICTION_ATLAS_BROWSER_CHANNEL=chrome npm run test:e2e -- shorelines.spec.ts series-switch.spec.ts
FICTION_ATLAS_BROWSER_CHANNEL=chrome npx playwright test -c tests/goal2-preview.config.ts
```

For a matched comparison, keep a private baseline with its own distribution and camera records. The capture script uses a dedicated browser profile and a loopback server. The review script reads the original and corrected measurements and generates a local comparison page. The evidence folder is excluded from Git.

```sh
node scripts/compare-readings.mjs .review/goal2/baseline/checkpoints dist/checkpoints
node scripts/goal2-capture.mjs --build dist --output .review/goal2/final --compare .review/goal2/before/metrics.json
node scripts/goal2-review.mjs
```
