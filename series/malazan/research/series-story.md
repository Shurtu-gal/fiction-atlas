# Reading the ten-volume evidence

**Private working notes.** The source files, linked articles, local illustrations and independent reviews contain spoilers. Only the chosen checkpoint and the shared physical drawing belong in a reader session. The [coverage report](../../COVERAGE.md) omits plot detail.

## Which edition a citation means

The [opening audit](../source-audit.md) uses the separate *Gardens of the Moon* EPUB through Chapter 5. The [ten-novel omnibus](edition-order.md) provides the text for Chapter 6 onward and the other nine volumes. It is a single archive with all ten novels. The [plate inventory](book-plates.md) records the images and the separate editions used to resolve uncertain print. Swapping the edition can change paragraph numbers.

An omnibus reference counts body paragraphs from one, in spine order, including empty separators. When a chapter continues in a second or third document the count continues too. Section keys are in [the catalogue](../library.ts). The private files [01 through 10](../story/) group observations by the last section the reader must have finished. Within each observation, `s` is the scene, `p` is the first supporting paragraph and `end` is the inclusive last paragraph. A missing end means a single paragraph. The [ledger](story-ledger.json) gives the edition checksum and the files behind the citations. Its observation rows hold scene, start, end, the first 20 hex digits of the passage hash and the first 20 of the annotation hash. The ledger stores no prose.

To read a passage locally, then check bounds and scene coverage, run these from the project root.

```sh
python3 scripts/read-story.py 1 6 1-15
python3 scripts/audit-story.py --flag --output series/malazan/research/story-ledger.json
python3 scripts/check-scenes.py --require-all
node scripts/check-release.mjs
```

The boundary check covers 257 sections beyond the original six. It distinguishes 3,703 scene groups with observations and six transitional blocks in Volume 8 with no independent setting. The name check is a proofreading aid. Titles, former names, unnamed participants and references resolved by surrounding paragraphs can fail a literal match. A match alone never establishes a sighting.

The last command reads the built files after `npm run build`. It matches each setting, supporting text, kind of observation, person or group, affiliation and journey against the private annotations. It also checks the chronology of histories that use omnibus ranks, verifies the complete range behind each protected model and compares every published checkpoint with its freshly generated file. This is a check of the conversion from notes to reader cards. The independent reading samples address the separate question of whether the notes faithfully describe the prose.

## Four additional illustrated journeys

- **1.7, scene 2, ¶28–33** — The gate and hall are keys 7 and 6. The descent winds through the Spice Quarter with the hall up on the right. The line stops on the dry bank. The individual pier is unresolved.
- **3.20, scene 5, ¶193–197 and ¶202–203** — Confirm westbound motion by the camp and plain on the right, with the river bluffs on the left. The curve is kept north of the Catlin. There is no inferred camp pin.
- **3.24, scene 14, ¶572–579** — Approach the rise west of the trader road from behind the line. The local mesh rises along the spur. The starting position remains schematic.
- **4.21, scene 12, ¶437–441** — The crossing runs east across the northern part of the plain and a north–south ridge. Neither river crossing has a surveyed location. The dotted segment ends before the ford.

For **7.11, ¶517–526** the turn after crossing Quillas Canal and subsequent cut into the alley are stated. Among the drawn crossings the selected bridge is illustrative. The polyline follows the same bridge deck as the permanent city plan. The destination is in view at the end of the line.

## How to read a record

- The section key determines when the reader sees a fact. The event order defaults to section order and paragraph within a volume. Explicit `order` values place remembered or earlier events independently of disclosure. The `when` field gives a readable description where the text warrants one. These values encode order, not calendar dates. Ambiguous and simultaneous scenes still need editorial judgment.
- A direct view, a report and a mention have different fields. Only a direct sighting can update the last confirmed position. A force can mean only the members observed in that scene. The figures do not estimate troop numbers. Affiliation, renaming and links between identities take effect at their own citations.
- A place without an `at` link stays textual. An area link identifies a setting at regional or settlement precision. A supported local position adds a point and uncertainty radius in the schematic drawing. A detailed inset can carry a local position without asserting a world coordinate. The [city evidence](../city-evidence.ts) and [regional guides](../regional-guides.ts) describe placement limits.
- A journey can have a description alone, a local path or a [regional course](../journeys.ts). Intermediate bends are illustrative. A named destination never establishes arrival. The [terrain registry](../story-sites.ts) carries the evidence for protected sites and replacement landscapes. Its geometry is compiled into eligible snapshots only.
- Book selection isolates the volume. It does not import facts or completion status from the other nine. The geographic index is shared. A safe map name can exist before the passage that describes someone visiting it.

