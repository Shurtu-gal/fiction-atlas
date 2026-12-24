# Fiction Atlas

[All goal files](GOAL.md) · [Roadmap](ROADMAP.md) · [Overarching goal](OVERARCHING-GOAL.md) · [Shared engine](docs/shared-engine.md) · [Open the local atlas](http://127.0.0.1:4173/)

**First-pass reviews** · [Inheritance](GOAL-5.md) · [Middle-earth](GOAL-6.md) · [Ice and Fire](GOAL-7.md) · [Map checklists and acceptance criteria](FIRST-PASS.md)

## Malazan reader

[Goal 1 and verification](GOAL-1.md) · [Earlier brief](GOAL-ORIGINAL.md)

A local atlas for the ten *Malazan Book of the Fallen* novels. Each volume has its own bookmark, opening maps and index of places named so far. Set **Completed through** to the last section you finished. Choose **Not started** before the prologue. Chapter 14 includes the end of Chapter 14. The ten books have 273 reading positions in this edition. Selecting one book leaves the others untouched.

**Story coverage** extends across all ten novels. Open the count above the book picker to see reviewed, partial and pending sections. The [coverage report](COVERAGE.md) counts confirmed sightings, reported movements, plotted courses and unplaced settings by book. The [review notes](REVIEW.md) explain the checks and their limits.

**Explore** ordinary geography and cities from the beginning. With **Clouds** on, opening maps and confirmed scenes reveal geography. Earlier books count as finished. Mentioned regions can have names above cloud without revealing their interiors. Unexplored areas can stay clouded even after the last epilogue. Search and zoom through cloud without advancing your bookmark. Buildings, distances and streets beyond the printed plans are illustrative.

Search for **High Gallows Hill**, **Maiten River** or **Grinning Face Range** to try the lettering. You can also select a name directly on the map. Rivers use blue italics, hills use cream italics and ranges follow ridges in spaced capitals. A card identifies the printed sheet when it belongs to the selected volume. Names without a reliable position lead to a sheet reference. When two places share a name, the selected book’s reference comes first.

## Open it

For the river city, search for **Letheras** and select the city again to descend. Try **Creeper Canal**, **South Tiers District** or **Settle Lake** to move straight to the feature. The neutral plan is available in every volume. The printed sheet reference belongs to *Midnight Tides*.

Run with Node 22.18 or newer from the project directory.

```sh
npm ci --registry=https://registry.npmjs.org
npm run dev
```

Open [the local atlas](http://127.0.0.1:4173/). Tap search with the field empty to browse this volume’s opening maps, place mentions and available story cards. Select a place on the world map and tap it again to descend. Drag or use the arrow keys to pan. Use the wheel, pinch, or **+** and **−** to zoom, and use **Overview** to return to your earlier framing. Saved positions and the cloud preference stay in this browser.

Right-drag or Shift-drag to rotate and tilt. **Shift + arrow keys** works from the keyboard. Use **N** or the compass for north, **T** for automatic tilt and **Home** for the saved overview. Open **?** for the controls. From Chapter 5 of *Gardens of the Moon*, **View sightline** at city level turns from the waterfront toward the hill. An ordinary descent keeps the current bearing.

Use the chapter button in the lower left to browse its scenes. In a location, the button lists who was last seen there. A **+** beside a marker opens all records for the same spot. **View earlier area** on a source card takes you back to that sighting without moving the latest one.

Open an empty search and choose **Mapped routes** to see the courses you can follow at this checkpoint. On a regional route, select a numbered stop, then **Show full route** to see the course again. In a busy city the map makes room for your selection. **Show city markers** brings the surrounding places back.

## Verify it

```sh
npm run build
npm run atlas:report
node scripts/check-release.mjs
python3 scripts/check-scenes.py --require-all
python3 scripts/audit-story.py --flag
npm run test:unit
npx playwright install chromium
npm run test:e2e
```

To use an installed Chrome browser, run `FICTION_ATLAS_BROWSER_CHANNEL=chrome npm run test:e2e`.

[Source notes](series/malazan/SOURCES.md) describe the edition and verification. The [art direction](series/malazan/art-direction.md) covers the visual references, QGIS project and Blender models. [Review captures](.review/README.md) show the overview and both featured locations at desktop and split-window sizes.
