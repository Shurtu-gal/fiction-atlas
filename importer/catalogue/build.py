"""Assemble the private reference shelf. Never import this archive from the reader."""
from collections import Counter, defaultdict
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile
import argparse
import json
import re
import shutil
import subprocess
import unicodedata
from evidence import annotate

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
LIB = ROOT / 'series'
DEST = ROOT / 'research'
WORLDS = {'malazan':'Malazan', 'inheritance':'Inheritance', 'middle-earth':'Middle-earth', 'asoiaf':'Ice & Fire'}
PRIVATE = 'Private edition • study only. No redistribution or reader asset licence.'
BASIS = 'Prior atlas register • check against the edition'
records = []
keys = set()


def clean(s):
    return re.sub(r'\[[^\]]*\]\([^)]+\)', '', s).replace('**','').strip(' ·')


def slug(s):
    ascii_text = unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode()
    return re.sub('[^a-z0-9]+','-',ascii_text.lower()).strip('-')


def add(world, key, **row):
    uid = world + '/' + key
    if uid in keys:
        raise ValueError('Conflicting identifier ' + uid)
    keys.add(uid)
    row.update(series=world, id=uid)
    if row.get('image'):
        file = (DEST / row['image']).resolve()
        if not file.is_relative_to((DEST / world).resolve()) or not file.is_file():
            raise ValueError('Missing or nonlocal file: ' + str(file))
        row['sha256'] = sha256(file.read_bytes()).hexdigest()
    records.append(row)
    return row


def plate(world, key, title, book, archive, member, **details):
    rel = Path(world) / 'plates' / (key + Path(member).suffix.lower())
    target = DEST / rel
    target.parent.mkdir(exist_ok=True)
    original = archive.read(member)
    if not target.exists():
        target.write_bytes(original)
    if target.read_bytes() != original:
        raise ValueError('Existing copy differs from source: ' + str(rel))
    return add(world, 'plate-'+key, title=title, place=title, kind='map', region=title,
               image=str(rel), rights=PRIVATE, source=('Complete Malazan omnibus · ' if world=='malazan' else '')+book+' · '+member, era=book,
               inspection='Original bytes verified', **details)


def main_books(world, books):
    folder = LIB / world
    data = json.loads((folder/'review.json').read_text())
    volumes = {v['id']:v for v in data['volumes']}
    sheets = {}
    for p in data['plates']:
        vol = volumes[p.get('volume',data['volumes'][0]['id'])]
        with ZipFile(books / vol['epub']) as z:
            sheets[p['id']] = plate(world,p['id'],p['title'],vol['title'],z,p['file'],
                                     note='Published plate from the local reading edition. Compare adjacent sheets and later printings.')
    approaches = defaultdict(list)
    for a in data['approaches']:
        citation = ' · '.join(str(a[k]) for k in ['volume','section'] if k in a)
        if a.get('paragraph'):
            citation += ' ¶'+str(a['paragraph'])
        if a.get('note'):
            approaches[a['place']].append((citation+'  '+a['note']).strip())
    for group in ['places','water','ridges','roads','cover']:
        for p in data[group]:
            s = sheets.get(p.get('plate'),{})
            k = p['id']
            category = p.get('kind',group)
            label = p.get('name') or k.replace('-',' ').capitalize()
            locator = p.get('passage') or p.get('learned') or {}
            cite = ' · '.join(str(locator[a]) for a in ['volume','section','scene','paragraph'] if a in locator)
            note = p.get('note') or ('Atlas working label for a '+category+' feature. Check the printed sheet for the extent and name.')
            add(world,group+'-'+k,title=label,place=label,kind='place' if group=='places' else 'terrain',
                region=s.get('title',''),era=data['era'],realm=data['space'],tags=[category],
                source=(s.get('source') or cite or 'Series review')+' · '+group+'/'+k,
                inspection=BASIS,note=note,aliases=p.get('aliases',[]),design=' '.join(approaches[k]),
                links=[s['id']] if s else [],precision='Approximate' if p.get('approximate') else '',
                locator=cite)


