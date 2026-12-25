# Adding a world to Fiction Atlas

The reader handles one series at a time. [The roadmap](archive/ROADMAP.md) lists the publication order. Use the [Estuary test world](../tests/fixtures/estuary/) as a small example and [the Malazan pack](../series/malazan/) as the worked example.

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
