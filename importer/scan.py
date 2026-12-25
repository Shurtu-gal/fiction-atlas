"""Read the owned edition offline. No archive extraction or publisher text in the build."""
import argparse
from collections import Counter
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import posixpath
import re
from urllib.parse import unquote
import xml.etree.ElementTree as ET
from zipfile import ZipFile

def member(base, href):
    return posixpath.normpath(posixpath.join(posixpath.dirname(base), unquote(href.split('#')[0])))

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paragraphs = []
        self.images = []
        self.heading = []
        self.tag = ''
        self.p = False

    def handle_starttag(self, tag, attrs):
        tag = tag.split(':')[-1]
        if tag == 'p':
            self.paragraphs.append('')
            self.p = True
        if tag in ('img', 'image'):
            attrs = dict(attrs)
            self.images.append(attrs.get('src') or attrs.get('xlink:href') or attrs.get('href') or '')
        if tag in ('h1','h2','h3'):
            self.tag = tag
            self.heading.append('')

    def handle_endtag(self, tag):
        tag = tag.split(':')[-1]
        if tag == 'p':
            self.p = False
        if tag == self.tag:
            self.tag = ''

    def handle_data(self, text):
        if self.p:
            self.paragraphs[-1] += text
        if self.tag:
            self.heading[-1] += text

def scan(path, inspect):
    with ZipFile(path) as archive:
        container = ET.fromstring(archive.read('META-INF/container.xml'))
        opf = container.find('.//{*}rootfile').attrib['full-path']
        package = ET.fromstring(archive.read(opf))
        manifest = {i.attrib['id']: member(opf, i.attrib['href']) for i in package.findall('.//{*}manifest/{*}item')}
        pages = [manifest[i.attrib['idref']] for i in package.findall('.//{*}spine/{*}itemref')]
        if not pages:
            raise ValueError('Missing reading order')
        images = {member(opf,i.attrib['href']) for i in package.findall('.//{*}manifest/{*}item')
                  if i.attrib.get('media-type','').startswith('image/')}
        images &= set(archive.namelist())
        index = []
        counts, leads = Counter(), {}
        for file in pages:
            body = Page()
            body.feed(archive.read(file).decode('utf-8-sig'))
            row = {'file':file, 'paragraphs':len(body.paragraphs),
                   'images':[member(file,i) for i in body.images if member(file,i) in images]}
            if inspect:
                row['headings'] = [' '.join(t.split())[:100] for t in body.heading[:4]]
                for n,p in enumerate(body.paragraphs,1):
                    for m in re.finditer(r"\b(?:from|through|towards?|at|into|near|beyond|across|to) (?:the )?([A-ZÀ-Þ][\w’'-]{2,}(?: [A-ZÀ-Þ][\w’'-]{2,}){0,2})",p):
                        name = m[1]
                        counts[name] += 1
                        leads.setdefault(name,{'file':file,'paragraph':n})
            index.append(row)
        result = {'title':package.findtext('.//{*}metadata/{*}title'),
                  'creator':package.findtext('.//{*}metadata/{*}creator'),
                  'digest':sha256(path.read_bytes()).hexdigest(),
                  'spine':index,'images':sorted(images)}
        if inspect:
            result['leads'] = [dict(name=name,count=count,**leads[name]) for name,count in counts.most_common(150)]
        return result

if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('epub',type=Path)
    cli.add_argument('--inspect',action='store_true',help='Include private heading and potential place index')
    args = cli.parse_args()
    print(json.dumps(scan(args.epub,args.inspect),ensure_ascii=False,indent=2))
