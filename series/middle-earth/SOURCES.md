# Middle-earth map plates

## Editions and locations

The numbered local books are HarperCollins March 2009 EPUB editions based on the 2004 reset. I followed the OPF spine and visually inspected the image assets in all three editions. Source image paths below are under `OEBPS/images/`. Section paths are relative to `OEBPS/`.

| ISBN and volume | Spine position and section | Image assets in section order | Identification |
| --- | --- | --- | --- |
| 9780007322497 · *The Fellowship of the Ring* | 8 of 37 · `Fellowshipofth_prol-1.html`, Prologue ¶55 | `Art_P024.jpg` | *A Part of the Shire*. The raw 407 × 700 image needs a clockwise quarter-turn. Goal 4 uses a crop of the north-up plate. |
| 9780007322497 · *The Fellowship of the Ring* | 33 of 37 · `Fellowshipofth_chap-23.html`, Maps after Book Two | `Art_P535.jpg` to `Art_P539.jpg` | Full West of Middle-earth overview followed by details 1–4. |
| 9780007322503 · *The Two Towers* | 30 of 34 · `TwoTowers_map-1.html`, Maps after Book Four | `Art_p453.jpg` to `Art_p457.jpg` | Same overview and details as Fellowship, with different scans. |
| 9780007322558 · *The Return of the King* | 6 of 39 · `ReturnoftheKin_map-1.html`, front matter immediately before Book Five | `Art_Pxiv.jpg` | North-up 641 × 520 contour map of the Rohan–Gondor–Mordor area. The HTML has no descriptive caption. |
| 9780007322558 · *The Return of the King* | 35 of 39 · `ReturnoftheKin_appe-7.html`, Maps after the appendices and index | `Art_P1571.jpg` to `Art_P1575.jpg` | Same overview and details as Fellowship at higher resolution. |

Fellowship's `Fellowshipofth_chap-16.html` (Book Two, Chapter 4, “A Journey in the Dark”) contains `Art_P398.jpg`, the Doors of Durin, and `Art_P416.jpg`, the runic inscription. Neither gives a Moria plan or layout. The remaining images across the volumes are covers, publisher marks, decorations, scripts, genealogies or the Shire calendar.

## Overview and details

The title on the artwork is *The West of Middle-earth at the End of the Third Age*. Rotate each image in this set 90° clockwise. All three sets have the same numbered layout and are distinct JPEG scans. The overview locates the quadrants. The details extend beyond its division lines and repeat geographical features across their edges.

| View | Fellowship | Towers | Return | Scope and useful overlap |
| --- | --- | --- | --- | --- |
| Overview | `Art_P535.jpg` | `Art_p453.jpg` | `Art_P1571.jpg` | All four quadrants. The compass sits in the northeast and the title and mile scale in the southwest. |
| 1 · Northwest | `Art_P536.jpg` | `Art_p454.jpg` | `Art_P1572.jpg` | Lindon, the Lost Realm of Arnor and Eriador to the Misty Mountains. Detail 2 repeats Rivendell, the High Pass and the Old Ford. Detail 3 repeats Eryn Vorn, the Gwathló coast and Fangorn. |
| 2 · Northeast | `Art_P537.jpg` | `Art_p455.jpg` | `Art_P1573.jpg` | Northern Anduin, Rhovanion, Mirkwood, Erebor, the Iron Hills and the Sea of Rhûn. Detail 4 repeats the North and South Undeeps, the Brown Lands and the southern Sea of Rhûn margin. |
| 3 · Southwest | `Art_P538.jpg` | `Art_p456.jpg` | `Art_P1574.jpg` | Enedwaith coast, Rohan and western Gondor to the Mouths of Anduin. Detail 4 repeats Fangorn, Rohan, Rauros, the White Mountains east of Edoras, Belfalas and Tolfalas. |
| 4 · Southeast | `Art_P539.jpg` | `Art_p457.jpg` | `Art_P1575.jpg` | Eastern Gondor and Ithilien, Mordor, Rhûn margins, Khand and Near Harad. The Return front-matter contour sheet overlaps its west and central portions. |

