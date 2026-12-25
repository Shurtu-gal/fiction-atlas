"""Rebuild the reviewed place-name index from the reader's local omnibus."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import unicodedata
import xml.etree.ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
EDITION = (Path.home() / "Books/Fiction/Malazan Book of the Fallen"
           / "The Complete Malazan Book of the Fallen - Steven Erikson.epub")
OUTPUT = ROOT / "series/malazan/research/mentions.json"
EPUB_SHA256 = "d571c2a62191912ca1efd1c037476059899d1b59a8a9d3d0a35f6bc31deaa920"

# Continuations are untitled in the spine. Part dividers and separately
# packaged epigraphs have no paragraph positions in the preceding section.
CONTINUATIONS = {
    "aprologue.html": ["afrontmatter005.html"],
    "9780765348838_ch07.html": ["9780765348838_ch07a.html"],
    "9781429925884_ch24.html": ["9781429925884_ch24-1.html", "9781429925884_ch24a.html"],
    "9781429969475_ch23.html": ["9781429969475_cha23.html"],
    "9781429969475_ch24.html": ["9781429969475_cha24.html"],
}

# These ordinary names have been screened in this edition. Unreviewed additions
# to the gazetteer stay out of the index even when they appear to match.
ORDINARY = set("""
awldan blackdog-forest estobanse gadrobi-hills kokakal-sea rhivi-plain trate wickan-plains
bluerose-sea capustan clatar-sea dosin-pali dracons-sea drift-avalii elingarth
gedry genabackis genabaris hissar itko-kan jhag-odhan karakarang karas-sea
karashimesh kartool kolanse-bay lake-azur letheras malaz-city mengal nathilog
nemil otataral-island otataral-sea ouster-sea quon-tali rennis seekers-deep sepik
shal-morzinn stratem ubaryd vathar-forest yath-alban yghatan
""".split())

# For a name with a second sense, accept only the first reviewed geographic
# occurrence in each volume. Tuples are (chapter number, paragraph), 0 = prologue.
# Missing volumes have no approved hit. Walk and Strike never unambiguously
# identify the mapped settlements. An island, title, colour or army is not a city.
REVIEWED = {
    "apple": {1: (9, 206)},
    "aren": {1: (2, 172), 2: (0, 84), 3: (5, 230), 4: (3, 775), 6: (2, 430),
             7: (13, 195), 8: (5, 407), 9: (5, 174), 10: (1, 297)},
    "assail": {3: (20, 726), 5: (16, 97), 6: (7, 95), 7: (17, 467),
               8: (2, 260), 9: (16, 95)},
    # This passage explicitly distinguishes the town from other places in
    # the region. Elsewhere the same name can denote a province or its people.
    "bluerose-city": {7: (6, 284)},
    "callows": {1: (5, 65), 3: (7, 242), 6: (17, 14), 7: (7, 24)},
    "cawn": {2: (6, 232)},
    "coral": {3: (3, 179), 6: (5, 115), 7: (17, 453), 8: (1, 322),
              9: (12, 338), 10: (11, 40)},
    "drene": {7: (0, 116), 9: (22, 429)},
    "dresh": {5: (19, 165), 9: (6, 173)},
    "geleen": {2: (20, 379)},
    "gredfallan": {3: (9, 193), 8: (3, 104)},
    "gris": {6: (1, 119)},
    "lether": {4: (23, 79), 5: (1, 137), 6: (17, 91), 7: (1, 264),
               8: (7, 127), 9: (2, 55), 10: (12, 22)},
    "mersin": {6: (2, 235)},
    "mott": {3: (3, 88), 6: (8, 331), 7: (17, 276), 9: (15, 107)},
    "one-eye-cat": {1: (9, 204), 3: (3, 88), 8: (3, 228), 9: (19, 719)},
    "pale": {1: (2, 24), 3: (1, 122), 4: (2, 862), 6: (5, 116),
             7: (10, 260), 8: (0, 58), 9: (16, 138), 10: (1, 310)},
    "perish": {6: (17, 14), 7: (7, 24), 9: (2, 273)},
    # Keep the geographic sense. In volumes 3 and 7, wait for an unambiguous
    # reference to the region rather than a figurative phrase or a bare list.
    "raraku": {1: (3, 35), 2: (1, 41), 3: (8, 83), 4: (4, 331), 6: (0, 1),
               7: (13, 203), 8: (9, 378), 9: (5, 304), 10: (24, 1182)},
    "saltoan": {3: (1, 15), 8: (6, 311)},
    "ugarat": {4: (14, 144), 6: (1, 53), 8: (10, 77)},
}

# In these particular volumes a different feature, occupation or event bears
# the name before the relevant geographic usage. None means no confirmed match.
EXCEPTIONS = {
    ("darujhistan", 3): (1, 10), ("ehrlitan", 10): (13, 67),
    ("falar", 7): (22, 91), ("jacuruku", 9): None,
    ("korel", 9): (5, 158), ("li-heng", 6): (11, 76),
    ("li-heng", 9): (9, 233), ("seven-cities", 10): (2, 414),
    ("unta", 7): (16, 317),
}
ORDINARY.update(place for place, _ in EXCEPTIONS)


def normalize(text):
    expanded = unicodedata.normalize("NFC", text).translate(str.maketrans({
        "’": "'", "‘": "'", "‑": "-", "‐": "-", "\xad": None,
    }))
    return " ".join(expanded.split())


def read_catalog():
    code = """
      import { library } from './series/malazan/library.ts';
      import { geography } from './series/malazan/geography.ts';
      console.log(JSON.stringify([library, geography.map(({id,name}) => [id,name])]));
    """
    books, places = json.loads(subprocess.check_output(
        ["node", "--input-type=module", "--eval", code], cwd=ROOT))
    if len(dict(places)) != len(places) or len({b["id"] for b in books}) != 10:
        raise ValueError("Duplicate or missing catalog IDs")
    if (ORDINARY | REVIEWED.keys()) - dict(places).keys():
        raise ValueError("The reviewed place IDs have changed")
    names = {normalize(name): key for key, name in places}
    names.update({name.upper(): key for name, key in names.copy().items()})
    if names.get("Y'Ghatan") == "yghatan":
        names["Y'ghatan"] = "yghatan"
    # Match the longest complete name first, including excluded names, so
    # a longer city name cannot be mistaken for its parent continent.
    alternatives = "|".join(map(re.escape, sorted(names, key=len, reverse=True)))
    pattern = re.compile(r"(?<![\w-])(?:" + alternatives + r")(?![\w-]|'(?!s\b)[A-Za-z])")
    return books, names, pattern


def sections(archive, books):
    package = ET.fromstring(archive.read("OPS/package.opf"))
    files = {n.get("id"): n.get("href") for n in package.findall(".//{*}item")}
    spine = [files[n.get("idref")] for n in package.findall(".//{*}itemref")]
    nav = ET.fromstring(archive.read("OPS/toc.ncx")).find("./{*}navMap")

    def label(n):
        return n.findtext("./{*}navLabel/{*}text")

    volumes = [v for v in nav if re.match(r"^BOOK \d+:", label(v))]
    last = -1
    for number, (node, book) in enumerate(zip(volumes, books, strict=True), 1):
        if label(node) != f"BOOK {number}: {book['title'].upper()}":
            raise ValueError(f"Volume order differs at book {number}")
        entries = [n for n in node.findall(".//{*}navPoint")
                   if re.fullmatch(r"Prologue|Chapter .+|Epilogue(?: I{1,2})?", label(n))]
        chapter = 0
        for point, section in zip(entries, book["sections"], strict=True):
            name = label(point)
            if name.startswith("Chapter "):
                chapter += 1
                name = f"Chapter {chapter}"
            if name != section["name"]:
                raise ValueError(f"Section mismatch for {book['id']}, {name}")
            file = point.find("./{*}content").get("src").partition("#")[0]
            group = [file, *CONTINUATIONS.get(file, [])]
            pos = spine.index(file)
            if pos <= last or spine[pos:pos + len(group)] != group:
                raise ValueError(f"Unexpected spine at {file}")
            last = pos + len(group) - 1
            yield number, book["id"], section["id"], group


def paragraphs(archive, number, files):
    ordinal = 0
    for file in files:
        body = ET.fromstring(archive.read("OPS/" + file)).find("./{*}body")
        parents = {child: node for node in body.iter() for child in node}
        for p in body.findall(".//{*}p"):
            ordinal += 1
            style = p.get("class")
            if number == 1:
                include = style in {"indent", "indent1", "noindent", "noindentt", "noindent1"}
            elif number == 3:
                include = style in {"co", "tx", "sb", "txs", "tni", "dl", "cdl-ns", "cdl"}
            elif number == 9:
                include = (style in {"para", "indent-para"}
                           and parents[p].get("class") != "blockquote1")
            else:
                include = style in {"para", "paraNoIndent", "chapterOpenerText", "chapterDateline"}
            if include:
                text = normalize("".join(p.itertext()))
                if text:
                    yield ordinal, text


def build(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != EPUB_SHA256:
        raise ValueError("This edition has not been reviewed. Check its spine and paragraph positions.")
    books, names, pattern = read_catalog()
    result = {b["id"]: [] for b in books}
    required = {(place, book): value for place, by_book in REVIEWED.items()
                for book, value in by_book.items()}
    required.update({k: v for k, v in EXCEPTIONS.items() if v is not None})
    seen = set()
    total = 0
    with ZipFile(path) as archive:
        for number, book, section, group in sections(archive, books):
            total += 1
            found_body = False
            for paragraph, text in paragraphs(archive, number, group):
                found_body = True
                for match in pattern.finditer(text):
                    place = names[match.group()]
                    key = (place, number)
                    if key in seen:
                        continue
                    if key in required:
                        ch, p = required[key]
                        if ("prologue" if ch == 0 else f"chapter-{ch}", p) != (section, paragraph):
                            continue
                    elif place not in ORDINARY or key in EXCEPTIONS:
                        continue
                    result[book].append({"place": place, "section": section, "paragraph": paragraph})
                    seen.add(key)
            if not found_body:
                raise ValueError(f"No narrative paragraphs found in {book}/{section}")
    if required.keys() - seen or total != 263:
        raise ValueError(f"Missing reviewed passages {sorted(required.keys() - seen)} or sections ({total})")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--epub", type=Path, default=EDITION)
    parser.add_argument("--check", action="store_true", help="compare with the saved index without writing")
    options = parser.parse_args()
    result = build(options.epub)
    data = json.dumps(result, indent=2, ensure_ascii=False) + "\n"
    if options.check:
        if OUTPUT.read_text(encoding="utf-8") != data:
            raise SystemExit("The saved place index differs from the local edition.")
    else:
        OUTPUT.write_text(data, encoding="utf-8")
    print(f"{len(result)} volumes, 263 sections, {sum(map(len, result.values()))} place references")


if __name__ == "__main__":
    main()
