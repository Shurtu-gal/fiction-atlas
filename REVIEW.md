# Malazan reading atlas · 17 December 2026

[Open the local atlas](http://127.0.0.1:4173/) · [Coverage by volume](COVERAGE.md) · [Compare the illustrations](.review/compare.html) · [Session goal](docs/archive/GOAL.md)

**Historical test report.** See the [current handoff](HANDOFF.md) for recent failures. The following notes describe the earlier build.

The earlier session ended on 17 December. The independent passage checks were performed by separate AI reviewers. The human reader comparison is still open.

## What you can rely on

All ten volumes have a first pass through their last section. That covers 244 numbered chapters, nine prologues and ten epilogues. Each volume has a separate opening position and bookmark. The book-by-book report lists the exact sections, map references, confirmed character and force cards, journeys and unresolved settings. It contains no story names beyond the book titles.

Open the empty search and choose **Mapped routes** for journeys that have a course to follow. Select an individual stop on a regional route. A busy city temporarily hides unrelated markers to show the selected street or site. Use **Show city markers** to restore the local view, or **Overview** for your previous framing. The lower-left chapter button opens scene notes. At a location it lists people and groups last seen there. A source card can revisit an earlier area without changing the latest sighting.

## How much is drawn

- The permanent map has 145 world anchors including 69 settlements. All 20 published map sheets have inventories. The report counts 446 linked printed names and 530 entries that still lead only to a sheet. A name repeated on another sheet counts again. Unreadable print and protected labels are excluded.
- Across the final positions of the ten books there are 1,706 character cards and 671 force cards with direct sightings. The same person can count in more than one book. A small formation can represent only the members observed.
- Of 3,087 journey cards, 51 have a drawn course, with at least one in each book. The remaining 3,036 retain directions, reports or broad settings. A route with no supported intermediate positions stays textual. A destination alone never counts as arrival.
- The locator table counts 171 site cards with local placement, 2,904 with an area and 3,841 without a map link. An unplaced setting can be a room, moving camp, report or a place with no defensible world coordinate. These counts describe the precision of the evidence in the atlas, not a count of towns missing from the world.

## Sources and independent review

The library has the complete ten-novel EPUB and separate EPUBs of Volumes 1 and 5. The first six sections of Volume 1 keep their standalone citations. The other 257 sections use the omnibus, including the continuation files. Paragraph numbers count from one and are specific to the stated edition. The team read the published maps visually. The opening six wiki articles and cross-links are archived separately. Other web sources were leads. Some later pages restricted direct access.

The new annotations contain 7,601 observations. The source check covers 3,703 scene groups with observations and six additional editorial transitions without their own setting. All checked spans stayed within their scenes. The opening six sections have their own source audit. Independent reviewers sampled the meaning of a passage in every section, checked selected relationships against the plates and followed up 70 names that required context beyond a literal match. They also corrected places where a distant group had been assigned the observer’s position. Reviewers checked their own follow-up edits.

**Limits.** This is a first pass. The checks cannot certify a complete census of every participant, command relationship, movement, alias or change in political control. Some time relationships are ambiguous. Most event order uses the order of the text, with explicit adjustments for identified earlier events. Some late-volume settings lack a defensible connection to the printed maps. No independent reader result has been recorded yet.

## Illustration and comparison

The world, regional ground and local scene share one camera. The new artwork includes a better defined river split, quays and crossings, street corridors between hillside roofs, and source-dependent versions of later landscapes. Height, tree and building counts, road widths and exact bends are illustrative. Local drawings without a world position remain labelled insets. QGIS registration files and Blender scenes are retained in the project. Blender ran locally in background mode for this pass.

The [comparison](.review/compare.html) starts before the Prologue. It has matched desktop and split-window images and a movable divider. Its later views are labelled by reading requirement. The two recordings below include material through Chapter 5 of *Gardens of the Moon*.

| View | Original | Updated |
| --- | --- | --- |
| Desktop, 1440 × 920 | [Watch](.review/terrain-before/desktop-journey.mp4) | [Watch](.review/terrain-after/desktop-journey.mp4) |
| Split, 680 × 870 | [Watch](.review/terrain-before/split-journey.mp4) | [Watch](.review/terrain-after/split-journey.mp4) |

## Verification

| Check | Result |
| --- | --- |
| TypeScript and production build | Passed. The main JavaScript file exceeds Vite’s 500 kB advisory threshold. |
| Source, data, chronology and geometry tests | 57 passed |
| Playwright in Chrome | 67 passed. The book-selector tests visit all 273 checkpoints. Focused tests cover rapid changes, delayed and failed requests, interrupted descents, rewinds, cards, cloud clearance, labels, navigation and reduced motion. |
| Production files | All 273 checkpoint files matched the freshly generated data. All 7,601 new observation locators were represented at their disclosure checkpoints. All nine additional terrain versions were checked against their cited paragraphs and excluded from the permanent landscape. |
| Card-by-card comparison | The published cards matched the new annotations for 23,295 references to people, groups or places, 837 affiliation records and 3,076 journey observations. The journey total above counts distinct cards including the opening pilot, so the two totals have different denominators. |
| Story time | Across 24,840 multi-sighting histories at individual checkpoints, the latest direct sighting matched the highest annotated event order. In 86 of those checks a later section had disclosed an older event. Repeated checkpoints count separately. Histories using the standalone edition’s original chronology are checked separately. |
| Visual review | 87 story captures and 21 reading and geography captures across 1440, 680 and 390 pixel widths, plus the paired journeys. Samples were inspected. These captures contain later material and are kept outside the reading app. |
| First-time reader | Pending. [Run the locked Chapter 1 comparison](http://127.0.0.1:4240/reader-trial). The two builds have the same three opening story panels, 54 story entries and task search results. The automated check opened the start screen without starting a timer or sending answers. |

The checkpoint checks cover the ordinary reading experience. Anyone who opens the private research directory or requests a future checkpoint file directly can encounter spoilers.

## Where to resume

1. Preserve the reader comparison until a genuine first-time result is available. Compare accuracy out of four, both paired times, total lookup time and the terrain explanation and return to overview. A single reader is a usability observation.
2. Begin source review at the precise passage listed for each book in [Where to resume](COVERAGE.md#where-to-resume). Prioritize Volumes 9 and 10 for unplaced settings. For each, check whether the passage supports a city, a wider region, a local inset or only a description. Keep uncertain places unresolved.
3. For candidate journeys, check the course and endpoints against the prose and sheet together. Add only supported portions. Recheck the checkpoint before and after every new route, alias or terrain change. Continue a separate pass over affiliations, changes of command and political control.

The private review queue in `series/malazan/research/series-story.md` identifies five specific examples in Volumes 8–10 where a scene includes observers, travellers or groups at different positions. It contains spoilers. The public coverage report gives passage numbers without revealing events.

For a fresh verification run, see [the project instructions](README.md#verify-it). The test and research files can disclose later material. The private audit records include the production manifest and the original source checksums.
