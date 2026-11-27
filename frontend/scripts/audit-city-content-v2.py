#!/usr/bin/env python3
"""Independent national source-level audit for FIN city content v2.
Produces unique city route inventory and a conservative neighborhood work queue.
Does not turn on indexation, redirects, or neighborhood routes.
"""
import csv, json, collections, pathlib, hashlib
base=pathlib.Path(__file__).resolve().parents[2]
out=base/'frontend/reports/city-first-content-v2';out.mkdir(parents=True,exist_ok=True)
C=base/'frontend/public/data/city-research'
O=base/'frontend/public/data/overviews/cities_by_state'
city_rows=[];counts=collections.Counter();canonical={};by_city={}
for p in sorted(C.glob('[A-Z][A-Z].json')):
 if not p.stem.isalpha() or len(p.stem)!=2:continue
 d=json.loads(p.read_text());state=d['state'];od=json.loads((O/f'{state}.json').read_text())['cities']
 for slug,v in d['cities'].items():
  path=f'/internet/{state.lower()}/{slug}'
  o=od.get(slug,{})
  comp=v.get('comparisons',[]);source=v.get('zip_profiles',[])
  staged=(o.get('cityFirstEditorial') or {}).get('decision')
  zipcodes=[z['zip'] for z in v['local_areas']]
  assert len(zipcodes)==v['residential_zip_count']
  assert path not in canonical
  canonical[path]=set(zipcodes)
  counts['all_city_pages']+=1
  counts['single_zip' if len(zipcodes)==1 else 'multi_zip']+=1
  counts['with_original_zip_findings' if v['lead'] else 'without_original_zip_findings']+=1
  counts['with_speed_examples']+=bool(v.get('speed_examples'))
  counts['with_comparison']+=bool(comp)
  counts['pending_render_qa']+=staged=='PENDING_RENDER_QA'
  counts['currently_flagged_seo_candidate']+=bool(o.get('seoIndexCandidate'))
  if len(zipcodes)>1:
   counts['multi_zip_with_comparison' if comp else 'multi_zip_without_comparison']+=1
   counts['multi_zip_with_two_or_more_source_profiles']+=len(source)>=2
  rec={'url':path,'city':v['city'],'state':state,'residential_zips':len(zipcodes),
       'researched_zips':v['research_zip_count'],'original_findings':int(bool(v['lead']))+len(v.get('supporting',[])),
       'network_profiles':len(source),'measured_technology_contrasts':len(comp),
       'comparison_technologies':'|'.join(k['technology'] for k in comp),
       'featured_editorial_program_count':len((o.get('cityFirstEditorial') or {}).get('programIds') or []),
       'editorial_staging_status':staged or '',
       'seo_candidate_before_render_review':int(bool(o.get('seoIndexCandidate'))),
       'content_next_action':('VERIFY_RENDER_AND_INDEXING' if v['lead'] else 'ORIGINAL_RESEARCH_NEEDED'),
       'source_zip_list':'|'.join(zipcodes)}
  city_rows.append(rec)
  by_city[path]=v
with (out/'FIN_CITY_NATIONAL_CONTENT_STATUS_26702_2026-11-23.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(city_rows[0]));w.writeheader();w.writerows(city_rows)

# Historical ZIP associations do not establish neighborhood boundaries. Record
# candidates only when explicit parent city, point, and ZIP association match.
queue=[];nc=collections.Counter()
with (base/'frontend/research_inputs/city-first-v1/legacy-neighborhood-matches.csv').open(newline='') as f:
 for item in csv.DictReader(f):
  nc['total_historical_names']+=1
  path=item['proposed_parent_city_url']
  if not path or path not in canonical:continue
  if item['parent_city_in_v1']!='1' or item['parent_matches_associated_zcta_city']!='1' or item['has_point_coordinates']!='1':continue
  if item['name_matches_existing_city_url']=='1':continue
  linked={x.strip() for x in item['current_residential_zips'].split(',') if x.strip()}
  associated=sorted(linked & canonical[path]);
  if not associated:continue
  indep=[x for x in item['retained_local_zips'].split(',') if x.strip() in associated]
  nc['strict_parent_zip_candidates']+=1
  if len(indep)>0:nc['overlapping_retained_local_pages']+=1
  queue.append({
    'neighborhood_id':item['neighborhood_id'],'historical_name':item['name'],
    'parent_city_page':path,'state':item['state'],
    'associated_city_zips':'|'.join(associated),'associated_zip_count':len(associated),
    'retained_local_zips':'|'.join(indep),'retained_local_zip_count':len(indep),
    'latitude':item['lat'],'longitude':item['long'],
    'source_status':'HISTORICAL_POINT_AND_POSTAL_ZIP_ASSOCIATION_ONLY',
    'page_decision':'PENDING_NEIGHBORHOOD_BOUNDARY_AND_DISTINCT_CONTENT_REVIEW',
  })
with (out/'FIN_NEIGHBORHOOD_LOCAL_PAGE_RESEARCH_QUEUE_2026-11-23.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(queue[0]));w.writeheader();w.writerows(sorted(queue,key=lambda x:(-x['retained_local_zip_count'],x['parent_city_page'],x['historical_name'])))

# Measurable differences are not proof of human-edited content or indexability.
examples=[]
for path in ['/internet/oh/cincinnati','/internet/oh/forest-park','/internet/ny/new-york','/internet/tx/houston','/internet/ca/los-angeles']:
 v=by_city.get(path)
 if not v:continue
 examples.append({'url':path,'zip_count':v['residential_zip_count'],'research_zip_count':v['research_zip_count'],
  'network_zip_count':v['network_zip_count'],'comparison_summary':v.get('comparison_summary'),
  'first_comparison':v['comparisons'][0] if v['comparisons'] else None})
manifest={'source':'FIN_CITY_FIRST_CONSOLIDATED_MASTER_407PASS_2026-11-23.tar.zst',
 'work':'comprehensive city ZIP-to-ZIP comparisons and regional source-backed synthesis',
 'counts':dict(counts),'neighborhood_queue':dict(nc),
 'page_budget':{'total_v1_canonical':40480,'main_city_pages':26702,'retained_local_zip':6563,'neighborhood_new_canonical':0},
 'quality_limits':[
  'Most source-backed city copy is assembled from ZIP research, not independently human-edited for all 26,702 cities.',
  'Meaningful measured ZIP contrasts exist for 2,052 of 2,645 multi-ZIP cities; 593 receive honest non-contrast reports.',
  'Historical neighborhood associations and coordinates are not neighborhood polygons or final page approvals.',
  'Editorial candidates are staged; indexation and ZIP redirects remain off pending rendered-page QA.',
  'The React production build is not yet validated because node_modules are missing in the master source.'
 ], 'representative_cities':examples}
(out/'FIN_CITY_CONTENT_QUALITY_AND_NEIGHBORHOOD_AUDIT_2026-11-23.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'city_status_rows':len(city_rows),'candidate_neighborhood_names':len(queue),'counts':dict(counts),'neighborhood_counts':dict(nc)},indent=2))
