# Independent atlas source audit

**Scope of this review.** This audit records the first release, when the same checkpoint governed terrain and story data. The current atlas opens permanent geography and city buildings from the start. Statements below about release timing now describe the story layer only. The [geography review](research/world-geography.md) covers the expanded base map. The follow-up reviewer checked the two corrected placements against the published plates, including Capustan’s north-bank buildings and the southeast opening of the Bay of Nap beyond Cawn.

This review covers events through the end of Chapter 5. I used the local *Gardens of the Moon* EPUB, its three printed plates and the seven generated checkpoint files. I extracted the XHTML paragraphs directly, recalculated the scene breaks from blank separators, and checked all explicit fact, panel, terrain, relief and sightline references against those boundaries. Every listed source locator landed in the stated scene. I also inspected the desktop and split-window development captures. [Edition and plate references](/Users/aspadhy/personal/fiction-atlas/series/malazan/SOURCES.md)

| Checkpoint | Independent checks |
| --- | --- |
| Before the Prologue | The story snapshot has no entries, story terrain or labels. The overhead world art is a neutral schematic. |
| Before Chapter 1 | The Hold crowns the cliff, the Pinnacle is higher, and the river crosses the inland Mouse Quarter toward the harbour. Prologue scene 1 ¶7 supports the relationships and the stair. The scene identifies a commander and a second soldier with a fiddle, while keeping them unnamed. The Claw and Dujek claims are correctly described as identification and orders. Seven Cities and Y’Ghatan are text entries from ¶16–17. |
| Before Chapter 2 | Itko Kan, Unta and the coast relief release here. The road passes trees and heather with the sea to the riders’ left, crests, dips and rises to the promontory. The descent runs above rock, reef, beach and a grassy shelf with huts. The six samples along the approximate rendered path show the expected down-and-up shape. The Hounds are seen at the roadside but their formal House name is still gated. The scene after Gerrom gives a paddy road and parallel ridge without a bearing or distance from the town. Chapter 1 scenes 1–2 ¶46–51, ¶86, ¶102, ¶110, ¶167–170 and scenes 5–6 ¶236, ¶251, ¶262. |
| Before Chapter 3 | Pale’s three hills, plain, West Gate and camp relations are supported. The chapter recalls a prior position of the Fifth at Blackdog Forest. It shows Moon’s Spawn moving south and names Darujhistan as a destination. The latter can use the campaign plate’s broad anchor, with no detail yet at its shore. Chapter 2 scenes 2–6 ¶91, ¶190–193, ¶236, ¶248, ¶291, ¶303–305. |
| Before Chapter 4 | The Genabaris piers and later plateau west of Pale are supported. The air transfer directions and Lake Azur story are reports. The Sixth and Fifth are seen on the approach in Chapter 3, so the Fifth’s last sighting advances beyond the older Blackdog Forest recollection. Paran is a captain by the plateau scene. Chapter 3 scenes 2, 4–6, 8 ¶39–57, ¶96, ¶130, ¶171–176, ¶194–207, ¶250–257. |
| Before Chapter 5 | The late briefing and rooftop meet are visible. The squad’s observed location is still the turret, with destination an assignment rather than an arrival. The Hounds acquire their formal name and House affiliation at this checkpoint. The cavalry attribution is a stated guess. Gear has an individual sighting at the quarters, a distinct event from the pack’s earlier roadside sighting. Chapter 4 scenes 1, 8, 11 ¶45–46, ¶299–326, ¶375–379. |
| Before Chapter 6 | The lakefront wharf is below the tiers of both districts and the summit of Majesty Hill. The heightfield samples rise from the wharf to the hill without an intervening drop. The printed compass and city plates corroborate K’rul’s Hill southeast of Majesty Hill, the inn to the south and the bridge northwest of Two Ox Gate. The wharf’s exact point and the heights remain illustrative. The opening dream supplies no waking position for Kruppe. Talo’s encounter next reaches the belfry, after the rooftop in ¶63. Chapter 5 scenes 1–3, 5, 7–8, 10–11 ¶5–8, ¶41–45, ¶61–65, ¶84, ¶90–92, ¶104, ¶120–125. |

## Placement checks

- The campaign plate supports the order of the harbour, Pale and the city at the lake. The road in Itko Kan has no fixed location on any of the three plates. Its world position is approximate. Within the local drawing, the crest, dip, promontory and hut shelf share a described relationship. The first roadside scene has no surveyed position relative to the crest. The paddy encounter belongs in the index unless placed in its own illustrative inset.
- The paired city plates corroborate local orientation. They support a lakeshore viewpoint and the hill relationship without establishing a specific wharf. The camera descent illustrates a sightline described by the narrator. The evidence gives no route travelled from the wharf to the Council.
- The same released snapshot supplies entries, map positions and source cards. I inspected the seven payloads for chapter boundaries, the late city geometry and the full Hounds name. I passed the follow-up checks for reference precision, the roadside and paddy markers, Paran’s rank and Talo’s last position to the implementer. The final browser run covers the chapter switches and interrupted loads.

## Findings applied to the build

The paddy road remains searchable with its source and no world position. The first coastal sighting and the city wharf are marked as approximate areas. The updated chapter snapshots also carry the displayed reveal checkpoint, Paran’s Chapter 3 rank and Talo’s subsequent sighting near the belfry.

## Moon’s Spawn observations

The map shows a static view of the fortress at a directly observed point in a chapter. The **Completed through** checkpoint selects that observation. The illustration does not carry forward to later chapters. Distances, elevation, tower placement and lighting are schematic.

| Volume and checkpoint | Observation | Chart placement |
| --- | --- | --- |
| *Gardens of the Moon*, chapter 2 | Scene 3 ¶236. Tattersail sees it pass Pale heading south towards the Tahlyn Mountains. | [702.3, 213.7], south of Pale. The slight eastward offset gives the ground markers space. The text establishes a direction only. |
| *Gardens of the Moon*, chapter 23 | Scene 2 ¶59–63. The fortress hangs over Crokus’s street. | [709.2, 234], over Darujhistan at city precision. |
| *Gardens of the Moon*, chapter 24 | Scene 6 ¶160–165. The fortress lies west of the city walls. | [703.3, 234], west of the city. |
| *Memories of Ice*, chapter 25 | Scene 25 ¶542–558. Paran and Quick Ben watch it rise over Coral’s harbour. | [742.73, 250.15], aligned to the existing harbour sheet. |

The reports about Lake Azur and the Domin, Darujhistan sightings giving only an observer or destination, the unnamed lakeside view, the Mhybe’s recollection, and the drift beyond Coral leave no charted position in this layer. The glossary for *Gardens of the Moon* establishes the basalt mountain. The dark underside, air gap and lit city in the supplied visual study informed the original geometry. The silver terraces, slate roofs and warm slits are illustrative. [Private visual study](../../research/malazan/field.json)
