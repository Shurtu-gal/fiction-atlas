# Goal 9B · Final artwork and performance review

> Historical record. The [current handoff](../../HANDOFF.md) supersedes these goals, budgets and deadlines.

Require a [web and artwork review](FIRST-PASS.md#research-before-modelling-important-places) for every important place before modelling or signing it off. Verify the result against the book and the visual references.

Recheck [every place](OVERARCHING-GOAL.md#the-standard-applies-to-every-place), including places that already received detailed artwork in Goals 5–7. Start from the [approved silhouettes and terrain relationships](FIRST-PASS.md) for each world. Compare identical views with materials on and off. Preserve the forms and chapter gates while adding individual structures, detailed vegetation, materials and light. Check each series against its own reference studies and performance baseline.

Make every built atlas readable and convincing through the full descent, from a moving overview to the closest supported view. Use the measurements from Goal 9 and the city and terrain captures from [Goal 2B](../goal2b-verification.md) as baselines. Passing the earlier material checks established that surfaces could be shared. The user's later assessment leaves visual quality open.

## Match the reader’s three references

Keep the [Goal 2B view hierarchy](GOAL-2B.md#one-drawing-at-four-distances). Use **B** for distant ink, coastlines and selective lettering. Use **A** as the primary standard for regional and city scenes. Borrow **C** for close surfaces, light and shadows. Follow the book’s geography and the culture’s construction methods. The example is a style reference for a continuous map.

At the same oblique framing as A, hide all labels. A reviewer should be able to trace the approach road through an open gate into the connected street network, pick out a landmark, distinguish neighbourhoods by roof mass and building shape, and find how the settlement reaches the water where applicable. Look for small courtyards, planted streets, grouped trees with low growth, dry gaps between buildings, and shadows that make contact with the ground. Check that lanes reach their destinations and piers meet the shore. For settlements without a harbour or fortifications use the site’s own defining feature.

Then rotate to the opposite side and descend. Check for blank backs, repeating blocks, floating steps, sharp cutoffs, material scale, moiré and planting embedded in houses. Keep the same test for smaller settlements. Omit unsupported named sites. A high-resolution scan on top of an unfinished town layout still leaves the layout incomplete.

## Inspect before changing assets

- Generate a contact sheet from every released map and every settlement. Include a comparable minor town and at least one non-city environment in each series. Group defects by the renderer or local artwork responsible for them. Repeat overview, regional and local views at 1440 × 900 and 680 × 870. Inspect matched motion during zoom, orbit and return as well as stills.
- Inspect the worst cases in the running atlas. Start with flat roofs, featureless walls and ground, repeating stone, dense and sparse tree stands, distant rivers, lake contours, ports and the seam between town and region. Include at least one oblique grazing angle. Test a late and an early state of a changed place.
- Keep measurements for cold start, warm return, frame times including the 95th percentile, visible triangles, texture residency, bytes and the number of resources after repeated travel. Keep device, pixel ratio, route, checkpoint and viewport fixed. A different device needs a new baseline.

Preserve these [Goal 3 review cases](../goal3-verification.md) in the comparison set. Malaz City and Letheras have textured buildings, but roof repetition, verge transitions and the endings of narrow streets remain visible. The upper ends of rivers can look blunt at close range. Forests are denser but need less uniform crowns and a better transition to the grass. Compare the unplaced inset edges with the main world. A history change must keep the same camera on the same place, even as the objects in view change.

## Improve the material library and each world

1. Fit the size of tiles, stones, boards and ground details to the local scene. Vary large patterns without making the texture slide on motion. Keep horizon silhouettes, foundations, doorways and shadows legible with scans switched off.
2. Use colour, normal and roughness data where the result is visible. Test better licensed scans, procedural breakup, vegetation clusters, and hand-authored regional palettes. Review crops before accepting larger files. Keep source, licence and scale with each reusable asset. Compare compressed and uncompressed delivery on actual hardware.
3. Preserve the illustrated contours and lettering at distance. Refine banks, foam, ripples, reeds, shallow water, forest edges and surface texture close up. Test the simplifying transitions from both directions. Avoid small isolated dots, shimmer, moiré, sharp rectangular cutoffs and texture seams.
4. Keep one canvas. Load high detail only near visible terrain. Share materials across buildings and release inactive resources. Preserve reduced motion and readable fallbacks on slower devices. Spoiler-sensitive details load only inside their release boundaries.

## Exit evidence

- Compare the changed build with the same camera paths and original sampling conditions. Record which visible defect each change fixed. Have a fresh reviewer inspect the unlabeled matched pairs and call out unresolved regressions. Retain representative comparisons and a complete pass or issue list per map. The mere presence of image requests cannot satisfy the art review.
- On the baseline device, target a 95th-percentile frame time below 33 ms during the paired routes, with a 60 fps target where supported. Investigate regressions above 10% in paired cold-load or frame timings. Repeat noisy measurements. Count textures, geometries and retained memory before and after ten returns. Unexplained growth, context loss, missing materials and chapter leaks block sign-off.
- Run the full reading and navigation suite. Rewind during texture upload and while viewing history. Confirm the earlier state is restored with no late labels, shadows or geometry.
- After the artwork and performance pass, use the reserved **Stormlight** sample as the last transfer test. Keep its books out of development. Inspecting the public Roshar interface as inspiration is independent of using the book as test data. Record the result before making any series-specific correction. Test the same quality and performance criteria on that sample. No additional full-series import is assumed.

Use the protected 900 credits for 9B within the [current budget, reserve and stop rules](ROADMAP.md#sequential-execution-and-credit-reserve).
