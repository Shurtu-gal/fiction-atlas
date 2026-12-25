# Build the complete Malazan reading atlas

> Historical record. The [current handoff](../../HANDOFF.md) supersedes these goals, budgets and deadlines.

Transform my existing Malazan atlas into a beautiful, source-verified, spoiler-safe interactive companion for all ten *Malazan Book of the Fallen* novels.

**HARD DEADLINE — 3:00 AM IST, 17 December 2026. Maximum two additional hours of work.** Use 2:58 AM IST as the operational cutoff. Stop all work by then, including delegated tasks. Reserve the final ten minutes for verification and handoff. Do not extend the deadline automatically.

## 1. Complete story coverage across all ten novels

This is the highest priority. The existing atlas has geography for all ten novels, but verified story coverage currently ends at Chapter 5 of *Gardens of the Moon*.

Continue from Chapter 6 and extend coverage across all ten books. Work on different volumes in parallel where practical.

For every chapter, prologue and epilogue, track:

- Characters, their last confirmed locations and known affiliations.
- Armies, commanders, formations and movements.
- Journeys, routes, destinations and encounters.
- Important locations, settlements and scene settings.
- Changes to cities, terrain and political control.
- Historical events, flashbacks, reports and unresolved sightings.

Distinguish when something happened from when the reader learned it. Never let a newly disclosed flashback incorrectly replace a later confirmed position.

## 2. Verify everything against primary sources

Use all ten EPUBs in my local library and their published maps as primary evidence.

Research the Malazan Fandom Wiki, chapter summaries, geographical references, fan-made maps and relevant Reddit discussions to identify missing information. Verify additions against the books before publishing them.

Every story record should retain its book, chapter, scene, source passage, first safe checkpoint, chronological position and placement confidence.

Keep full research notes separate from the reader-facing experience.

## 3. Make the world feel like a professionally illustrated atlas

Preserve and improve the continuous 3D landscape.

- Include every identifiable mountain range, individual hill, river, lake, island, bay, forest, plain, desert, road, settlement and city district from the published maps.
- Curve lettering along geographical features.
- Reveal progressively finer details as I zoom.
- Create connected mountain ranges, valleys, coastlines and river systems.
- Give cities individual architectural identities shaped by their geography.
- Build detailed streets, harbours, bridges, walls, districts and landmarks where supported.
- Represent armies and travellers with appropriately scaled miniature figures and subtle animations.

Study Designed to Scale, the interactive Roshar map, Swisstopo, River Runner and exceptional published fantasy cartography.

Use QGIS for alignment, Blender and Blender MCP for detailed artwork, and Three.js for interactive rendering.

Prioritize visual quality, crisp silhouettes, grounded shadows, believable lighting and readable terrain.

## 4. Maintain strict spoiler protection

Keep ordinary physical geography and cities explorable from the beginning.

Provide optional atmospheric clouds over unexplored regions. Clear them only when justified by the selected book’s opening maps or confirmed scenes.

Mentions, reports and intended destinations must never automatically uncover a region.

Before Chapter 6 of *Gardens of the Moon*, keep Korel and Seven Cities clouded when clouds are enabled.

Chapter-lock characters, armies, identities, affiliations, movements, major revelations, revealing geographical names and altered terrain.

Apply these restrictions consistently across the map, search, cards, labels, animations and loaded assets.

Remember reading progress independently for every book.

## 5. Make navigation effortless

Maintain one full-window canvas without scene tabs.

Support direct pan, wheel zoom, pinch zoom, keyboard navigation, smooth automatic 3D tilt, search and return to the previous overview.

Keep the interface unobtrusive and suitable for reading beside an ebook in a split window.

Show the actual verified story coverage for each volume, including unfinished chapters.

## 6. Review and verify independently

Use independent reviewers to check geographical relationships, chapter evidence, placements and spoiler boundaries.

Run Playwright tests across all 273 reading positions, including forward progression, rewinds, book switching, interrupted camera movements, delayed responses and failed loads.

Capture and inspect desktop and split-window screenshots. Record continuous zoom-and-return journeys. Compare against earlier builds and correct visible problems.

Retain the first-time reader comparison as a separate verification task. Never fabricate reader results or wait beyond the deadline.

## 7. Deliver an honest completion report

By the deadline, leave the latest passing build usable and provide a spoiler-free, book-by-book report showing:

- Geography coverage.
- Verified chapters and remaining chapters.
- Character, army and route coverage.
- Missing or uncertain locations.
- Visual improvements.
- Tests passed and outstanding issues.
- The exact point from which future work should resume.

Prioritize verified story coverage over additional cosmetic refinements during this session.

Do not claim a book is complete simply because its maps and chapter selector exist. Never invent information to achieve apparent completeness.

**Stop by the deadline even if the objective remains incomplete. Preserve all progress and leave a clear handoff.**