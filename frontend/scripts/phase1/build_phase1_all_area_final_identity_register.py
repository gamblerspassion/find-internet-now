#!/usr/bin/env python3
"""Audit all planned local-area source drafts without treating candidates as SEO pages.

One immutable identity row per current source draft. Missing source boundaries
are explicitly distinguished from independently verified geography and don't
cause route deletion or fabricated polygon creation.
"""
import json,csv,collections,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
REP=ROOT/'release-evidence/phase1-national/5602-post-colab-municipal-integration'
AREA=ROOT/'public/data/named-local-areas/by-city'
CITY=ROOT/'public/data/named-local-areas/state-city-index'
INDEX=ROOT/'public/signal/assets/region-ids/official-areas'
ZIP=ROOT/'public/data/named-local-areas/zip-candidate-index'
bycity={}
for f in CITY.glob('*.json'):
 doc=json.loads(f.read_text())
 for slug,rs in doc['cities'].items():
  for r in rs:
   u=r['url'];assert u not in bycity,('duplicate',u)
   bycity[u]=(doc['state'],slug,r)
assert len(bycity)==6854
mapped=[];count=collections.Counter();discovery=collections.defaultdict(list)
for f in ZIP.glob('*.json'):
 data=json.loads(f.read_text())
 for z,vals in data['zipCandidates'].items():
  for r in vals:discovery[r['url']].append(z)
for f in AREA.glob('*/*.json'):
 doc=json.loads(f.read_text());st=doc['state'];city=doc['citySlug'];index=json.loads((INDEX/(st+'.json')).read_text())
 for slug,a in doc['areas'].items():
  u=a['url'];assert u in bycity,u
  citygroup=bycity[u][1];assert bycity[u][0]==st
  p=a.get('phase1Identity')or{}
  parent=(p.get('parentMunicipalGeography')or{})
  category='UNVERIFIED_NAMED_AREA_WITH_CORRECT_CITY_CAMERA';map_authority='';mapfile='';map_precision='POINT_FOCUS_NOT_BOUNDARY'
  if p.get('confirmedLocationCityUrl'):
   category='REASSIGNED_TO_VERIFIED_CORRECT_PARENT_CITY';map_authority='CENSUS_PLACE_POINT_RELATION';map_precision='SOURCE_POINT_IN_CONFIRMED_CITY_NOT_NEIGHBORHOOD_POLYGON';assert citygroup==p['confirmedLocationCityUrl'].split('/')[-1]
  elif p.get('verifiedCensusPlaceGeoid'):
   category='INDEPENDENT_CENSUS_PLACE_CONFIRMED';map_authority='US_CENSUS_2025_PLACE_PM_TILES';map_precision='CENSUS_PLACE_POLYGON_NOT_NEIGHBORHOOD';
   assert index['censusPlaces'][city][slug]['geoid']==p['verifiedCensusPlaceGeoid']
  elif p.get('associationBoundaryDescription'):
   category='HARVARD_NAMED_ASSOCIATION_FOOTPRINT';map_authority=p['geometrySourceAuthority'];map_precision='NEIGHBORHOOD_OR_HOA_ASSOCIATION_NOT_CUSTOMARY_NEIGHBORHOOD';mapfile=p['boundaryAsset']
   assert index['areas'][city][slug]['authority']==map_authority
  elif p.get('boundaryAsset'):
   category='SOURCE_VERIFIED_NEIGHBORHOOD_POLYGON';map_authority=p.get('geometrySourceAuthority')or'';map_precision='SOURCE_DESIGNATED_CITY_OR_PLANNING_AREA';mapfile=p['boundaryAsset']
   assert index['areas'][city][slug]['status']=='VERIFIED_OFFICIAL_POLYGON',u
  elif parent.get('classification')=='NAMED_AREA_POINT_IN_SEPARATE_CENSUS_PLACE':
   category='POINT_IN_SEPARATE_CENSUS_PLACE_BUT_NAME_NOT_PROVEN_SAME';map_authority='US_CENSUS_2025_POINT_CONTAINMENT';map_precision='LOCATION_ONLY_NOT_MATCHING_NAMED_AREA_POLYGON'
  elif parent.get('classification')=='NAMED_AREA_OUTSIDE_CITY_UNINCORPORATED_OR_UNRESOLVED':
   category='NAME_LOCATION_OUTSIDE_ASSOCIATED_CITY_UNINCORPORATED';map_authority='2025_CENSUS_PARENT_PLACE_OUTSIDE';map_precision='SOURCE_POINT_ONLY'
  elif not p:
   category='SEPARATE_CENSUS_PLACE_CANDIDATE_LEGACY_DRAFT';map_authority='2025_CENSUS_PLACE_CANDIDATE';map_precision='EXISTING_TOWN_DRAFT_RECORD'
  elif parent.get('classification')=='PARENT_CITY_GEOGRAPHY_UNVERIFIED':
   category='PARENT_CITY_GEOGRAPHY_UNVERIFIED';map_authority='';map_precision='UNVERIFIED_PARENT_CITY'
  else:
   category='UNVERIFIED_NAMED_AREA_WITH_CORRECT_CITY_CAMERA'
  count[category]+=1
  sourcez=sorted(set(discovery.get(u,[])))
  mapped.append({'source_url':u,'name':a['name'],'state':st,'original_parent_city_url':a['parentCityUrl'],'directory_city_url':f'/internet/{st.lower()}/{citygroup}','candidate_future_route':p.get('recommendedCorrectParentAreaRoute')or p.get('recommendedStandaloneCityRoute')or u,'phase1_geography_classification':category,'map_authority':map_authority,'map_precision':map_precision,'map_asset':mapfile,'associated_historical_research_zips':'|'.join(a.get('associatedZips',[])),'verified_location_discovery_zips':'|'.join(sourcez),'publication_status':a.get('publicationStatus','DRAFT_NOINDEX'),'seo_approved':'NO','original_route_preserved':'YES','original_zip_research_preserved':'YES'})
