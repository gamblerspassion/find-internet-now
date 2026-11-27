#!/usr/bin/env python3
"""Small per-initial-letter market search indices. No indexation/geometry claim."""
from pathlib import Path
from collections import defaultdict
import json,re
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'public/data/named-local-areas'
indices=defaultdict(list)
for p in (DATA/'by-city').glob('*/*.json'):
 j=json.loads(p.read_text())
 for a in j['areas'].values():
  first=re.sub('[^a-z]','',a['name'].lower())[:1]
  if not first:continue
  indices[first].append({'name':a['name'],'state':a['state'],'city':a['parentCity'],'url':a['url'],
    'zips':a['associatedZips'],'publicationStatus':'DRAFT_NOINDEX','searchScope':'RESEARCH_PREVIEW'})
folder=DATA/'search-initial';folder.mkdir(exist_ok=True)
for initial,rows in indices.items():
 rows.sort(key=lambda x:(x['name'].casefold(),x['state'],x['city'],x['url']))
 (folder/f'{initial}.json').write_text(json.dumps({'schema':'fin-named-area-search-v1','initial':initial,'areas':rows},ensure_ascii=False,separators=(',',':'))+'\n')
print(json.dumps({'initial_files':len(indices),'entries':sum(len(v) for v in indices.values())}))
