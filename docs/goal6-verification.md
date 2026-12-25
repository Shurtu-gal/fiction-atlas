# Middle-earth · first geographic atlas

**Historical baseline.** [Goal 6](archive/GOAL-6.md) is reopened for the [expanded visual and source review](archive/FIRST-PASS.md). The results below describe the earlier build.

[Source register and registration](../series/middle-earth/SOURCES.md) · [Reviewed data](../series/middle-earth/review.json) · [Local atlas](http://127.0.0.1:4173/?world=middle-earth)

The three local volumes have 74 positions including their starts. Their 17 printed map occurrences cover a Shire detail, the West at two scales in each volume and one local Gondor sheet. The atlas connects 80 neutral places, two releases of one inferred scene vicinity, 20 water shapes, 17 ridge controls and 11 ground-cover areas. The 12 settlement sites use illustrative architecture. The source review found no separate realm sheet in these editions.

The overview and quadrants now frame their own bounds. The neutral landscape is open. With clouds enabled, the Shire plate opens at the Prologue, the late map sections at the final reading position in each book and Return’s opening contour plate at its start. Earlier volumes count as read. Scene selection covers 14 observations, including a pair of comparison entries. Their shared dates are released only at Appendix B. Switching between the tracks holds the checkpoint and issues no new story request. Rewinding removes the dated tracks and closes the card.

The first visual check exposed a width jump along the Brandywine and a square patch on the slope above the Anduin. The updated imported renderer projects a continuous stroke, blends lighting at the patch boundary and grades occupied hillside lots. Verify all 14 river joins with the compiled water network. The 273 Malazan checkpoint files match the Goal 3 reference.

The first pass leaves minor roads, smaller settlements, more detailed city layouts and independent checks of every sheet to the later review. The widths of distant rivers are exaggerated for legibility. The large client bundle warning is still open.

The handoff release in `.review/goal6/verified-build/` has manifest digest `54c812dc5f808deaf9f4bc7960225f0947afd9b82a9ddda9d462517609d500a9`. The edition, production release, exact Malazan comparison and 176 unit checks passed. All 16 targeted production browser cases passed on the river update. The six Middle-earth cases passed again on the final hillside build, including the sheet and chronology rewind tests. Compare the 1280 and 680 pixel captures under `.review/goal6/blended-views/`.

## Reopened review · first matched descent

The Hobbiton approach now uses the Water and an unoccupied slope before the first chapter. The later view adds turf homes, lanes, garden walls and the field below the Hill. The first capture exposed a clipped grass edge near the Water. The wash now ends above the river.

Checked both widths (1280 and 680 by 850) with `tests/atlas-approaches.spec.ts` against the production preview. Inspected the world, region and close views in `.review/joint3/`. The checks include both directions of the release, removal of the prior detail, the correct series requests, four ground scans and browser rendering errors. `tests/approach-releases.test.ts` checks both series across all 347 reading positions, including carry-forward. The local bend and lane heights are illustrative. Smaller roads and the regional approach remain open. This is one site in the wider [first-pass review](archive/FIRST-PASS.md).

[Regional Shire comparison](../series/middle-earth/SHIRE-CHECK.md) · Six solid roads, the river mouth, the pool and the small northern stream are registered on the Prologue sheet. Both widths passed a held rewind from the inhabited approach. The corrected desktop camera keeps both ends of the bridge in frame. The printed lane and standing crossing remain separate from the story path.
