# Fiction Atlas — Professional cartography and 3D landscape redesign

## Your role

Consider yourself the lead expert responsible for creating an exceptional interactive fantasy atlas.

Approach this project with the combined expertise of a professional cartographer, GIS specialist, terrain artist, environment artist, architectural modeller, real-time graphics engineer and interactive product designer.

Exercise independent professional judgment. Challenge my assumptions, investigate weaknesses in the existing implementation and recommend better approaches wherever warranted.

Quality is paramount. Think deeply about the underlying problem.

I want a deeper version of this project, not a bigger one.

## Existing project

Repository: /Users/aspadhy/personal/fiction-atlas/
Branch: v3-multiseries

Start by reading:

- AGENTS.md
- HANDOFF.md
- references/references.md
- references/images/
- README.md

Existing planning brief:
https://chatgpt.com/space/page_b80e42ecdef0819187a5bd526a659c25

A substantial private research archive already exists in research/.

Previous goals and roadmaps under docs/archive/ are historical. Do not inherit their budgets, deadlines, approvals or execution instructions.

Inspect the actual application, its source code, rendering pipeline, geographical data and existing visual comparisons.

The current atlas is functional, but I am dissatisfied with its visual and geographical quality across all four worlds.

Previous implementation decisions are open to reconsideration.

## The objective

Create a beautiful, geographically convincing, continuously navigable illustrated 3D fantasy atlas covering:

1. Malazan
2. The Inheritance Cycle
3. Middle-earth
4. A Song of Ice and Fire

The experience should feel like exploring a living, illustrated world.

From a distant view, I should see coherent geography, beautiful cartography, natural terrain and readable geographical relationships.

As I zoom in, increasingly detailed landscapes, forests, waterways, settlements, architecture and landmarks should emerge naturally.

The world should remain spatially consistent throughout.

## Existing references and findings

The research is complete for this pass. The sources and maps below are already indexed in references/references.md. Work from those saved local inputs and the existing series data. The original website addresses are provenance only. Do not revisit sites, redo the research phase or parse EPUBs.

### A Song of Ice and Fire

These are important visual and geographical references.

Speculative map:
https://www.sermountaingoat.co.uk/map/versions/speculative_map.jpg

Natural terrain:
https://www.sermountaingoat.co.uk/map/versions/map_natural.jpg

Without labels:
https://www.sermountaingoat.co.uk/map/versions/map_no_labels.jpg

Canon-only variant:
https://www.sermountaingoat.co.uk/map/versions/map_canon_only.jpg

Interactive map:
https://quartermaester.info/

Timeline:
https://www.sermountaingoat.co.uk/timeline/index.php

Secondary reference for novel information:
https://westerosatlas.com/en/houses

Published world map:
https://www.fantasticmaps.com/2013/03/official-world-map-of-a-song-of-ice-and-fire/

The four JPEGs are already available locally.

Reconcile the published geography with the speculative map. Use plausible speculative terrain and landscape details wherever appropriate.

Avoid excessive academic precision over minor differences. Correct discrepancies that materially affect geography, scale or the reader's understanding.

Give eastern Essos appropriate geographical space. Examine the entire world, including its northern, southern and eastern boundaries.

### Inheritance

Primary visual reference:
https://www.reddit.com/r/Eragon/comments/11r6k1t/map_of_alaga%C3%ABsia_v20_from_the_upcoming/

Important local references:

- references/images/alagaesia-relief.png
- references/images/alagaesia-routes.png
- references/images/alagaesia-illustrated.png
- references/images/alagaesia-landscape.png
- references/images/ellesmera.png
- references/images/urubaen.png

For now, focus exclusively on Alagaësia. Do not expand to the entire planet of Elëa.

Study the dramatic contrast between the Spine, Du Weldenvarden, Hadarac Desert, Beor Mountains, coastal regions and interior plains.

The annotated route map is useful for future journey and chronology research.

### Malazan

https://worldofmalazan.com/

https://www.malazanmaps.com/

https://malazan.fandom.com/wiki/Malazan_world

Use the existing published plates, world reconstructions, research archive and artwork.

Give every continent proper attention, including Quon Tali, Seven Cities, Lether, Assail, Korel, Jacuruku and the surrounding islands.

World of Malazan informed the chapter navigation, journeys and treatment of uncertainty.

Preserve the idea of mobile landmarks such as Moon's Spawn floating above the world and changing location according to supported chapter evidence.

### Middle-earth

Important local reference:
references/images/westlands-parchment.png

Existing Middle-earth sources:

https://ardaencyclopedia.com/

https://lotrproject.com/map/

https://www.micahvanderlugt.com/middle-earth-3d

https://www.micahvanderlugt.com/middle-earth

Use the established lessons on contours, mountain systems, vegetation, elevation, labels, timelines and age-specific geography.

Consider how different ages and realms should be represented without incorrectly combining incompatible geographical periods.

### Additional design references

https://designed-to-scale.vercel.app/#/pubsub/1

Draw on its crisp 3D artwork, composition, silhouettes, grounded shadows and visual clarity.

https://roshar.17thshard.com/#/en-US

Draw on its interactive cartography, information presentation, timelines and realm relationships.

https://www.shadertoy.com/view/ldScDh

