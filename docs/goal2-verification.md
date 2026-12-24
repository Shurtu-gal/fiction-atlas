# Shared atlas verification · 24 December 2026

Open the [local comparison](../.review/goal2/compare.html) on the machine where the checks ran. Move the divider over the Maiten crossing. Try Greenwater, the oblique approach and the return to overview. Both recordings are below the stills. The evidence directory stays local and outside the published reader.

## What changed

The [engine](shared-engine.md) loads a series through a validated pack. Malazan’s authored city plans live in its own folder. The test Estuary and the Maiten crossing use the same reusable stone arch and limestone textures with independent proportions, tint and placement. Shared meshes and scans have separate lifetimes. A series switch cancels older requests and releases the previous scene. The Estuary test reveals a later change, then checks its disappearance on rewind.

The [water register and rendering limits](goal2-water.md) describe how the reader chooses between quiet fill, a small symbol, a thin stroke and banks. Projected vector boundaries and a moving local bed limit the working area. This avoids maintaining a tile of distance samples for every region. Authored city banks and local flood controls remain in their respective plans. The [asset register](../assets/catalog.json) credits the local scans. The close view adds stable soil and grass detail, varied trees and ground shadows. The lossless WebP trial grew the ten source images from 6,369,664 to 11,368,086 bytes. The reader keeps the JPEGs and loads close surfaces on demand.

## Matched runs

Google Chrome 159.0.8154.113 on Apple silicon, Mac16,8, 12 physical cores, 48 GiB. Same profiles and viewport settings in both runs, each with fresh browser storage. The footage uses a device pixel ratio of one. Stills include ratios one and two, reduced motion and disabled surface textures. Each cold value is one observation. The steady frame interval is limited by display refresh.

| Window and version | First draw / reader ready | Cold bytes | Median / p95 in motion | Bridge draws / triangles | Textures after each return |
|---|---:|---:|---:|---:|---:|
| 1440 × 900 original | 654 / 696 ms | 1,261,572 | 16.7 / 16.8 ms | 15 / 1,494,152 | 9 |
| 1440 × 900 updated | 580 / 620 ms | 1,305,741 | 16.7 / 16.8 ms | 25 / 1,504,418 | 14 |
| 680 × 870 original | 656 / 692 ms | 1,261,572 | 16.7 / 16.8 ms | 14 / 1,494,008 | 9 |
| 680 × 870 updated | 591 / 629 ms | 1,305,741 | 16.7 / 16.8 ms | 24 / 1,504,274 | 14 |

The updated bridge costs ten more draws. The 95th percentile stayed within the 10% regression limit at both widths. All ten trips at each width ended with the same texture count and no idle frames or idle texture growth. These measurements cover this Mac only. [Original data](../.review/goal2/before/metrics.json) · [Updated data](../.review/goal2/final/metrics.json)

## Checks

- The [release comparison](../.review/goal2/verify.log) matched all 273 reading positions and permanent geography. The water audit reconciled 125 chart features, 21 local features and 11 connections with no unassigned owners, duplicate owners, misplaced surface samples or release errors.
- [99 unit checks](../.review/goal2/final-unit.log) and [7 development browser checks](../.review/goal2/dev-integration.log) passed.
- [81 production browser checks](../.review/goal2/production.log) passed. The gallery opened 48 matched pairs, decoded both recordings at both sizes and responded to the comparison slider. A copy of the working build is under `.review/goal2/verified-build`.
- A camera return once kept the previous city's lighting even when the camera transform matched. The pixel check now covers the corrected overview at both widths. The release file manifest digest is `ec11e483bab28e5b54a37caf83071db8adb20495ceb67e450d5e92114d0b87cc`.

## Remaining precision limits

The campaign map establishes relative geography. Street-level objects and planting are illustrative. A depth transition near the inlet west of Lake Azur needs another look. Several regional endpoints remain unjoined where a link would be speculative. Other cities still need individual review. The next pass compares the terrain with all 20 sheets and records omissions. Matching checkpoints preserves the existing reading data without asserting complete story coverage.
