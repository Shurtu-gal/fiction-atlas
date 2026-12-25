Fiction Atlas — Engineering Review, Knowledge Preservation and GitHub Readiness
Objective
Act as the lead software architect, graphics engineering reviewer, technical writer and release engineer responsible for preparing Fiction Atlas for long-term development and handoff.

Make the project understandable, reproducible, maintainable and recoverable from a fresh environment.

A new developer or AI agent should be able to continue development without access to our previous conversations.

Budget — 350 credits remaining, including implementation and verification.
Project
- Repository — /Users/aspadhy/personal/fiction-atlas
- Working branch — v3-multiseries
- Expected starting commit — 1ec9db0
- Destination — Existing private GitHub repository
- Planning brief — [Fiction Atlas GitHub handoff](https://chatgpt.com/space/page_3073139a4b908191bc06332c84c6d10b)
Read these first:
- AGENTS.md
- INITIAL-PROMPT.md
- HANDOFF.md
- README.md
- TODO.md
- docs/redesign.md
- references/references.md
- Existing architecture and landscape documentation
Use the existing parsed series data, research archive, artwork and visual evidence. Do not parse EPUBs, modify the Books library or repeat the research phase.

Previous budgets and historical execution instructions are superseded.
Professional approach
Investigate the project from its primary evidence.
Area	Primary evidence
Architecture	Source files, imports, runtime execution and dependencies
City models	Geometry builders, settlement recipes and actual renders
Visual quality	Original artwork and matched browser captures
Geography	Source plates, coordinates, terrain fields and masks
Research	Saved references, provenance and attribution
Project history	Git commits, diffs and previous decisions
Outstanding work	Current implementation, failures and limitations
Portability	Clean checkout without existing ignored files
Use appropriate professional tools, including Prettier, EditorConfig, ESLint, TypeScript, Knip, dependency graphs, Playwright, image comparisons, checksums, Git history inspection and Mermaid diagrams.

Prefer existing tools where they already serve the purpose.

Exercise independent judgment. Prioritize depth, correctness and preservation of existing work.
Phase 1 — Establish the actual project state
Inspect the complete repository structure, implementation, dependencies, Git history, documentation, research and visual evidence.

Establish a verified baseline before modifying anything.

Record:
- Existing branch tips and recovery points
- Working tree state
- Build and test results
- Existing failures
- Representative visual comparisons
- Performance measurements
- Private and ignored files
- Archive sizes and checksums
Comprehensive city and landmark inventory
Cover all four worlds:
1. Malazan
2. The Inheritance Cycle
3. Middle-earth
4. A Song of Ice and Fire
For every relevant location, record:
- Available artwork and geographical references
- Existing model and implementation files
- Bespoke, procedural, placeholder or experimental status
- Architectural identity
- Materials and textures
- Terrain integration
- Chapter-dependent visibility
- Existing visual comparisons
- Known visual weaknesses
- Acceptance criteria
- Remaining work and priority
Include mobile landmarks such as Moon’s Spawn.

Distinguish implemented locations, researched locations, planned models and locations requiring additional references.

Produce a maintained, source-linked inventory under docs/.
Phase 2 — Comprehensive engineering review and cleanup
Review the entire codebase for readability, maintainability, duplication, unnecessary complexity, performance and architectural boundaries.

Examine the separation between:
- Shared engine
- Series-specific data
- Geography and projections
- Terrain generation
- Shaders and materials
- Vegetation and water
- Architecture and landmarks
- Camera and navigation
- Reading progression
- Story and spoiler protection
- Data processing
- Reader interface
- Development and review tooling
Code readability
The existing JavaScript and TypeScript contain excessively dense sections.

Establish consistent, human-readable formatting across handwritten source files.

Improve:
- Spacing and indentation
- Naming
- Function structure
- Type definitions
- Module responsibilities
- Explanatory comments
- Directory organization
- Error handling
- Repeated logic
Add repeatable formatting and quality checks.

Separate mechanical formatting commits from structural refactoring and behavioural changes.

Review generated files, third-party materials and large geographical datasets according to their purpose.
Safe removal
Identify unused code, obsolete experiments, unnecessary dependencies and redundant implementations.

Verify candidates through static analysis, import tracing, runtime behaviour, build scripts and Git history.

Remove only material established to be unnecessary.

Preserve uncertain cases and document them.

Never delete historical visual comparisons, artwork, research or associated review tooling during cleanup.

Preserve all four worlds and verify visual equivalence wherever behaviour should remain unchanged.
Phase 3 — Architecture and knowledge documentation
Create a coherent documentation structure under docs/, with a central index and clear navigation.

Cover:
- System architecture
- Repository structure
- Module responsibilities
- Shared engine and series boundaries
- Series data contracts
- Snapshot compilation
- Geography and projections
- Terrain generation
- Rendering pipeline
- Shaders and materials
- Vegetation and water
- Architecture and landmark construction
- Camera, zoom and levels of detail
- Performance and memory
- Reading progress and spoiler protection
- Historical chronology and realms
- Testing and visual regression
- Research provenance
- Asset attribution
- Development setup
- Troubleshooting
Include architecture diagrams, data-flow diagrams, concrete examples and links to source files.

Trace an actual location from its series-specific records through compilation, chapter checks and rendering.
Preserve accumulated knowledge
Collect important decisions from the available conversations, existing documentation, implementation history and Git commits.

Document:
- Why important decisions were made
- Alternatives investigated
- Rejected approaches
- Existing limitations
- Lessons learned
- User preferences
- Outstanding uncertainties
- Future extension points
Use architecture decision records where appropriate.

Preserve INITIAL-PROMPT.md as the original project brief.

Clearly identify unavailable historical information. Do not invent missing decisions.
Phase 4 — Castle Black as a reusable construction guide
Document Castle Black and the Wall in exceptional depth.

This should become the reference workflow for producing similarly detailed landmarks across all four series.

Explain how the supplied artwork informed:
- Scale and proportions
- Silhouette
- Composition
- Terrain integration
- Material selection
- Lighting
- Snow distribution
- Architectural detail
- Camera composition
Trace the actual implementation of:
- Wall geometry and sampled crest
- Ice faces and surface treatment
- Switchback staircase
- Winch and suspended cage
- Lord Commander’s Tower
- Castle Black halls and surrounding buildings
- Haunted Forest
- Green conifers with restrained snow coverage
- Mole’s Town
- Kingsroad
- Surrounding landscape
Explain how these elements behave at overview, regional and close zoom levels.

Document the shared rendering systems, series-specific data, chapter visibility, performance considerations and visual compromises.

Preserve the original artwork, before-and-after comparisons, unsuccessful iterations and remaining weaknesses.

Include practical instructions for applying the same process to Winterfell, Highgarden, Ellesméra, Minas Tirith, Darujhistan and other important locations.

Write this guide so it can later become a reusable Codex skill.
Reusable visual comparison workflow
The existing interactive before-and-after comparisons are valuable. Preserve them completely.

Make the workflow reproducible from a fresh main checkout.

Include:
- Reusable browser capture commands
- Camera presets
- Matching viewport dimensions
- Matching reading checkpoints
- Matching layer visibility
- Browser configuration
- Comparison sliders
- Contact sheets
- Motion recordings
- Performance measurements
- Artwork comparison instructions
Recover useful camera settings and scripts currently present only inside ignored review directories, including .review/black/march.mjs.

Keep reusable tooling in Git.

Every new review must use a fresh output directory. Prevent accidental overwriting of previous evidence.

A developer should be able to create a new interactive comparison without possessing my historical review ZIP.
Phase 5 — Roadmap and backlog reconciliation
Review the existing README, AGENTS, HANDOFF, initial prompt, roadmap documents, TODO documents and historical notes.

Reconcile them against the actual implementation.

Establish:
- One authoritative ROADMAP.md
- One actionable TODO.md
- A concise, accurate HANDOFF.md
- An updated README.md
- Appropriate repository instructions in AGENTS.md
Clearly distinguish:
- Completed
- Partially implemented
- Deferred
- Obsolete
- Unverified
Include outstanding work covering:
- Base maps and geographical corrections
- Landscape materials and vegetation
- Water and lighting
- Terrain-entry pause
- Lake outlines
- Architecture and significant landmarks
- Settlement quality
- Performance and memory
- Technical debt
- Visual quality debt
- Reading progression
- Historical chronology
- Story extraction
- Future research requirements
For each significant outstanding item, include its priority, relevant implementation, next action and acceptance criteria.

Preserve historical plans for context while clearly indicating their status.
Phase 6 — Repository and archive preparation
Prepare the repository for the existing private GitHub repository.
Branch structure
Branch	Purpose
main	Current application and complete development workflow
v1-malazan	Preserve existing historical branch
v2-malazan	Preserve existing historical branch
v3-multiseries	Preserve current development branch and implementation history
research-and-review	Private research, references and supporting development evidence
Retain every existing branch.

Preserve v1-malazan and v2-malazan at their existing commits.

Complete the engineering work on v3-multiseries, then merge it into main locally while retaining both branches and their history.

Create research-and-review separately.

Verify branch relationships and preserve recovery points.
Research branch
Include useful content from:
- research/
- references/
- references/images/
- .comparison/
- Other valuable research and development evidence identified during review
Adjust ignore rules appropriately for that branch.

Keep the application branch reproducible and free of unnecessary private archives.

Inspect licensing, privacy, provenance, duplication, secrets, local paths, dependency copies and GitHub file-size compatibility.

Assess Git LFS where useful.

The existing approximately 389 MB research ZIP should remain preserved locally. Verify its contents against the source files before excluding it as a duplicate.
Historical review archive
The existing .review/ directory is approximately 15 GiB.

Create a separate ZIP for me to retain and manage privately.

Preserve:
- All original screenshots
- Before-and-after comparisons
- Interactive sliders
- HTML galleries
- Artwork comparisons
- Videos
- Earlier experiments
- Capture scripts
- Camera presets
- Performance measurements
- Supporting files
- Directory relationships
- Symbolic links
Do not delete, move or overwrite the original .review/ or .comparison/ directories.

The ZIP is an additional backup.

Pay particular attention to:
- .review/black/index.html
- .review/black/reference.html
- .review/maps-2b/
- .review/maps-3b/
- .review/maps-3c/
- .review/p3-work/
- .review/p3-courts/
- All other historical review galleries
Produce a manifest, SHA-256 checksums and recovery instructions.

Test extraction into a separate location. Restore the research references alongside the review directory where required.

Open representative restored galleries and exercise their sliders. Verify dynamically loaded images and cross-directory dependencies.

Document historical links that require old local servers or unavailable dependencies.
Publication boundary
Keep all changes and commits local.

Do not push to GitHub during this task.

Do not modify the Books library or unrelated projects.
Phase 7 — Independent handoff verification
Test the documented setup in a clean checkout of the resulting main branch.

Do not rely on the original working directory, existing ignored files, local dependencies or previous conversation history.

Verify:
- Dependency installation from the lockfile
- Snapshot compilation
- TypeScript checks
- Build
- Unit tests
- Playwright tests
- All four worlds
- Navigation and camera behaviour
- Chapter switching
- Saved reading positions
- Spoiler protection
- Representative visual equivalence
- New interactive comparison generation
- Archive recovery
Inspect actual browser renders.

Compare representative views at identical camera positions before and after cleanup.
Independent reviewer
Have an independent agent with no previous conversation context attempt to:
1. Understand the repository using its documentation.
2. Build and run all four worlds.
3. Locate the implementation and references for a particular city.
4. Explain how Castle Black was constructed.
5. Identify the next unfinished architectural task.
6. Reproduce a visual comparison.
7. Recover the research and review archive using documented instructions.
Correct gaps revealed by this exercise and repeat affected checks.
Working method
Follow the updated AGENTS.md model selection guidance.
Work	Preferred approach
Bulk extraction and validation	Local scripts
Repetitive investigation	Lightweight models
Routine implementation	GPT-6.2 Sol, Medium
Complex engineering and architecture	Main model
Independent technical review	Suitable capable model
Escalation	Upgrade when quality warrants it
Avoid unnecessary Ultra subagents.

Use small, meaningful conventional commits.

Monitor actual credit consumption where available. Treat the remaining 350 credits as a ceiling covering the entire implementation and verification.

Prioritize preservation, engineering quality, reproducibility and knowledge transfer.

Avoid expanding into new geographical or visual features during this task.
Final deliverables
Provide:
1. Comprehensive engineering review and findings.
2. Cleaned, consistently formatted source code.
3. Architecture and documentation index.
4. Complete city, landmark and artwork inventory.
5. Castle Black construction guide.
6. Reusable visual comparison workflow.
7. Reconciled roadmap and backlog.
8. Research branch and verified branch relationships.
9. Historical review ZIP, manifest and checksum.
10. Clean-checkout verification results.
11. Independent handoff review.
12. Remaining risks and GitHub readiness assessment.
Report failures, skipped checks, incomplete work and limitations honestly.

The final acceptance criterion is that another capable developer or AI agent can continue Fiction Atlas from the repository and documented archives without needing this conversation.

Begin implementation immediately. The planning decisions are settled.