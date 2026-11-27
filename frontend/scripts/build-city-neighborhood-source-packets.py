#!/usr/bin/env python3
"""Prepare source-backed local-area packets; DOES NOT publish neighborhood URLs.

Historical labels are postal-ZIP associations, not surveyed neighborhood
polygons. Preserve that difference throughout the source and QA fields.
"""
import csv,json,re
from collections import Counter,defaultdict
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
ROSTER=ROOT/'research_inputs/city-first-v1/canonical-city-zips.csv'
HISTORICAL=ROOT/'research_inputs/city-first-v1/legacy-neighborhood-matches.csv'
OUT=ROOT/'public/data/neighborhood-research'
OUT.mkdir(exist_ok=True)
read=lambda p:list(csv.DictReader(p.open(newline='',encoding='utf-8-sig')))
cities={row['canonical_url']:set(row['residential_zips'].split('|')) for row in read(ROSTER)}
rows=[]
for item in read(HISTORICAL):
 parent=item['proposed_parent_city_url']
 if parent not in cities or item['parent_city_in_v1']!='1' or item['parent_matches_associated_zcta_city']!='1':continue
 if item['has_point_coordinates']!='1' or item['name_matches_existing_city_url']=='1':continue
 associated=sorted(cities[parent]&set(x.strip() for x in item['current_residential_zips'].split(',')))
 if not associated:continue
 rows.append({'id':item['neighborhood_id'],'name':item['name'],'state':item['state'],
  'parent_city_url':parent,'association_zips':associated,'historical_coordinates':{'lat':float(item['lat']),'lon':float(item['long'])},
  'existing_local_pages':sorted(set(associated)&set(x.strip() for x in item['retained_local_zips'].split(','))),
  'geographic_status':'HISTORICAL_POSTAL_ASSOCIATION_NOT_VALIDATED_POLYGON',
  'publication_status':'RESEARCH_ONLY_NO_ROUTE_OR_INDEXING'})
needed={z for row in rows for z in row['association_zips']}
market={}
for p in sorted((ROOT/'public/data/markets').glob('[0-9][0-9][0-9].json')):
 for z,m in json.loads(p.read_text()).get('markets',{}).items():
  if z in needed and m.get('geo_basis')=='2020_CENSUS_ZCTA':market[z]=m
stats=Counter();out=defaultdict(dict)
for row in rows:
 findings=[]; tech=set(); periods=set()
 for z in row['association_zips']:
  m=market.get(z)
  if not m:continue
  for n in m.get('networks',[]):
   if n.get('technology') in ('fiber','cable','fixed_wireless','satellite'):tech.add(n['technology'])
  for f in sorted(m.get('findings',[]),key=lambda f:-float(f.get('significance_score') or 0)):
   if not (f.get('headline_candidate') and f.get('consumer_explanation') and f.get('evidence_refs')):continue
   if any(x['zip']==z for x in findings):break  # one independent finding per ZIP
   findings.append({'zip':z,'category':f.get('category'), 'headline':f['headline_candidate'],
    'detail':f['consumer_explanation'], 'period':f.get('source_period'),
    'refs':f.get('evidence_refs',[])[:3]})
   if f.get('source_period'):periods.add(f['source_period'])
   break
  if len(findings)>=5:break
 row['zip_research_examples']=findings
 row['technologies_in_associated_zip_sources']=sorted(tech)
 row['source_periods']=sorted(periods)
 row['has_original_zip_research']=bool(findings)
 row['geometry_and_editorial_review_required']=True
 slug=row['id'].split('/',1)[-1]
 out[row['state']][slug]=row
 stats['candidate_names']+=1
 stats['names_with_original_zip_research']+=bool(findings)
 stats['names_touching_existing_local_pages']+=bool(row['existing_local_pages'])
 stats['source_zip_associations']+=len(row['association_zips'])
for state,items in out.items():
 (OUT/f'{state}.json').write_text(json.dumps({'schema':'fin-neighborhood-source-packet-v1',
  'state':state,'not_for_publication':True,'neighborhoods':items},ensure_ascii=False,separators=(',',':'))+'\n')
stats['state_shards']=len(out)
(OUT/'manifest.json').write_text(json.dumps({'schema':'fin-neighborhood-research-qa-v1','stats':dict(stats),
 'publication':False,'geometry_review_required':True},indent=2)+'\n')
print(json.dumps(dict(stats),indent=2))
