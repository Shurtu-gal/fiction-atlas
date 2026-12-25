"""Locate possible early mentions of places whose first plate is in a later book.

Read only the sections named in the local edition register. Emit locators, never
passage text. A lexical hit alone does not authorize a location or its release.
"""
from pathlib import Path
from zipfile import ZipFile
from scan import Page
import argparse
import json
import re
import unicodedata


def normalize(text):
    text = unicodedata.normalize('NFC', text.casefold()).replace('’', "'")
    return ' '.join(text.split())


def report(review, library):
    books = review['volumes']
    order = {book['id']: i for i, book in enumerate(books)}
    plates = {p['id']: order.get(p.get('volume'), 0) for p in review['plates']}
    for p in review['plates']:
        if p.get('volume') and p['volume'] not in order:
            raise ValueError('Unknown volume for ' + p['id'])
    hits = {}
    for place in review['places']:
        first = min([plates[place['plate']]] +
                    [plates[p['id']] for p in review['plates'] if place['id'] in p.get('also', [])])
        if not first or place.get('learned'):
            continue
        key = re.sub('^the ', '', normalize(place['name']))
        hits[place['id']] = (first, re.compile(r'(?<!\w)' + re.escape(key) + r'(?!\w)'), place['name'])
    found = {}
    for number, book in enumerate(books):
        pending = {key: pat for key, (first, pat, _) in hits.items() if first > number and key not in found}
        if not pending:
            continue
        pages = {}
        with ZipFile(library / book['epub']) as source:
            for i, section in enumerate(book['sections']):
                path = section['file']
                if path not in pages:
                    page = Page()
                    page.feed(source.read(path).decode('utf-8-sig'))
                    pages[path] = [normalize(p) for p in page.paragraphs]
                text = pages[path]
                following = book['sections'][i+1:i+2]
                end = len(text)
                if following and following[0]['file'] == path:
                    end = following[0]['first'] - 1
                for j in range(section.get('first', 1)-1, end):
                    for key in list(pending):
                        if pending[key].search(text[j]):
                            found[key] = (number+1, section['id'], path, j+1)
                            del pending[key]
    for key, (first, _, name) in hits.items():
        yield dict(id=key, name=name, firstPlateBook=first+1, possibleMention=found.get(key))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('review', type=Path)
    parser.add_argument('--library', type=Path, default=Path.home() / 'Books')
    args = parser.parse_args()
    data = json.loads(args.review.read_text())
    print(json.dumps(list(report(data, args.library)), ensure_ascii=False, indent=2))
