"""Private catalogue cross-references. The reader has no dependency on these indices."""
from collections import defaultdict
import json
import re
import unicodedata

WORLDS = {'malazan': 'Malazan world', 'inheritance': 'Elëa',
          'middle-earth': 'Middle-earth', 'asoiaf': 'Known World'}


def status(row):
    inspection = row.get('inspection', '').lower()
    if row['kind'] == 'baseline':
        return 'Earlier atlas'
    if 'Review priority' in row.get('tags', []):
        return 'Review priority'
    if row.get('image') and 'External artwork' in row.get('tags', []):
        return 'Saved artwork'
    if row.get('image') and 'Board reference' in row.get('tags', []):
        return 'Board or album'
    if row.get('image'):
        return 'Local image'
    if row.get('precision') == 'Sheet only':
        return 'Sheet only'
    if 'sign-in panel' in inspection or 'remote previews unavailable' in inspection:
        return 'Partial view'
    if any(k in inspection for k in ('unavailable', 'inaccessible', 'blocked')):
        return 'Access gap'
    if inspection.startswith('prior atlas register'):
        return 'Prior inventory'
    if row['kind'] == 'context':
        return 'Context only'
    if row['kind'] in ('art', 'model') and 'inspected in chrome' in inspection:
        return 'Viewed online'
    if inspection.startswith('search lead') or row['kind'] == 'lead':
        return 'Lead only'
    if row['kind'] in ('art', 'model') and row.get('url'):
        return 'Online reference'
    if row['kind'] == 'study':
        return 'Place or area study'
    return 'Online reference' if row.get('url') else 'Prior inventory'


def name_key(name):
    return ''.join(c for c in unicodedata.normalize('NFD', name.casefold()) if c.isalnum())


def place_index(records):
    """Separate views of a subject from maps and comparators. Regional links alone never qualify."""
    pictures = defaultdict(list)
    for row in records:
        if not row.get('image') or row['kind'] not in ('art', 'map', 'model', 'context'):
            continue
        for subject in row.get('subjects', [row['place']]):
            pictures[row['series'], name_key(subject)].append(row)
    for place in records:
        if place['kind'] != 'place' or not place['id'].split('/')[1].startswith(('places-', 'gazetteer-')):
            continue
        place['placeType'] = place['tags'][-1]
        photos = {'Depiction': [], 'Map detail': [], 'Analogue': []}
        for pic in pictures[place['series'], name_key(place['place'])]:
            if (pic.get('category') in ('Site analogue', 'Landscape comparison')
                    or {'Context only', 'Contextual comparison'}.intersection(pic.get('tags', []))):
                group = 'Analogue'
            elif pic['kind'] == 'map':
                group = 'Map detail'
            else:
                group = 'Depiction'
            photos[group].append(pic['id'])
        place['pictures'] = {k:v for k,v in photos.items() if v}
        place['coverage'] = next(iter(place['pictures']), 'No dedicated image')