## Placement checks to resume

These examples use the omnibus paragraph numbers. The current cards describe the scenes. The next check is whether a map link can convey the same distinction without implying an exact position.

| Volume and passage | What to preserve when testing a placement |
| --- | --- |
| 10, Chapter 23, scene 58, ¶1265–1268 | Kalyth and Gunth Mach observe from outside the fire. Gesler and Stormy enter it. Keep the observers separate from the crossing if adding a local route. Scene 60, ¶1276–1289 establishes the later position of the two men. |
| 10, Chapter 23, scene 70, ¶1423–1430 | Distinguish the observer on the battlefield, the departure north in ¶1425 and the procession in ¶1427. The existing stair path belongs to the procession alone. |
| 9, Chapter 9, scene 9, ¶364–373 | The wagons pass through the supply camp to a commons. Check the approach against the earlier camp description before connecting it to Letheras. A city-centre pin would overstate the evidence. |
| 8, Chapter 22, scene 9, ¶292–308 | The unfinished wall identifies the city. Check whether the two portals can be distinguished on the plate before drawing a crossing of the field. |
| 8, Chapter 24, scenes 56–57, ¶800–822 | Keep the moored vessel distinct from the next scene offshore. A westward heading close to the shoreline supports direction. Check the shoreline on the plate before drawing any part of the course. No endpoint is established here. |

Check both the last sighting and the scene card, then step back to the prior checkpoint. Retain the description alone whenever the drawing suggests greater precision than the text.

## Cross-checks

Read the independent notes for [Books 1–4](independent-01-03.md), [Books 5–7](independent-05-07.md) and [Books 8–10](independent-08-10.md). The reviews compare scene divisions and sample the meaning of the text, including names, locations, reports, direction of travel and delayed revelations. The bulk checks can catch malformed or misplaced citations. They cannot prove that every participant, change of control or journey was recorded.

The six [opening wiki revisions and their links](README.md) are stored locally. For the extension, the following are research leads. Some wiki pages restricted direct retrieval. The links are a reading list, with no claim of a complete offline archive beyond the opening six. Recheck every proposed addition against the local passage and plates. Summaries can identify people sooner than a first-time reader can.

| Volume | Leads and questions |
| --- | --- |
| 1 | [Chapter 6](https://malazan.fandom.com/wiki/Gardens_of_the_Moon/Chapter_6) · Where does the scene change after the pilot? |
| 2 | [Prologue](https://malazan.fandom.com/wiki/Deadhouse_Gates/Prologue) · Separate the starting point from the intended destination. |
| 3 | [Prologue](https://malazan.fandom.com/wiki/Memories_of_Ice/Prologue) · Check dated passages against present-day sightings. |
| 4 | [Prologue](https://malazan.fandom.com/wiki/House_of_Chains/Prologue) · Preserve the edition’s dateline where readings differ. |
| 5 | [Book index](https://malazan.fandom.com/wiki/Midnight_Tides) · Compare the regional names with the city plan. |
| 6 | [Prologue](https://malazan.fandom.com/wiki/The_Bonehunters/Prologue) · Keep a reported movement separate from a direct view. |
| 7 | [Prologue](https://malazan.fandom.com/wiki/Reaper%27s_Gale/Prologue) · Avoid forced world coordinates for other realms. |
| 8 | [Prologue](https://malazan.fandom.com/wiki/Toll_the_Hounds/Prologue) · Check the narrating frame and scene breaks. |
| 9 | [Book index](https://malazan.fandom.com/wiki/Category%3ADust_of_Dreams) · Check character names against the current scene. |
| 10 | [Chapter 1](https://malazan.fandom.com/wiki/The_Crippled_God/Chapter_1) · Check the first safe appearance against the opening plate. |

The [fan atlas index](https://www.malazanmaps.com/maps/) and [reader discussion of an interactive map](https://www.reddit.com/r/Malazan/comments/1ucsl6h/malazan_paths_of_the_fallen_a_new_interactive_map/) offer alternate ways to organize journeys. The [world notes](world-geography.md) explain differences between sketches and published sheets. A plotted point in another atlas is never sufficient evidence to publish a local pin.
