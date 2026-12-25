# Middle-earth · map review checklist

**Internal working file. Contains later geography.** [Goal 6](../../docs/archive/GOAL-6.md) · [Settlement designs and evidence](FIRST-PASS.md) · [Source decisions](SOURCES.md) · [Reviewed records](review.json)

## Westlands physical geography follow-up

The [source log](SOURCES.md#westlands-relief-and-drainage-follow-up) records the additional northern ranges, Rhovanion waterways and western and southern foothills. The [compiled checks](../../tests/arda-atlas.test.ts) sample the Rushdown confluences, dry islands at Girdley and Tol Brandir, separate Ethir channels, the Rhûn hills and woodland, and the transition from southern Ephel Dúath into Núrn. Place points, roads and reading releases use their prior registrations.

## Gondor and adjoining road and river networks

The new traces connect Tharbad, the Fords of Isen, Edoras and Minas Tirith, with separate branches to Isengard and Helm’s Deep. At the other end of the Great West Road, the Pelennor link reaches the Anduin crossing at Osgiliath. The east-bank junction connects the Harad Road with the Morgul Vale. The Harad Road crosses the Poros and Harnen. A separate cross-river link joins Pelargir to the Poros crossing, and inland roads reach Pelargir from Minas Tirith and Lamedon. The standing Old Forest Road now joins the High Pass route on the east bank of the Old Ford and continues to the River Running.

The water additions distinguish the Adorn from the Isen, and widen the Entwash delta into branches with the Mering Stream joining from the foothills. The five rivers of Lebennin have separate reaches and junctions. The Poros and Morgulduin join the Anduin from the east, the Lefnui and Morthond reach the coast, and the Forest River reaches Long Lake. The terrain traces add the beacon woods, Emyn Arnen inside the Anduin bend, Mindolluin behind Minas Tirith, the paired spurs on either side of Isenmouthe, the Belfalas uplands, Pinnath Gelin, the Grey Mountains’ northern arm and a separate line of hills east of the Anduin at Emyn Muil. The coastal Eryn Vorn wood and forest on the northeastern shore of the Sea of Rhûn now have their own footprints.

The [network checks](../../tests/gondor-network.test.ts) sample compiled channels, road crossings, regional joins, beacon woodland placement and checkpoint release. The [source notes](SOURCES.md#gondor-rohan-and-adjoining-sheets) record the edition and placement decisions. Earlier counts and screenshots below describe the original captures. The new outlines and lines still need regional captures at both widths. The Rammas Echor and its gates, the precise fords and landings, road elevations and the individual channels of the Entwash and Ethir Anduin remain open.

## Shire and Eriador road joins

The Shire plate and *Fellowship* I.4–5 establish the west landing approach at Bucklebury Ferry. Ferry Lane now joins the Causeway south of the Stock-brook. The Causeway continues down the west bank past the turn. The chapter I.5 journey begins at the same landing and crosses the channel once. The Brandywine Bridge marker now sits on the road crossing.

The northwest plate shows the East–West Road passing Bree and south of Weathertop before crossing the Hoarwell and Bruinen. The atlas joins it to the Shire line and places Last Bridge on the Hoarwell centreline. *Fellowship* I.9 ¶8–11 puts the Greenway junction outside the west dike. The northwest plate traces the old road from Fornost through this junction to Tharbad. *Fellowship* I.12 ¶22–26, 134 and 159–174 confirms which rivers the bridge and ford cross. The atlas uses Bruinen for the upper course from Rivendell to its meeting with the Hoarwell, and Greyflood downstream.

The northwest and northeast plates both show the High Pass and Old Ford. The road uses a common join at the pass, with the eastward segment reaching across the Anduin at the mapped ford. The traces use the existing panel registrations and river widths. They establish the order and connections. The road through the pass, the local east-bank exit at the Old Ford and the approach to Rivendell beyond the ford remain approximate. The [source log](SOURCES.md#standing-roads-in-the-shire-and-eriador) and [road checks](../../tests/shire-roads.test.ts) record the inputs and checkpoint behaviour. Wider and narrow captures of this batch are pending.

## Follow-up at de49175

The earlier comparison below prompted three changes on the rotated Fellowship sheets `Art_P538.jpg` and `Art_P539.jpg`. Tolfalas now has its own shore in the Bay of Belfalas. The mouths of the Anduin spread into the bay northeast of the island. Two branches divide around the dry centre of Cair Andros. These traces describe topology. The printed lines do not support exact widths, shoal positions or a count of every tributary. [Tolfalas at Tolkien Gateway](https://tolkiengateway.net/wiki/Tolfalas) supplied a secondary check. The cards use the local edition.

The opening checkpoint at 1280 and 680 now has [regional captures](../../docs/settlement-survey.md) of each correction. The road follow-up above covers the ferry approach and the eastward route over the mountains. Other tributaries and the revised visual views are still open. Findings below refer to the earlier captures.

### Bucklebury crossing

*Fellowship* I.5, `OEBPS/Fellowshipofth_chap-5.html` ¶4–5 and ¶9–10, establishes the lane and gangway, the boat crossing and arrival on the Buckland side. The Prologue plate `Art_P024.jpg` locates the crossing downstream of the bridge and southeast of Stock. A [regression test](../../tests/middle-earth-chronology.test.ts) samples the compiled journey against the Brandywine. The western point is just on land, the path intersects a single channel, and the eastern point is on the Buckland bank. The journey first appears at the end of I.5. The two endpoints are approximate. This verifies the crossing and its release. The road follow-up adds the short approach lane. The shapes of the landings still need a visual pass.

## Scope and method

Visually compared 17 local EPUB map occurrences, representing seven distinct sheets. I turned the Shire plate and the three sets of general sheets clockwise. The Return opening contour sheet was already north-up. I compared the five general-map families side by side in Fellowship, Two Towers and Return order. Borders and scan resolution vary. Matching linework, symbols and labels establish the reprints. [Edition, assets and exact spine locations](../../.review/goal6/plates.md)

The reference renders were the [1280 overview](../../.review/towns-after/middle-earth/1280-world.png), [680 overview](../../.review/towns-after/middle-earth/680-world.png), [desktop settlement montage](../../.review/towns-after/middle-earth-1280.png), and the linked regional captures. The overview evidence is at Return Appendix F. Earlier captures establish the views at their displayed book and chapter. The montage shows settlement models at a tighter scale and the printed sheets constrain their regional positions. [Settlement plans](SITE-PLANS.md)

The earlier atlas registration correlated the overview and detail rasters. Their repeated features can check continuity, but they contributed to the fit. The **check feature** column uses an untraced course, shape or relationship to audit the rendered interpretation. A differently scanned reprint adds legibility. Shire and Return's opening contour artwork supply separate geographic controls. The [original fit](../../.review/goal6/register.cjs), [trace inputs](../../.review/goal6/draw.py) and current review data distinguish raster registration from traced chart geometry. Screen perspective, label offsets, clipping and level of detail limit the visual checks.

## Printed sheets

Fellowship's Shire plate is at Prologue ¶55. Fellowship and Two Towers place the five-sheet series after Books Two and Four, respectively. Return gives the separate contour sheet before Book Five and repeats the five general maps after the appendices and index. The review records use the end of each volume's last listed section for its late map set, with the Return contour set at opening. The captures support the Return opening title and the displayed checkpoints listed below. Exact transitions between checkpoints were outside this capture review. Counts give places / water / ridges / cover assigned directly to the plate ID.

| Book | Plate ID and asset | Counts | Visual comparison and disposition | Check feature |
| --- | --- | --- | --- | --- |
| Fellowship | `shire` · `Art_P024.jpg` | 11 / 5 / 2 / 0 | **Local fit observed, ferry detail open.** Hobbiton lies north of the trunk road, the lane climbs north over the Water, and the Bywater branch follows its south bank beside the widened pool. The road capture separates the Water mouth from the bridge and shows the Old Forest beyond the river. | Bucklebury Ferry lies downstream of Brandywine Bridge with Stock up the western approach. Its chart anchor follows this relationship. The landings and short ferry lane are unresolved in the captures. |
| Fellowship | `west` · `Art_P535.jpg` | 4 / 2 / 2 / 0 | **Broad fit, coast simplified.** Both widths show the Gulf of Lune cutting into the western coastal relief and show the White Mountains cutting east toward the lower Anduin. The printed quadrant rules cross terrain. The atlas joins the terrain through them. | Himling is a separate offshore island on the northwest coast in the overview and detail 1. It has no separate coast in the overview renders or water records. |
| Fellowship | `northwest` · `Art_P536.jpg` | 22 / 6 / 5 / 5 | **Broad fit, route continuity open.** The Gulf of Lune, Evendim, the Shire and Bree lie in order from the coast toward Rivendell. The Rivendell close view supports the western mountain approach. The Shire trunk road has a deliberate end at its source detail. | The plate extends the road through Last Bridge, the Bruinen approach, High Pass and Old Ford. The rendered captures and standing-road records leave that connected corridor open. Detail 2 repeats the final two crossings. |
| Fellowship | `northeast` · `Art_P537.jpg` | 10 / 4 / 3 / 1 | **Drainage and relief fit at overview scale.** Long Lake is south of Erebor. Redwater from the Iron Hills joins the Running River before the latter reaches Rhûn. The outer shore preserves the three projecting points and the curved bays. The Running River enters at the northwestern tip. | The Old Forest Road crossing from the Old Ford to the Running River is traced from this detail. |
| Fellowship | `southwest` · `Art_P538.jpg` | 13 / 2 / 0 / 2 | **Gap and main river fit, coastal topology open.** The route capture approaches the Isen from the foothills, crosses at the Fords and turns north toward Isengard. Andrast and Belfalas are recognizable in overview. | Tolfalas is a detached island outside the delta in details 3 and 4. The island and separate river mouths are absent in the world captures. |
| Fellowship | `southeast` · `Art_P539.jpg` | 23 / 6 / 5 / 3 | **Major barriers fit, tributaries open.** Rauros comes before the Anduin's swing through Anórien. Mordor's northern, western and southern rim encloses the Núrnen basin. The Return reading capture supports the broad Rauros–Anduin–upland order. | The separately drawn Poros joins the lower Anduin upstream of Ethir Anduin. Its crossing to the east is shared with the Return contour map. The atlas lacks that river and crossing. |
| Two Towers | `west-2` · `Art_p453.jpg` | 0 / 0 / 0 / 0 | **Reprint verified.** Same intersecting panel rules, title, compass and scale. Its world view shows the same coarse alignment. | The open-water contours bend around the western bays before reaching the margin. Atlas coast bands are a simplified treatment, with no bathymetric interpretation. |
| Two Towers | `northwest-2` · `Art_p454.jpg` | 0 / 0 / 0 / 0 | **Reprint verified.** Same Gulf of Lune, Old Forest and East-West Road with the High Pass at the east overlap. | The Eryn Vorn wood lies on the west-facing peninsula next to the Baranduin estuary, repeated on detail 3. The coastal bend is recognizable. Its distinct coastal wood is absent from the cover records. |
| Two Towers | `northeast-2` · `Art_p455.jpg` | 0 / 0 / 0 / 0 | **Reprint verified.** The repeated Anduin bends bracket the Wold and Brown Lands, with a continuous trunk on the captured terrain. | Withered Heath lies between the two printed arms at the Grey Mountains' east end. The atlas has a single schematic `grey` ridge, leaving the intervening terrain unverified. |
| Two Towers | `southwest-2` · `Art_p456.jpg` | 0 / 0 / 0 / 0 | **Reprint verified.** Same Isen–Fords–Isengard alignment, with Fangorn across the open country. The reading route remains dashed and approximate. | The Adorn descends from the White Mountains side into the Isen downstream of the Fords. The atlas renders the main Isen. The Adorn has no standing water trace. |
| Two Towers | `southeast-2` · `Art_p457.jpg` | 0 / 0 / 0 / 0 | **Reprint verified.** Same marsh/plain sequence outside Morannon and basin beyond it. The approach marker at Appendix F is a narrative anchor. | Isenmouthe is a second opening beyond Udûn on the source and has no distinct atlas record. The plain and gate artwork supplies regional order. The exact hollow and line of travel remain prose-based approximations. |
| Return | `gondor` · `Art_Pxiv.jpg` | 0 / 0 / 0 / 0 | **Independent terrain check, partial fit.** The Anórien path uses the low side of the White Mountains toward Minas Tirith, west of the Anduin, as in the reading capture. The main bend lies east of the city, with Osgiliath at the river crossing. The opening place capture preserves the broad relationship. | Cair Andros is an in-channel island on both sheets, upstream of Osgiliath. Its anchor is about 0.25 chart units from the closest point on the drawn Anduin centreline. The detailed plate's held-out split around the island is missing. The beacon woods, roads on the Pelennor and river landings remain unverified at that scale. |
| Return | `west-3` · `Art_P1571.jpg` | 0 / 0 / 0 / 0 | **Reprint verified.** Same quadrant arrangement, coastline and relief, at higher scan resolution. This is the sheet behind the Appendix F comparison. | Detail 2 and the overview show woods around the northeastern edge of the Sea of Rhûn. The atlas includes this woodland. |
| Return | `northwest-3` · `Art_P1572.jpg` | 0 / 0 / 0 / 0 | **Reprint verified.** Same Grey Havens, Shire and Ford placement. The Shire inset independently agrees that the road crosses the Brandywine around the Old Forest's northwest corner. The settlement montage shows the Havens at a coastal inlet. | Sarn Ford is farther downstream than the bridge and ferry and toward the southwest, as indicated by the Shire plate's edge bearing. The chart places the ford downstream. Neither inset scale nor montage fixes a local ford geometry. |
| Return | `northeast-3` · `Art_P1573.jpg` | 0 / 0 / 0 / 0 | **Reprint verified.** Same northern forest, Long Lake, Erebor and lower bends. The larger scan resolves the Esgaroth annotation at Long Lake. | The lake settlement is a separate site from Erebor on the source. The atlas renders the lake and Erebor and has no Esgaroth record. |
| Return | `southwest-3` · `Art_P1574.jpg` | 0 / 0 / 0 / 0 | **Reprint verified.** Same southern coastline, White Mountains and lower-river overlap. The montage's Dol Amroth lies by a bay and Pelargir by the lower Anduin. | The contour sheet shows multiple rivers across Lebennin and the main delta's fan. The settlement-scale inlet at Pelargir cannot verify those courses. The fan and Lebennin tributaries lack standing traces. |
| Return | `southeast-3` · `Art_P1575.jpg` | 0 / 0 / 0 / 0 | **Reprint verified.** Same Ithilien corridor, lower crossing and rim around Mordor. The Return contour independently puts Minas Tirith west of the river at the ridge tip. | Emyn Arnen is a separate rise east of the Anduin, clear on the contour sheet just southeast of the city. It lacks a distinct atlas relief record. |

## Capture evidence and follow-up

- **Shire.** The older [desktop](../../.review/regional2/1280-middle-earth-region.png) and [narrow](../../.review/regional2/680-middle-earth-region.png) regional captures show the lane, pool and trunk relationship. The [road close-up](../../.review/regional2/1280-east-road.png) extends the check to the bridge and the Old Forest. The [Shire notes](SHIRE-CHECK.md) record the separate ferry lane and the approximate junction. Keep its two banks and approach open for a later close view.
- **Eriador and Rohan.** The [Rivendell](../../.review/site-pairs/after/middle-earth/1280-rivendell-region.png), [Edoras](../../.review/site-pairs/after/middle-earth/1280-edoras-region.png) and [Isengard](../../.review/site-pairs/after/middle-earth/1280-isengard-region.png) captures show local positions. The [Two Towers reading capture](../../.review/goal6/checked/1280-two-towers-reading.png) shows Helm's Deep → Fords of Isen → Isengard. It supports the order and the crossing. The settlement structures and full regional road courses have separate evidence. Recheck the new east road and high pass join across the northwest and northeast seam.
- **Gondor.** The [opening place capture](../../.review/goal6/checked/1280-return-of-the-king-place.png), [reading route](../../.review/goal6/checked/1280-return-of-the-king-reading.png) and [later city region](../../.review/site-pairs/after/middle-earth/1280-minas-tirith-region.png) show broad bank and ridge placement. The route and wall model establish the broad approach at their illustrated scale. Keep Cair Andros's location and compare a visible split around the island if added. Separate Tolfalas from the mainland and test the delta fan against both numbered details and the Return contour sheet. Check both overview widths and a lower-river regional view. The Anduin trace in the audited render ends at roughly [521, 507] in the 1000 × 600 chart, close to the printed island position inferred from detail 4, which explains why the lower line needs a shoreline and channel check together.
- **Story checkpoints.** The available [Fellowship](../../.review/goal6/checked/1280-fellowship-overview.png), [Two Towers](../../.review/goal6/checked/1280-two-towers-overview.png) and [Return](../../.review/goal6/checked/1280-return-of-the-king-overview.png) starting views show the open physical map. The Return route capture is at Book V, Chapter 1. The [Appendix B source notes](../../.review/goal6/events.md) and [comparison records](../../.review/goal6/comparison.json) keep Théoden's and Frodo's parallel readings distinct. The preexisting captures examined here leave the synchronized route display and Appendix B release unverified.

## Feature register

The [settlement register](FIRST-PASS.md) accounts for 12 city records. The groups below cover the remaining 71 place records, 54 terrain records and ten standing roads. The sheet audit above checks selected relationships. A box here remains open until its whole group has been compared at the needed model scale. Split a group if some items pass and others need work. For a failed item record its ID, evidence, checkpoint, required change and retest. Reconcile new and retired IDs when the review data changes.

### A Part of the Shire · shire

- [ ] **Places · region** · `the-hill`, `green-hill-country`, `woody-end`, `the-marish`, `bucklebury-ferry`, `buckland`
- [ ] **Places · lake** · `bywater-pool`
- [ ] **Water · river** · `the-water`, `stock-brook`, `brandywine`, `bywater-pool-north-feeder`
- [ ] **Water · lake** · `bywater-pool-water`
- [ ] **Roads** · `great-east-road-shire`, `bywater-road`, `hobbiton-hill-lane`, `stock-road-east`, `shire-causeway`, `budgeford-lane`, `ferry-lane` · [Shire and crossings](SHIRE-CHECK.md)
- [ ] **Relief** · `green-hills`, `woody-end-hills`

### The West of Middle-earth · west

- [ ] **Places · region** · `eriador`, `misty-mountains`, `gondor-region`, `rhovanion`
- [ ] **Water · coast** · `westlands`
- [ ] **Water · river** · `anduin`
- [ ] **Relief** · `misty`, `white`

### Eriador and the north · northwest

- [ ] **Places · region** · `shire-region`, `brandywine-bridge`, `old-forest`, `barrow-downs`, `weather-hills`, `weathertop`, `last-bridge`, `ford-bruinen`, `lindon`, `blue-mountains`, `tharbad`, `sarn-ford`, `moria`, `lorien`, `hollin`, `angmar`
- [ ] **Places · lake** · `evendim`
- [ ] **Places · sea** · `gulf-of-lune`
- [ ] **Water · lake** · `evendim-lake`
- [ ] **Water · river** · `lhun`, `bruinen`, `greyflood`, `hoarwell`, `glanduin`, `gladden`
- [ ] **Roads** · `great-east-road-eriador`, `greenway`
- [ ] **Relief** · `ered-luin`, `south-luin`, `hills-of-evendim`, `downs`, `weather`
- [ ] **Cover · forest** · `lindon-west`, `old-wood`, `wood-end`, `golden-wood`
- [ ] **Cover · tundra** · `forodwaith`

### Rhovanion and Rhûn · northeast

The shoreline and lower Running River follow Fellowship detail 2 (`Art_P537.jpg`), checked against the clearer Return reprint (`Art_P1573.jpg`). The Return overview and the southeast overlap confirm the southwest and southeast points and the bay between them. The isolated stippled patch interrupts the printed water strokes on the southeast side of the basin. The atlas represents it as a schematic island with an inferred shoreline. The surrounding nested strokes depict the water and inform the shoreline reading. The chart carries the Redwater confluence through to the mouth of the Running River, the only river reaching the Sea of Rhûn on these sheets.

- [ ] **Places · region** · `mirkwood`, `dol-guldur`, `erebor`, `iron-hills`, `grey-mountains`, `carrock`, `brown-lands`, `gladden-fields`
- [ ] **Places · lake** · `long-lake`, `sea-of-rhun`
- [ ] **Water · lake** · `rhun-basin`, `long-lake-water`
- [ ] **Water · river** · `running`, `carnen`
- [ ] **Roads** · `high-pass-road`
- [ ] **Relief** · `grey`, `iron`, `erebor`
- [ ] **Cover · forest** · `mirkwood-cover`

### Rohan and the western coast · southwest

- [x] **Coastal island and shore** · `tolfalas`, `tolfalas-coast`

- [ ] **Places · region** · `fangorn`, `rohan`, `isengard`, `fords-of-isen`, `helms-deep`, `white-mountains`, `dunland`, `anfalas`, `belfalas`
- [ ] **Places · channel** · `anduin-mouth`
- [ ] **Water · river** · `isen`
- [ ] **Cover · forest** · `fangorn-cover`
- [ ] **Cover · steppe** · `riddermark`

### Gondor and the east · southeast

- [ ] **Places · region** · `dead-marshes`, `dagorlad`, `morannon`, `udun`, `mordor`, `ephel-duath`, `ered-lithui`, `orodruin`, `barad-dur`, `emyn-muil`, `rauros`, `cair-andros`, `anorien`, `osgiliath`, `minas-morgul`, `ithilien`, `lebennin`, `near-harad`
- [ ] **Places · lake** · `nurnen`
- [ ] **Story locations** · `morannon-approach`, `approach-appendix`
- [ ] **Water · lake** · `nurnen-basin`
- [ ] **Water · river** · `entwash`, `harnen`, `anduin-east-branch`, `ethir-north`, `ethir-south`
- [ ] **Relief** · `emyn`, `ephel`, `lithui`, `ash-spur`, `orodruin-cone`
- [ ] **Cover · marsh** · `dead-marsh`, `nindalf`
- [ ] **Cover · steppe** · `gorgoroth`
