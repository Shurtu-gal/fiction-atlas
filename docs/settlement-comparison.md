# Fourteen additional approaches

[Goal index](archive/GOAL.md) · [First four approaches](first-pass-comparison.md) · [Shared criteria](archive/FIRST-PASS.md)

**Internal review with spoilers.** All six focal places per series now have an illustrated close view at a supported reading position. The wider settlement, sheet and region reviews remain open. A focal view covers the described relationships. Its buildings, heights and small turns in the path are interpretive.

## Evidence by world

| Goal | Evidence in this batch | Remaining checks |
| --- | --- | --- |
| [5 · Inheritance](archive/GOAL-5.md) | [Five new studies](../series/inheritance/SITE-PLANS.md). Carvahall’s fields face a village road and falls. Teirm has stepped flat roofs inside a pale wall. Belatona rises behind dock warehouses. At Tarnag the quay and cupola frame seven climbing bands. Urû’baen has a separate occupied rock ledge above the citadel. | Check the approach from the regional coast to Teirm, the nested mountain city, Eoam’s classification, both panels and the remaining settlement forms. The local inlet and lake outline are illustrative. Tarnag combines the earlier hillside description and the later quay in one conservative release. |
| [6 · Middle-earth](archive/GOAL-6.md) | [Five new studies](../series/middle-earth/SITE-PLANS.md). Bree has an exterior junction and hedge. The narrow valley at Rivendell precedes the house and garden. Edoras has a dominant hilltop hall. Isengard reflects its condition on arrival, distinct from the earlier architectural description. Six rises above the base give Minas Tirith seven walled levels. | Reconcile the river and road transitions beyond these local views, all 17 sheet occurrences and remaining settlements. The ford downstream of Rivendell remains at its own regional location. The passages through the Minas Tirith spur are abbreviated. An independently selectable historical view is future work. |
| [7 · A Song of Ice and Fire](archive/GOAL-7.md) | [Four new studies](../series/asoiaf/SITE-PLANS.md). Winterfell gains the inner study and then the winter town. Pyke spans detached stacks. Braavos has a narrow entrance, archipelago and crossings. Volantis spans two banks beside the walled core. | Check Pyke against the landing and the Iron Islands sheet, the river delta at regional scale, remaining ports and interior towns, all 14 sheet occurrences and viewpoint-specific conditions. Maintain the distinction between named locations and surveyed sites. |

These are separate reviews. The four earlier views are Ellesméra, Hobbiton, King’s Landing and Meereen. Keep checking ordinary settlements and non-city places before proceeding to Goal 8.

## Source and spoiler review

- Local plates and passages govern placement and release. The linked registers distinguish author material, publisher samples, independent encyclopedias, fan discussion and artist studies. The Inheritance Fandom crawler was blocked. Those pages supplied no evidence.
- An independent source review caught Winterfell’s outside inn in the initial early study. The corrected version separates *Bran II* and *Bran IV*. The covered walk links the bell tower and the rookery. The Isengard arrival condition is already explicit in III.8, and Edoras spans scenes 4–5. Scene ranges are now supported on cards.
- A visit can reveal a location under optional clouds before its printed plate. Braavos tests that boundary on advance and rewind. The underlying sheet stays locked.
- The [release and geometry checks](../tests/site-plan.test.ts) compare all 696 reading positions to the authored plan, including carry-forward, and check the absence of site recipes from the neutral chart. This does not certify every location or every narrative fact.

## Visual review

The first captures failed on cropped silhouettes, foreground slopes and a lake covering buildings. The follow-up changed the automatic pitch, framing, foundations, terrain samples under roads and foreground occlusion. The last pass checked the river line behind the rock shelf and transitions at the edge of the sheet.

A separate model reviewer matched 11 numbered captures with all labels and surface scans disabled against a shuffled list of 11 descriptions. All matched. The weakest cue was the rise behind Belatona’s docks. The reviewer also flagged the size of the falls and low roof contrast at Rivendell. The later revision adds a raised court, a wider and lighter cascade and darker roofs. The three subsequent terraced settings received a direct visual check. The blind result applies only to the 11 earlier images. A timed first-reader study remains outstanding.

## Local comparisons and verification

- The [capture test](../tests/settlement-comparison.spec.ts) replays each destination against the retained build in `.review/joint-9034d70` and the new reader. The final renderer revision is `811ce65`. Its working build is saved locally under `.review/build-811ce65`. Release manifest SHA-256 `e5220d1639f278c45fd23b0698f333a0683e7ad60eb781af18d3a9ac1341eb1e`.
- The private viewer in `.review/site-pairs/index.html` compares 14 destinations × 2 widths × 3 distances. Select a place and scale after acknowledging the spoiler warning. It uses local PNGs and leaves reading progress untouched. The old reader sometimes had only a regional view on the second selection. The comparison preserves that outcome.
- To recreate the pairs with the saved baseline and a current preview, run the capture test first with `ATLAS_COMPARE=before` and then `ATLAS_COMPARE=after`. Run `node scripts/site-comparisons.mjs` and the same test with `ATLAS_COMPARE=review` to check the viewer. Keep the generated builds and images outside Git and the reader.
- The release check, production build and 214 unit tests passed. [Browser coverage](../tests/atlas-sites.spec.ts) exercises all 16 chapter releases and rewinds at widths 1280 and 680. It also holds the request during a moving descent. The earlier approaches, series switching and Malazan water regressions passed in targeted runs. The production bundle still triggers the large-chunk warning. The remaining terrain transitions, simplified architecture and unsupported exact layouts need review before final art and performance work.
