# Private research and review recovery

[Handoff](../HANDOFF.md) · [Visual workflow](visual-review.md) · [Source register](../references/references.md)

## Published private snapshot

The private GitHub branches were pushed and verified after the initial local handoff. The research branch now includes a compact gallery under `reviews/index.html`. Open it from a separate checkout. The first and final Castle Black sliders use compressed copies. The reference viewer reads the original artwork from the same branch. All 43 pairs and four artwork comparisons were checked. Preserve the original full-resolution studies in the working archive.

The two temporary gallery ZIPs were removed after checking each member against the local files. The full historical capture directory remains local. Seven disposable verified-build folders were removed. Older reports and manifests describe their original state.

## Where things live

| Location | Contents and purpose |
| --- | --- |
| `main` and `v4-codecleanup` | Reader, parsed series records, production materials, attribution, tests, documentation and review tools. New galleries can be generated without the archive. |
| `research-and-review` | Separate private branch with the source research shelf, comparison builds, saved plates and supplied Wall studies. See its `ARCHIVE.md` and `ARCHIVE.sha256`. These files contain spoilers and third-party material. |
| Original local `.review/` | Historical galleries, scripts, recordings, intermediate failures and artwork pairings. This directory stays outside Git. Keep the entire tree and its relative links. |
| Original local `research/portable/Fiction-Atlas-Research.zip` | Additional 388,707,634-byte copy. SHA-256 `adb685ec6abe9509eedba1698641f54854cf519a934d5269c8f002ed52402b1b`. All 643 member contents matched the 643 source files. This duplicate was removed locally after verifying every member and all six GitHub branch tips. Recover the shelf from the research branch. |

Use an access-controlled repository. A branch in the same repository shares its audience. Anyone with repository read access may retrieve private objects. Keep study materials separate from the shipped, individually attributed assets. Inspect creators, licence terms and access before any future distribution. Linked artwork or a downloadable model does not confer redistribution rights.

## Recover research beside a checkout

Avoid switching the original working directory to the archive branch. Checking out or leaving a branch that tracks otherwise ignored files can overwrite or remove local originals. Use a fresh sibling directory. Run from the repository root with the local archive branch available.

```sh
git worktree add --detach ../atlas-research research-and-review
cd ../atlas-research
shasum -a 256 --quiet -c ARCHIVE.sha256
```

On another machine after the branch is available remotely, use `origin/research-and-review` in the worktree command. The initial handoff created local branches and the subsequent publication verified them on GitHub. Check `git branch -a` before assuming a remote copy exists. The ordinary application branch is usable by itself. Open `research/index.html` directly to browse the shelf. Read `research/README.md` for coverage, revisions and rights notes. In this separate tree, install dependencies, run `npm run atlas:build`, then `npm run inventory -- recovered-01 --private`. Open `.review/recovered-01/index.html`. The catalogue can link saved images without the historical gallery backup.

The archive is a snapshot. For new development keep the applications and archives in separate worktrees. If a future main revision needs local artwork in place, copy only the verified private inputs into an **empty**, ignored destination in a fresh checkout. Do not merge the branch or stage its private paths on main.

## Restore historical evidence

Use the original tree or a separately supplied private backup. A research ZIP alone cannot recover the captures. On a fresh volume, allow enough room for both the backup and its extracted files. Check the supplied SHA-256 and manifest first. Inspect any archived links before extracting. Never extract over existing work or follow archived links to copy dependencies.

A restored root should contain sibling directories `.review/`, `.comparison/`, `references/images/` and `research/`. The research worktree provides the last three. Put `.review/` there **before** generating new output, or restore it in another fresh directory with those siblings. Preserve the original paths, including the leading dots.

1. Check `.review/black/index.html` and `.review/black/reference.html`. Select the ice, road, woods and tower views. The artwork page loads from `art/` and `plates/`. The winter slider uses sibling study folders. Extra copies of four input images live in `references/images/wall/` on the archive branch.
2. Open `maps-2b`, `maps-3b` and `maps-3c` under `.review/`. Try each width, rotate through the four worlds, drag the divider, open linked PNGs and play a trip. Preserve relative paths back to `references/images/`.
3. For `p3-work` and `p3-courts` restore both sets of sibling capture directories. Check opening, reverse and narrow frames and a film. For newer galleries run `npm run review:check -- <name>`. Older gallery formats need their own controls.
4. Two historical `maps-2b/{original,preview}/node_modules` links contain absolute paths to the original machine. The `phase2-baseline` links point to `../../node_modules` and `../../public`. Preserve link targets as text when backing up. On another machine use an isolated checkout and reinstall dependencies to rerun a study. Static slides need the image files only.
5. The historical `.comparison/trial.html` expects an old trial server, a POST endpoint and an atlas at loopback port 4173. Archived web pages can depend on unavailable remote resources. Do not serve the repository root or assume old interactive builds reflect the current code.

## Privacy and size review

An initial scan checked filenames, common private key and token patterns and absolute paths over the historical Git objects and proposed files. It found no matching credentials or book-file names. It cannot certify absence of sensitive data. Existing historical notes and original briefs contain local paths. They remain in the private history. The largest added file is the 78,922,144-byte Westlands plate. Expect a large-file warning. The current evidence fits individual regular Git blobs. Consider LFS before accumulating repeated revisions of the plates or adding large media. Keep the full historical review and portable ZIP outside this branch.

Before any future publication inspect `git diff --stat main...research-and-review`, access controls, file sizes and rights. Run `git ls-tree -r --name-only main -- .review .comparison research references/images` and expect no entries. Run the production release check independently. No publication or remote setting changes are part of this procedure.
