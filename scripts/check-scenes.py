"""Independent scene-boundary check for the omnibus observations.

The pilot is counted in the standalone edition, separately audited. Only
markers, record counts and locators are exported, never the source prose.
"""
from bisect import bisect_right
from pathlib import Path
from zipfile import ZipFile
import collections
import json
import runpy
import argparse

# Narrative addresses, reflections and transitions without a new setting,
# encounter or movement. These are accounted for without adding map pins.
NON_SPATIAL={(8,'chapter-19',16),(8,'chapter-19',23),(8,'chapter-21',52),
             (8,'chapter-23',18),(8,'chapter-23',22),(8,'chapter-23',25)}

base=Path(__file__).resolve().parents[1]
reader=runpy.run_path(str(base/'scripts/read-story.py'))
ed=reader['source']
sources={i:json.loads((base/f'series/malazan/story/{i:02d}.json').read_text()) for i in range(1,11)}

def boundaries(n,section,block):
    if n==1:
        # In the opening novel a reset first-line indent marks the next scene.
        start=next(i for i,(c,t) in enumerate(block,1) if c.startswith('noindent'))
        return [i for i,(c,t) in enumerate(block,1) if t and i>start and
                (c in {'noindentt','noindent1'} or c=='noindent' and block[i-2][0]=='center'
                 or section=='chapter-21' and i==112)]
    gaps=[i+1 for i,(c,t) in enumerate(block,1) if c in {'spaceBreak','orn','linespace','centerImage','center-paral'}
          or c=='center-parak' and t.startswith('___') or c=='paraCenter1' and not t]
    # E.g. VII.24 ¶1628–1629. Two consecutive empty dividers separate
    # the same two scenes, even where the EPUB splits a chapter across files.
    gaps=[v for j,v in enumerate(gaps) if j==len(gaps)-1 or gaps[j+1]!=v+1 or block[v-1][1]]
    if n==9 and section in ('chapter-7','chapter-8','chapter-9','chapter-12','chapter-16','chapter-17','chapter-18'):
        gaps=gaps[1:]
    # Later datelines, an embedded song and a change of speaker in the
    # EPUB also mark scene openings. A terminal colophon is never a scene.
    if section=='prologue' and n==7:
        gaps=sorted([*gaps,18,107,137])
    if n==7 and section=='chapter-16':
        # The first verse opens the new setting. The second verse closes it.
        gaps=sorted([*gaps,350,394])
    if section=='prologue' and n==5:
        gaps=sorted([*gaps,82])
    if n==6 and section=='chapter-7':
        gaps=sorted([*gaps,987])
    if n==3 and section=='prologue':
        gaps=sorted([*gaps,139])
    if n==2 and section=='chapter-7':
        gaps=sorted([*gaps,258])
    return [i for i in gaps if i<=len(block) and not block[i-1][1].lower().startswith('this ends the')]

def inspect(require_all=False):
    counters=collections.defaultdict(collections.Counter)
    issues=[]
    with ZipFile(ed['EDITION']) as z:
        for n,title,section,files in ed['sections'](z,ed['read_catalog']()[0]):
            rows=sources[n].get(section,[])
            if not rows:
                pilot = n == 1 and section in {'prologue', *(f'chapter-{k}' for k in range(1,6))}
                if require_all and not pilot:
                    issues.append(f'{n:02} {section} missing observations')
                continue
            if require_all and any(row.get('partial') for row in rows):
                issues.append(f'{n:02} {section} only partially annotated')
            block=list(reader['read_section'](z,files))
            starts=boundaries(n,section,block)
            groups=[1,*starts,len(block)+1]
            stats=counters[n]
            numbers={r['s'] for r in rows}
            errors=[(r['p'],r['s'],1+bisect_right(starts,r['p'])) for r in rows if 1+bisect_right(starts,r['p'])!=r['s']]
            spill=[(r['p'],r['end'])for r in rows if r.get('end') and bisect_right(starts,r['end'])!=bisect_right(starts,r['p'])]
            missing=[(i,start,end-1)for i,(start,end) in enumerate(zip(groups,groups[1:]),1)
                     if i not in numbers and any(t for _,t in block[start-1:end-1])]
            editorial=[s for s in missing if (n,section,s[0]) in NON_SPATIAL]
            missing=[s for s in missing if s not in editorial]
            if errors or spill or missing:
                issues.append(f'{n:02} {section} wrong {len(errors)} {errors[:3]} spans {len(spill)} {spill[:3]} absent {len(missing)} {missing[:12]}')
            stats.update(sections=1,scenes=len(groups)-1,annotated=len(numbers),mismatch=len(errors),span=len(spill),empty=len(missing),editorial=len(editorial))
    for n,data in counters.items():
        print(f'{n:02} total',dict(data))
    for issue in issues: print(issue)
    return issues
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--strict',action='store_true')
    parser.add_argument('--require-all',action='store_true',help='Also fail on a missing or partial section outside the six-section pilot.')
    opts=parser.parse_args()
    if inspect(opts.require_all) and (opts.strict or opts.require_all): raise SystemExit(1)
