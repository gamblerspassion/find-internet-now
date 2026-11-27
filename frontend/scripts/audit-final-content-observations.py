#!/usr/bin/env python3
"""Independently match every added FCC observation to the existing source files."""
import json,gzip,csv,sys,collections
from pathlib import Path
from functools import lru_cache
R=Path(__file__).resolve().parents[1]; D=R/'public/data'; E=R/'release-evidence/final-content-qualification';sys.path.insert(0,str(R/'scripts'));from merge_v11_into_markets import source_record
@lru_cache(maxsize=35)
def read(p):return json.loads(p.read_text())
@lru_cache(maxsize=30)
def archived(st,prefix):
 p=R/f'data/source-archives/v11/{st}/{prefix}.json.gz';return json.load(gzip.open(p,'rt'))['markets'] if p.exists() else {}
counts=collections.Counter()
def verify(st,zip,nets,speeds,category):
 m=read(D/f'markets/{zip[:3]}.json')['markets'][zip];assert m['state']==st
 ns=m.get('networks',[]);ss=m.get('speed_summary',[]); mapping={'pct':'reported_footprint_pct','locations':'reported_location_count','universe':'source_location_universe','period':'source_period'}
 def same(a,b,k):return a==b or k=='pct' and isinstance(a,(int,float)) and isinstance(b,(int,float)) and abs(a-b)<0.00500001
 for n in nets:
  assert any(all(same(v,x.get(mapping.get(k,k)),k) for k,v in n.items()) for x in ns),(st,zip,n);counts[category+'_network']+=1
 mapping={'downMbps':'reported_max_download_mbps','upMbps':'reported_max_upload_mbps','locations':'source_reported_locations'}
 if speeds:
  ss=ss+[source_record(x,st,zip[:3]) for x in archived(st,zip[:3]).get(zip,[])]
 for n in speeds:
  assert any(all(v==x.get(mapping.get(k,k)) for k,v in n.items()) for x in ss),(st,zip,n);counts[category+'_speed']+=1
for x in read(E/'RECOVERED_LOCALITY_POINT_AUDIT.json'):
 _,_,st,c,_,a=x['route'].split('/');st=st.upper();r=read(D/f'phase3-neighborhoods/by-city/{st}/{c}.json')['areas'][a]['research']['finalLocalityResearch']['record']
 if r:verify(st,r['zip'],r['networkExamples'],r['speedExamples'],'locality')
for x in csv.DictReader((E/'INDEPENDENT_TOWN_ROUTE_TREATMENTS.csv').open()):
 _,_,st,c=x['city_route'].split('/');st=st.upper();g=read(D/f'phase2-additional-guides/{st}.json')['cities'][c]
 for p in g['profiles']:verify(st,p['zip'],p['networks'],p['speeds'],'town')
assert dict(counts)=={'locality_network':3503,'locality_speed':3437,'town_network':1860,'town_speed':610},counts
result={**counts,'unmatched':0,'total':sum(counts.values())};(E/'SOURCE_OBSERVATION_QA.json').write_text(json.dumps(result,indent=2)+'\n');print(result)
