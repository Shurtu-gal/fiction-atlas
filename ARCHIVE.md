# Private research snapshot

**Contains spoilers and private third-party study copies.** This branch is a recovery source. Keep it separate from main. The [archive guide](docs/private-archive.md) explains the access model, exclusions and historical links.

| Path | Verified files | Use |
| --- | ---: | --- |
| [Research shelf](research/index.html) | 643 | [Catalogue notes](research/README.md), four series studies, provenance and source records |
| [Reference register](references/references.md) | 23 images | 19 working references and four [Wall studies](references/images/wall/) copied from the historical artwork comparison |
| [Earlier trials](.comparison/) | 31 | Preserved pilot and comparison builds, pages and scripts |

Verify the 697 private files from the root with `shasum -a 256 --quiet -c ARCHIVE.sha256`. Every file in the manifest was compared with its source at the time of archiving. The index and this note are maintenance files. The original portable research ZIP duplicates the research shelf and remains outside Git. Historical `.review/` files are managed separately. Original artwork attribution and permissions must be checked individually before any reuse.

Open [the research library](research/index.html) directly from disk. To see how records connect to current models, follow the [inventory guide](docs/landmarks.md) using `--private`. Keep this worktree private and avoid checking this branch out over an existing developer checkout.

Open [the curated review index](reviews/README.md) for additional evidence. The checksum manifest also covers the review files.
