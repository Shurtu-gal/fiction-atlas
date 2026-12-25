# Inheritance Cycle · first geographic atlas

**Historical baseline.** [Goal 5](archive/GOAL-5.md) is reopened for the [expanded visual and source review](archive/FIRST-PASS.md). The results below describe the earlier build.

[Source register](../series/inheritance/SOURCES.md) · [Reviewed data](../series/inheritance/review.json) · [Local atlas](http://127.0.0.1:4173/?world=inheritance)

The four numbered editions give 267 narrative sections, two separate recaps and four starts. The importer verifies each source member and paragraph boundary. A reading position does not imply full story coverage. There are 62 physical places, seven chapter-specific records including a repeat farm location, 27 water shapes, 16 ridge controls, three ground-cover areas and 19 selected observations. The 37 settlement locations have illustrative layouts. No independent street plan was found.

A cross-check of the seven usable plate images identified two panels repeated across three books, with one joined overview. The remaining volume, *Eldest*, has empty map placeholders. It uses the previous chart with the original source attributed. The [opening trial](goal4-verification.md) is preserved in its private build. The new full chart replaces the western crop. The valley, coast and islands were checked at the two reading widths. Inspect the northern woods, the Spine, the river at Belatona and the selected opening scenes in `.review/goal5/verified/`.

The handoff build is in `.review/goal5/verified-build/`. Its manifest digest is `232017a9cab6ba2cc01ff1932cc2ebb584344ddfca1cd261624afb83f96a64c5`. The edition check, release check, 173 unit tests and 14 targeted production browser cases passed. All 273 Malazan checkpoints matched the saved build. The 273 Inheritance positions were checked by the compiler and release audit. Browser checks sample each volume at start, a reveal, a rewind and the end. A separate test checks that each mapped city is on dry land and each lake anchor is wet. The Edda and Az Ragni meet by Hedarth. The Ninor, Jiet and western Toark touch their intended waters.

The artwork is a first pass. At the closest zoom the chart ink changes colour where the river passes into the terrain shader. Forest crowns still have a simplified silhouette. Goal 8 covers story depth, 8B checks each geographic relationship and 9B covers final materials and performance. The Vite bundle warning remains open.

## Reopened review · first matched descent

The forest view now opens a glade at the end of chapter 26 of *Eldest*, then introduces the high lodging after chapter 27. A previous composition obscured the dwellings behind foreground trunks. The new sightline keeps both forms visible.

Checked both widths (1280 and 680 by 850) with `tests/atlas-approaches.spec.ts` against the production preview. Inspected the world, region and close views in `.review/joint3/`. The checks include both directions of the release, removal of the prior detail, the correct series requests, four ground scans and browser rendering errors. `tests/approach-releases.test.ts` checks both series across all 347 reading positions, including carry-forward. The outer edge of the 3D trees is still too regular at regional distance. The separate clearing and other settlements remain open. This is one site in the wider [first-pass review](archive/FIRST-PASS.md).

[Regional forest comparison](../series/inheritance/FOREST-CHECK.md) · The cover now uses ten areas. The close forest blends outward through a ring of instanced crowns, with vegetation constrained by water and the forest boundary. Inspected the regional and close views, then reran release and rewind cases at both widths. The independent forest outline tests include the open notch and southern copses. The mountains at the eastern forest rim remain open.
