# Names on later maps

**Internal evidence through volume five.** [Sheet comparisons](MAP-CHECKS.md) · [Primary register](review.json) · [Search tool](../../importer/plate-mentions.py)

Of 98 place records, 28 now cite a plate first printed after book one. I checked their names in the earlier narrative sections of the five numbered local editions. Nineteen have a matching passage before their first registered plate. The remaining nine need a separate check of earlier labels, alternative spellings, inflections, prose descriptions and references outside the chapter files.

The current open-world setting makes these physical names searchable ahead of the corresponding book maps. A label available under that setting does not establish discovery, an exact location in the text, a visit or a chapter-safe local plan. Treat this release audit as open. Before tightening a label, check the original North and South plates for earlier marks and keep a name-only mention separate from the first supported position. Check search, cloud discovery, map labels, source cards and transitions before, at and after release. Carry evidence from previous volumes.

## Earlier plate confirmed

The original 29 candidates included the Frostfangs. In the first North plate (`00001.jpg`, 557 × 819), the name descends diagonally along the mountain symbols immediately right of the title, west of the Haunted Forest. The atlas now anchors the range on those southern peaks, broadly around source pixel (230, 70), and includes it on the first opening map. The northern inset in book three remains a second witness. The book two report in `clash-of-kings-28.html` ¶198 is later evidence about the range. No reported position belongs on the opening sheet.

## Earlier mentions checked against the prose

The book number follows local library order. Paragraphs count HTML paragraph elements from one. File numbers refer to `game-of-thrones-NN.html` in volume 1, `clash-of-kings-NN.html` in volume 2 and `OEBPS/Text/Mart_9780553897876_epub_cNN_r1.htm` in volume 3.

| Names | Volume, chapter, file, paragraph | What this occurrence supports |
| --- | --- | --- |
| Valyria | 1 · 2 · 06 · ¶17 | Origin of an object. |
| Pentos | 1 · 3 · 07 · ¶4 | Scene setting. |
| Braavos | 1 · 3 · 07 · ¶16 | Recalled former residence. |
| Myr, Tyrosh, Qohor, Volantis, Lys | 1 · 3 · 07 · ¶17 | Recollected travel order without a measured course. |
| The Summer Sea | 1 · 6 · 10 · ¶87 | A coastal association. |
| Norvos | 1 · 20 · 24 · ¶8 | Origin of goods. |
| Lorath | 1 · 54 · 58 · ¶11 | Geographic comparison. |
| Slaver’s Bay, Meereen | 1 · 61 · 65 · ¶15–16 | Discussed destinations. |
| Yunkai, Astapor | 2 · 12 · 17 · ¶4 | Named ports under discussion. |
| Craster’s Keep | 2 · 23 · 28 · ¶13 | An approach, with the place still ahead. |
| Fist of the First Men | 2 · 34 · 39 · ¶1 | A named landform in sight. |
| Stepstones | 3 · 19 · 19 · ¶84 | A report. |
| The Shivering Sea | 3 · 54 · 54 · ¶136 | Recounted sailing past Skagos. |

## No earlier literal match

- **Beyond the Wall, volume 3** includes Hardhome and Thenn. Check especially whether an earlier term refers to a person or a valley.
- **Valyria, volume 3** includes Mantarys, Tolos, Gulf of Grief, Naath and Sothoryos.
- **The Free Cities, volume 5** includes Andalos and the Flatlands.

## Reproduction

Run `python3 importer/plate-mentions.py series/asoiaf/review.json` with the local library available. The command reads the registered section files inside each EPUB and prints JSON locators. It folds case, normalizes curly apostrophes, drops a leading article and uses whole words. It leaves the editions and atlas data unchanged. Exact matches are candidates for human review. Neither a hit nor a miss sets the release date automatically.
