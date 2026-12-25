# First comparison across three worlds

[Goal index](archive/GOAL.md) · [Common standard](archive/FIRST-PASS.md) · [Current roadmap](archive/ROADMAP.md)

**Internal review. Contains geography and architectural evidence from later books.** The browser reads only the selected series and reading position. The private captures and book pages stay outside the release.

## What changed

| Setting | Placement and first safe form | Browser result and remaining work |
| --- | --- | --- |
| [Ellesméra](../series/inheritance/FOREST-CHECK.md) | Approximate woodland from the eastern panel. *Eldest* chapters 26 and 27 release the glade and the high lodging separately. [Passage register](../series/inheritance/SOURCES.md) | The canopy now continues across the edge of the approach. The western tongue and seven smaller stands were traced. Access to the galleries is difficult to see. The later clearing, distant peaks and gaps still need comparison. |
| [Hobbiton](../series/middle-earth/SHIRE-CHECK.md) | The Shire plate at the Prologue supplies six standing roads, the village crossing, the pool and its stream. Chapter 1 supplies the field and inhabited Hill. Individual gardens and construction are illustrative. | The climb from the bridge to the homes is readable at both widths. The secondary stream behind the Hill is ambiguous. Verify its relation to the pool in the descent and reconcile the ferry approach. |
| [King’s Landing](goal7-verification.md) | The second volume's map releases the printed plan. The first volume retains a generic settlement. All seven entrances have controls. | The wall and curved street system are recognizable. The landward approach, connection between street and landing and the northeastern water transition need a closer review. |
| [Meereen](../series/asoiaf/MEEREEN-CHECK.md) | The broad location is approximate. Book 3 chapter 57 gives the north and west walls and the dominant structure. Book 5 chapter 2 adds the stronger stepped form. | Buildings stay on the same dry bank. The regional shoreline is smoother. The river still narrows quickly where it meets the chart line. The short landward tracks need a clearer end at the limits of the evidence. |

## Independent visual check

An independent model reviewer received only eight numbered captures from [the comparison test](../tests/first-pass-forms.spec.ts). Each used a production browser at 1280 or 680 by 850 pixels. The captures hid the interface and all labels, disabled scanned surface detail and retained the underlying colored relief and lighting. No list of settings or file names containing place names was provided. The reviewer grouped 1 with 8, 2 with 7, 3 with 5 and 4 with 6, all correctly, and independently identified the distinguishing forms and ambiguities above. This was a visual review by a model. A timed trial with a first-time human reader is outstanding.

## Reproduction and limits

- Production renderer revision `9034d70`. Sorted release manifest SHA-256 `e63c611ae80e620950197eaa1d4ff65bd1cddd5902ead46eec50d195641248a1`. Keep the local working build under `.review/joint-9034d70/`.
- The edition checks cover the four, three and five local volumes. The unit run passed 206 tests. The architecture release checks cover 273, 74 and 349 reading positions respectively. That checks the specified forms at each position. It does not establish full narrative coverage.
- The production run passed 17 cases from [approaches](../tests/atlas-approaches.spec.ts) and [first atlases](../tests/first-atlases.spec.ts), 2 unlabelled comparisons and both [Malazan lake regressions](../tests/water-zoom.spec.ts). Local captures are in `.review/jointfinal/`, `.review/blind01/` and `.review/coast3/`. The [shoreline tests](../tests/coastal-ink.test.ts) check continuous edge coverage and the absence of frame artifacts.
- All three goals remain open. Continue with the regional comparisons and other settlements in each sheet checklist. The current artwork is illustrative, and the build size warning remains open. Check the next candidates in parallel across the three registers. Preserve the separate verification and source decisions for each series.
