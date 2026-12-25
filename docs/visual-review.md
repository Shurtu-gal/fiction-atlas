# Reproduce a visual review

[Engineering index](README.md) · [Study catalogue](../scripts/review/study.mjs) · [Wall cameras](../scripts/review/presets.mjs) · [Visual direction](redesign.md)

Use a full-history checkout with [dependencies installed](../README.md), Git, tar, WebGL and local Chrome. New work needs no historical files. Use trusted revisions because the review executes their build scripts. To use Playwright Chromium instead, install it with `npx playwright install chromium` and export `FICTION_ATLAS_BROWSER_CHANNEL=''` for the review shell. Keep one browser version and device for both sides. Results can include later chapters. Keep them private.

## First comparison

From the repository root, with a fresh lower-case name per run, try one tower first. A second command creates the contact sheet once.

```sh
npm run review -- tower-01 dde2c53 HEAD wall towerB
npm run review:check -- tower-01 --sheet
```

Open `.review/tower-01/index.html` directly. Move the divider by dragging or focus it and press a left or right arrow. Check the full PNGs and `contact.png`. For a behaviour-preserving change, run `npm run review:check -- tower-01 --identical` to require byte-identical PNGs. Use ordinary checks for intended changes. A difference can also come from antialiasing, font substitution or GPU drivers.

The [runner](../scripts/review/compare.mjs) resolves each commit, exports it to a temporary directory, links the current dependencies and compiles the saved series data. Each side gets a separate local Vite server. The same Playwright driver observes the live renderer on both sides. HEAD means committed code. Pick compatible lockfiles and renderer interfaces. Use the live procedure below for an uncommitted change. Use `HEAD HEAD` as a control if no earlier commit is available.

Keep all three siblings together. The gallery contains `revisions.json` and the two `-before` and `-after` folders hold the images, camera manifests and browser environments. Existing runs, partial runs and contact sheets are protected. Choose a new name after an interruption. A [gallery check](../scripts/review/check.mjs) exercises the slider, decodes every linked pair and checks dimensions. Contact sheets sample up to eight pairs. Review the whole gallery before accepting a visual change.

## What to capture

```sh
npm run review -- courts-01 dde2c53 HEAD draft loft city white winter castle-black
npm run review -- north-01 dde2c53 HEAD wall
npm run review -- port-01 dde2c53 HEAD cities malaz-city letheras teirm braavos
npm run review -- reveals-01 dde2c53 HEAD releases
```

| Scope | View and reason |
| --- | --- |
| `quick` | Three plain angles at 1280 px for the first four pilot sites. Check mass and silhouette. |
| `draft` | Four lit angles at 1280 × 800. Select study keys or world IDs. Omitting selectors captures the full city list. |
| `pilots` / `releases` | The four pilot models, or those plus earlier states. Inspect plain, matte, lit and normal reader layers at 1280 and 680 px. |
| `cities` | Expanded site and sighting catalogue with a shorter narrow-screen pass. Include `moon-pale moon-east moon-west moon-coral` to test distinct confirmed observations. |
| `wall` | 19 landscape and four artwork cameras. Try `northPlate canopy needles arrival gate hall tall station road hamlet` for the approach. See the [construction guide](castle-black.md). |

`loft` is Ellesméra at *Eldest* Chapter 27, `city` is Darujhistan at *Gardens of the Moon* Chapter 5, `white` is Minas Tirith at V.1, `winter` is Winterfell at *A Game of Thrones* Chapter 24 and `castle-black` is Jon III at Chapter 19. Keep the chapter and the released model fixed when comparing revisions. Test the preceding and following chapters separately, including rewinds. New studies need a unique release key, edition and available place in the catalogue plus display names in [the viewer](../scripts/review/gallery.mjs).

Matching is by frame name. The driver checks world, book, section, place, active panel, form, map mode, scale, viewport, device pixel ratio, pose, layer and angle. Early manifests can omit the active panel on both sides. The reader layer keeps the interface. The other views hide lettering and controls to expose foundations and reveal clipping. Inspect reverse bearings, the actual initial reader framing, narrow screens and unselected terrain between sites. Check a real return to overview for camera or chapter drift.

## Live reader and motion

Run `npm run dev` separately. Capture the first state, edit and reload, then take the second state. The optional recording step uses ffmpeg on PATH with H.264 support. Use a fresh motion folder for each session and build its viewer last so the films appear.

```sh
node scripts/review/study.mjs yard-left 4173 draft castle-black
# After editing
node scripts/review/study.mjs yard-right 4173 draft castle-black
node scripts/review/study.mjs compare yard-left yard-right
node scripts/review/motion.mjs yard-01 4173 flights castle-black
node scripts/review/motion.mjs yard-01 4173 returns castle-black
node scripts/review/gallery.mjs yard-left yard-right .review/yard-01/index.html
npm run review:check -- yard-01 --sheet
```

Inspect `flights/frames.json`, the MP4 and `returns/exits.json`. Review approach, rotation, tilt and return at real speed. Compare frame p50, p95, long events, draw calls, triangles and resource counts on the same machine. Record cold startup separately from warm returns. Browser heap and Three.js texture/geometry counts do not measure GPU bytes. Repeat spikes without recording. For entire sheets see [fixed map cameras](../scripts/base-map-frames.mjs), [reader openings](../scripts/base-map-review.mjs), [landscape studies](../scripts/scene-study.mjs) and [cold/warm trips](../scripts/base-map-motion.mjs). Set a fresh round such as `ATLAS_REVIEW_ROUND=3x` for those map scripts. Historical visual tests and older gallery scripts have fixed paths. Run those only in a separate disposable checkout.

## Compare with artwork

With [private references](private-archive.md), place the source beside the corresponding unmodified capture at similar display height. Pair `wall/north.png` with `northB`, `wall/wall.png` with `wall`, `wall/tower.png` with `towerB` and `wall/portrait.png` with `portrait`. Compare relative heights, negative space, road alignment, shadow direction and terrain contact. Art can depict a different period, projection or lighting. Use it to judge composition. Reserve aligned slider comparisons for matching camera states. Record the source, interpretation, failed experiments and remaining weaknesses with the revision. Never paint over a browser capture.

## Troubleshooting

- A missing Git revision requires a checkout with its history. A missing executable requires Chrome or the installed Playwright browser. The first comparison needs permission to bind loopback ports.
- A blank capture warrants checking WebGL and browser console errors. If the renderer entry point changes, update the capture hook in `study.mjs` and run an identical-revision control.
- If camera checks fail, inspect the two `frames.json` records by name. Recreate both sides with the same presets. If a framing change is intentional, keep a separate free-entry comparison.
- An old gallery missing images usually lost a sibling directory. Restore the original relative layout. The application server denies access to private output.
