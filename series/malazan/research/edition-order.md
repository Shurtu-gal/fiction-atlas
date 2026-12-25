# Reading order in the ten-book omnibus

The [local omnibus](</Users/aspadhy/Books/Fiction/Malazan Book of the Fallen/The Complete Malazan Book of the Fallen - Steven Erikson.epub>) is the 2013 Tom Doherty Associates edition, ISBN 978-0-7653-7685-5. Its package metadata uses the title *The Malazan Empire*. The ten volume headings in the contents identify the novels in this collection.

I checked the exported [catalog](../library.ts) against both `OPS/toc.ncx` and `OPS/toc.html` on 17 December 2026. The two tables agree on all 380 labels and file targets from the first book heading onward. Their targets follow the order of the 416 documents in the `OPS/package.opf` spine. All 263 reading sections match the catalog, including 244 numbered chapters, nine prologues and ten epilogues.

The spine positions below count from one, including the omnibus cover. They identify the first and last named reading sections. Intervening part dividers and other unnumbered pages remain in the EPUB.

| Book | Volume | First section | Chapters | Last section | Sections | Spine positions |
| ---: | --- | --- | ---: | --- | ---: | --- |
| 1 | Gardens of the Moon | Prologue | 24 | Epilogue | 26 | 14–47 |
| 2 | Deadhouse Gates | Prologue | 24 | Epilogue | 26 | 55–84 |
| 3 | Memories of Ice | Prologue | 25 | Epilogue | 27 | 93–123 |
| 4 | House of Chains | Prologue | 26 | Epilogue | 28 | 132–167 |
| 5 | Midnight Tides | Prologue | 25 | Epilogue | 27 | 176–210 |
| 6 | The Bonehunters | Prologue | 24 | Epilogue | 26 | 219–249 |
| 7 | Reaper’s Gale | Prologue | 24 | Epilogue | 26 | 257–288 |
| 8 | Toll the Hounds | Prologue | 24 | Epilogue | 26 | 297–326 |
| 9 | Dust of Dreams | Prologue | 24 | Chapter 24 | 25 | 336–364 |
| 10 | The Crippled God | Chapter 1 | 24 | Epilogue II | 26 | 372–411 |

## Boundaries that affect progress

- A saved reading position pairs a volume ID with a section ID. The reader’s initial state, `start`, precedes the first section in each volume. The catalog lists only sections a reader can finish. Each chapter uses its ordinal, for example `chapter-1`. The first eight volumes use `epilogue` for their single ending.
- *Gardens of the Moon* splits its Prologue across `aprologue.html` and `afrontmatter005.html`. The checkpoint follows both files. *The Bonehunters* splits Chapter 7 across `ch07` and `ch07a`. *Reaper’s Gale* splits Chapter 24 across `ch24`, `ch24-1` and `ch24a`. These continuation files have no new chapter heading.
- *Dust of Dreams* places `part02chapter15.html` between Chapters 14 and 16 in the third part. The two contents lists and the spine agree on Chapter 15 there. Chapter 24 leads directly to the next volume.
- *The Crippled God* opens with an epigraph in the front matter and begins its numbered reading sequence at Chapter 1. Files `cha23` and `cha24` continue Chapters 23 and 24. The two final headings are Epilogue I and Epilogue II, with IDs `epilogue-1` and `epilogue-2`. The unheaded closing page `bm03` has no independent contents entry.
- Named part divisions and unnumbered verse pages belong to the following reading section for progress purposes. The picker omits their titles, along with front and back matter. An indexed reading boundary alone says nothing about which story details have been annotated.