## Shared geography and release

- Detail 1 and *A Part of the Shire* both place Hobbiton west of the Brandywine. Use the regional Hobbiton dot and the detailed village symbol on the Water. The East Road (regional East-West Road) crosses the Brandywine at the detailed plate's Brandywine Bridge. The regional crossing is drawn at the northwest corner of the shaded Old Forest. The Brandywine course and the Old Forest footprint east of it help check the orientation. The regional scale simplifies the bends and the size of the forest, so treat the line and area as checks on the fit.
- The detailed plate gives directional edge labels for Bree, Sarn Ford and Michel Delving on the White Downs. Detail 1 shows Bree and Sarn Ford in full and marks White Downs, but the directional labels on the Shire plate supply bearings only. The Hill, Bywater, Woodhall, Woody End, Stock and Bucklebury Ferry can retain their Shire anchors. The overview scan supplies only coarse placement for the Shire.
- *A Part of the Shire* and the Return front-matter plate depict different scales of the same land. The latter has its own artwork, compass and mile scale. Shared controls with detail 4 include Cair Andros, Minas Tirith, Pelargir, the Anduin and its mouth, the Dagorlad and the Udûn entrance. Its contour treatment adds terrain detail, and the plate shows local features including Halifirien, the beacon woods and the roads around Minas Morgul. It also names Orodruin and Barad-dûr, which are already visible on detail 4. The ordinary western Shire has no overlap with it. The inspected plates provide no independent realm or verified cross-realm passage.

## Registration and time

All sheets use one north-up Westlands chart, 1000 by 600 units, at the end of the Third Age. The five-part sets are a single overview and overlapping details. A coarse-to-fine image comparison registered each north-up panel to the 650 × 497 overview. With (u,v) measured in the 650 × 475 panels, use (x₀ + sₓu, y₀ + sᵧv), then scale to the chart. The four tuples in panel order are (1.8, −0.8, .593, .592), (251.4, −3.4, .600, .599), (1.4, 214.2, .594, .587) and (258.8, 216, .591, .587). For the Shire crop described below, subtract (139,103) in trial units, multiply by .475 to get (u,v) and use (265 + .0867u + .023v, 228 − .023u + .0867v) in panel 1. Check the Old Forest to the east of the crossing. Tiny river joins and coastal mouths allow a small overlap to avoid seams. Relief, outlines and extents are schematic. The local Gondor sheet has an approximate window around shared landmarks.

The reader requested an open physical world. Only neutral geography can be searched from the start regardless of plate timing. The Shire shortcut and its cloud opening appear at the Prologue. The general sheets in each EPUB follow the narrative or appendix and appear on completion of the final listed section. Return’s opening contour sheet is available at its start. The early sheets of prior volumes count as charted. Events, claims and party sightings require their own prose evidence. The label “Opening map 1” on the Shire plate refers to the Prologue. Titles on the numbered general panels are descriptive. No map image ships with the application.

