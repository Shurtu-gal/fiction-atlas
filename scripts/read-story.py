"""Read local source paragraphs with stable omnibus citations. No text export."""
import argparse
import re
import runpy
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

source = runpy.run_path(str(Path(__file__).with_name("index-mentions.py")))

def read_section(z, group):
    for file in group:
        body = ET.fromstring(z.read('OPS/' + file)).find('./{*}body')
        for p in body.findall('.//{*}p'):
            yield p.get('class', ''), ' '.join(''.join(p.itertext()).split())

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('book', type=int)
    parser.add_argument('section')
    parser.add_argument('ranges', nargs='*')
    parser.add_argument('--summary',action='store_true')
    parser.add_argument('--find',type=lambda s:re.compile(s,re.I))
    parser.add_argument('--limit',type=int)
    args = parser.parse_args()
    section = args.section
    if section.isnumeric():
        section = 'chapter-'+section if int(section) else 'prologue'
    catalog = source['read_catalog']()[0]
    with ZipFile(source['EDITION']) as z:
        group = next(g for number, _, name, g in source['sections'](z,catalog)
                     if number == args.book and name == section)
        rows = list(read_section(z,group))
        print(', '.join(group),'·',len(rows),'paragraphs')
        spans = [(int(v.split('-')[0]),int(v.split('-')[-1] or len(rows))) for v in args.ranges]
        for i,(style,text) in enumerate(rows,1):
            if spans and not any(lo<=i<=hi for lo,hi in spans): continue
            if args.find and not args.find.search(text): continue
            if args.summary and i>5 and i<len(rows)-1 and i%40 and style in {
                'indent', 'para', 'tx', 'indent-para', 'indent1', 'txs'
            } and text and rows[i-2][1]: continue
            limit = args.limit or (110 if args.summary else len(text))
            print(i,style,text[:limit]+('…' if len(text)>limit else ''))
