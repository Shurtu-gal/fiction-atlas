# Goal 2 · One engine, readable water and detailed landscapes

> Historical record. The [current handoff](../../HANDOFF.md) supersedes these goals, budgets and deadlines.

[Roadmap](ROADMAP.md) · [Implementation plan](../superpowers/plans/2026-12-24-shared-engine.md) · [Current build](http://127.0.0.1:4173/)

**Reader test.** At full-world scale I can identify Lake Azur and the shape of the coast. I can follow a river inland, zoom toward Darujhistan, see the water pass under a bridge, turn the camera and return to the same overview. At every point the map includes only the geography and story layers allowed by my reading position.

## A. Extract the shared engine while the current atlas keeps working

Use TypeScript, Vite and Three.js. Start with the reader and the map data contract. Move Malazan into the same structure future series will use. Keep existing public checkpoint URLs and bookmarks working throughout. The following tree is the intended end state. The importer and the three additional fictional worlds have later delivery goals.

```text
fiction-atlas/
├── src/                      browser shell and series selection
├── engine/
│   ├── series/               manifests, transforms and validation
│   ├── reading/              checkpoints, discovery, bookmarks, search and sources
│   ├── camera/               navigation, focus and transitions
│   ├── terrain/              relief, water, roads and visibility rules
│   ├── renderer/             scenes, labels, light and reusable builders
│   └── materials/            texture loader, shader bindings and resource lifetime
├── assets/
│   ├── materials/            stone, wood, roofs, water, ground and grass textures
│   ├── shaders/              shared water, slope, lighting and foliage programs
│   ├── vegetation/           reusable tree, shrub and grass models
│   └── architecture/         building parts, towers, gates, bridges, docks
├── importer/                 local extraction, evidence review and pack generation
├── series/
│   ├── malazan/
│   ├── inheritance/
│   ├── middle-earth/
│   └── asoiaf/
├── tests/fixtures/           invented world for isolation checks
└── scripts/                  build, audit and capture tools
```

### How a series uses the engine and library

A series provides evidence, coordinates and design choices. The engine supplies the behavior. For example, a city plan can identify a river crossing and the street that reaches it. The engine spans the banks, aligns the deck to the road and keeps the channel open. Its style profile selects a shared arch, local stone colour, parapet and roof pitch. The renderer can reuse the exact same stone texture on a different bridge with another silhouette.

| Owner | Responsibility | Example |
| --- | --- | --- |
| `engine/` | How to draw and load a feature, choose its detail, enforce the reading cutoff and release unused resources | Fit an arch to the banks and choose when to show the masonry |
| `assets/` | Reusable, licensed parts with stable IDs, physical dimensions, level of detail, source and licence | One limestone texture set and one arch module |
| `series/<id>/` | Book order, maps, evidence, released story facts, regional palettes, construction choices and exceptional landmarks | The crossing position, supported bridge type and approved illustrative details |
| `importer/` | Turn local editions and reviewed map controls into a candidate series folder | Suggest the crossing, its passage and an existing bridge recipe for review |

Each series gets a versioned manifest, geography, book and checkpoint data, source notes and a style profile. Region and city overrides refine defaults. An original, unique landmark may add a series-local model. Compiled code for the engine stays independent of world names. A future importer can write data without editing TypeScript.

Example recipe for a fictional waterfront. The IDs illustrate the proposed contract.

```json
{
  "schemaVersion": 1,
  "extends": "shared:temperate",
  "roles": {
    "water.surface": "shared:shader/water",
    "wall.stone": "shared:material/limestone",
    "tree.riverbank": "shared:vegetation/willow",
    "bridge.span": "shared:architecture/stone-arch"
  },
  "variants": {
    "waterfront": { "roofPitchDegrees": 35, "stoneTint": "#cbb48b" }
  }
}
```

Resolve shared defaults first, followed by series, region, city and explicit landmark choices. Validate types, licences, dependencies and references before publication. Resolve story-specific variants **after** checking the selected chapter. Never ship spoilers in a neutral catalogue, asset URL or preload. The cache shares immutable mesh and texture data by content and quality tier. Each instance keeps its own transform, style and visibility.

**Proof of reuse.** Two packs build different-looking crossings from the same shared material and arch module. Load the second world without editing the engine. Record the shared resource identities, demonstrate distinct silhouettes with textures disabled, then rewind a story change. Only the appropriate world and checkpoint may supply names, details or extra assets.

**Finish when** a synthetic second world with different bounds, a lake, a crossing and a delayed story fact runs through the same reader and renderer with no Malazan-specific imports, private assets or saves. Existing Malazan bookmarks, first-book checkpoint URLs, clouds, map controls and 273 generated reading positions still work. The fixture stays out of the production app.

## B. Apply one water system across the entire existing atlas

Inventory every water source, including coastlines, ocean masks, lakes, channels, rivers, canals, local city sheets and released terrain changes. Record the feature ID, source, local transform, precision, importance, connections and release rule. Keep a shared physical shape for terrain, close water, line work, hit tests and labels. Treat narrow water as a line at small scale and an open channel at close range. Keep mouths, forks, islands, bridges and gate crossings fixed during simplification.

Use **display size in CSS pixels**. Project local widths and visible lengths at the actual tilt. Use pixel error to choose geometry detail separately from the decision to draw a feature. A high-DPI device should sharpen edges without adding more features to an equally sized window.

| What the reader sees | Initial rule for tuning |
| --- | --- |
| World | Quiet coastlines, a single fill for major inland water and fine main rivers. No interior rings, shore foam, animated ripples or tiny tributaries. |
| Lake Azur and other designated landmarks | Retain the silhouette when visible and permitted. Below 4 px use a restrained 4 px lake symbol at the true anchor. Keep the footprint available for measurements. Do not force the name into crowded space. |
| Ordinary lakes and ponds | Start showing the fill above 6 px apparent diameter and hide below 4 px. Use projected area for irregular shapes. Preserve elongated qualifying channels as strokes. |
| Major rivers | Use a roughly 1–1.5 px antialiased line while too narrow for banks. Preserve the connected main stem and endpoints. |
| Smaller tributaries | Introduce a connected segment above 24 px projected length and hide below 18 px, subject to importance. Avoid isolated fragments. |
| Close water | Blend into separate banks above 4 px local channel width and back below 3 px. Allow a shallow-water band when the water is wide enough to leave a clear centre. Add detail only where the final view can resolve it. |
| Lettering and selection | Test text fit and collisions separately. Keep selected, permitted features easy to find. If too small, navigate to a readable scale. Never override cloud or story eligibility. |

Those values are **starting hypotheses**. Tune with actual captures at 1440×900 and 680×870, at device pixel ratios 1 and 2. Target at most 0.75 CSS px deviation from the projected reference shore at normal zoom, excluding deliberate landmark symbols and documented schematic placement. Use separate entry and exit thresholds so a resting or slowly reversing camera cannot flicker between styles. With reduced motion, change styles immediately and retain the stable thresholds.

**Finish when** every known water geometry uses the shared policy, including outside Genabackis. Compare Lake Azur, Lead Sea, Greenwater Lake, the Maiten and Foss crossings, the Catlin, the Letheras canals, Seven Cities inland water, a Quon Tali coast and a dry control. Sample all registered connections and both sides of city seams. Check that a missing or hidden water feature leaves no old blue pixels, place name, hit target or future asset request.

## C. Bring the visual work forward

Use Darujhistan and its waterfront for buildings and hard surfaces. Use Greenwater Lake, the Moranth Forest and nearby hills for a contrasting natural landscape. Share the result through the same terrain and material system.

- Ground should show slopes, worn road shoulders, grass, exposed stone, wet shore and changes of soil. Combine broad colour variation, tiled base colour and normals, and local slope, height and moisture masks. Use mipmaps, measured anisotropy and restrained detail shaders. Avoid obvious repetition, grain shimmer and expensive per-pixel terrain generation.
- Forests should read as masses from above, then varied crowns, then rooted trees with trunks, branching silhouettes and contact shadows. Use stable seeded placement, instancing and local grass clusters. Exclude water, open roads, gates, bridges and building footprints.
- Water should feel distinct from ground. Reuse shore distance and depth for colour, shallow edges and modest close-range ripples. Keep idle rendering quiet and offer a static reduced-motion path. Avoid an expensive full-screen procedural shader.
- Keep the city legible without textures. Model gate openings, bridge arches, piers, rooflines and quays at useful scales. Use Blender for original reusable models, baked normals and occlusion where they improve silhouettes or cost. Test the actual exported assets in the browser.
- Retain the existing material provenance when moving the six images and their credits from `malazan/art/materials/` into `assets/materials/`. Update the licence and build checks in the same change. Add licensed local assets as needed with source URL, author, licence, scale, colour space and processing history. Load fine materials only at useful zoom. Test compressed textures against the existing images before adopting them.

**Finish when** matched browser captures show readable ground, bank transitions and distinct vegetation at both sites. Inspect the same camera move with textures disabled, with reduced motion and at split width. Record visual defects and repeat until these checks pass. Keep the remaining cities and the complete 20-sheet reconciliation in Goal 3.

## Evidence required at the end

1. Build, verify every exported position, run unit and browser tests, and exercise delayed responses, rewind during descent, retries and crossing between series. Compare facts, names, search, cards, cloud discovery and allowed asset requests. Preserve the lake and city when only story state changes.
2. Record matched before and after views and a continuous overview-to-crossing-and-back traversal at desktop and split widths. Include a slow threshold reversal, an oblique pan and an off-centre selection. Use short browser captures and numeric comparisons instead of hundreds of screenshots.
3. On the same machine and browser, report cold load, transferred bytes, median and p95 moving frame time, draw calls, triangles and live textures. Flag a p95 regression over 10% for investigation. Aim for 60 fps during ordinary navigation, with a lower-cost detail tier before sustained motion falls below 30 fps. Repeat the journey ten times and check that resources stabilize. Document hardware and actual results.
4. Publish a local verification note with source limitations, unresolved defects, the chosen thresholds, asset credits and links to evidence. No new story coverage or fully surveyed world geometry is implied by passing these checks.

## Rendering references

- [Spatial Data Generalisation, figure 9](https://gdmc.nl/publications/2009/Spatial_Data_Generalisation.pdf#page=7) illustrates reducing a wide river to a line as scale changes.
- [Cesium’s screen-space error](https://cesium.com/learn/cesiumjs/ref-doc/Cesium3DTileset.html#maximumScreenSpaceError) informs geometric refinement. [Mapbox style expressions](https://docs.mapbox.com/style-spec/reference/expressions/) illustrate interpolated map styling. The thresholds above are proposals for this atlas.
- [Three.js LOD](https://threejs.org/docs/pages/LOD.html) describes hysteresis. [Textures](https://threejs.org/docs/pages/Texture.html), [instancing](https://threejs.org/docs/pages/InstancedMesh.html) and [KTX2](https://threejs.org/docs/pages/KTX2Loader.html) inform the detail and memory plan. Verify API support against the installed version at implementation time.
- [Reader-supplied Shadertoy reference](https://www.shadertoy.com/view/ldScDh) is a visual direction only. The page was unavailable to the research browser during planning. No shader code or performance numbers were taken from it.