Draw on its terrain and surface detailing. Avoid copying its shader or adopting unnecessarily expensive procedural rendering.

Also consider Swisstopo's relief cartography, River Runner's camera navigation and other high-quality interactive maps.

These references establish a quality benchmark. Develop an original visual identity for Fiction Atlas.

## Start now — Rebuild the base maps

This is the highest priority.

First establish whether our existing geographical representation and terrain generation can achieve the desired quality.

Investigate:

- Map projections and geographical proportions.
- Artificial map boundaries and rectangular survey limits.
- Coastline accuracy and natural irregularity.
- Continental shelves and shoreline contours.
- Mountain chains, branching ridges, foothills and valleys.
- River networks, tributaries, lakes and estuaries.
- Forest density, biome distribution and natural transitions.
- Deserts, wetlands, farmland, grasslands and snow.
- Geographical labels, roads, passes and settlements.
- Consistency across world, regional and local scales.

The current atlas sometimes makes the edge of a source map resemble a coastline. Resolve this at the geographical and rendering level.

Use creative freedom to complete landscapes using the strongest available evidence.

Consider whether a professionally authored terrain pipeline using GIS data, heightmaps, elevation fields, vector geography, terrain masks and offline terrain generation would produce a substantially better result.

Evaluate the existing renderer against alternatives.

You have freedom to replace inadequate systems while preserving valuable existing work.

Every world should look compelling with buildings, characters, routes and labels disabled.

## Later — Textures, vegetation and rendering

Once the underlying geography is convincing, improve its surface detail.

The intended artistic direction is:

- World view — beautiful illustrated cartography with readable relief.
- Regional view — painterly, dimensional miniature landscapes.
- Close view — detailed materials, believable architecture and realistic lighting.

See references/images/darujhistan-styles.png for the previous three visual directions.

Investigate appropriate use of:

- High-quality texture libraries.
- Procedural noise and texture variation.
- Normal, roughness and height mapping.
- Ambient occlusion.
- Soft directional and contact shadows.
- Terrain material blending.
- Vegetation scattering and instancing.
- Subsurface scattering for foliage where useful.
- Water reflections, depth, foam and refraction.
- Atmospheric perspective.
- ACES filmic tone mapping.
- Texture compression and progressive detail.

Choose techniques according to their visual benefit and performance cost.

Use Blender, QGIS, GIS tools, shaders, existing local textures and models wherever useful.

Free assets are permitted under compatible CC0, CC BY, CC BY-SA and CC BY-NC terms for this private, noncommercial project. Verify their individual terms and retain attribution records.

No purchases or subscriptions.

## Later — Architecture and models

Develop a shared architectural and material library while preserving each world's cultural identity.

Use published city maps, prose, artwork, fan reconstructions and 3D model studies to understand each important settlement.

Examples include Winterfell, King's Landing, Ellesméra, Urû'baen, Minas Tirith, Rivendell, Darujhistan, Letheras and Malaz City.

These are examples. Apply the same level of professional attention throughout all four worlds.

A castle should have the scale and structure of a castle. A forest settlement should emerge from its woodland. A harbour city should have a believable relationship with its coast, docks and roads.

Important settlements should remain distinguishable even when textures are disabled.

Smaller settlements may use regionally appropriate procedural construction.

## Shared engine and reading experience

Preserve:

- One continuous interactive map.
- Direct zoom, pan, rotation and automatic tilt with manual override.
- Search and return to overview.
- Saved reading positions.
- Chapter-based spoiler protection.
- Separate reading and historical chronology.
- Different realms and historical geography.
- Shared rendering systems with series-specific data.

Selecting Chapter 14 means I have finished Chapter 14.

Keep the physical world broadly accessible. Protect story-dependent changes, character positions, political developments and other revelations according to reading progress.

Account for future timelines using the existing notes.

Comprehensive story extraction comes after the visual improvements.

## How to judge success

Do not consider the project successful simply because the application builds or automated tests pass.

Require evidence of actual improvement:

1. Matched before-and-after browser captures at identical camera positions.
2. Comparisons against the supplied geographical and artistic references.
3. All four worlds reviewed at multiple scales.
4. Geography reviewed with labels disabled.
5. Continuous zoom, tilt, rotation and return recordings.
6. Independent review of geographical relationships and visual quality.
7. Measured performance and memory use.
8. Regression tests for navigation, chapter switching and spoiler protection.

Investigate the two existing Playwright failures recorded in HANDOFF.md.

Review the actual results yourself. If something still looks artificial, identify why and revise the approach.

## Budget and working method

The total authorised budget for this redesign is 4,000 credits, including planning and research. Previous budget instructions are superseded.

Check actual usage where available. Do not assume a new chat resets the allowance.

Conserve the budget for visible improvements and verification.

Use suitable subagents for independent investigations, geographical checks and parallel work. Choose economical models for routine work and stronger models for difficult reasoning, graphics engineering and visual criticism.

Avoid unnecessary generated images. Prefer actual browser captures and the existing reference material.

Commit progress in small, meaningful conventional commits.

Begin the approved four-world base map implementation now. Use existing references only. Report verifiable visual results, remaining flaws and relevant test outcomes in this chat.
