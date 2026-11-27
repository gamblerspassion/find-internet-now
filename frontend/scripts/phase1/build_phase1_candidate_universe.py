#!/usr/bin/env python3
"""Phase1 future-canonical working register: fold existing alias drafts, reclass Census places,
expand to all historically sourced multi-ZIP-area and Census-place gaps. No redirects or SEO releases.
"""
import csv,json,collections
from pathlib import Path
from build_verified_place_identity import loadcsv,writecsv
F=Path(__file__).resolve().parents[2];OUT=F/'release-evidence/phase1-national'
current=loadcsv(OUT/'WORKING_44416_URL_REGISTER_GEOGRAPHY_GATED.csv')
legacy=loadcsv(OUT/'ALL_19251_LEGACY_LOCAL_NAMES_TRIAGE.csv')
legacy_map={(r['state'].lower(),r['legacy_name_id'].split('/')[-1]):r for r in legacy}
rows=[];skipped=[];updated=collections.Counter()

def convert_old(row):
 old=row['url'];parts=old.strip('/').split('/');typ=row['working_page_type'];geoid='';source='NOV23_PREVIOUS_WORKING_REGISTER';decision='STAGED_SOURCE_RESEARCH';approval='HOLD_EDITORIAL_AND_RENDERED_QA';target=old
 if typ.startswith('CITY_'):
  decision='KEEP_CITY_MAIN_PAGE';approval='PENDING_CITY_CONTENT_AND_GEOGRAPHY_QA'
 elif typ in ('UNVERIFIED_NAMED_NEIGHBORHOOD_DRAFT','POTENTIAL_SEPARATE_CENSUS_TOWN_OR_SUBURB_DRAFT'):
  st=parts[1];slug=parts[-1];entry=legacy_map.get((st,slug));assert entry,(old,'missing historical identity')
  status=entry['provisional_class'];geoid=entry['official_census_place_geoids'];source='2026_LEGACY_LOCAL_NAMES_AND_CENSUS2020'
  if status=='NAME_ALREADY_HAS_MAIN_CITY_URL_AND_OVERLAPPING_ZIP':
   skipped.append({'legacy_draft_url':old,'reason':'EXISTING_MAIN_CITY_DUPLICATE','canonical_city':entry['site_city_url_same_name']});updated['aliases_folded_to_existing_city']+=1;return None
  elif status=='INDEPENDENT_CENSUS_PLACE_RESEARCH_CANDIDATE':
   target='/internet/'+st+'/'+slug;decision='PROPOSE_SEPARATE_CENSUS_CITY_TOWN_OR_CDP';approval='HOLD_2025_CENSUS_PLACE_AND_COMMERCIAL_VERIFICATION'
  elif status=='MULTI_ZIP_CITY_LOCAL_AREA_RESEARCH':
   target=old;decision='DRAFT_NEIGHBORHOOD_OR_COMMUNITY';approval='HOLD_OFFICIAL_NEIGHBORHOOD_BOUNDARY_AND_UNIQUE_CONTENT'
  else:
   target=old;decision='HOLD_UNRESOLVED_HISTORICAL_LOCAL_IDENTITY';approval='HOLD_PARENT_GEOGRAPHY_AND_ALIAS_AUDIT'
  updated[decision]+=1
 elif typ=='RETAINED_DIFFERENTIATED_ZIP_LOCAL_REPORT':
  decision='RETAIN_ZIP_PENDING_AREA_CONVERSION';approval='HOLD_FINAL_DISTINCT_LOCAL_INTENT_REVIEW'
 elif typ in ('PROVIDER_CITY','PROVIDER_STATE','PROVIDER','COMPARISON','STATIC'):
  decision='PRESERVE_ORIGINAL_SUPPORTING_URL';approval='ORIGINAL_CONTENT_QA'
 return {'canonical_candidate_url':target,'source_draft_url':old,'source_family':typ,'phase1_classification':decision,'census_2020_place_geoids':geoid,'location_evidence':source,'publication_gate':approval,'planned_google_index_status':'NOT_AUTHORIZED_IN_PHASE1','allow_301_zip_redirect':'NO','phase':'1_GEO_CANDIDATE_INVENTORY'}

