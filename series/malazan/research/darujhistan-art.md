# Darujhistan at three scales

## What the map can support

I checked the city plan in the local omnibus at `OPS/rmap1.jpg` against the [city lettering inventory](labels-city.md), the [split-sheet registration](../registration/README.md) and the [opening scene references](../opening-evidence.md). The registration notes describe the error in the fit. The printed compass points diagonally across the city plate. The atlas keeps the existing waterfront and hill controls and uses north-up orientation on the parent chart. The schematic city is enlarged for reading. Its streets cannot be used to measure distances on the campaign plate.

The campaign sheet places Darujhistan on the southeastern shore of Lake Azur. Its chart mark at [708, 232] stays tied to the wharf at [52, 32] on the local sheet. The Gadrobi Hills are an approximate area east of the city, centred on [715, 232] on the campaign chart. The local scale of 0.103 puts the eastern wall at chart x=714.386. On the regional close view, the lettering follows the eastern ridge within the mapped area. The Gadrobi District belongs inside the western wall. The Raven Hills are beyond the southern roads.

The opening map in *Gardens of the Moon* and map 1 in *Toll the Hounds* share the city diagram. Eight previous index entries now locate the corresponding portion of the diagram. The [lettering data](../labels-city.ts) gives the guide points. The atlas shows a reference to the printed sheet when the selected book includes it.

| Feature | Evidence on the city diagram | Precision |
| --- | --- | --- |
| Mole | Breakwater projecting from the northeastern shore | Direction and bend |
| Lighthouse | At the lakeward end of the mole | End of the structure |
| Second Tier Wall | Curved divider between the lakefront and the southern districts | Approximate course |
| Third Tier Wall | Western edge of the Estate District | Approximate course |
| Cutter Lake Road | Southwestern approach near Cuttertown | Direction only |
| Jatem’s Worry | Road extending east past the Estate District | City approach only |
| Arms Quarter | Key 1 by the Second Tier Wall | Neighbourhood |
| Warden Barracks | Key 2 in the Daru District | Neighbourhood |

## Physical and story layers

The physical scene uses the existing Blender elevation grid. The renderer builds quays, piles, craft, walls, gardens, towers, stepped terraces and houses on the sampled surface. Roof colours, domes, small lanes, floor counts, the number of vessels and the outlines of individual houses are illustrative. Their shapes carry no affiliation or plot state. The [surface credits](../../../assets/materials/README.md) describe the scans.

The Chapter 5 sightline needs both a released source and an explicit request from the reader. The standalone edition's scene 2, paragraph 41 supports a view from the wharf up through the tiers toward Majesty Hill. Paragraphs 61–63 support the relative position of the other hill, nearby roofs and the elevated belfry. Scene 1, paragraphs 5–8 concern the southwestern approach. The gate and river crossing are shown as permanent structures. The circumstances and names of these sightings remain gated. The view direction is illustrative.

## Checks

The [spatial tests](../../tests/city-sculpture.test.ts) compare the outer wall with the hills and check positions of the printed labels. The [terrain test](../../tests/terrain-relationships.test.ts) casts rays onto the rendered triangles to confirm the ascent. The [browser tests](../../tests/camera-goal1.spec.ts) cover compass bearing, framing, regional lettering, texture requests, the explicit sightline and a rewind.
