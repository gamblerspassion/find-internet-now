#!/usr/bin/env python3
"""Decision table after targeted municipal GIS and Overture candidate validation.
No planned page is removed. Unverified Overture polygons are never promoted.
"""
from __future__ import annotations
from pathlib import Path
import csv,json,collections
root=Path(__file__).resolve().parents[2]
base=root/'release-evidence/phase1-national/5602-post-colab-municipal-integration'
inputdir=Path('/mnt/data/FIN_5602_COLAB_RESULTS')
def rows(file):
 with open(file,newline='',encoding='utf8') as f:return list(csv.DictReader(f))
def write(file,x):
 with open(file,'w',newline='',encoding='utf8') as f:
  w=csv.DictWriter(f,fieldnames=list(x[0]));w.writeheader();w.writerows(x)
planned=rows(inputdir/'FIN_5602_ALL_PLANNED_RECONCILED_AFTER_SOURCE_SEARCH.csv')
candidates=rows('/mnt/data/FIN_5602_COLAB_CANDIDATE_PARENT_GEO_QA.csv')
integrated={x['planned_url']:x for x in rows(base/'FIN_5602_COLAB_88_MUNICIPAL_AREA_OUTLINES_INTEGRATED.csv')}
mapby=collections.defaultdict(list)
for c in candidates:mapby[c['planned_url']].append(c)
status=collections.Counter();out=[]
for r in planned:
 url=r['planned_url'];cands=mapby.get(url,[]);municipal=[c for c in cands if c['source']!='overture_divisions'];overture=[c for c in cands if c['source']=='overture_divisions']
 if url in integrated:
  category='INTEGRATED_VERIFIED_MUNICIPAL_OR_STATISTICAL_POLYGON'
  action='RETAIN_MAPPED_NEIGHBORHOOD_DRAFT; verify geographic label and unique editorial content before indexing'
 elif municipal:
  category='MUNICIPAL_NAME_VARIANT_HOLD'
  action='Resolve municipal feature naming and verify exact same neighborhood before drawing outline'
 elif overture:
  issue=any(x['qa_issues'] for x in overture)
  category='OVERTURE_PARENT_CITY_DISAGREEMENT_HOLD' if issue else 'OVERTURE_IDENTITY_AND_LICENSE_REVIEW'
  action='Resolve correct city/place identity; independently corroborate boundary and ODbL terms before any map use'
 else:
  category='NEEDS_TARGETED_LOCAL_BOUNDARY_SOURCE'
  action='Research city GIS, planning commission, neighborhood association, county GIS or certified local source'
 status[category]+=1
 out.append({**r,'post_colab_status':category,'next_verification_action':action,
  'municipal_candidate_count':len(municipal),'overture_candidate_count':len(overture),
  'municipal_source_names':'|'.join(sorted(set(c['source_name'] for c in municipal))),
  'overture_source_names':'|'.join(sorted(set(c['source_name'] for c in overture))),
  'candidate_outside_parent_city':any(c['qa_issues'] for c in cands),
  'integrated_geometry_source':integrated.get(url,{}).get('source',''),
  'integrated_geometry_precision':integrated.get(url,{}).get('precision',''),
  'original_record_preserved':'YES','old_zip_research_preserved':'YES','auto_indexing_activated':'NO'})
assert len(planned)==len(out)==5602
assert len({x['planned_url'] for x in out})==5602
write(base/'FIN_5602_ALL_PLANNED_REVIEW_AND_INTEGRATION_DECISIONS.csv',out)
city=collections.defaultdict(list)
for r in out:city[r['parent_city_url']].append(r)
cityrows=[]
for cityurl,area in city.items():
 counts=collections.Counter(x['post_colab_status'] for x in area)
 cityrows.append({'parent_city_url':cityurl,'state':area[0]['state'],'planned_records':len(area),
  'new_city_sourced_polygons_integrated':counts.get('INTEGRATED_VERIFIED_MUNICIPAL_OR_STATISTICAL_POLYGON',0),
  'needs_targeted_local_boundary_source':counts.get('NEEDS_TARGETED_LOCAL_BOUNDARY_SOURCE',0),
  'overture_license_or_identity_review':sum(v for k,v in counts.items() if k.startswith('OVERTURE')),
  'municipal_name_variants_held':counts.get('MUNICIPAL_NAME_VARIANT_HOLD',0),
  'examples_unmapped':' | '.join(x['name'] for x in area if x['post_colab_status']!='INTEGRATED_VERIFIED_MUNICIPAL_OR_STATISTICAL_POLYGON')[:600]})
cityrows.sort(key=lambda x:(-x['needs_targeted_local_boundary_source'],-x['planned_records'],x['parent_city_url']))
write(base/'FIN_5602_PRIORITIZED_CITY_BY_CITY_MUNICIPAL_SOURCE_WORKLIST.csv',cityrows)
summary={'total_planned':len(planned),'recovered_in_city_sourced_polygons':len(integrated),
 'remaining_without_approved_boundary':5602-len(integrated),
 'candidate_status_counts':dict(status),
 'city_groups':len(cityrows),'priority_cities':cityrows[:25],
 'matched_source_records':len(candidates),
 'no_original_area_removed':True,'no_provisional_overture_geometry_published':True,
 'no_auto_indexing_enabled':True,
 'phase1_boundary_work_still_open':True}
(base/'FIN_5602_NEXT_CITY_SOURCE_ROADMAP.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({k:v for k,v in summary.items() if k!='priority_cities'},indent=2))
