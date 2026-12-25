# Goal 1 · Malazan reading and Darujhistan

> Historical record. The [current handoff](../../HANDOFF.md) supersedes these goals, budgets and deadlines.

[Open the atlas](http://127.0.0.1:4173/) · [Approved plan](https://chatgpt.com/space/page_4bda860561bc81919ac6303a50b5cd04) · [Navigation guide](../../README.md)

Set **Completed through** to the last section you finished. The previous bookmark keys still work. Choosing another volume assumes earlier volumes are finished for physical geography. It leaves each saved section and the selected volume's story cutoff intact.

## Try the map

1. Search for Darujhistan. At regional scale, look for the Gadrobi Hills east of the walls. Inside the city the distinct Gadrobi District is to the west.
2. Zoom toward the waterfront. Right-drag or Shift-drag to orbit. **N** resets north and **T** switches automatic tilt. **Overview** returns to your previous framing.
3. From the end of Chapter 5 of *Gardens of the Moon*, use **View sightline** for the waterfront-to-hill angle. Rewinding to Chapter 4 removes this action and its story markers while retaining the city.
4. With **Clouds** on, a mention alone can give a region its name. An opening map or a confirmed setting reveals geography. Zooming through the cloud is temporary. Uncharted areas can stay clouded at the final epilogue.

## Evidence from the local production build

The 24 December 2026 build passed TypeScript, 61 unit tests, a release-manifest check covering the 273 exported reading positions and 29 focused Chrome tests. Automated checks compare the packaged facts with the existing annotations. A reader has yet to review every position independently. No new story, army or route coverage is claimed.

The browser checks covered an animated descent, wheel-only entry at two city scales, a rotated round trip, manual pitch and north reset, delayed and invalid responses, rewind, book switching, early mentions, the final epilogue and material loading. The local captures below contain map and story labels up to the indicated point. They are kept outside version control.

| Local captures | What to inspect |
| --- | --- |
| [Previous world](../../.review/goal1/baseline-world.jpg) · [Updated world](../../.review/goal1/final-world.jpg) | Chapter 5. Compare coast engraving, contours, water and lettering. |
| [Regional view](../../.review/goal1/final-region.jpg) · [City](../../.review/goal1/final-city.jpg) | Chapter 5. The regional hills and the city district occupy different areas. |
| [Previous uphill view](../../.review/goal1/baseline-city.jpg) · [Updated uphill view](../../.review/goal1/final-hill.jpg) | Chapter 5. A deliberate turn follows the view from the wharf. |
| [Street detail](../../.review/goal1/final-near.jpg) · [Clouds](../../.review/goal1/cloud-five.jpg) | Chapter 5. Inspect the tier wall and the lakefront, or check the unexplored regions. |

## Boundaries and cost

- [Evidence and alignment](../../series/malazan/research/darujhistan-art.md) separate the printed layout from artistic choices. Individual buildings, hill heights, street turns, and cloud edges are schematic. [Coverage](../../COVERAGE.md) lists unresolved sites.
- Removing the obsolete city block mesh reduced the shared landscape file from 708,292 to 398,760 bytes. The six [surface scans](../../assets/materials/README.md) cost about 5.8 MB on the first Darujhistan visit. Vite flags the main JavaScript bundle at about 733 kB before compression.
- For later goals, start with local checks and use a smaller model for bounded transcription or repetitive checks. Keep visual judgement, placement disputes, integration and spoiler review with the primary model. No generated concept artwork was needed for this goal.
- Stop here. The broader visual review, first passes for other series, deeper story audit, reader timing study and performance work remain separate decisions.
