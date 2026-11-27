#!/usr/bin/env python3
"""Enrich exact full-source-content duplicate groups with measured local data.
No text spinning. Entire page remains free to accept order requests.
"""
from pathlib import Path
import collections,json
R=Path(__file__).resolve().parents[1];D=R/'public/data';O=R/'reports';src=O/'full-page-uniqueness/NORMALIZED_FULL_CONTENT_DUPLICATE_GROUPS.json'
if not src.exists():raise SystemExit('Run the full-page audit first')
all_=json.loads(src.read_text())['groups'];pairs=[x for a in all_ for x in a['members']]
byState=collections.defaultdict(list);cities=collections.defaultdict(list)
for e in pairs:
 p=e['path'].split('/');st=p[2].upper()
 if e['family']=='provider_city':byState[st].append((p[3],p[4]))
 elif e['family']=='city':cities[st].append(p[3])
usedZips=set()
for st,entries in byState.items():
 d=json.loads((D/'provider-cities'/f'{st}.json').read_text())['cities']
 for slug,brand in entries:usedZips.update(d[slug]['brands'][brand]['reported_zips'])
for st,slugs in cities.items():
 d=json.loads((D/'overviews/cities_by_state'/f'{st}.json').read_text())['cities']
 for slug in slugs:usedZips.update(z['zip'] for z in d[slug]['zips'])
markets={};byPrefix=collections.defaultdict(list)
for z in usedZips:byPrefix[z[:3]].append(z)
for prefix,zips in byPrefix.items():
 p=D/'markets'/f'{prefix}.json'
 if not p.exists():continue
 shard=json.loads(p.read_text()).get('markets',{})
 for z in zips:markets[z]=shard.get(z,{})
updates=[];notFixed=[];stateChanged=[]
for st,items in byState.items():
 p=D/'provider-cities'/f'{st}.json';d=json.loads(p.read_text());dirty=False
 for slug,brand in items:
  record=d['cities'][slug]['brands'][brand];measurements=[]
  for z in record['reported_zips']:
   hits=[n for n in markets.get(z,{}).get('networks',[]) if n.get('operator_key') in record['operator_ids'] and n.get('technology')!='satellite' and isinstance(n.get('reported_footprint_pct'),(float,int))]
   if hits:
    top=max(hits,key=lambda n:(float(n.get('reported_footprint_pct')),int(n.get('reported_location_count') or 0)))
    measurements.append({'zip':z,'technology':top.get('technology'),'reported_footprint_pct':round(float(top['reported_footprint_pct']),2),'reported_locations':int(top.get('reported_location_count') or 0),'reported_location_universe':int(top.get('source_location_universe') or 0),'source_period':top.get('source_period')})
  measurements.sort(key=lambda x:(-x['reported_locations'],-x['reported_footprint_pct'],x['zip']))
  if len(measurements)>=2:
   record['local_coverage_examples']=measurements[:min(len(measurements),6)];dirty=True
   updates.append({'page':f'/internet/{st.lower()}/{slug}/{brand}','zipExamples':len(record['local_coverage_examples'])})
  else:notFixed.append({'page':f'/internet/{st.lower()}/{slug}/{brand}','reason':'insufficient_local_direct_source'})
 if dirty:p.write_text(json.dumps(d,separators=(',',':'))+'\n');stateChanged.append(p.relative_to(R).as_posix())
for st,items in cities.items():
 p=D/'overviews/cities_by_state'/f'{st}.json';d=json.loads(p.read_text());dirty=False
 for slug in items:
  record=d['cities'][slug];examples=[]
  for z in record['zips']:
   nets=[n for n in markets.get(z['zip'],{}).get('networks',[]) if n.get('technology') in ('fiber','cable','fixed_wireless','dsl') and n.get('operator_key')!='spectrum' and isinstance(n.get('reported_footprint_pct'),(float,int))]
   if nets:
    top=max(nets,key=lambda n:(float(n['reported_footprint_pct']),n.get('reported_location_count') or 0))
    examples.append({'zip':z['zip'],'provider':top['reporter'],'network_type':top['technology'],'reported_pct':round(float(top['reported_footprint_pct']),2),'reported_locations':top.get('reported_location_count'),'source_period':top.get('source_period')})
  examples.sort(key=lambda x:(-x['reported_locations'],-x['reported_pct'],x['zip']))
  if len(examples)>=2:record['cityZipNetworkSnapshot']=examples[:6];dirty=True;updates.append({'page':f'/internet/{st.lower()}/{slug}','zipExamples':len(examples)})
  else:notFixed.append({'page':f'/internet/{st.lower()}/{slug}','reason':'insufficient_local_direct_source'})
 if dirty:p.write_text(json.dumps(d,separators=(',',':'))+'\n');stateChanged.append(p.relative_to(R).as_posix())
result={'schema':'fin.exact-source-duplicate-enrichment.v1','original_duplicate_pages':len(pairs),'original_duplicate_groups':len(all_),'enriched':len(updates),'held_no_measured_comparison':len(notFixed),'unresolved':notFixed,'changed_state_files':stateChanged,'enriched_pages':updates,'note':'Real reported ZIP network percentages and location counts, not place-name word spinning. Must be reaudited and checked in actual rendered site.'}
(O/'EXACT_DUPLICATE_CONTENT_ENRICHMENT_2026-11-17.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items() if k not in ('changed_state_files','enriched_pages')},indent=2))
