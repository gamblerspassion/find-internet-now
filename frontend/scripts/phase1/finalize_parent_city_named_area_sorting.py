#!/usr/bin/env python3
"""Classify every planned local name as verified child, within-city named area,
nearby city, nonmunicipal community, or independent Census place.
Preserves the pre-existing 6287 drafts and all original research. Does not redirect.
"""
import csv,json,collections,re
from pathlib import Path
from shapely.geometry import shape
from shapely.ops import unary_union
root=Path(__file__).resolve().parents[2]
evid=root/'release-evidence/phase1-national'
final=evid/'final-planned-area-reconciliation'
rows=list(csv.DictReader(open(final/'FIN_PHASE1_ALL_6287_ORIGINAL_AREA_PARENT_CITY_GEOGRAPHY_QA.csv',encoding='utf-8-sig')))
cities=collections.defaultdict(set)
for r in csv.DictReader(open(evid/'CITY_CENSUS_IDENTITY_26702.csv',encoding='utf-8-sig')):
 if r['census_identity_status']=='ONE_CENSUS_PLACE_WITH_ZCTA_OVERLAP' and r['census_2020_geoid']:
  cities[r['census_2020_geoid']].add(r['canonical_url'])
results=collections.Counter(); audit=[];changed=collections.defaultdict(dict)
for r in rows:
 parts=r['planned_original_route'].strip('/').split('/')
 _,st,parent,_,area=parts
 identity=r['identity_final_status'];municipal=r['municipal_parent_point_status']
 others=[x for x in r['other_census_2025_place_at_point'].split('|') if x]
 alt=sorted({url for gid in others for url in cities.get(gid,()) if url!=r['parent_city_url']})
 if identity in ('SEPARATE_CENSUS_PLACE_NOT_PARENT_CITY_NEIGHBORHOOD','EXISTING_SEPARATE_CENSUS_PLACE_CITY_ROUTE'):
  kind='SEPARATE_CENSUS_PLACE_NOT_NEIGHBORHOOD'
 elif identity=='HISTORICAL_CENSUS_PLACE_2025_OUTLINE_UNCONFIRMED':
  kind='HISTORICAL_PLACE_ID_REQUIRES_CURRENT_IDENTITY_CHECK'
 elif identity=='MATCHED_HARVARD_CITY_DEFINED_NEIGHBORHOOD':
  kind='CITY_DEFINED_NEIGHBORHOOD_WITH_VERIFIED_POLYGON'
 elif municipal=='SOURCE_POINT_INSIDE_2025_PARENT_CENSUS_PLACE':
  kind='NAMED_AREA_SOURCE_POINT_INSIDE_PARENT_CITY'
 elif municipal=='SOURCE_POINT_OUTSIDE_2025_PARENT_CENSUS_PLACE':
  if len(alt)==1:kind='NAMED_AREA_POINT_IN_ANOTHER_EXISTING_CITY'
  elif others:kind='NAMED_AREA_POINT_IN_SEPARATE_CENSUS_PLACE'
  else:kind='NAMED_AREA_OUTSIDE_CITY_UNINCORPORATED_OR_UNRESOLVED'
 else:kind='PARENT_CITY_GEOGRAPHY_UNVERIFIED'
 summary={
   'classification':kind,'originalParentCityUrl':r['parent_city_url'],
   'sourcePointInsideOriginalParentCensusPlace':municipal=='SOURCE_POINT_INSIDE_2025_PARENT_CENSUS_PLACE',
   'pointMunicipalEvidence':municipal,
   'alternateCensusPlaceAtPoint':others,
   'potentialOtherExistingCityRoutes':alt,
   'strongAlternateCityRoute':alt[0] if len(alt)==1 else '',
   'candidateIsSeparatePlaceOrNearbyCommunity':kind.startswith('NAMED_AREA_POINT_IN_') or kind=='NAMED_AREA_OUTSIDE_CITY_UNINCORPORATED_OR_UNRESOLVED',
   'neverAutoMoveOriginalRoute':True,
   'neverPresentPostalCityAsVerifiedMunicipality':True,
 }
 results[kind]+=1
 audit.append({'original_planned_url':r['planned_original_route'],'name':r['place_name'],
    'parent_city_url':r['parent_city_url'],'census_parent_geoid':r['census_2025_parent_geoid'],
    'point_in_parent':municipal,'confirmed_area_kind':kind,
    'census_place_geoids_at_point':'|'.join(others),
    'alternate_existing_city_url':'|'.join(alt),
    'research_preserved':'YES','current_route_preserved':'YES','ready_to_index':'NO','ready_to_redirect':'NO'})
 changed[(st.upper(),parent)][area]=summary

