"""Repair only derived comparison arithmetic and reporting counts from retained FCC rows."""
import json,hashlib,glob
from pathlib import Path
from functools import lru_cache
D=Path('public/data'); changed={}; changes=[]
def read(p): return json.loads(Path(p).read_text())
def write(p,d):
 p=Path(p); changed[str(p)]=hashlib.sha256(p.read_bytes()).hexdigest();p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n')
@lru_cache(None)
def markets(pre): return read(D/'markets'/f'{pre}.json')['markets']
for folder in ['phase2-additional-guides','phase2-city-supplements','phase2-census-guides']:
 for p in sorted((D/folder).glob('*.json')):
  d=read(p);dirty=False
  for slug,c in d['cities'].items():
   for comp in c.get('comparisons',[]):
    hi,lo=comp['higher'],comp['lower'];new=round(hi['pct']-lo['pct'],2)
    # Require matching source rows before modifying arithmetic.
    for n in [hi,lo]:
     assert any(r['reporter']==n['reporter'] and r['technology']==n['technology'] and r['source_period']==n['period'] and r['reported_footprint_pct']==n['pct'] for r in markets(n['zip'][:3])[n['zip']]['networks']), (p,slug,n)
    if comp['gap']!=new:
     changes.append({'kind':'comparison_gap','path':str(p),'slug':slug,'before':comp['gap'],'after':new});comp['gap']=new;dirty=True
  if dirty:write(p,d)
for p in sorted((D/'phase3-neighborhoods/by-city').rglob('*.json')):
 d=read(p);dirty=False
 for slug,a in d['areas'].items():
  for profile in a['research']['profiles']:
   m=markets(profile['zip'][:3])[profile['zip']];assert m['state']==d['state'] and m['network_data_status']=='DIRECT';rows=[r for r in m['networks'] if r['source_period']==profile['period'] and r['technology'] in {'fiber','cable','fixed_wireless','dsl','satellite'} and isinstance(r.get('reported_footprint_pct'),(float,int)) and 0<r['reported_footprint_pct']<=100 and r.get('reporter')];new=len({r.get('operator_key') or r['reporter'] for r in rows})
   if profile['reporterCount']!=new:
    changes.append({'kind':'profile_reporter_count','path':str(p),'slug':slug,'zip':profile['zip'],'before':profile['reporterCount'],'after':new});profile['reporterCount']=new;dirty=True
 if dirty:write(p,d)
report={'schema':'fin-derived-profile-repair-v1','changes':changes,'beforeSha256':changed,'afterSha256':{p:hashlib.sha256(Path(p).read_bytes()).hexdigest() for p in changed},'sourceMarketRowsModified':False,'publicationModified':False}
Path('reports/FIN_CURRENT_DERIVED_PROFILE_REPAIR_2026-11-25.json').write_text(json.dumps(report,indent=2)+'\n')
from collections import Counter
print(Counter(x['kind'] for x in changes),len(changed))