def annotate(records, folder):
    lookup = {r['id']: r for r in records}
    edits = folder / 'revisions.json'
    if edits.exists():
        for k, fields in json.loads(edits.read_text()).items():
            if fields.keys() & {'id','series','image','sha256'}:
                raise ValueError('Use the source file to change record identity or image')
            lookup[k].update(fields)
    regional = defaultdict(list)
    locations = {}
    copies = defaultdict(list)
    for r in records:
        if 'Regional evidence' in r.get('tags', []):
            for plate in r['links']:
                regional[plate].append(r['id'])
        if r['id'].startswith('malazan/gazetteer-'):
            locations[r['place']] = r
        if r.get('sha256'):
            copies[r['sha256']].append(r['id'])
    for r in records:
        if r['series']=='malazan' and r['kind']=='study' and r['place'] in locations:
            r.setdefault('links',[]).append(locations[r['place']]['id'])
        if r.get('sha256') and len(copies[r['sha256']])>1:
            r['duplicates']=[k for k in copies[r['sha256']] if k != r['id']]
        pair = r.get('pair')
        if pair:
            if len(pair) != 2 or pair[0] == pair[1] or any(not lookup.get(k,{}).get('image') for k in pair):
                raise ValueError('Expected two distinct local images for '+r['id'])
            r['links'] = [k for k in pair if k != r['id']] + r.get('links', [])
        if r.get('links'):
            r['links']=list(dict.fromkeys(r['links']))
            for k in r['links']:
                if k not in lookup:
                    raise ValueError('Broken study link '+r['id']+' → '+k)
                if r['kind']=='study' and lookup[k]['kind'] in ('place','terrain'):
                    lookup[k].setdefault('studies',[]).append(r['id'])
        if r.get('url') and not re.match(r'^https?://',r['url']):
            raise ValueError('Expected a public reference link: '+r['id'])
        if 'catalogue-' in r['id'] and r['series']=='malazan':
            r['creator']='Malazan Maps · reproduction index'
            if 'Kharkanas' in r['title'] or 'Kurald' in r['title'] or 'Thel Akai' in r['title']:
                r['realm']='Kharkanas cycle · placement unresolved'
        r['status']=status(r)
        r.setdefault('creator','Plate artist unconfirmed' if r.get('image') else 'Atlas research notes')
        r.setdefault('realm',WORLDS[r['series']])
        r.setdefault('era','Edition or date unconfirmed')
        r['region'] = r.get('region') or r['place']
        r.setdefault('source',r.get('url',r['title']))
        r.setdefault('rights','Private reference notes. Linked sources retain their own rights.')
        if not r.get('precision'):
            r['precision']={
                'image':'Evidence of the depiction only',
                'lead':'Unconfirmed',
                'study':'Use within the limits in the study',
                'place':'Atlas register • confirm against source',
                'terrain':'Prior trace • extent to verify',
                'context':'Illustrative comparison only',
                'art':'Artist interpretation',
                'model':'Interpretive model',
            }.get('image' if r.get('image') else r['kind'],'Reference • verify against edition')
    # Link art to the most specific available comparison and expose the reverse link.
    # A curator can explicitly choose a comparator where a regional sheet would mislead.
    for r in records:
        if not r.get('download'):
            continue
        if not r.get('image') or not r['download'].startswith('https://'):
            raise ValueError('Invalid download record '+r['id'])
        linked = [lookup[k] for k in r.get('links', [])]
        for target in linked:
            target.setdefault('visuals', []).append(r['id'])
        candidates = linked + [lookup[k] for row in linked for k in row.get('links', [])]
        other = next((a for a in candidates if a.get('image') and a['sha256'] != r['sha256']), None)
        if not r.get('pair') and other:
            r['pair'] = [r['id'], other['id']]
    for r in records:
        if r['kind'] in ('place', 'map'):
            for key in [r['id'], *r.get('links', [])]:
                if key in regional:
                    r.setdefault('regional', []).extend(regional[key])
            if 'regional' in r:
                r['regional'] = list(dict.fromkeys(r['regional']))
        if r['kind']=='place':
            for key in r.get('links', []):
                parent = lookup[key]
                if key.startswith('malazan/gazetteer-'):
                    r.setdefault('studies', []).extend(parent.get('studies', []))
            if r.get('studies'):
                # A regional study may link several places. Prefer the place's own brief.
                r['studies']=sorted(dict.fromkeys(r['studies']), key=lambda k: (
                    name_key(lookup[k]['place']) != name_key(r['place']),
                    not k.startswith(r['series'] + '/settlements-')))
                if not r.get('design'):
                    r['design']=lookup[r['studies'][0]].get('design','')
        if r.get('studies') and r['kind']=='terrain' and not r.get('design'):
            r['design']=lookup[r['studies'][0]].get('design', '')
        if r.get('studies') and r['kind']=='terrain' and r['note'].startswith('Atlas working label'):
            study=lookup[r['studies'][0]]
            r.update(note=study['note'],design=study['design'],
                     inspection='Linked regional study · '+study['title'],
                     precision='Regional comparison • the working label may be descriptive')
    place_index(records)