The [Tolkien Gateway map history](https://tolkiengateway.net/wiki/General_Map_of_Middle-earth) provides context for differing printings. The three local editions determine the register and reading boundaries.

# Reading order for the three owned editions

| Volume ID | Printed books | Narrative chapters | Other section starts | Checkpoints |
| --- | --- | --- | --- | --- |
| `fellowship` | One and Two | 12 + 10 | Prologue | 24 |
| `two-towers` | Three and Four | 11 + 10 | Synopsis | 23 |
| `return-of-the-king` | Five and Six | 10 + 9 | Synopsis and Appendices A–F | 27 |

Checkpoint counts include each volume’s independent `start`. The Two Towers and The Return of the King each have a separately titled Synopsis at the front of the volume. These are recap checkpoints. Fellowship Book One, Chapters 1–5 retain their existing IDs, labels and files. Later chapter IDs use `book-N-chapter-M` with chapter numbering restarted for each printed book. The picker uses only book and chapter numbers for those chapters and letters for appendices.

All 71 section starts were matched to the printed TOC, NCX, XHTML headings and spine from `importer/scan.py`. Every selected primary section starts in its own spine file at paragraph 1, so the list uses the importer default. The Prologue’s four numbered topics and concluding note share its XHTML. Appendix subdivisions likewise stay inside their respective appendix files. Return’s `appe-7.html` is Maps. Fellowship’s `chap-23.html` is also Maps. Maps, notes, book divider pages and index material have no reading checkpoints.

# Opening passages in the Shire

The primary source is J. R. R. Tolkien’s *The Fellowship of the Ring*, HarperCollins EPUB, ISBN 9780007322497. The first opening trial covered Book One, Chapters 1–5 through the first crossing to Buckland. Section files follow the EPUB spine. Paragraphs count every HTML `p` element in the chapter, including headings, verse lines and empty paragraphs. Each paragraph styled `spb` starts a new scene. For a passage that spans a break, the scene number identifies its first paragraph.

## Opening plate

*A Part of the Shire* appears at the end of the Prologue, ¶55 in `OEBPS/Fellowshipofth_prol-1.html`. The plate asset is `OEBPS/images/Art_P024.jpg`. I inspected it rotated 90° clockwise so east is right and north is up. In the resulting 700 × 407 pixel image, the 475 × 285 crop starts at x = 175, y = 92. The opening trial rescaled that crop to 1000 × 600. It includes Hobbiton and Bywater in the northwest, the Green Hill Country and Woody End across the south, and Stock, Woodhall, the Marish and Bucklebury Ferry toward the Brandywine.

The Hill is above Hobbiton, Bywater sits at the pool along the Water, and the Green Hills run south of the East Road toward Woody End. Woodhall sits at the woods’ northeast edge. Stock is northwest of the ferry, and Buckland is on the far bank. Places are approximate label or symbol anchors. Bag End and the party field use the Hill’s symbol. The ferry anchor represents the western approach to the crossing. The water lines follow selected visible reaches, with both Stock-brook and the Water now connected to the Brandywine. The two ridges follow the plate’s groups of hill symbols. Their widths and heights are schematic.

## Passages and dates

| Passage | Evidence and placement |
| --- | --- |
| Chapter 1 ¶43–47 | The field below Bag End is prepared for the party, which starts on 22 September. Prologue ¶47 supplies Shire-reckoning 1401. |
| Chapter 2 ¶34–39 | Sam walks home through Hobbiton and up the Hill in early April. Gandalf arrives at Frodo’s window that evening. |
| Chapter 3 ¶28–32, 46–61 | Frodo leaves the day after his birthday, with Sam joining at the bottom of the Hill. The group crosses the Water west of Hobbiton, crosses the East Road farther south, then bends southeast into the Green Hill Country. The plank bridge and fir camp are unfixed. Bywater is seen from a distance. |
| Chapter 3 ¶86–95, 111–112, 150–154, 174–194 | Frodo sees the first rider on the road approaching Woody End. After taking the lane toward Woodhall the hobbits encounter Gildor’s company and later see the village lights from the clearing. Woody End is the broad anchor for the two encounters. The road bend, individual hiding places and clearing are unfixed. The Woodhall card is a sighting from above the village. |
| Chapter 4 ¶36–53, 68–71, 91, 109–117 | The party sets out from the hills above Woodhall and wades the Stock-brook. The travelers lose their direction and reach Bamfurlong, which uses the Marish as its regional endpoint. The ford, farm and route through the thickets have no separate plate anchor. Maggot drives them to the entrance to Ferry Lane after dark. |
| Chapter 5 ¶4–10 | The party takes the lane to the west landing, boards the ferry with Merry and disembarks on the Buckland shore. |

Chapter 1 ¶7–8 places Frodo’s thirty-third birthday on the same day as Bilbo’s party. Chapter 2 ¶8–13 and Chapter 3 ¶6–7 establish the approach to Frodo’s fiftieth birthday, giving 1418 S.R. for that spring and autumn. Chapter 3 ¶28 gives 20 September for the first removal carts, followed by Frodo’s birthday on 22 September and his departure the next night. The ensuing mornings and evenings carry the walk to the Woody End encounters on 24 September and the crossing on the night of 25 September. The night ranges leave the exact hour open where the text does.

## Standing roads in the Shire and Eriador

The Shire, northwest and northeast comparison rasters match `Art_P024.jpg`, `Art_P536.jpg` and `Art_P537.jpg` in the owned HarperCollins EPUB. The Shire course follows the detail plate and preserves the existing west landing. The exact Ferry Lane turn is inferred west of that landing where the Causeway has cleared the Stock-brook. *Fellowship* I.4 ¶113–117 and I.5 ¶4–5 establish the approach and landing. The lane belongs to the Prologue's geographic layer. The boat and the party's arrival remain part of the I.5 journey.

For the regional routes, the dotted lines on sheets 1 and 2 control the courses and the overlap. The western end uses the existing Shire road endpoint. The Greenway joins west of Bree, following I.9 ¶8–11 in `OEBPS/Fellowshipofth_chap-9.html`. The bridge and ford in I.12 ¶22–26 and ¶159–174 in `OEBPS/Fellowshipofth_chap-12.html` correspond to different watercourses. The road reaches their compiled centrelines. The upper Greyflood graphic is divided at the Hoarwell confluence so the northwest sheet's Bruinen name can apply to the reach below Rivendell. East of the pass, the sheet 2 line reaches the Old Ford on the Anduin and runs a short distance onto the east bank. The local alignment at each sheet or river join is approximate. The regional road lines and Bruinen name follow the existing Book II Chapter 10 sheet release and the existing carry-over and reprint rules.

## External leads

Tolkien Gateway’s chapter summary and geography entry helped locate passages and check the relation of Woody End to the Green Hill Country, the Marish and Woodhall. The chapter summary places the first rider scene in Woody End. The EPUB still describes the woods ahead as the rider approaches, so the card uses Woody End as a vicinity marker. The fan chronology corroborates the sequence through the ferry. The dates in the review derive from the Prologue and opening chapters. [Three is Company](https://tolkiengateway.net/wiki/Three_is_Company) · [Woody End](https://tolkiengateway.net/wiki/Woody_End) · [Third Age 3018](https://tolkiengateway.net/wiki/Third_Age_3018)

# Middle-earth journey evidence for Goal 6

The event file uses the current volume and section IDs. The section names below are the local editions’ chapter headings. The paragraph ranges count HTML p elements using the importer. Scene numbers count the opening paragraph and paragraphs marked as space breaks in the edition, with the number identifying the segment containing the start of the cited range.

## The Two Towers

- **Book III, Chapter 8, The Road to Isengard** · `OEBPS/TwoTowers_chap-8.html`, paragraphs 39–114. Paragraphs 39–41 establish the ride out of the Deeping-coomb from the Hornburg side. Paragraphs 61–64 and 78–81 give the branch north toward the Fords. Paragraphs 86–95 describe both halves of the crossing and the old road beside the river. Paragraphs 99 and 104–114 establish the camp, the ride through Nan Curunír and arrival just after noon. Plate 3 (`OEBPS/images/Art_p456.jpg`) plots Helm’s Deep, Fords of Isen and Isengard. The first leg should follow the mouth of the Coomb onto the plain and turn north to the Fords. The second leg can bend east and north with the Isen before taking the approach into the western side of the valley. The road’s precise geometry and the camp’s position are unrecorded.
- **Book IV, Chapter 2, The Passage of the Marshes** · `OEBPS/TwoTowers_chap-13.html`, paragraphs 64–77, 93–110, 111–114 and 145–149. Gollum takes the party into the north edge of the Dead Marshes as daylight returns, leads them through the marsh interior, then southeastward in the broad direction of the Gate through drier waste. The Dagorlad road is discussed as an alternative in paragraphs 67–70. Paragraphs 109–114 have the passage out of the marshes, two more nights over pathless ground and a halt among the slag mounds. Paragraphs 145–149 describe the party leaving that halt toward the Gate at dusk.
- **Book IV, Chapter 3, The Black Gate Is Closed** · `OEBPS/TwoTowers_chap-14.html`, paragraphs 1–4. The opening looks back on both marsh and waste and fixes their position before daybreak in a hollow close to the northern buttress of Ephel Dúath, within sight of the Black Gate. Release the full route only at this chapter. Plate 4 (`OEBPS/images/Art_p457.jpg`) plots the Dead Marshes and Morannon. Use `morannon-approach` just outside the Gate near the northern tip of Ephel Dúath. Its position is inferred within the printed Morannon’s immediate vicinity. The line ends outside the wall, west of the main north–south approach, and indicates the regional course through the waste south of Dagorlad. The text does not establish a walk through Dagorlad or a visit to the Gate itself. Within the wetland the prose describes repeated local detours with no path that can be recovered at continental scale.

## The Return of the King

- **Book V, Chapter 1, Minas Tirith** · `OEBPS/ReturnoftheKin_chap-1.html`, paragraphs 5–31. Paragraph 5 places the riders in Anórien. Paragraphs 6–11 describe the beacons as seen on the road. Paragraphs 12–26 describe their next dawn at the wall on the Rohan-facing approach. Paragraphs 27–31 identify the Rammas Echor and the Pelennor, then reach the city. Plate 4 plots Anórien and Minas Tirith. The companion Gondor, Rohan and Mordor plate in this volume (`OEBPS/images/Art_Pxiv.jpg`) shows the road from east Rohan along the northern foothills and the beacons above it. Draw the route east on the plain side of the mountains and west of the Anduin, turning toward the city at the eastern end of the mountains. The beacons are sightlines, not stops. Anórien is a regional start anchor with no exact point from the chapter.
- **Book V, Chapter 1, Minas Tirith** · `OEBPS/ReturnoftheKin_chap-1.html`, paragraphs 29–38. This opening fixes the city at the eastern end of the White Mountains and describes the sunrise, arrival at the Great Gate and climb to the Citadel. Both the continental and the regional Gondor plate identify the city. Use the printed Minas Tirith point for this observation.

## Chronology and disclosure

The prose establishes passage order and relative times. The exact synchronisation for the two *Two Towers* routes comes from Appendix B, The Tale of Years, in `OEBPS/ReturnoftheKin_appe-2.html`. The 3019 March table follows p 14 and precedes p 15 in the importer’s paragraph count. The dates appear in numbered HTML table rows instead of paragraphs. March 1 starts Frodo’s entry to the marshes, March 2 puts him at their far end, March 4 puts him at the slag mounds and starts Théoden’s ride, and March 5 puts the two parties at the Morannon’s approaches and Isengard respectively. March 9 gives Gandalf’s arrival at Minas Tirith.

The intervals are inclusive day indices for this comparison window, with March 1 of Third Age 3019 assigned index 1. The tracks therefore overlap on indices 4 and 5 even though the Isengard account is encountered earlier in the reading order. The Anórien route retains the chapter’s relative timing because Appendix B records the start and end of the longer ride but does not date the Anórien segment specifically.

## Hill approach · internal source review

The Shire detail places the Hill north of the Water and Bywater downstream. The Prologue, ¶20–23, supplies general dwelling context. *The Fellowship of the Ring*, book I, chapter 1, scene 6, ¶43–45, establishes the field below the front door. Use this later checkpoint for the composition, with the Hill high in the view and the field descending toward the stream. The count and spacing of doors, paths, trees and garden walls are illustrative.

[Tolkien Gateway's account of the Hill](https://tolkiengateway.net/wiki/Hobbiton_Hill) corroborates the northward slope and the relationship of the houses to the hillside. Cross-check against [the village entry](https://tolkiengateway.net/wiki/Hobbiton). The local text and map determine the release and position.
