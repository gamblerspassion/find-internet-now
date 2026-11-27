#!/usr/bin/env python3
"""Enrich high-similarity or low-local-fact provider-city pages with actual ZIP evidence.

Does not invent plan prices, serviceability, provider rankings or new routes.
"""
from pathlib import Path
import collections,csv,json,math
R=Path(__file__).resolve().parents[1];D=R/'public/data';OUT=R/'reports'
old=OUT/'PROVIDER_CITY_LOCAL_DETAIL_ENRICHMENT_2026-11-17.json'
if old.exists():
 queue=[{'state':x['page'].split('/')[2].upper(),'path':x['page']} for x in json.loads(old.read_text())['results']]
else:
 queue=[x for x in csv.DictReader((OUT/'full-page-uniqueness/PAGES_REQUIRING_UNIQUENESS_ENRICHMENT.csv').open()) if x['family']=='provider_city']
by_state=collections.defaultdict(list)
for row in queue:by_state[row['state']].append(row)
relevant_zips=set()
for st,items in by_state.items():
 data=json.loads((D/'provider-cities'/f'{st}.json').read_text())['cities']
 for item in items:
  slug,brand=item['path'].split('/')[-2:]
  record=data[slug]['brands'][brand]
  relevant_zips.update(record['reported_zips'])
markets={}
for pre in {z[:3] for z in relevant_zips}:
 p=D/'markets'/f'{pre}.json'
 if p.exists():
  d=json.loads(p.read_text())['markets']
  for z in relevant_zips:
   if z.startswith(pre) and z in d:markets[z]=d[z]
modified=[];report=[]
for st,items in by_state.items():
 p=D/'provider-cities'/f'{st}.json';d=json.loads(p.read_text());dirty=False
 for item in items:
  slug,brand=item['path'].split('/')[-2:]
  row=d['cities'][slug]['brands'][brand]
  examples=[]
  for z in row['reported_zips']:
   matches=[n for n in markets.get(z,{}).get('networks',[]) if n.get('operator_key') in row['operator_ids'] and n.get('technology') != 'satellite' and isinstance(n.get('reported_footprint_pct'),(float,int))]
   if matches:
    best=max(matches,key=lambda n:(n['reported_footprint_pct'],n.get('reported_location_count') or 0))
    examples.append({'zip':z,'technology':best['technology'],'reported_footprint_pct':round(float(best['reported_footprint_pct']),2),'reported_locations':best.get('reported_location_count'),'reported_location_universe':best.get('source_location_universe'),'source_period':best.get('source_period')})
  examples.sort(key=lambda x:(-x['reported_footprint_pct'],x['zip']))
  if len(examples)>=2:
   row['local_coverage_examples']=examples[:min(6,len(examples))];dirty=True
   # Add a substantive measured ZIP-to-ZIP comparison only when the *same*
   # connection technology gives two meaningfully different footprint shares.
   if not row.get('local_zip_difference'):
    pertech=collections.defaultdict(list)
    for e in examples:pertech[e['technology']].append(e)
    choices=[]
    for tech,a in pertech.items():
     if len(a)<2:continue
     lo=min(a,key=lambda x:(x['reported_footprint_pct'],x['zip']));hi=max(a,key=lambda x:(x['reported_footprint_pct'],x['zip']))
     delta=round(hi['reported_footprint_pct']-lo['reported_footprint_pct'],2)
     if delta>=15:
      choices.append((delta,{'technology':tech,'higher_zip':hi['zip'],'higher_pct':hi['reported_footprint_pct'],'lower_zip':lo['zip'],'lower_pct':lo['reported_footprint_pct'],'difference_points':delta,'source_period':hi['source_period']}))
    if choices:
     row['local_zip_difference']=max(choices,key=lambda x:x[0])[1]
   report.append({'page':item['path'],'examples':len(row['local_coverage_examples']),'new_contrast':bool(row.get('local_zip_difference')),'highest':examples[0], 'lowest':examples[-1]})
  else:report.append({'page':item['path'],'examples':len(examples),'new_contrast':False,'reason':'fewer_than_two_direct_zip_measures'})
 if dirty:
  p.write_text(json.dumps(d,separators=(',',':'))+'\n');modified.append(p.relative_to(R).as_posix())
summary={'schema':'fin.provider-city-local-detail-enrichment.v1','reviewed':len(queue),'with_two_or_more_real_zip_measurements':sum(x['examples']>=2 for x in report),'still_without_two_zip_measures':sum(x['examples']<2 for x in report),'with_measured_zip_contrast':sum(bool(x['new_contrast']) for x in report),'changed_state_shards':modified,'results':report,'source_note':'Only actual FCC ZIP-level provider/network report metrics, no address or retail eligibility inferred.'}
(OUT/'PROVIDER_CITY_LOCAL_DETAIL_ENRICHMENT_2026-11-17.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({k:v for k,v in summary.items() if k not in ('results','changed_state_shards')},indent=2))
