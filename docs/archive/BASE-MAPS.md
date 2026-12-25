# Goal 2 · Physical maps of four worlds

> Historical record. The [current handoff](../../HANDOFF.md) supersedes these goals, budgets and deadlines.

**First review ready.** [Open the local map comparison](../../.review/maps-2/index.html) in a browser. Drag the divider, use the arrow keys or switch between Before and After. Each world has an overview and an enlarged region at desktop and split-window sizes. The comparison includes permanent geography. The optional reading screenshots contain *Gardens of the Moon* material through Chapter 2.

### What to inspect

| World | Changes in this pass | Open questions |
| --- | --- | --- |
| [Malazan](../../series/malazan/SEVEN-CITIES.md) | Seven Cities has facing bays, straits, island groups, distinct lowlands, wooded belts and five checked outlets. Six label paths now follow their features more closely in Seven Cities, Quon Tali and Genabackis. | Smaller settlements on the sheets, the eastern interior and southern islands still need review. Western Lether and the other continents need comparable work. |
| [Inheritance](../../series/inheritance/MAP-CHECKS.md) | Follow the skerries and Spine, the Toark crossing, northern forest openings, Hadarac and the Beor valleys. The northern and eastern edges now fade where the map ends. | The eastern and southern limits remain open. Compare the forest density and the relative scale of the Beors with the wider Elëa references. |
| [Middle-earth](../../series/middle-earth/SOURCES.md#physical-geography-first-review) | The western bays and estuaries, central ranges, woods, Anduin tributaries and southern coast were re-registered. | Survey margins still show at the northern and southern sheet limits. Earlier ages and distant lands require separate evidence and frames. |
| [A Song of Ice and Fire](../../series/asoiaf/EASTERN-EDGE.md) | The large masked corner east of the novel sheets now contains the extended Essos mainland, eastern range, Jade Sea and island passages. Compare the western inlets, Valyrian shores and inland lakes too. | The far east is compressed to fit the chart. Sothoryos and Ulthos have separate open limits. Full continental outlines are unresolved. |

The relief combines ridge axes, shaded slopes, simulated drainage and bank colour. The shapes between surveyed points and the heights are illustrations. The comparison uses the same camera coordinates for each pair, so a revised coastline can move within the frame. The tests protect ports, river mouths, crossings and narrow capes. The label audit still flags the Pockface Islands because the group name crosses its channel. The registration test checks the two land spans and the gap.

**Mobile landmark.** Moon’s Spawn is an original 3D model hovering above the active relief with a separate ground shadow. It appears at four direct observations. The atlas changes its position by reading checkpoint and leaves gaps between sightings. Its visual scale and offsets are schematic. The [internal evidence table](../../series/malazan/source-audit.md#moons-spawn-observations) contains later spoilers.

### Repeating the review

Use a local dev server for baseline `84b3b6d` on port 4256 and the current build on 4257. Both builds need their own generated atlas files. Run the following from the revised checkout.

```sh
node scripts/base-map-review.mjs before 4256
node scripts/base-map-review.mjs after 4257
node scripts/compare-base-maps.mjs
```

The first two commands run the actual chart renderer without a reading snapshot. The third checks frame, pose, image dimensions and changed image bytes for all 16 pairs. Open the HTML locally. The gallery, captures, source studies and local copies of the reference maps stay outside version control. To include the optional reading examples, run `ATLAS_MAP_REVIEW=1 npm run test:e2e -- tests/mobile-landmark.spec.ts` before generating the comparison page.

The next review should prioritise the unfinished areas in all four maps, especially abrupt survey limits and the scale of the eastern chart. City reconstruction, the shared surface materials and full story extraction remain separate work.

### Verification at the review stop

The production build passed with a bundle-size warning. The full unit run passed 317 tests. Across the focused Playwright runs, 75 distinct cases passed including reruns after corrections. The last citation adjustment passed the four approach tests and four focused browser cases. A direct physical pin retains its bibliographic citation. The corresponding sheet enters search at its own reading checkpoint. The split-window reading example pans towards the floating landmark.

Chrome verified all 16 pairs, mouse dragging and keyboard control. The isolation check denied 12 private paths and checked 999 production files. These checks cover the selected journeys and captures. Most individual sheets and reading positions still need visual review.

## First review brief

Improve all four worlds together. Start from the registered plates and private visual studies. Show coherent coastlines, river systems, mountain ranges, lowlands and forests at world and regional scales. Keep the geography readable with city models, text, routes, detailed surface materials and clouds switched off. In the reading view, include Moon’s Spawn as a mobile landmark only where sightings support it.

Use a shared-workspace starting balance of 6,084.9 credits. Stop near 5,484.9 for review. That spend is part of the 2,000 credits for this goal. Other concurrent work can also move the meter. Wait for the reader before using the remaining allocation. Keep city reconstruction, material production and story extraction separate.

## Evidence and checks

- Capture the same camera, canvas and window size from the original build at `84b3b6d` and the revised build. Compare each world and an enlarged region at 1280 × 800 and 680 × 800. Inspect ordinary reading navigation separately.
- Register broad physical extensions independently of chapter evidence. Preserve uncertainty at the edges of surveyed land, and keep other eras and realms separate. Check upstream and downstream connections as well as small islands and peninsulas.
- Test a rewind, a world change and an uninterrupted descent. Inspect geometry and overlays for surviving later information. Check the private archive stays out of the reader bundle.
- Record what changed and the remaining geographical questions per world. Save the captures in the ignored local directory `.review/maps-2/`.
