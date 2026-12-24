# Opening plate geometry baseline

Goal 8B baseline from the 20 opening checkpoints, with a source comparison for three sheets. The detailed review uses the local omnibus images identified in the [opening map inventory](book-plates.md) alongside the chart’s terrain and lettering data. Run `node scripts/audit-plate-geometry.ts` from the repository root against `dist`, or pass an alternate build directory. The script prints the inventory, the reviewed sheet-only breakdown and geometry probes. This file belongs to research and includes place names across the series.

## Three source comparisons

| Printed sheet | City pins | Town rings | Sheet only | Sheet-only breakdown |
|---|---:|---:|---:|---|
| 2.1 · Seven Cities | 13 | 0 | 35 | 31 settlement marks, 2 island or coastal names, 2 terrain names |
| 2.2 · The Karas Sea and the eastern coast | 3 | 0 | 42 | 25 settlement marks, 4 watercourses and 1 spring, 3 roads, 9 terrain or other sites |
| 7.1 · Western Lether | 7 | 9 | 44 | 32 settlement or small site marks, 10 coastal or water features, 1 island, 1 corridor |

**2.1 · Seven Cities (`OPS/rmap2.jpg`).** The world geometry contains the main Sepik and Monkan group, Dhebel, the Otataral separation, and the Clatar and Kokakal cuts. The chart samples are dry at the Sepik, Dhebel and Otataral Island anchors and wet at the Clatar and Kokakal anchors. The northern Brae names have sheet references without independently attributed landforms. A third Brae reading is uncertain. Bandiko Desert and Path’apur Mountains have sheet references. The source drawing shows Path’apur as a separate upland group southeast of Ehrlitan. An atlas destination exists for A’rath Forest, but its woodland density is zero at the anchor and none of the 149 integer-grid probes in its seven-unit vicinity has canopy density above 0.15. Olyphara Forest has a drawn canopy belt. The Caron Mountains guide is 35.7 chart units from the nearest authored mainland ridge spine. The Thalas and Jhena guide midpoints share the nearest broad spine, at offsets of 10.8 and 2.2 units respectively. These offsets measure support from the authored spines and the background can still have procedural relief. Major cities have pins, while settlements such as Hatra, Lothal and Taxila have sheet references. [Northern review](review-north.md) · [Source transcriptions](labels-north.md) · [Registration](northern-plates.md)

**2.2 · The Karas Sea and the eastern coast (`OPS/rmap3.jpg`).** The source shows a separate Sekala entry into the Karas Sea and a Vathar outlet near Ubaryd. Both have drawn channels and guides. The Sekala cut has 6.8 chart units of centreline and represents the short reach at the lake. The complete generalized west river carrying the Vathar guide has 56.3 chart units of centreline. The printed River P’atha, Tep River, Bakun River and seasonal Somo lack their own registered channels. Dryj Spring and the three printed neutral road names remain sheet references. The source distinguishes those roads from the changing march overprint. Existing Karas, Kundesh and Lador hills have regional guides. Gelor Ridge, the two oases and Vin’til Basin lack individually registered forms. The sheet references for villages such as Lador and Setren have no opening-map anchors. [Northern review](review-north.md) · [Source transcriptions](labels-north.md)

**7.1 · Western Lether (`OPS/rmap7.jpg`).** The compiled water network draws the Lether River, the Dracons Sea and the Bluerose Sea. The Pockface group is drawn as generalized islets and the group label legitimately spans water between them. Ridge Island has a separate source name without a one-to-one atlas outline. The later 9.1 printing has the same base drawing and repeats these limitations. Distinct water and shore features such as Mawkesh Strait, Moon Bay, Peaks Bay and Hyacinth Passage rely on the generalized Dracons margin. Reach Inlet and Fent Reach likewise lack their own shapes on the northern coast. Some destinations have enough support for approximate rings, including Jasp and Korasch. The settlement or small-site marks around the lower Bluerose shore and the Dracons margin include sheet-only Ouster, Obertull and Mawkesh. [Western review](review-west.md) · [Source transcriptions](labels-west.md)

## All 20 opening sheets

World and guide counts describe published opening data. City pins are included in world destinations, and town rings are included in regional guides. They record whether a point is available in the opening atlas. The terrain, the location of a particular label at a particular zoom, and the existence of a settlement footprint require separate checks. A sheet-only entry has no direct destination on that printing, and the same place can have a later discovery or an attribution on another sheet. The counts include repeat printings and indexed directions such as the Glass Desert arrow on 10.1. The opening index omits unreadable lettering and changing story or political symbols.

The baseline screen checks nine interior samples per regional water, river, canal, woodland or island guide. It flags unexpected land or water under a baseline or woodland density of 0.15 or less. Pockface Islands on 7.1 and 9.1 is an expected flag because the guide crosses its group’s water gaps. A zero flag count can coexist with missing physical geography, as on 2.1 and 2.2. Local plans, ridge shape, roads, coastal connections, settlement footprints and the exact source registration still require source and scene review.

| Sheet | World | Regional | Local | City pins | Town rings | Sheet only | Baseline flags |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1.1 Genabackis | 26 | 83 | 0 | 17 | 36 | 2 | 4 |
| 1.2 Darujhistan | 2 | 0 | 34 | 1 | 0 | 2 | 0 |
| 2.1 Seven Cities | 26 | 17 | 0 | 13 | 0 | 35 | 0 |
| 2.2 The Karas Sea and the eastern coast | 5 | 12 | 0 | 3 | 0 | 42 | 0 |
| 2.3 The Clatar Sea and Aren | 6 | 12 | 0 | 3 | 0 | 32 | 0 |
| 3.1 Genabackis | 26 | 82 | 0 | 17 | 35 | 2 | 4 |
| 3.2 Capustan | 1 | 0 | 17 | 1 | 0 | 0 | 0 |
| 4.1 Quon Tali and Falar | 19 | 8 | 0 | 12 | 1 | 2 | 0 |
| 4.2 Northwestern Genabackis | 12 | 30 | 0 | 7 | 10 | 26 | 0 |
| 4.3 Pan’arak Oasis · Raraku region | 1 | 0 | 0 | 0 | 0 | 9 | 0 |
| 5.1 Northern Lether | 4 | 15 | 0 | 3 | 6 | 12 | 0 |
| 5.2 Central Letheras | 1 | 0 | 19 | 1 | 0 | 1 | 0 |
| 6.1 Quon Tali | 15 | 13 | 0 | 7 | 1 | 17 | 1 |
| 6.2 Seven Cities | 26 | 18 | 0 | 13 | 0 | 34 | 0 |
| 6.3 Malaz City | 1 | 0 | 15 | 1 | 0 | 11 | 0 |
| 7.1 Western Lether | 13 | 26 | 0 | 7 | 9 | 44 | 1 |
| 8.1 Darujhistan | 2 | 0 | 34 | 1 | 0 | 2 | 0 |
| 8.2 Coral and its surroundings | 1 | 1 | 0 | 1 | 0 | 5 | 0 |
| 9.1 Western Lether | 13 | 26 | 0 | 7 | 9 | 44 | 1 |
| 10.1 Kolanse | 4 | 8 | 0 | 1 | 4 | 3 | 0 |
