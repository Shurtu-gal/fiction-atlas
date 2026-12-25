# Names on later maps

**Internal evidence through volume five.** [Sheet comparisons](MAP-CHECKS.md) · [Primary register](review.json) · [Search tool](../../importer/plate-mentions.py)

Of 99 place records, 28 cite a plate first printed after book one. The five numbered local editions supply 19 earlier name references for those places and two earlier geographic settings. The release distinguishes the printable name and a searchable text mention from a geographic anchor. Neutral terrain can remain visible at the opening. A mention supplies a locatable source reference while the map marker and jump target await placement. The first registered plate releases the anchor at its volume’s opening except for the two settings below. Coordinates remain schematic.

The 14 registered map occurrences match the ten private images by content. This batch uses the existing North and South transcriptions, including the earlier Frostfangs correction. An independent inventory of every label on those images remains open. The independent Valyria registration and browser checks of map labels, search, jump targets, cloud discovery and source cards at both widths also remain open.

## Earlier plate confirmed

The original 29 candidates included the Frostfangs. In the first North plate (`00001.jpg`, 557 × 819), the name descends diagonally along the mountain symbols immediately right of the title, west of the Haunted Forest. The atlas now anchors the range on those southern peaks, broadly around source pixel (230, 70), and includes it on the first opening map. The northern inset in book three remains a second witness. The book two report in `clash-of-kings-28.html` ¶198 is later evidence about the range. No reported position belongs on the opening sheet.

## Earlier mentions checked against the prose

The book number follows local library order. Paragraphs count HTML paragraph elements from one. File numbers refer to `game-of-thrones-NN.html` in volume 1, `clash-of-kings-NN.html` in volume 2 and `OEBPS/Text/Mart_9780553897876_epub_cNN_r1.htm` in volume 3.

| Names | Volume, chapter, file, paragraph | What this occurrence supports |
| --- | --- | --- |
| Valyria | 1 · 2 · 06 · ¶17 | Origin of an object. |
| Pentos | 1 · 3 · 07 · ¶4 | Scene setting. The same chapter supports an approximate placement. |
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

## Earlier geographic settings

| Place | Volume, chapter, file, paragraph | Geographic support |
| --- | --- | --- |
| Pentos | 1 · 3, Daenerys I · `game-of-thrones-07.html` · ¶10–15 | The scene situates Pentos on a bay and places the Free Cities on the eastern side of the Narrow Sea. Release the schematic city anchor when the chapter is complete. |
| Braavos | 4 · 6, Arya I · `feast-for-crows-11.html` · ¶21–46 | The sailing approach identifies the entrance, harbor and surrounding island setting. Release the schematic anchor at this scene’s checkpoint. The chapter also supports the separately cited approach model. The printed Free Cities sheet arrives in volume 5. |

## No earlier literal match

- **Beyond the Wall, volume 3** includes Hardhome and Thenn. The wider local scan included Hard Home, hard-home, Thenns and Thennish. A term for a people would need evidence tying it to the valley before using the geographic record.
- **Valyria, volume 3** includes Mantarys, Tolos, Gulf of Grief, Naath and Sothoryos.
- **The Free Cities, volume 5** includes Andalos and the Flatlands.

The wider scan included spine members outside the registered narrative sections, plus spelling variants for Mantarys, Tolos, Sothoryos and the Flatlands and demonyms for Naath. No match in an earlier volume changed these nine release decisions. A separate geography check could assess unnamed prose descriptions, particularly the seas and succession of ports. The Rhoyne is named in volume 1, chapter 7 (`game-of-thrones-11.html` ¶29). Its current atlas entry is a drawn river course, so the name and traced course remain at the Free Cities chart. This batch adds no prose-only river records.

## Reproduction

Run `python3 importer/plate-mentions.py series/asoiaf/review.json` with the local library available. The command reads the registered section files inside each EPUB and prints JSON locators. It folds case, normalizes curly apostrophes, drops a leading article and uses whole words. It leaves the editions and atlas data unchanged. Exact matches are candidates for human review. Neither a hit nor a miss sets the release date automatically.
