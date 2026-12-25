# First place mentions in the omnibus

**Private source index.** The [complete index](mentions.json) reveals which books mention which places. Keep it outside the reader bundle. Export only records through the reader’s last completed section. A record can point to dialogue, recollection, an account from elsewhere or the present setting. It establishes that the reader has encountered a place name. It cannot establish anyone’s position, a visit, a route, control of the place or the date of an event.

## Rebuild and check

Run `python3 scripts/index-mentions.py` from the atlas root to regenerate the file. Run `python3 scripts/index-mentions.py --check` to compare the saved file with a fresh extraction without writing. The generator uses Python 3.10 or newer and the project’s Node version. It reads the [local omnibus](</Users/aspadhy/Books/Fiction/Malazan Book of the Fallen/The Complete Malazan Book of the Fallen - Steven Erikson.epub>), [catalog](../library.ts) and [gazetteer](../geography.ts). An alternate path to the same EPUB can be passed with `--epub`.

The reviewed 2013 omnibus has ISBN 978-0-7653-7685-5 and SHA-256 `d571c2a62191912ca1efd1c037476059899d1b59a8a9d3d0a35f6bc31deaa920`. The generator checks the edition before applying any reviewed paragraph decisions. A different edition needs a new check of its section boundaries and ambiguous references. The stand-alone *Gardens of the Moon* used by the opening story cards numbers its paragraphs differently.

## Finding a passage

1. Select the volume by its catalog ID. Each array contains the first accepted geographic reference to each place in that volume, in reading order. The `place` field is a gazetteer ID, and `section` is a completed section ID in that volume.
2. Find that section in `OPS/toc.ncx` and follow its document target through the `OPS/package.opf` spine. The [edition order](edition-order.md) lists the split files. Continue counting across those files, including `afrontmatter005.html` for the opening Prologue. Exclude separate part dividers, maps, glossaries and other front or back matter.
3. Count XHTML `p` elements below `body` from one, in document order, resetting at each named reading section. Count blanks, dividers, verse and other skipped paragraphs so the locator stays independent of matching rules. The matching step considers narrative paragraphs and in-story datelines only. Chapter titles, epigraphs and their attributions cannot produce a match.

## Editorial choices

The [indexer](../../../scripts/index-mentions.py) matches whole gazetteer names, tries longer names first and normalizes whitespace, apostrophes, hyphens and soft hyphens. It accepts title case, capitals and the edition’s alternate capitalization of Y’Ghatan. It does not expand abbreviations or infer places from inhabitants. A newly added gazetteer name requires review before indexing.

For ambiguous names the indexer verifies the name in a specific reviewed paragraph. The review excludes the colour sense of Pale, verbs such as Walk and Strike, references to a population or title, and products or regiments named for a place. A city’s name inside a different forest, river or bay name cannot by itself establish the city. Unclear cases are omitted. “First” therefore means **first accepted geographic use in the indexed text**. A place may have appeared in a map, verse, different spelling or ambiguous line earlier.

## Verification

On 17 December 2026 a second pass used the HTML contents and a separate HTML paragraph parser to check all 263 sections and 126,929 paragraph positions. All 292 saved references contained the matching name at the recorded position. The arrays followed reading order, had unique place IDs per book and contained only `place`, `section` and `paragraph`. There were 74 distinct places and 118 sections with a first accepted mention. A section without a new record can still mention places already encountered.

The Raraku review added one location reference in each of nine volumes. In volumes 3 and 7 the index waits for a clear geographic use after earlier figurative or abbreviated references. The index records only the broad region. Its appearance gives no information about an oasis, specific terrain, occupation or later changes.

The [nine additional features](remaining-geography.md) contributed 23 references. All 269 previous records retained their exact positions and order. The matcher considers **Bluerose Sea** before **Bluerose**. The sole accepted reference to the town itself is *Reaper’s Gale*, Chapter 6, paragraph 284, which explicitly distinguishes the town from other settlements in the region. References to the province, mountains, inhabitants and goods do not qualify. A reference to the Gadrobi Hills likewise does not establish a city district.

| Volume | Unique places | Sections with a new mention |
| --- | ---: | ---: |
| Gardens of the Moon | 26 | 7 |
| Deadhouse Gates | 29 | 11 |
| Memories of Ice | 30 | 13 |
| House of Chains | 30 | 13 |
| Midnight Tides | 10 | 8 |
| The Bonehunters | 48 | 14 |
| Reaper’s Gale | 36 | 11 |
| Toll the Hounds | 31 | 11 |
| Dust of Dreams | 29 | 16 |
| The Crippled God | 23 | 14 |
