# Private research catalogue

Open `research/index.html` from the project root as a local file. A separate copy works with no repository, network or running reader. The archive contains later-book material. **Finished art** opens a balanced selection from the four worlds. **Boards & albums** groups the Pinterest and Imgur references separately. **Design pairs** opens four curated comparisons per world in one click. **Maps** selects local sheets. Use **All references** to search across records and **Online leads & gaps** for missing material. The inventory stores attribution and terms for future review. **Atlas comparisons** pairs previous captures with source sheets, art or another capture. **Coverage** groups the evidence and uncertainties by world. The handoff and sample checks are in `research/REVIEW.md` and `research/INDEPENDENT-REVIEW.md`.

Git contains the tools only. Keep a personal backup of the entire `research/` folder or its verified `portable/Fiction-Atlas-Research.zip`. The private source files, editorial notes and images cannot be recovered from a clone. Do not expose the folder through a general-purpose web server, commit it, or copy it to the reader’s public assets.

## Rebuilding from a local research copy

Run these commands at the atlas root with the project dependencies, Python 3.10+, a Node version supporting direct TypeScript imports, Chrome and the local reading editions available.

```sh
python3 importer/catalogue/build.py
node importer/catalogue/verify.cjs
npm run build
node importer/catalogue/isolation.mjs
python3 importer/catalogue/pack.py
```

The builder reads the earlier series registers, private per-world JSON arrays and the source editions. Use `--books PATH` for a different ebook library root. Every image path is relative to the catalogue. A record key is its world, JSON filename stem and zero-based array position. Append new entries without moving old ones. Private `revisions.json` applies field corrections by key. Changing editions, filenames or record order requires checking the key references and source locations again. Keep study links independent of reader checkpoints.

The offline test copies the catalogue to a temporary directory, checks every image hash and link, then tests the copy in Chrome with the network disabled. To test an extracted package, point `ARCHIVE_DIR` at its directory. The isolation test checks ignored paths and a throwaway local reader server, and scans the current release. The packer includes the catalogue, review notes, JSON inputs and indexed images. It checks every packaged file against the original before replacing the previous local zip.

The catalogue records access and provenance. A name match is only a way back to the edition. Check the book or plate before promoting any observation to the atlas. External art and model records carry no automatic permission to use them as reader assets.
