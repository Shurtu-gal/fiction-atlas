# What a first atlas must show

[Latest settlement survey](docs/settlement-survey.md) · [Goal index](GOAL.md) · [Roadmap](ROADMAP.md) · [Fourteen additional approaches](docs/settlement-comparison.md) · [Source and time rules](docs/reading-and-time.md)

A reader should be able to recognize the place by its setting, tell where the approach goes and understand what is still uncertain. Passing an import test establishes a technical baseline. Goals 5, 6 and 7 each require a separate visual and source review before Goal 8.

**Internal planning. The linked research includes material from later books.** Keep all planning records, raw illustrations, local source excerpts and comparisons out of the reader build.

| Series | Volumes | Sheet occurrences | City records | Other place records | Water / ridges / cover | Evidence and review queue |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| [Inheritance](GOAL-5.md) | 4 | 7 | 38 | 31 | 27 / 16 / 10 | [Settlements](series/inheritance/FIRST-PASS.md) · [Each sheet](series/inheritance/MAP-CHECKS.md) |
| [Middle-earth](GOAL-6.md) | 3 | 17 | 12 | 71 | 25 / 17 / 11 | [Settlements](series/middle-earth/FIRST-PASS.md) · [Each sheet](series/middle-earth/MAP-CHECKS.md) |
| [Ice and Fire](GOAL-7.md) | 5 | 14 | 45 | 53 | 61 / 15 / 12 | [Settlements](series/asoiaf/FIRST-PASS.md) · [Each sheet](series/asoiaf/MAP-CHECKS.md) |

These counts describe the working review data. They include repeated plates, alternate releases and castles classified as cities. They exclude the separate town plan and six standing roads. [The first matched comparison](docs/first-pass-comparison.md) records four approaches, the review with labels hidden and the remaining problems. The **95 settlement records are a floor**. The Eoam mark remains uncertain. Inspect other classifications for settlements, crossings, gates, ruins and landmarks. Begin with the printed sheets to find omissions that a database comparison cannot catch.

## Work across all three before polishing one

1. In parallel, assign one source reviewer per world. Each checks a complete region at a time against the user's edition, its plates, relevant author material and saved views. Rotate reviewers for the independent comparison. Use economical medium models for bounded assignments and scripts for counts. Escalate only a specific unresolved discrepancy. No Ultra delegation.
2. Give each world one complete route from overview to approach in the first batch. Work across woodland or valley, coastal or river, and fortified or mountain settings in the next batches. Make a second circuit for outlying regions and small settlements. Save the remaining gaps per sheet after each circuit. Finish and sign off in goal order. The original budget remains in force.
3. Record a source decision for **every** settlement and defining non-city feature. Give each supported place an immediately legible form. For a mapped location with little description, fit a restrained symbol to its shore, slope or road. Use an area or a local inset for an uncertain site. Explain every omission. Avoid inventing roads, cliffs, relative bearings or urban plans to fill a blank.
4. Keep a working table for the next reviewer. Assign each finding to one place or feature ID and record it alongside that series’ checklist. Reconcile the list against new imports and remove stale approvals when geometry changes.

| Feature ID and sheet | Book, scene or plate control | First safe position and confidence | What the reader can recognize | Capture, width and revision | Decision and remaining work |
| --- | --- | --- | --- | --- | --- |
| One row per finding | Include the source location and any disagreement | Separate name, form and later changes | Include one spatial relationship | Store images privately | Verified, corrected and retested, evidence limited, or open |

An evidence limit needs a source and a visible treatment at the supported precision. Missing implementation or a failed check stays open.

## Share the tools and preserve each world's character

The [common chart](engine/terrain/chart.ts) can combine a settlement with its woodland, a river crossing or a printed plan. Keep extending these shared tools. Clear only supported roads and footprints. A woodland town should retain its forest, a gate should interrupt its wall and a bridge should join two usable banks.

| Distance | Shared engine and assets | Series decisions |
| --- | --- | --- |
| Overview | Scale-aware coast and water lines, legible symbols, relief and label priority | Chart extent, landmark hierarchy, printed symbols and which edges are unknown |
| Region | Continuous rivers, ridge and valley shapes, forest bands, passes, roads and crossings | Evidence for land cover and connections, stand density, known road segments and possible routes |
| Approach | Small reusable shapes for terraces, gates, spans, towers, roofs, trunks, crowns, quays and paths | Shape, orientation, count, spacing, palette, height relationships and safe detail per place |

Keep geometry recipes and evidence inside the series. Use common builders, stable seeds and the [shared asset catalogue](GOAL-2.md#how-a-series-uses-the-engine-and-library). Selecting a feature should leave it in the same landscape through zoom, tilt, rotation and return. At the earliest scale where it can be read, a supported structure or landform must be visible on the map. A tooltip cannot carry the entire description.

Use the local edition to determine release. Printed geography and illustrated details can have different checkpoints. Keep ordinary terrain open, honor the optional cloud setting and carry prior books forward. A report can support a name without revealing a precise site or silhouette. Track historical conditions and changes separately. Fan artwork may inform composition. Never derive coordinates, dates or new canon from it. Store the link, design observation and any conflict with the book.

## Evidence required from each world

- Compare each sheet to the running map in both directions. Account for missing labels, invented coast, misplaced features and unsupported detail. Include crossing continuity, shore placement, relief, forest extent and joined sheets. Verify a control excluded from each fit. Keep uncertain fits in [their own space](docs/map-spaces.md).
- Check all records cheaply for safe release, search destination, usable framing, water and ground contact. Inspect every settlement in a compact contact sheet. Include the regions and non-city destinations in the checklists. A list of IDs or a passing build cannot close the review.
- At **1,280 and 680 CSS pixels**, compare matched before and after views for each goal’s six focal approaches, every distinct treatment and any failure. Capture overview, region and approach. Disable names and surface textures for the silhouette check. Hand the reviewer a shuffled selection and ask which setting and approach each shows. Record misses and retest. Restore labels and check search and card placement. Use existing captures when framing matches. Avoid generating concept images for routine checks.
- Test immediately before, after and back across each new reveal. Rewind during a delayed load and a moving descent. Check geometry, naming, aliases, search, cards, history, requests and saved progress. Verify stable bookmarks and no world crossover. Record performance at both widths.
- Record a separate verdict per series, including the revision, limitations and next action. A sampler cannot excuse missing supported forms elsewhere. Close the group only when each sheet has a disposition, every supported first-pass form has passed and no spoiler defect remains. Keep full narrative extraction in [8](GOAL-8.md), exhaustive geographic reconciliation in [8B](GOAL-8B.md) and richly textured models, lighting and fine vegetation in [9B](GOAL-9B.md).
