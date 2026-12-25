# Fiction Atlas roadmap

> Historical record. The [current handoff](../../HANDOFF.md) supersedes these goals, budgets and deadlines.

[All goal files](GOAL.md) · [Joint review of Goals 5–7](../joint-review.md) · [First-pass review](FIRST-PASS.md) · [Goal 2 evidence](../goal2-verification.md) · [Goal 2B evidence](../goal2b-verification.md) · [Archived overarching goal](OVERARCHING-GOAL.md) · [Earlier roadmap](ROADMAP-ORIGINAL.md) · [Malazan baseline](GOAL-1.md)

## Four separate goals

The [approved plan](https://chatgpt.com/space/page_8c6ed9e6e8d48191b047394b7d29bfa5) replaces the older sequence below. [Goal 2](BASE-MAPS.md) has approval through its first review at about 600 credits. Each step ends with a review. No overarching goal is running.

| Goal | Scope across all four series | Planning limit including review |
| --- | --- | ---: |
| 1 · Research | [Private offline catalogue](../../importer/catalogue/README.md), research on maps and art, provenance, place notes, gaps and independent sampling. Start with finished artwork, including freely saveable copyrighted works and fan art for private study. Aim for at least eight distinct downloaded works from three independent artists per world. Follow related Pinterest boards and the supplied albums. Keep provenance and rights in the private inventory. Defer the public credit file. Stop before editing any map. | 1,300 |
| **1B · Visual research** | [Place coverage and reconstruction studies](../../importer/catalogue/README.md). Prioritise Inheritance across all regions. Compare 3D interpretations, published art, terrain and plate evidence across worlds. Treat Moon’s Spawn as a mobile landmark in the design notes. Save private examples with provenance, classify direct views and contextual substitutes, verify the offline copy and stop for review. | 500 |
| 2 · Base maps | Reconcile full extents, sheet joins, eras and separate realms. Check the land, water, relief and cover with labels, textures and exploration clouds off. Test both window sizes and the continuous camera journey. | 2,000 |
| 3 · Places | Compare silhouettes, terrain, approaches, population density cues and city footprints at a common ground scale, from small crossings to capitals. | 1,700 provisional |
| 4 · Textures and light | Use the shared material library with cleared free assets. Test the effects, performance and accessibility in each world. Repeat the first-reader comparison. | 900 provisional |

Keep cumulative use within 7,000 credits including preparation and checks. The original estimates plus the approved research extension total 6,400. At the start of 1B the estimated unspent project balance was 4,331. The provisional 4,600 for Goals 2–4 already exceeds that amount. Recheck the balance before committing any later work. Revisit the split for cities and materials after inspecting the base maps and measuring remaining credits. Earlier allocations below are historical. Comprehensive story extraction follows all four visual reviews. Preserve the existing reading controls throughout.

## Earlier sequence

Build one reader and renderer that can open a folder for any series. The [target layout and example style recipe](GOAL-2.md#how-a-series-uses-the-engine-and-library) explain how the worlds reuse the same assets. Keep Malazan usable throughout. Move the artwork and engine work forward together. Apply the [quality standard for every place](OVERARCHING-GOAL.md#the-standard-applies-to-every-place) to all four worlds, including companion and derivative research. Run the expensive story review after each world has a usable map.

| Goal | Outcome | Evidence needed to finish |
| --- | --- | --- |
| 1 · Malazan baseline | Keep the current build as the reference for reading, navigation, and Darujhistan. | Ten books and 273 positions already available. Preserve the current checks and carry open visual and source issues forward. |
| **2 · Shared engine and visual foundations** | Extract the common reader, camera, terrain and materials. Move Malazan into `series/malazan/` and prove two worlds can reuse the same assets. Apply one scale-aware water renderer to every mapped region. Set the ground, vegetation and architecture standard in Darujhistan and the Greenwater area. | Malazan and an invented test world work through the same interface. Existing saves and spoiler behavior survive. Matched captures, continuous zoom tests and performance results satisfy [Goal 2](GOAL-2.md). |
| **[2B · Medieval artwork](GOAL-2B.md)** | Improve sea contours, ground, trees, architecture, lighting and shared materials. Keep the illustrated chart, painted city and close detail in one continuous scene. | Compare Darujhistan, Genabaris, Greenwater and Capustan at desktop and split widths. Verify motion, resource stability, chapter safety and visual quality before extending the work. |
| [3 · Malazan geographic pass](GOAL-3.md) | Compare all 20 opening maps with the live terrain. Extend the shared improvements across the world. Give cities distinct silhouettes and regional materials. | A per-sheet register reconciles every legible neutral feature with geography, aliases, deliberate exclusions and unresolved evidence. Verify coast, relief, roads and settlements at multiple scales. Track all [31 catalogue sheets](../../series/malazan/research/map-catalogue.md), including separate eras and unresolved placement. |
| [4 · Import with Codex](GOAL-4.md) | Use `importer/` to produce staged series folders from local editions and plates. Reuse the shared catalogue and preserve manual decisions on reimport. Exercise the openings of *Eragon*, *The Fellowship of the Ring* and *A Game of Thrones*. | Keep the map’s coordinate space, era, calendar, in-world interval and first safe checkpoint independent. All three openings load without renderer edits. Reimport preserves reviewed decisions. Trace one place, route and reveal back to each edition and rewind safely. |
| **[5 · Inheritance Cycle](GOAL-5.md)** | Reopen the four-book atlas. Check the forest, lake network, mountain valleys, desert and island groups. | Review [38 settlement records](../../series/inheritance/FIRST-PASS.md) and [seven usable plate occurrences](../../series/inheritance/MAP-CHECKS.md). Show how the settings differ at all three scales. |
| **[6 · The Lord of the Rings](GOAL-6.md)** | Reopen the three volumes. Trace roads, rivers and passes and give the settlements and fortresses distinct forms. | Review [12 city records and other landmarks](../../series/middle-earth/FIRST-PASS.md) and [17 plate occurrences](../../series/middle-earth/MAP-CHECKS.md). Confirm parallel journeys and [independent spaces](../map-spaces.md). |
| **[7 · A Song of Ice and Fire](GOAL-7.md)** | Complete both shores across five novels. Verify the city plan, islands, crossings and survey limits. | Review [45 settlement records](../../series/asoiaf/FIRST-PASS.md) and [14 plate occurrences](../../series/asoiaf/MAP-CHECKS.md). Test viewpoint, plan and control changes independently. |
| [8 · Deeper story coverage](GOAL-8.md) | Audit characters, groups, journeys and world changes across all four worlds. Add [place history and parallel timelines](../reading-and-time.md). Expand local artwork where it improves orientation. | Compare independent annotations with the rendered states. Track uncertainties, last confirmed sightings and claims learned out of order. Resolve or explicitly record gaps. |
| **[8B · Geographic completeness](GOAL-8B.md)** | Rebuild missing and oversimplified geography across all four atlases, starting with Seven Cities. | Compare every sheet with the rendered terrain, topology, settlements, zoom levels and actual search destinations. Record omissions and verify fixes per sheet. |
| [9 · Performance and reader validation](GOAL-9.md) | Measure and refine startup, memory, navigation, visual consistency and accessibility across the library. | Performance and spoiler regression report. A first-time reader completes matched orientation tasks on both builds at the same checkpoint. Record accuracy, time and unassisted return to overview. |
| **[9B · Final artwork and performance](GOAL-9B.md)** | Improve material quality across every built atlas and audit motion at desktop and split widths. Run the previously untouched Stormlight import and realm test last. | Review every map and settlement, compare matched paths, document texture and memory costs, verify spoiler-safe history, then record the final transfer result. |

## Four-world redesign

**Planning only.** The live goal was cleared. Keep the [replacement objective](atlas-objective.txt) ready for reactivation. Every place and landscape in all four series is open for visual review. Follow the [detailed comparison and acceptance criteria](../four-world-review.md). Work in this order after reactivation.

| Step | Work across all four atlases | Evidence to continue |
| --- | --- | --- |
| Preparation · Private research | [Record the facts that determine the drawing](../four-world-review.md#private-research-for-building-each-place) for every place as its region comes up. Check plates, prose, web, Fandom, art and related works. | Tie each observation to a visual decision and a check. Keep these working notes out of the reader. |
| 1 · Whole maps | Compare each atlas with complete plates, panel joins and margins. Recompose land, sea, relief, forest, open country, labels and framing at both widths. | Without labels an independent reviewer can identify defining landforms and follow their relationships. Check Alagaësia in its entirety, including the west/east join. |
| 2 · Regional continuity | Connect coast, water, passes, roads, gateways and settlement footprints. Resolve scale changes, unexplored edges and misleading joins. | A reader can follow a supported route from the overview into each region and back. Unsupported connections stay visibly uncertain. |
| 3 · Every place | Calibrate settlement scale independently of camera framing. Give each region distinct architecture and vegetation. Test with textures off and reserve new surface work for 9B. Revisit ordinary and remote places alongside the capitals. | Matched views establish relative size, occupancy, skyline and approach. Winterfell and King’s Landing test different failures. Check both and every other place. |
| 4 · Independent review | Verify source, visual and spoiler results separately. Audit omissions and compare each region at both widths, in motion and on rewind. | A separate verdict for each world. Unresolved defects remain open. Deeper independent geographic reconciliation still begins with Seven Cities in 8B. |

Measure a first batch spanning all four worlds before extending the work. Retest the same paths after each shared change. An attractive reference scene cannot pass a region. Keep existing technical evidence and supersede earlier visual approvals.

## Current handoff

The [engine](../goal2-verification.md), [art foundations](../goal2b-verification.md), [initial Malazan inventory](../goal3-verification.md) and [import trials](../goal4-verification.md) established the earlier baselines. [Inheritance](../goal5-verification.md) and [Middle-earth](../goal6-verification.md) passed the earlier technical checks. **Goals 5 and 6 are reopened. Goal 7 is unfinished.** The [partial handoff](../goal7-verification.md) records the previous build. The [baseline settlement survey](../settlement-survey.md) covers all 95 settlement records and all 38 sheet appearances. The three verdicts list the remaining checks.

Run 5–7 together with a fourth visual review for Malazan. Apply the [new acceptance criteria](FIRST-PASS.md) to all four. Review the series in parallel and integrate small changes in turn. Use the [first matched comparison](../first-pass-comparison.md) and [fourteen further approaches](../settlement-comparison.md) to guide the checks of smaller settlements and regional connections. Compare each atlas to its original sheets before relying on counts. Continue across all regions, including modest towns and landmarks outside the city category. Finish in goal order. Check every mapped place against the same standard, including features absent from the starting inventory. Use region and feature records to direct artwork toward the weakest remaining areas. The original examples are regression tests. Begin Goal 8 only once all three first passes and the Malazan visual review pass.

## Sequential execution and credit reserve

### Separate realms and historical geography

Follow [the map-space rules](../map-spaces.md) in the importer, map views and reviews. The three Goal 4 opening sequences remain the development cases. Keep Stormlight out of implementation, development fixtures and calibration until the end of Goal 9B. A final test means a small source-backed trial. A full fifth atlas has no allocation here.

The approved sequence covers 2, 2B, 3, 4, the coordinated 5–7 reviews, 8, 8B, 9 and 9B. Preserve a separate working build and evidence per handoff. Resume only when the goal is active. A project file cannot restart a paused session.

### Approved budget · option 3

**One cumulative ceiling of 7,000 credits** applies from the original revised offer, including planning, prior work under that offer, research, delegated work, verification and handoffs. The reader approved option 3 on 25 December 2026. It replaces the former 4,000 account stop and the earlier 3,000 or 10% reserve. The earlier 9,000 plan and any transfer from Goals 2–4 are historical. Never add them to this ceiling or restart the count on resumption.

| Stage | Allocation within 7,000 | Scope |
| --- | ---: | --- |
| 5–7 and shared corrections | 3,100 | Includes spend since the offer, the four-world redesign, outstanding first passes and sign-off |
| 8 | 1,450 | Story, sightings, armies, routes and history |
| 8B | 900 | Full independent geographic comparison beginning with Seven Cities |
| 9 | 650 | Performance, accessibility and the reader study |
| 9B | 900 | Final artwork, performance review and the last Stormlight trial |
| **Total** | **7,000** | **3,900 remains protected for Goals 8–9B while 5–7 are open** |

The credit meter covers the member’s other work too. In the ignored private handoff, carry forward the prior cumulative decrease and the last verified reading. Add each subsequent decrease once. On an unchanged allowance with no increases, this equals the original offer reading minus the current reading. Never credit a reset, refund or increase. Hold and reconcile an unexplained change before continuing. Never change billing controls.

Before a batch, compute the lower of the remaining project ceiling and the live available balance. Deduct unspent protected later allocations and expected pending charges. Also limit spending to the current stage’s unspent allocation. While 5–7 are open, the ordinary calculation is 3,100 minus cumulative usage since the offer, subject to actual availability. Include review, verification and handoff in the forecast. Start only work that fits. Keep readings private and document the arithmetic. Release each later allocation only to its own stage.

### Working distribution for the next pass

Plan **up to 1,600 credits for the first round** from the remaining allowance for 5–7 and shared corrections. This forecast sets a limit on the next round. Full completion cost remains unknown. Reconcile the actual allowance first and keep the difference for pending charges and handoff. If less is available, reduce the batch and retain the unfinished checks.

| Work | Planning credits | First use |
| --- | ---: | --- |
| Shared rendering and scale | 400 | Compare all four maps, correct common framing, terrain, water and scale problems |
| Malazan | 250 | Whole world, regions beyond Genabackis, cities, towns and their approaches |
| Inheritance | 250 | All Alagaësia, panel joins, forest, desert, mountains, coast, settlement hierarchy |
| Middle-earth | 250 | Complete sheet, survey edges, river valleys, passes and settlement form |
| Ice and Fire | 250 | Both continents, islands, cities, fortresses and hinterlands |
| Independent verification | 200 | Matched comparisons, source review, spoiler checks, retests and individual verdicts |
| **Total** | **1,600** | **Planning estimates within the existing allocation** |

Include research and private place notes in each series share. Start with equal series shares. Spend in small verified batches. After the first comparisons, forecast the remaining work using measured cost and unresolved regions. Rebalance toward the highest-impact defects across worlds. Keep verification funded. When the work exceeds the allowance, record outstanding regions and revised estimates. Protect the entire 3,900 for later goals.

### Original allocation for reconciliation

The original 9,000 included all earlier work. Retain this table for reconciliation. The revised limit above supersedes the original cumulative cap. The original table records the source of the approved transfer and the protected later allocations.

| Goal | Planning envelope in credits | First evidence to collect |
| --- | ---: | --- |
| 2 · Engine, water and art | 600 | Compare the 273 positions, both world fixtures and two real landscape traversals |
| 2B · Medieval artwork | 450 | Compare the four landscapes on the shared engine |
| 3 · Malazan geography | 1,000 | Inventory one sheet, calibrate the review cost, then reconcile all 20 |
| 4 · Importer | 750 | Reimport the three opening sequences with reviewed choices preserved |
| 5 · Inheritance | 650 | Check the forest, valley, coast, lakes and mountains against both panels |
| 6 · Middle-earth | 750 | Check the Shire, crossings, mountains, contour sheet and parallel journeys |
| 7 · A Song of Ice and Fire | 900 | Check both continents, the city plan, survey edges and viewpoint rewinds |
| 8 · Story depth | 1,450 | Sample one annotated section per world before scaling up |
| 8B · Geographic completeness | 900 | Reconcile the Seven Cities coastline, islands, waterways and sites, then repeat across every atlas |
| 9 · Optimisation and reader study | 650 | Repeat matched camera paths and measure lookup accuracy and time |
| 9B · Final art, performance and transfer | 900 | Compare all map types and test Stormlight last |
| **Total** | **9,000** | **Review estimates against measured use after every goal** |

The original 900 for 8B came from Goals 2 (100), 2B (150), 3 (300) and 4 (350). The 900 in 9B stays protected. Neither amount is available for a second transfer. Pauses, resumes and account resets never replenish a project allowance.

### Handoff between goals

1. Verify a fresh remaining amount before a goal, after each small batch, before extra agents or expensive work and at handoff. Include all observed decreases conservatively, even if another task contributed. Keep exact account readings in private session notes. Avoid a committed account ledger.
2. Calibrate using the first small batch. Forecast the next batch plus verification and handoff. Do not begin if it could exceed the remaining stage allocation, cumulative ceiling or live available balance. Hold on missing or stale data, a reset, an unexplained balance increase or a changed limit. Preserve a handoff, retry readings for 5–10 minutes and reconcile the original spend before continuing. A reset does not grant a fresh budget.
3. Save the working build, verification results, remaining uncertainties and next action. If the goal passes, the budget check passes and the sequence has standing authorization, advance to the next goal without another routine approval. Keep the original acceptance criteria. When a goal needs more budget, leave it unfinished and report the gap. Never spend the reserve to force a pass.
4. Stop for a required human action, an unavailable safeguard or evidence that cannot be obtained independently. For example, the final first-time reader study requires a real participant. Never infer a reader result from an automated test.

See [OpenAI's Business spend controls](https://help.openai.com/en/articles/20001155-managing-credits-and-spend-controls-in-chatgpt-business) for the distinction between a member limit and the workspace balance.

## What counts as coverage

- The ten Malazan books have a first pass of 263 reading sections and ten starting positions. A checkpoint count does not establish complete story coverage.
- The original index contained 402 entries without direct map targets across books. Count these by sheet, then reconcile aliases and repeated names. A directional arrow, a protected site or illegible lettering can legitimately remain unplaced.
- Use the actual plates and scene text, the [Malazan Maps campaign sheet](https://www.malazanmaps.com/static/img/maps/genabackis-the-malazan-campaign.webp), [Darujhistan plan](https://www.malazanmaps.com/static/img/maps/darujhistan.webp), other published maps and source-linked research. Search engines and fan wikis provide leads. Record disagreements and precision. The local reading order determines release.
- A visible name alone does not count as a rendered feature. Sample the terrain, follow rivers through crossings, compare adjacent places and inspect the running map. Keep permanent geography separate from changing political and narrative layers.

## Working method

Use deterministic scripts for inventories, checkpoint comparisons, topology and bulk checks. Keep image generation out of routine verification. Use selected browser captures and share only the evidence needed to make a decision.

## Choosing subagent models

Choose the model for the work. Start difficult or high-risk tasks with a stronger reviewer when a weak first attempt would waste time or miss an error. Use scripts for counts and repeatable checks.

- **GPT-6 Luna at low effort** for organising references, matching filenames and flagging missing records.
- **GPT-6.2 Sol at medium effort** for routine implementation, source checks, focused fixes and tests.
- **GPT-6.1 Terra at medium effort** for comparing map plates and browser views, including shoreline joins and label collisions.
- **GPT-6.3 Astra at high effort** for conflicting maps, uncertain realm relationships, complex terrain or rendering defects and spoiler boundaries. Use extra high effort for a difficult unresolved case when justified.

If evidence conflicts, a test still fails or the result falls short visually, give the stronger reviewer the exact issue, evidence and failed attempt. Recheck the result independently. Return routine work to the lighter model. Keep Ultra off for subagents. The main reviewer makes final source, visual and integration decisions.

Check credits before delegating or upgrading. Keep the assignment small and preserve the existing limits, later allocations and verification time. If a named model is unavailable, choose a suitable available alternative within those limits.
