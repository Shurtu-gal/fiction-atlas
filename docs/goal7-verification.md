# Ice and Fire · partial evidence at the pause

[Goal 7](../GOAL-7.md) · [Settlement review](../series/asoiaf/FIRST-PASS.md) · [Sheet checks](../series/asoiaf/MAP-CHECKS.md) · [Sources](../series/asoiaf/SOURCES.md)

**Open.** The saved five-volume build established a technical baseline at `35f7007`. Viewpoint labels and reported control have separate checks in `6cfc1a6` and `ad3e1ac`. The five books have 344 narrative sections, including 337 viewpoint chapters, five prologues and two epilogues. Including five starts gives 349 reading positions. The initial review data has 98 place records and 18 selected observations. Those observations do not establish complete scene coverage.

## Evidence already recorded

Read the logs in the private working folder `.review/goal7/`. Keep local book images and notes outside the published build.

| Evidence | What was checked | Limit |
| --- | --- | --- |
| `first.log` | 177 checks passed | Predates the new city plan |
| `views.log` and `views/` | Four browser checks at 1,280 and 680 pixels, including opening and first-atlas paths | Existing cities still share the illustrative layout in these images |
| `rewind.log` | A delayed request test rewound control and viewpoint together | Does not cover the new plan |
| `capital.md`, `capital.json`, `town.log` | Measured controls and 182 passing checks in the later working copy | No fresh browser comparison of that plan has been established |

## Resume from this point

Preserve the in-progress town renderer, data and test changes. Recheck working-tree differences before editing. Verify plan orientation, bank, gates, access roads, joins and earlier-book fallback at both widths. Repeat with a held request and mid-descent rewind. Keep these changes separate from the documentation commits. Return results to the joint [first-pass review](../FIRST-PASS.md) alongside the other two worlds before expanding the city. Verify the other regions independently. Leave this goal open until each check has evidence.

## First joint batch · city plan

The earlier capture gap above now has a first comparison. In the local folder `.review/goal7/city1/` the narrow view showed a large blunt blue channel crossing the foot of the scene. The next pair exposed an offset between the regional pen and local bank. In `city4/` at 680 and 1,280 pixels the pen yields to the modeled water and the city sits on the dry bank. Compare `printed-capital`, `earlier-capital`, the keep, River Row and the river gate at each width. The northern transition to the broader coast and road continuation still need the wider geographic pass.

The build checked all five editions. Focused tests cover all wall controls, gate counts, road vertices, the bay, street grades, access and later-book source inheritance. Three browser cases passed including both plan descents, a held earlier-book response and the independent control and viewpoint rewind. The remaining settlements and eastern survey edge stay open. See the [source decisions](../series/asoiaf/SOURCES.md).

## Eastern limits · reopened review

Inspected the first and fifth volume views at 1280 and 680 by 850 under `.review/survey2/` and compared with the earlier views in `.review/goal7/views/`. Both five-volume browser runs passed. The artificial polygon closure at x = 1000 now lies beyond the visible shelf, relief and land fill. The camera uses the surveyed width at overview. The four [survey tests](../tests/survey.test.ts) check the two crops, all printed anchors, six named land and water controls and two unsurveyed controls. The [source review](../series/asoiaf/EASTERN-EDGE.md) lists the remaining southern crop and registration questions. The Meereen regional image still shows a blocky coast at the channel and lacks the city's characteristic form. This remains open.

## A port between river and bay

The [riverbank review](../series/asoiaf/MEEREEN-CHECK.md) corrected the town anchor from the far side of the channel to the south. The procedural approach has separate releases for the first city description and the later stepped ensemble. All 349 reading positions were checked for this progression. Actual model footprints, streets, garden instances, domes and ramparts were tested against the registered coast and river. The default village lot generator now checks for water between a lot and its center.

Viewed both widths in `.review/terraces2/`. A visible straight southern lip prompted a grading correction, checked in `.review/portgrade/` at 680. The broad approach still shows magnified shoreline pixels outside the local water. The port and streets represent relationships, with no survey of individual buildings.