for row in current:
 result=convert_old(row)
 if result:rows.append(result)
assert len(current)==44416 and len(skipped)==6,(len(skipped),len(current))
# New place candidates and multi-ZIP neighborhood names missing entirely from earlier 6,854 drafts.
added=collections.Counter();new=[]
for r in legacy:
 if r['present_in_prior_6854_named_drafts']=='True':continue
 k=r['provisional_class'];source='';target=''
 if k=='INDEPENDENT_CENSUS_PLACE_RESEARCH_CANDIDATE':
  target='/internet/'+r['state'].lower()+'/'+r['legacy_name_id'].split('/')[-1];source='ADDITIONAL_2020_CENSUS_PLACE_CANDIDATE';gate='HOLD_2025_CENSUS_PLACE_AND_COMMERCIAL_VERIFICATION';added['new_separate_census_place_candidates']+=1
 elif k=='MULTI_ZIP_CITY_LOCAL_AREA_RESEARCH':
  target=r['source_parent_candidate']+'/areas/'+r['legacy_name_id'].split('/')[-1];source='ADDITIONAL_LOCAL_NAME_TO_MULTI_ZIP_CITY';gate='HOLD_OFFICIAL_NEIGHBORHOOD_BOUNDARY_AND_UNIQUE_CONTENT';added['additional_named_local_area_candidates']+=1
 else:continue
 new.append({'canonical_candidate_url':target,'source_draft_url':'[historical-legacy] '+r['legacy_name_id'],'source_family':'HISTORICAL_19251_NOT_IN_PREVIOUS_SITE_DRAFT','phase1_classification':source,'census_2020_place_geoids':r['official_census_place_geoids'],'location_evidence':'2026_LEGACY_LOCAL_NAMES_AND_CENSUS2020','publication_gate':gate,'planned_google_index_status':'NOT_AUTHORIZED_IN_PHASE1','allow_301_zip_redirect':'NO','phase':'1_GEO_CANDIDATE_INVENTORY'})
rows+=new
seen=set();dups=[]
for r in rows:
 if r['canonical_candidate_url'] in seen:dups.append(r['canonical_candidate_url'])
 seen.add(r['canonical_candidate_url'])
assert not dups,dups[:5]
assert len(rows)==44416-6+1127+519,(len(rows),dict(added))
assert sum(x['planned_google_index_status']=='NOT_AUTHORIZED_IN_PHASE1' for x in rows)==len(rows)
writecsv(OUT/'PHASE1_EXPANDED_46056_CANDIDATE_PAGE_REGISTER.csv',rows,list(rows[0]))
writecsv(OUT/'PHASE1_6_DUPLICATE_LEGACY_NAMES_FOLDED_INTO_EXISTING_CITIES.csv',skipped,list(skipped[0]))
count=collections.Counter(x['phase1_classification'] for x in rows)
report={'phase1_register_status':'EVIDENCE_SCOPED_CANDIDATE_UNIVERSE_NOT_FINAL_PUBLIC_URL_TOTAL','prior_working_url_count':44416,'duplicate_historical_drafts_consolidated_into_existing_city':len(skipped),'additional_from_historical_19251':dict(added),'new_candidate_register_total':len(rows),'unique_candidate_urls':len(seen),'classified_candidate_types':dict(count),'geography_and_content_gate':'No candidate automatically activated in Google sitemap or redirected; require 2025 Census municipal polygons, authentic neighborhood boundaries, distinct local content, commercial eligibility, route QA','guaranteed_final_published_count':None,'why_not_final':'Official neighborhood polygons for 206 cities and additional city GIS/OSM areas not yet imported; legacy data omits known named neighborhoods; some legacy names/ZIP associations conflict; editorial distinctness not verified.'}
(OUT/'PHASE1_EXPANDED_CANDIDATE_UNIVERSE_QA.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
if __name__=='__main__':pass
