# Illustrated landscape review · 24 December 2026

Use the [local comparison](../.review/goal2b/compare.html) to scrub between matched views and play both journeys. The menu covers Darujhistan, Genabaris, Greenwater and Capustan. The first three use Chapter 5 completed in *Gardens of the Moon*. The last uses the opening plan of *Memories of Ice*. Captures, metrics and recordings stay on this Mac.

## What the reader sees

- Sea contours now follow the distance from the actual coast. They thin out where channels narrow and yield to the local water surface at high zoom. The crossing retains its position while the downstream Maiten bends more gently.
- Planting along the western approach to Darujhistan leaves the road clear. Greenwater gains clearings and broken woodland edges. The harbour has braced timber piers and moored boats. Capustan has its own gate arches, roof profiles and market streets.
- The same library of eight [material families](../assets/catalog.json) serves all four scenes. The three new scans add nine JPEGs totalling 943,968 bytes for timber, plaster and cliff faces. Geometry supplies silhouettes. Normal maps and packed occlusion, roughness and metallic channels provide close detail. See [texture measurements](texture-cost.md) for the current costs and an open compression trial.

The independent still review found legible landmarks across all six inspected views. Some riverbanks remain angular, forest stands can look too alike and vegetation around Genabaris is still sparse. The illustrations describe the relative geography. Individual roofs, trees, streets and curves between controls are artistic interpretations.

## Verification

A browser check caught an invalid shader that had left shadows without buildings. Another check found a wall texture accumulating on each return to overview. Opaque objects now draw their shadow silhouette without binding the previous colour texture. Alpha-tested objects keep their mask.

The [unit and release run](../.review/goal2b/rounded.log) passed 110 tests. A separate check reconstructed cloud inheritance from completed volumes at all 273 reading positions. The water audit found no unassigned features, duplicate owners, surface mismatches or release errors across 125 chart features, 21 local water features and 11 connections.

A strict comparison with the frozen build identified changes in guide names at all 273 positions, the opening index at 83 and prior discovery at 246. The only changed permanent sheet was the Genabaris shoreline. The [story comparison](../scripts/compare-readings.mjs) with `--story` matched all 273 story layers, scene lists, mentions, opening plate references and progress keys. The geography pass must account for the additional neutral northern guides and changes in the Maiten path separately.

## Matched measurements

Chrome 159 on the same Apple M4 Pro. Each row uses ten traversals. Bridge counts include the shadow pass. The measurements cover this computer.

| View | Ready | Cold bytes | Frame median / p95 | Bridge draws / triangles | Textures on every return |
|---|---:|---:|---:|---:|---:|
| 1440 × 900 before | 674 ms | 1,319,625 | 16.7 / 16.8 ms | 25 / 1,504,418 | 14 |
| 1440 × 900 after | 707 ms | 1,341,830 | 16.7 / 16.8 ms | 28 / 1,738,472 | 16 |
| 680 × 870 before | 640 ms | 1,319,625 | 16.7 / 16.8 ms | 24 / 1,504,274 | 14 |
| 680 × 870 after | 659 ms | 1,341,830 | 16.7 / 16.8 ms | 27 / 1,738,328 | 16 |

Cold transfer grew by 22,205 bytes and the crossing added three draws. The motion distribution stayed within the 10% review threshold. [Before metrics](../.review/goal2b/before/metrics.json) and [after metrics](../.review/goal2b/final/metrics.json) include the camera transforms and raw trip counters.

Run `node scripts/goal2-capture.mjs --art --build dist --output .review/goal2b/final --compare .review/goal2b/before/metrics.json` against the saved original. Use `node scripts/goal2-review.mjs --art` to rebuild the comparison viewer. The viewer opened 64 matched pairs across both widths, including reduced motion and material fallback, and decoded both recordings at each width.

[82 production tests](../.review/goal2b/production.log) and [7 development tests](../.review/goal2b/dev.log) passed. Run `node scripts/check-gallery.mjs --art` to verify the evidence viewer. The saved build is in `.review/goal2b/verified-build`, with production manifest digest `c9a9de5ad970f5eecb9fe33a4dcfc317d28c8f9ef966010c3368157a4b223868`.

The next pass reconciles each printed sheet with the visible geography. Treat the additional names and art as proposals until their placement is checked. The index still has 332 entries without direct map targets at this handoff. Off-sheet directions and unresolved references can stay textual.
