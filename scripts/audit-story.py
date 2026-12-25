"""Verify private edition citations and give reviewers a passage-level checklist.

The output contains only ordinals, hashes, flags and counts. A literal-name
match is a proofreading aid and does not prove the identity or a location.
"""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re
import runpy
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
reader = runpy.run_path(str(ROOT/'scripts/read-story.py'))
edition = reader['source']
file = edition['EDITION']
books = edition['read_catalog']()[0]
args = argparse.ArgumentParser()
args.add_argument('--output', type=Path)
args.add_argument('--volume', type=int)
args.add_argument('--flag', action='store_true')
opts = args.parse_args()
digest = sha256(file.read_bytes()).hexdigest()
if digest != edition['EPUB_SHA256']:
    raise ValueError('Local edition changed. Recheck paragraph numbers first.')
notes = {i:json.loads((ROOT / 'series/malazan/story' / f'{i:02}.json').read_text()) for i in range(1,11)}
manifest = {'edition':digest,'volumes':{}}
failures=[]
book_stats={}

def token(text):
    return re.sub(r'[^a-z0-9]', '', text.lower())

def words(name):
    return [w for w in re.findall(r"[\w’'–-]+",name) if w.lower() not in (
        'the','an','and','a','of','captain','high','sergeant','corporal','soldier','mage','lady','lord','prince','elder','king')]

with ZipFile(file) as z:
    for number,book,key,files in edition['sections'](z,books):
        if opts.volume and number!=opts.volume: continue
        stats=book_stats.setdefault(number,Counter())
        volume=manifest['volumes'].setdefault(book,{})
        ordinal=(next(i for i,x in enumerate(books[number-1]['sections']) if x['id']==key))
        original=number==1 and ordinal<6
        rows=notes[number].get(key,[])
        stats['total']+=1
        status='pilot' if original else 'pending' if not rows else 'partial' if any(r.get('partial') for r in rows) else 'reviewed'
        stats[status]+=1
        rec=volume[key]={'files':files,'status':status}
        if not rows: continue
        ps=[t for _,t in reader['read_section'](z,files)]
        rec['length']=len(ps)
        rec['observations']=[]
        combined=token(' '.join(ps))
        for j,row in enumerate(rows):
            start=row['p']
            end=row.get('end',start)
            cite = f'{number:02} {key} #{j+1} s{row["s"]} ¶{start}–{end}'
            excerpt='\n'.join(ps[start-1:end]).strip()
            if not (0<start<=end<=len(ps)) or not excerpt:
                failures.append(cite+' invalid or empty source')
                continue
            stats['rows']+=1
            local=token(excerpt)
            context=token(' '.join(ps[max(0,start-12):end+12]))
            missing=[]
            for name in row.get('seen',[]):
                names=words(name)
                if not names: continue
                if not any(token(w) in local for w in names):
                    tier = 'context' if any(token(w) in context for w in names) else 'section' if any(token(w) in combined for w in names) else 'check'
                    stats[tier]+=1
                    if tier=='check': missing.append(name)
                stats['direct']+=1
            if missing and opts.flag: print(cite,'/'.join(missing))
            if any(row.get(k) for k in ['route','reportedRoute']): stats['routes']+=1
            if any(row.get(k) for k in ['units','reportedUnits']): stats['forces']+=1
            if row.get('at'): stats['located']+=1
            rec['observations'].append([row['s'],start,end,sha256(excerpt.encode('utf8')).hexdigest()[:20],
                sha256(json.dumps(row,ensure_ascii=False,sort_keys=True).encode()).hexdigest()[:20]])
for n,stats in book_stats.items():
    print(f'{n:02} reviewed {stats["pilot"]+stats["reviewed"]}/{stats["total"]}, partial {stats["partial"]}, '
          f'pending {stats["pending"]}, new rows {stats["rows"]}, located {stats["located"]}, '
          f'direct {stats["direct"]}, nonliteral names {stats["check"]}, routes {stats["routes"]}, forces {stats["forces"]}')
if failures:
    raise ValueError('\n'.join(failures))
if opts.output:
    opts.output.write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+'\n')
