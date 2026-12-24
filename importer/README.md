# Import with Codex

The offline importer prepares a candidate folder for review. Source EPUBs stay in the local library. Do not place books, raw articles or source scans in public files. Extract the reading order and map controls, propose stable place and asset IDs, and retain passage references, placement confidence, first-safe checkpoints and story chronology separately. Web and fandom research supplies leads. Check each addition against the edition or plate.

Keep reviewed overrides separate from generated candidates. Reimport into staging, validate the manifest, sources, asset ownership and reveal order, then compare with the last reviewed pack before promotion. Only reviewed packs belong in the browser registry. Follow the [map-space rules](../docs/map-spaces.md) for maps in different realms, uncertain placements and repeated places across eras. Capture [historical intervals and calendars](../docs/reading-and-time.md) separately from the evidence release. Reserve Stormlight as the last validation sample in Goal 9B.

## Add or refresh a series

1. Choose a permanent lowercase series ID. With Node 22.18 or newer and Python 3, run the inspection below from the project root. Set BOOK to the full path of the owned EPUB. Repeat for each edition. Keep the inventory in the ignored review directory.
2. In Codex, inspect the actual plates and chapter boundaries. Reconcile names with the local text and published geography. Use publisher and fan references for cross-checks. Write the editorial choices into `series/<id>/review.json` following [the review format](review-format.md). Record leads, decisions, uncertainties and coverage in the series SOURCES.md. The scan suggests names and finds archive members. Codex and the reviewer decide what each citation establishes.
3. Use the second block to make a private candidate. Substitute the ID. Check the edition digests, candidate JSON, prose paragraph numbers, at least one route, an early checkpoint and a rewind. Compare the new version against the previous review. Staging never rewrites editorial choices.
4. Only after the review, promote the candidate and run the checks in the last block. Promotion rejects changed inputs and changed generated files. The deployed app serves the approved pack and the selected checkpoint. A reimport uses the same stable book and checkpoint IDs so readers keep their progress.

```sh
mkdir -p .review/import
python3 importer/scan.py "$BOOK" --inspect > .review/import/inspection.json
```

```sh
id=inheritance
node importer/stage.ts "$id"
```

```sh
node importer/stage.ts "$id" --promote
node importer/stage.ts "$id" --check
npm run build
node scripts/check-release.mjs
node --test tests/importer.test.ts
```

The library root defaults to ~/Books. Set ATLAS_BOOKS to override it. The check command reads the actual editions again. A regular build can use the approved editorial files without access to the books. Keep unreleased content out of the permanent geographic layer. See [the opening trials](../docs/goal4-verification.md).
