#!/usr/bin/env python3
"""Give seven near-similar city candidates visible, direct source ZIP measurements.

No invented offers, citywide household claims or randomly rewritten text.
"""
from pathlib import Path
import json,csv,collections
R=Path(__file__).resolve().parents[1];D=R/'public/data';OUT=R/'reports'
queue=[x for x in csv.DictReader((OUT/'full-page-uniqueness/PAGES_REQUIRING_UNIQUENESS_ENRICHMENT.csv').open()) if x['family']=='city' and x['uniqueness_review']=='REVIEW_HIGH_SIMILARITY']
if not queue and (OUT/'SEVEN_SIMILAR_CITY_LOCAL_SNAPSHOTS_2026-11-17.json').exists():
 queue=[{'path':x['path']} for x in json.loads((OUT/'SEVEN_SIMILAR_CITY_LOCAL_SNAPSHOTS_2026-11-17.json').read_text())['pages']]
market={};cities=collections.defaultdict(list)
for x in queue:
 st,slug=x['path'].split('/')[2:4];cities[st.upper()].append(slug)
 p=D/'overviews/cities_by_state'/f'{st.upper()}.json'
 city=json.loads(p.read_text())['cities'][slug]
 for z in city.get('zips',[]):
  k=z['zip'];market.setdefault(k,None)
for pre in {z[:3] for z in market}:
 p=D/'markets'/f'{pre}.json'
 if p.exists():
  d=json.loads(p.read_text())['markets']
  for k in list(market):
   if k.startswith(pre):market[k]=d.get(k)
ret=[];edited=[]
for st,slugs in cities.items():
 p=D/'overviews/cities_by_state'/f'{st}.json';d=json.loads(p.read_text());dirty=False
 for slug in slugs:
  city=d['cities'][slug];examples=[]
  for z in city['zips']:
   row=market.get(z['zip']) or {}
   measured=[n for n in row.get('networks',[]) if n.get('technology') in ('fiber','cable','fixed_wireless','dsl') and n.get('operator_key')!='spectrum' and isinstance(n.get('reported_footprint_pct'),(int,float))]
   if measured:
    top=max(measured,key=lambda n:(n['reported_footprint_pct'],n.get('reported_location_count') or 0))
    examples.append({'zip':z['zip'],'provider':top['reporter'],'network_type':top['technology'],'reported_pct':round(top['reported_footprint_pct'],2),'reported_locations':top.get('reported_location_count'),'source_period':top.get('source_period')})
  examples.sort(key=lambda e:(-e['reported_pct'],e['zip']))
  if len(examples)>1:
   city['cityZipNetworkSnapshot']=examples[:6];dirty=True
  ret.append({'path':f'/internet/{st.lower()}/{slug}','examples':examples[:6],'has_distinct_measurements':len({(e['zip'],e['provider'],e['reported_pct']) for e in examples})>=2})
 if dirty:p.write_text(json.dumps(d,separators=(',',':'))+'\n');edited.append(p.relative_to(R).as_posix())
report={'schema':'fin.near-similar-city-zip-source-snapshots.v1','original_similarity_review_pages':len(queue),'pages_with_two_distinct_zip_measurements':sum(x['has_distinct_measurements'] for x in ret),'changed_files':edited,'pages':ret,'note':'Adds real city-associated ZIP metrics as visible shopping content. Prior near-similarity scores must be retested against complete rendered pages; this source enrichment alone does not certify uniqueness.'}
(OUT/'SEVEN_SIMILAR_CITY_LOCAL_SNAPSHOTS_2026-11-17.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k not in ('pages','changed_files')},indent=2))
