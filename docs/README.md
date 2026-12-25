# Engineering and art guide

[Run the application](../README.md) · [Current handoff](../HANDOFF.md) · [Roadmap](../ROADMAP.md) · [Backlog](../TODO.md)

| If you need to… | Start with | Then inspect |
| --- | --- | --- |
| Understand a screen or change | [Architecture, ownership and data flow](architecture.md) | [Engineering review and evidence](engineering-review.md) |
| Find a particular city, artwork or release | [Inventory](landmarks.md) | [References](../references/references.md) and [private archive](private-archive.md) |
| Design a landmark | [Building Castle Black](castle-black.md) | [Four pilots](architecture-review.md), [extended courts and ports](architecture-courts.md), [shared kit](../assets/architecture/README.md) |
| Capture matching views, films and performance | [Visual review](visual-review.md) | [Comparison tooling](../scripts/review/) and [tests](../tests/) |
| Add a world or a terrain feature | [Shared engine](shared-engine.md) | [Map spaces](map-spaces.md), [review format](../importer/review-format.md) and [landscape evidence](landscape-review.md) |
| Preserve chronology and spoiler boundaries | [Current runtime](architecture.md#reading-and-chronology) | [Historical design](reading-and-time.md), [Malazan coverage](../COVERAGE.md), [review limits](../REVIEW.md) |
| Change art direction or materials | [Distance and composition](redesign.md) | [Material sources](../assets/materials/README.md), [cost study](texture-cost.md) and [visual guide](visual-direction.html) |
| Recover old reviews | [Archive layout and verification](private-archive.md) | [Historical evidence](engineering-review.md#historical-evidence) |

## Evidence by world

| World | Source record | Model or map checks |
| --- | --- | --- |
| Malazan | [Sources](../series/malazan/SOURCES.md) | [Art direction](../series/malazan/art-direction.md), [scene profiles](../series/malazan/scene/) |
| Inheritance | [Sources](../series/inheritance/SOURCES.md) | [Map](../series/inheritance/MAP-CHECKS.md), [sites](../series/inheritance/SITE-PLANS.md) |
| Middle-earth | [Sources](../series/middle-earth/SOURCES.md) | [Map](../series/middle-earth/MAP-CHECKS.md), [sites](../series/middle-earth/SITE-PLANS.md) |
| Ice & Fire | [Sources](../series/asoiaf/SOURCES.md) | [Map](../series/asoiaf/MAP-CHECKS.md), [sites](../series/asoiaf/SITE-PLANS.md) |

## Reading the records

The root roadmap and backlog carry current priorities. Earlier [goals](archive/), [plans](superpowers/plans/), country and settlement surveys, implementation reports and the [handoff brief](../HANDOFF-v2.md) describe their own revisions. The source and active tests settle questions about current behaviour. The private art and visual evidence can contain spoilers. Links under `.review/`, `.comparison/`, `research/` and `references/images/` require those local files. The developer workflow has no such dependency.