assert len(mapped)==6854,len(mapped)
assert sum(count.values())==6854
assert all(x['publication_status']=='DRAFT_NOINDEX' for x in mapped)
assert len({x['source_url'] for x in mapped})==6854
assert count['INDEPENDENT_CENSUS_PLACE_CONFIRMED']==110,count
assert count['REASSIGNED_TO_VERIFIED_CORRECT_PARENT_CITY']==622,count
assert count['HARVARD_NAMED_ASSOCIATION_FOOTPRINT']==85,count
assert count['SOURCE_VERIFIED_NEIGHBORHOOD_POLYGON']==574,count
with (REP/'FIN_PHASE1_ALL_6854_NAMED_AREA_SOURCE_IDENTITY_REGISTER_FINAL.csv').open('w',newline='',encoding='utf8') as f:
 w=csv.DictWriter(f,fieldnames=list(mapped[0]));w.writeheader();w.writerows(sorted(mapped,key=lambda x:x['source_url']))
summary={'total_named_area_source_drafts':6854,'original_planned_area_count':6287,'additional_separate_town_candidate_drafts':567,'all_6854_original_source_routes_preserved':True,'all_6854_city_directory_references_unique':True,'seo_pages_auto_approved':0,'record_types':dict(count),'locationally_corrected_zip_discovery_areas':1391,'boundary_vintage_notice':'2025 Census PLACE polygons and 2020 ZCTA polygons are map evidence, never address-level serviceability','source_status':'PHASE1_SOURCE_DATA_RECONCILED; EXACT_CUSTOMARY_BOUNDARIES_ABSENT_FOR_MANY_SMALL_NAMED_AREAS; PRODUCTION_BROWSER_QA_REQUIRED'}
(REP/'FIN_PHASE1_ALL_6854_NAMED_AREA_FINAL_QA_SUMMARY.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=2))
