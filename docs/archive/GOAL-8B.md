# Goal 8B · Geographic completeness across every atlas

> Historical record. The [current handoff](../../HANDOFF.md) supersedes these goals, budgets and deadlines.

Require a [web and artwork review](FIRST-PASS.md#research-before-modelling-important-places) for every important place before modelling or signing it off. Verify the result against the book and the visual references.

Carry the [first-pass findings](FIRST-PASS.md) forward by feature and sheet. Compare against the source afresh to find missing marks and misclassified features. Keep the earlier evidence for comparison. All four atlases need their [first visual review](../four-world-review.md) before Goal 8. Repeat the geographic comparison independently here.

After the story pass and before performance and final artwork, make every supported region usable for orientation. Start with Seven Cities. Repeat the same test for every sheet, including Genabackis, the other Malazan continents, cities and local insets, and the other three series. Keep Stormlight unseen until the final transfer exercise. [Goal 3](../goal3-verification.md) is the first inventory. A registered name, a whole-region destination or a review of a few screenshots cannot establish that a map is complete.

[The starting audit](../../series/malazan/research/plate-geometry-baseline.md) records all 20 opening checkpoints. Three plates have an initial direct comparison. Seven Cities has 31 settlement marks with no individual map target, the Karas detail has four such watercourses, and Western Lether has ten such coastal or water features. Run `node scripts/audit-plate-geometry.ts` against a fresh build and compare the results with this baseline. A zero in the flag column does not certify the terrain.

## Check related works across the map

Repeat the [related works review](FIRST-PASS.md#related-works-and-visual-references) in every region, including remote stretches of coast and places that have no bespoke city plan. In Malazan compare relevant Esslemont works, the Kharkanas books and their maps with the main series. Keep uncertain realms separate. Track how an adaptation differs from the local edition and check whether a proposed correction would reveal a later name or changed terrain. Compare all safely supported places to the [same visual standard](OVERARCHING-GOAL.md#the-standard-applies-to-every-place).

## First comparison · Seven Cities

Use the reader's annotated comparison as a regression case. Match the geography of the first [Seven Cities sheet](https://www.malazanmaps.com/map/seven-cities-deadhouse-gates/) to the local printing, the Karas and Clatar detail sheets and the later printing. The edition controls the safe date. Keep the printed date distinct from when the reader learns about an event.

- Compare the outline and channel widths from the Sepik islands through the northern peninsulas to the Otataral coast. Check the number, size, direction and relative positions of islands and bays. Resolve settlements against their own symbol, including the northern and eastern coasts.
- Check which arms of the Clatar and Karas waters connect to the ocean. Verify the shore relationships around Geleen and Aren and the rivers, branches and crossings against the detailed sheets. Inspect dry land, channels, estuaries and inland basins in the actual terrain. An illustrated contour around an isolated polygon can hide a missing connection.
- Trace the ranges, passes, deserts, forests, plains, roads and settlements as connected geography. Check where valleys open and where coast roads cross water. A dot on a peak does not establish a range. Verify the outlines with labels temporarily hidden, then restore labels and test search at each scale.
- Use only supported features for orientation. A compass, cartouche or arrow to another sheet does not imply a local pin. Separate repeat names, spelling variants and uncertain locations. Verify each source against the local plates and record external leads, disagreements, confidence, scope and release.

## Repeatable review

1. Re-read each full plate visually, including margins and keys, independently of the existing index. Match [20 Malazan plates](../../series/malazan/research/plate-register.md) against the [31 catalogue entries](../../series/malazan/research/map-catalogue.md). Track additional plates in the other series by volume and map space. Deduplicate shared features while retaining each printing. Record omitted features even when the register never indexed a name.
2. Establish shared control points around the edges and interior. Check a separate set of landmarks after alignment. Record scale, residuals and uncertain stretches. Treat stylised maps as relative evidence. Preserve local sheets where global registration fails. Use the [space and era rules](../map-spaces.md).
3. Classify each feature by what the running map actually provides. Record a distinct point, extent, line, connected area, local inset, host-only result, missing feature or justified exclusion. Track terrain and water independently of text. Separate a hidden label at low zoom from absent geometry. Report both per-sheet counts and distinct features. Preserve the original counts for comparison.
4. Fix the source data and shared renderer where necessary. Make search bring the feature into view. Keep narrow rivers continuous, simplify minor features at distance and reveal smaller places on approach. Test successive zoom levels, rotation, tilt and return. Keep changes of terrain, routes, affiliations, insets and source cards behind the correct checkpoint.
5. Rebuild and inspect matched desktop and split-width captures for each sheet. Review a regional overview and at least one difficult local relationship per sheet. Use automated checks for island separation, river continuity, lake outlets, dry settlement centres, feature bounds and road crossings where supported. Repeat before and after a reveal and on rewind. Keep the comparison files outside the public build.

## Acceptance

- Every included plate has a source ledger, a reviewed comparison and a representative orientation question answerable from the live map. A second review checks the difficult relationships against the original. Record failures by sheet so a detailed continent cannot mask another's gaps.
- Every legible and safely locatable feature has matching geometry or an appropriate local view at a useful scale. Check the result with search and direct navigation. Keep genuine ambiguities and deliberate exclusions explicit, with a reason and source. Unfinished drawing, missing coverage and a generic region fallback remain open work.
- Publish before and after counts, corrected connections, remaining uncertainties and test results. Keep the atlas running and save progress by region. If the budget ends with actionable gaps, leave 8B open. [Goal 9B](GOAL-9B.md) measures the final materials and lighting separately.
