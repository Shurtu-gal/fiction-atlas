# Three opening trials

These are opening samples from the Goal 4 build. Each uses one reviewed part of a map. A completed chapter in the selector records reader progress. In these trials it does not mean the editor reviewed every fact in that chapter. See [the importer](../importer/README.md) for reproduction.

| World and source log | Physical reference | Reading positions | Places | Observations | Example route |
| --- | --- | ---: | ---: | ---: | --- |
| [Inheritance](../series/inheritance/SOURCES.md) | Western Alagaësia panel, Palancar Valley | 6 | 12 | 8 | Past Igualda Falls to Carvahall |
| [Middle-earth](../series/middle-earth/SOURCES.md) | A Part of the Shire | 6 | 11 | 8 | The Hill to the Green Hill Country |
| [A Song of Ice and Fire](../series/asoiaf/SOURCES.md) | Northern Westeros | 4 | 14 | 8 | Ranging beyond the Wall |

## What the trial established

- The same renderer opens each approved recipe from the series picker. The atlas keeps separate bookmarks. Direct links use the world ID. The browser receives a chart and the selected checkpoint. A switch clears old controls, pending requests and the scene. A failed load can be retried.
- The register includes source-backed locations, approximations and reports. Five of the twelve Inheritance places depend on the prose. They are absent from the permanent chart and the starting checkpoint. Story time is printed separately from the source citation. The complete timeline and cross-volume history are later work.
- A long route initially ran past the edge of the screen. It now fits beside the card and keeps the route visible during descent. The Shire walk has an approximate bend west of Hobbiton to cross the Water. Only the named endpoints are selectable. Intermediate points do not imply a surveyed trail.
- Settlements use repeatable clusters of small buildings, a track and planted groups. These are illustrative. They do not establish street plans, local building styles or exact house positions. More specific architecture and material variation remain part of [9B](archive/GOAL-9B.md).

## Checks

Staged each edition twice, compared the staged files including the private inventories, promoted the reviewed versions and checked all three against their EPUBs. All repeated hashes matched. The production manifest digest is `b2c80a130e6ff41bd44c5ff121a743cbfc4348c3cacb609b735377077e5bb632`. The release check and 164 unit tests passed. The comparison with the saved Goal 3 build found all 273 Malazan positions identical. Vite still reports a large client bundle. Performance and a first-time reader comparison remain future work.

Local evidence lives in `.review/goal4/`. Keep the private scans and source inventories out of the build.

Forty targeted production cases passed, including all 273 original checkpoints, the three openings at 1280 and 680 pixels, delayed responses, bookmark restoration, rewinds, city navigation and retry. Eight distinct development cases passed across two runs, including a phone-width series switch and a reported visit. The production run was targeted. See `final.log`, captures in `final/`, and the saved `verified-build/`. Development logs are in `.review/goal2/phase4-dev.log` and `.review/goal2/phase4-retry.log`.
