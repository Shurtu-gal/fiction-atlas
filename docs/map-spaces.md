# One atlas, several map spaces

The series owns the reader’s progress. Each geographical drawing has an independent position, scale, era, source and release point. A single book can contain several maps, and one location can have several historical plans.

## Placement rules

| Source evidence | Presentation | Example or test |
| --- | --- | --- |
| Several matching landmarks in the same geography | Fit a regional sheet to the existing coastline. Verify scale and orientation with a held-out landmark. | Northern Lether in *Midnight Tides* fits Dresh, Trate and Katter Bight. The coast and islands remain continuous. |
| Same physical site in another era | Use the existing world anchor. Label the historical source and release changed details separately. | Li Heng uses an earlier plan. Coral gains a later plan with the eighth book. |
| Two realms with supported correspondence | Keep separate layers. Preserve the focus only inside the validated overlap, with independent discoveries and a link back. | The Roshar reference offers a useful design pattern. Do not assume that every point corresponds. |
| An independent realm established by a source | Assign its own drawing space, bounds, measurements, camera and discovery. A link needs evidence at both ends. | Test in Middle-earth where the selected editions supply such evidence. An old map alone does not establish a separate realm. |
| World attachment uncertain | Use an unplaced local sheet. Record the uncertainty. No guessed world pin, shared distance or implied cosmology. | Kharkanas is a historical city inset. Kurald Galain and the Thel Akai, Jaghut and Tiste sheet have no verified global transform. |

## Reader experience

Use one canvas and the existing search and overview controls. Show the sheet title and source era. When there is a local plan without an anchor, search can open it after its safe checkpoint. Always keep the previous overview framing. A world with an unmapped neighbour gets no invented arrow. A journey through several spaces consists of separate local legs and, only when supported, a labelled transition. A claimed passage and a witnessed crossing have different certainty.

## Proposed navigation and data

Keep the current map title as the entry to a compact list of known maps. Offer **Enter** at a supported crossing and **Back to previous view** inside a linked space. Preserve position, zoom, tilt, rotation, selection and time on return if still safe. A map with no known crossing can open from search without implying that the reader travelled there. If a realm is only mentioned, show the account as text until there is enough evidence to draw it.

The current shared importer has one space, era and calendar per review. Keep that as the default for existing packs. Add a registry of maps with independent bounds, terrain, cameras, cloud masks and source references. Store optional links with endpoints, confidence, first safe chapter, valid era and any proven area of overlap. Keep state and assets keyed by series, map, era and safe snapshot. Permit an anchored overlay only within its verified footprint. Outside it, open the other map in its own frame.

Treat a tunnel or passage between spaces as a link with local legs. Allow uncertainty at either end. A shared place name, an older date or two similar silhouettes cannot establish the link. A different age of the same land belongs in History when the correspondence is known. When registration fails, keep the earlier sheet independent and explain why.

## Import and validation

1. Namespace each drawing by series and map ID, and each depiction by era. Store the source and first safe checkpoint for each proposed link. Keep the time depicted separate from reader release.
2. Preserve unmatched material during review. A place with no supported world location can still have a useful plan. Do not deduce a shared scale from two similar names or overlapping numeric bounds.
3. Test the same coordinates in two spaces. A reveal in one must leave the other’s cloud mask, labels, camera and spatial search unchanged. A route must never draw a straight line through unrelated coordinate systems.
4. Rewind during descent and during an asset load. Remove the newly hidden sheet, its name, connections, changed geometry and cached selection. A stale result must not reopen it.
5. Use the three agreed opening sequences to build and verify the importer. Middle-earth is the first requested series for testing these distinctions beyond Malazan. Reserve the Stormlight books for the final trial after the Goal 9B artwork check. At that point choose the smallest passage and map pair that establish two spaces and a connection, or report what remains unverified. Do not retrofit the engine to that example before recording the result.

## Current evidence

The [catalogue](../series/malazan/research/map-catalogue.md) distinguishes global, historical and unregistered sheets. [Browser tests](../tests/historical-plans.spec.ts) exercise the historical inset and Coral on either side of their gates. The remaining multi-realm import and final-trial checks are scheduled work.