geojson_cache={}
for (st,city),area_updates in changed.items():
 path=root/'public/data/named-local-areas/by-city'/st/f'{city}.json'
 j=json.loads(path.read_text())
 for area,summary in area_updates.items():
  old=j['areas'][area];old['phase1Identity']['parentMunicipalGeography']=summary
  if summary['classification']=='CITY_DEFINED_NEIGHBORHOOD_WITH_VERIFIED_POLYGON':
    gp=root/'public/signal/assets/region-ids/official-city-neighborhoods'/st/f'{city}.geojson'
    if gp not in geojson_cache:
      geojson_cache[gp]={a['properties'].get('area_slug'):a for a in json.loads(gp.read_text())['features']}
    feature=geojson_cache[gp].get(area)
    if not feature:raise RuntimeError('Missing original planned Harvard polygon '+old['url'])
    pt=shape(feature['geometry']).representative_point()
    old['phase1Identity']['verifiedNeighborhoodMapCenter']=[round(pt.x,7),round(pt.y,7)]
  if summary['classification']=='NAMED_AREA_POINT_IN_ANOTHER_EXISTING_CITY':
    old['candidateType']='NEARBY_SEPARATE_CITY_CONTEXT_REVIEW'
  elif summary['classification']=='NAMED_AREA_POINT_IN_SEPARATE_CENSUS_PLACE':
    old['candidateType']='NEARBY_SEPARATE_CENSUS_PLACE_CONTEXT_REVIEW'
  elif summary['classification']=='NAMED_AREA_OUTSIDE_CITY_UNINCORPORATED_OR_UNRESOLVED':
    old['candidateType']='NEARBY_UNINCORPORATED_COMMUNITY_CONTEXT_REVIEW'
  elif summary['classification']=='NAMED_AREA_SOURCE_POINT_INSIDE_PARENT_CITY':
    old['candidateType']='NAMED_AREA_WITHIN_PARENT_CITY_BOUNDARY_UNVERIFIED_NEIGHBORHOOD'
 path.write_text(json.dumps(j,ensure_ascii=False,separators=(',',':'))+'\n')
idx_root=root/'public/data/named-local-areas/state-city-index'
for path in idx_root.glob('*.json'):
 j=json.loads(path.read_text());cnt=0
 for city,areas in j.get('cities',{}).items():
  updates=changed.get((path.stem,city),{})
  for area in areas:
   data=updates.get(area['slug'])
   if not data:continue
   area['phase1MunicipalScope']=data['classification']
   area['phase1AlternateCityRoute']=data['strongAlternateCityRoute']
   cnt+=1
 if cnt:path.write_text(json.dumps(j,ensure_ascii=False,separators=(',',':'))+'\n')

out=final/'FIN_PHASE1_ALL_6287_PLANNED_AREA_FINAL_CITY_NEIGHBORHOOD_CLASSIFICATION.csv'
with out.open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(audit[0]));w.writeheader();w.writerows(audit)
qa={'planned_rows_preserved':len(rows),'counts':dict(results),
 'classifications_are_based_on_source_point_not_full_neighborhood_boundaries':True,
 'no_original_area_routes_deleted':True,'no_new_indexing_approved':True,
 'no_automated_redirects':True,
 'known_alternate_city_routes_count':results['NAMED_AREA_POINT_IN_ANOTHER_EXISTING_CITY']}
(final/'FIN_PHASE1_FINAL_GEOGRAPHIC_SORTING_QA.json').write_text(json.dumps(qa,indent=2)+'\n')
print(json.dumps(qa,indent=2))