def malazan(books):
    root = LIB / 'malazan' / 'research'
    inv = (root/'book-plates.md').read_text()
    net = (root/'plate-register.md').read_text()
    info = json.loads(subprocess.check_output(['node', HERE/'malazan.mjs'],cwd=ROOT))
    guides = {(ref,slug(item['name'])):item for item in info['guides'] for ref in item['sheets']}
    gazetteer = {(ref,slug(item['name'])):item for item in info['places'] for ref in item['sheets']}
    mentions = {}
    for volume, entries in json.loads((root/'mentions.json').read_text()).items():
        for item in entries:
            mentions.setdefault(item['place'], f"Name witness only · {volume} · {item['section']} ¶{item['paragraph']}")
    forms = {}
    for i,m in enumerate(re.finditer(r'^\| ([^|]+) \| 1 · (.+?) \|$', inv, re.M),1):
        for j,file in enumerate(re.findall(r'\x60([^\x60]+)\x60',m[2]),1):
            forms[f'{i}.{j}'] = (m[1],'OPS/'+file)
    groups = re.split(r'^## (\d+\.\d+) · (.+)$',net,flags=re.M)[1:]
    assert len(groups)==60 and len(forms)==20
    zfile = next((books/'Fiction/Malazan Book of the Fallen').glob('The Complete*.epub'))
    with ZipFile(zfile) as z:
        for i in range(0,len(groups),3):
            key,region,body=groups[i:i+3]
            book,member=forms[key]
            label = body.strip().split('\n\n')
            s=plate('malazan',key,region,book,z,member,note=clean(label[1]),realm='Malazan world')
            aliases=defaultdict(list)
            marks=[]
            for heading,line in re.findall(r'^\*\*(.+?)\*\*\n([^\n]+)',body,re.M):
                for name in line.split(' · '):
                    if ' → ' in name:
                        alias,main=name.split(' → ',1)
                        aliases[main].append(alias)
                    else:
                        marks.append((heading,name))
            s['aliases']=[n for _,n in marks]
            for j,(heading,name) in enumerate(marks):
                design={'On the sheet only':'Locate the mark on this sheet before assigning a world position.',
                        'Local plan':'Use the city’s internal frame. Confirm the approach on the regional sheet.',
                        'Regional guides':'Compare the labelled feature with the neighbouring region before drawing its extent.',
                        'World destinations':'Check the connection to its host landscape against this plate.'}.get(heading,'')
                lookup=(key,slug(name))
                match=(gazetteer if heading=='World destinations' else guides).get(lookup,{})
                row=add('malazan',f'{key}-{j}-{slug(name)}',title=name,place=name,kind='place',region=region,
                    era=book,realm='Malazan world',inspection=BASIS,tags=[heading],aliases=aliases[name],
                    source=f'Complete Malazan omnibus · {book} · sheet {key} · {member}',note=heading+' · '+region,design=design,
                    links=[s['id']],precision='Sheet only' if heading=='On the sheet only' else '')
                if match:
                    row['note']=match['note']
                    row['tags'].append(match['kind'])
                    if heading=='World destinations':
                        row['links'].append('malazan/gazetteer-'+match['id'])
                    if match['kind']=='town':
                        row['design']='Keep the settlement near the printed symbol. Street geometry, population and fortifications require separate evidence.'
    for item in info['places']:
        refs=item['sheets']
        source=item['source']
        local=[('malazan/plate-'+r) for r in refs]
        add('malazan','gazetteer-'+item['id'],title=item['name'],place=item['name'],kind='place',
            region=' · '.join(refs) or 'Beyond opening sheets',realm='Malazan world',era='Physical gazetteer',
            inspection=BASIS,tags=['Gazetteer',item['kind']],aliases=item.get('aliases',[]),
            source='Physical gazetteer · '+item['id'] if source.startswith('http') else source,
            url=source if source.startswith('http') else '', locator=mentions.get(item['id'],''),
            note=item['note'],links=local,precision='Regional marker' if item.get('approximate') else 'Atlas anchor',
            design='Confirm scale from the regional plate before assigning local geometry. The earliest name witness alone does not establish a site.')
    malazan_context(root)
    for line in (root/'map-catalogue.md').read_text().splitlines():
        parts = [x.strip() for x in line.strip('|').split('|')]
        if len(parts)<5 or not parts[0].isdigit():
            continue
        name,url = re.search(r'\[(.+?)\]\((https?://[^)]+)\)',parts[1]).groups()
        add('malazan','catalogue-'+parts[0],title=name,place=name,kind='map',url=url,
            inspection='Previously catalogued • page description',source='Malazan Maps · '+parts[2],
            note=clean(parts[4]),region=parts[3],rights='Reference link only.')


def malazan_context(root):
    # Preserve existing researcher notes and their separate source links when moving the archive.
    for source in ['world-geography','city-sites']:
        for i,line in enumerate((root/(source+'.md')).read_text().splitlines()):
            if not line.startswith('| '):
                continue
            values=[x.strip() for x in line.strip('|').split('|')]
            if values[0] in ('City','Site','Town','Region','Published plate','---'):
                continue
            urls=re.findall(r'\[([^\]]+)\]\((https?://[^)]+)\)',line)
            values=[re.sub(r'\[([^\]]+)\]\([^)]+\)',r'\1',v).replace('*','').replace(chr(96),'') for v in values]
            site=values[0]
            add('malazan',source+'-'+str(i),title=site+' · '+('site study' if source=='city-sites' else 'regional comparison'),
                kind='study',region=site,place=site,realm='Malazan world',era='Multiple editions',
                creator='Earlier atlas review',source=source+'.md · row at line '+str(i+1),
                url=urls[0][1] if urls else '',further=urls[1:],inspection='Prior review • citations carried forward',
                note=values[1],design=values[2] if len(values)>2 else 'Use the regional sheet for local geometry. Preserve disagreements about continental extent.',
                aliases=[title for title,_ in urls])


def import_research():
    for world in WORLDS:
        path=DEST/world
        path.mkdir(exist_ok=True)
        for file in sorted(path.glob('*.json')):
            for i,row in enumerate(json.loads(file.read_text())):
                add(world,file.stem+'-'+str(i),**row)


def write_catalogue():
    # A classic script works from a copied file:// directory without a local HTTP server.
    package = dict(worlds=WORLDS,records=records)
    content=json.dumps(package,ensure_ascii=False,separators=(',',':'))
    (DEST/'archive.js').write_text('window.ARCHIVE = '+content+';\n')
    (DEST/'inventory.json').write_text(json.dumps(package,ensure_ascii=False,indent=2)+'\n')
    for name in ['index.html','shelf.css','shelf.js']:
        if (HERE/name).exists():
            shutil.copyfile(HERE/name, DEST/name)
    for w in WORLDS:
        print(w,Counter(r['kind'] for r in records if r['series']==w))
    print('Images',sum(bool(r.get('image')) for r in records),'Records',len(records))


if __name__ == '__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('--books',type=Path,default=Path.home()/'Books')
    opt=args.parse_args()
    for w in WORLDS:
        (DEST / w).mkdir(parents=True,exist_ok=True)
    malazan(opt.books)
    for w in list(WORLDS)[1:]:
        main_books(w,opt.books)
    import_research()
    annotate(records, DEST)
    write_catalogue()
