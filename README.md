# Fiction Atlas

Explore illustrated maps of Malazan, Alagaësia, Middle-earth and Ice & Fire. Choose a series and a book, then select the last chapter you **finished**. Chapter 14 includes its ending. Use **Not started** for the opening state. The physical map is broadly accessible. Reading progress controls later knowledge, people and changes.

[Documentation](docs/README.md) · [Current handoff](HANDOFF.md) · [Roadmap](ROADMAP.md) · [Backlog](TODO.md) · [City and artwork inventory](docs/landmarks.md) · [Original brief](INITIAL-PROMPT.md)

## Run locally

Use Node 22.18 or newer, npm and a WebGL-capable browser. Run from the repository root. The tracked source data and lockfile suffice for development.

```sh
npm ci --registry=https://registry.npmjs.org
npm run dev
```

Open [the local atlas](http://127.0.0.1:4173/). Tap search with the field empty to browse this volume’s opening maps, place mentions and available story cards. Select a place on the world map and tap it again to descend. Drag or use the arrow keys to pan. Use the wheel, pinch, or **+** and **−** to zoom, and use **Overview** to return to your earlier framing. Saved positions and the cloud preference stay in this browser.

Right-drag or Shift-drag to rotate and tilt. **Shift + arrow keys** works from the keyboard. Use **N** or the compass for north, **T** for automatic tilt and **Home** for the saved overview. Open **?** for the controls. From Chapter 5 of *Gardens of the Moon*, **View sightline** at city level turns from the waterfront toward the hill. An ordinary descent keeps the current bearing.

Direct openings include [Malazan](http://127.0.0.1:4173/?world=malazan), [Inheritance](http://127.0.0.1:4173/?world=inheritance), [Middle-earth](http://127.0.0.1:4173/?world=middle-earth) and [Ice & Fire](http://127.0.0.1:4173/?world=asoiaf). Coverage varies by series and edition. See [reading boundaries](docs/architecture.md#reading-and-chronology).

## Build and verify

```sh
npm run atlas:build
npm run check
npm run build
node scripts/check-release.mjs
npm run test:unit
npx playwright install chromium
npm run test:e2e
```

- Development, production and unit scripts regenerate snapshots. Run the standalone compile after data edits and before [inventory queries](docs/landmarks.md). Keep generated checkpoints, worlds, landscapes and dist out of commits.
- The check runs Prettier and TypeScript. Use `npm run format` to format authored JS and TS. Keep bulk formatting separate from functional changes. Review generated data and source plates independently.
- Playwright starts its own Vite server on 127.0.0.1 port 4181. With local Google Chrome use `FICTION_ATLAS_BROWSER_CHANNEL=chrome npm run test:e2e` instead of installing Chromium. Leave legacy capture variables unset. Release checks run against the latest production build.
- To generate a new interactive gallery with local Chrome, run `npm run review -- first-look dde2c53 HEAD wall towerB` in a full-history checkout. Open `.review/first-look/index.html` locally. See the [visual review guide](docs/visual-review.md) for other browsers, motion, matching and troubleshooting.
- If a reader fails to start, verify the Node version, free the required port and check that the snapshot build succeeded. Review any approval error against the [edition contract](importer/review-format.md). Keep original books and private research out of the build. See [private evidence](docs/private-archive.md).

## Malazan reader

A local atlas for the ten *Malazan Book of the Fallen* novels. Each volume has its own bookmark, opening maps and index of places named so far. Set **Completed through** to the last section you finished. Choose **Not started** before the prologue. Chapter 14 includes the end of Chapter 14. The ten books have 273 reading positions in this edition. Selecting one book leaves the others untouched.

**Story coverage** extends across all ten novels. Open the count above the book picker to see reviewed, partial and pending sections. The [coverage report](COVERAGE.md) counts confirmed sightings, reported movements, plotted courses and unplaced settings by book. The [review notes](REVIEW.md) explain the checks and their limits.

**Explore** ordinary geography and cities from the beginning. With **Clouds** on, opening maps and confirmed scenes reveal geography. Earlier books count as finished. Mentioned regions can have names above cloud without revealing their interiors. Unexplored areas can stay clouded even after the last epilogue. Search and zoom through cloud without advancing your bookmark. Buildings, distances and streets beyond the printed plans are illustrative.

Search for **High Gallows Hill**, **Maiten River** or **Grinning Face Range** to try the lettering. You can also select a name directly on the map. Rivers use blue italics, hills use cream italics and ranges follow ridges in spaced capitals. A card identifies the printed sheet when it belongs to the selected volume. Names without a reliable position lead to a sheet reference. When two places share a name, the selected book’s reference comes first.

### Try a descent

For the river city, search for **Letheras** and select the city again to descend. Try **Creeper Canal**, **South Tiers District** or **Settle Lake** to move straight to the feature. The neutral plan is available in every volume. The printed sheet reference belongs to *Midnight Tides*.

Use the chapter button in the lower left to browse its scenes. In a location, the button lists who was last seen there. A **+** beside a marker opens all records for the same spot. **View earlier area** on a source card takes you back to that sighting without moving the latest one.

Open an empty search and choose **Mapped routes** to see the courses you can follow at this checkpoint. On a regional route, select a numbered stop, then **Show full route** to see the course again. In a busy city the map makes room for your selection. **Show city markers** brings the surrounding places back.

[Source notes](series/malazan/SOURCES.md) describe the edition and verification. The [art direction](series/malazan/art-direction.md) covers the visual references, QGIS project and Blender models.
