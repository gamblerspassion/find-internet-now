#!/usr/bin/env python3
"""Move 622 *listing references* under the correct Census-matched city.

Original local-area drafts and URLs remain unchanged and present; this only
corrects which city's directory promotes the named source-location research.
"""
import json,collections,csv
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
IDX=ROOT/'public/data/named-local-areas/state-city-index'
DRAFT=ROOT/'public/data/named-local-areas/by-city'
REP=ROOT/'release-evidence/phase1-national/5602-post-colab-municipal-integration'
records=[];s=collections.Counter();state_d=collections.defaultdict(list)
for file in DRAFT.glob('*/*.json'):
 doc=json.loads(file.read_text())
 for a in doc['areas'].values():
  p=a.get('phase1Identity')or{};geo=p.get('parentMunicipalGeography',{})
  if geo.get('classification')=='NAMED_AREA_POINT_IN_ANOTHER_EXISTING_CITY':
   target=p.get('confirmedLocationCityUrl');assert target and target==geo.get('strongAlternateCityRoute')
   path=target.split('/');assert len(path)==4 and path[2].upper()==a['state']
   state_d[a['state']].append((a,path[3]))
assert sum(len(v) for v in state_d.values())==622
for state,items in state_d.items():
 idxfile=IDX/(state+'.json');doc=json.loads(idxfile.read_text());
 assert doc['schema']=='fin-local-area-city-index-v1'
 for a,newparent in items:
  old=a['parentCitySlug'];slug=a['slug'];url=a['url'];loc=a['phase1Identity']
  oldlist=doc['cities'].get(old,[])
  hits=[z for z in oldlist if z.get('url')==url and z.get('slug')==slug]
  assert len(hits)==1,(url,len(hits))
  it=hits[0];oldlist.remove(it)
  doc['cities'].setdefault(newparent,[])  # A verified Census city may have no other named-area drafts
  assert not any(y.get('slug')==slug for y in doc['cities'][newparent]),(url,newparent)
  it.update({'phase1MunicipalScope':'NAMED_AREA_SOURCE_POINT_CONFIRMED_IN_THIS_CITY','phase1IdentityStatus':'SOURCE_POINT_VERIFIED_IN_DIFFERENT_CENSUS_CITY_OR_TOWN','phase1CorrectedLocationCityUrl':loc['confirmedLocationCityUrl'],'phase1CorrectedLocationCityName':loc['confirmedLocationCityName'],'phase1OriginalAreaRoutePreserved':True,'phase1RecommendedCanonicalAreaRoute':loc['recommendedCorrectParentAreaRoute'],'phase1RouteIsHistoricalResearchDraftAlias':True,'phase1VerifiedZctaOverlaps':[],'phase1OriginalPointCameraStatus':'SOURCE_POINT_IN_CONFIRMED_OTHER_CITY_NO_OLD_ZIP_PROMOTION','phase1ParentCityCorrectedInDirectory':True})
  doc['cities'][newparent].append(it)
  records.append({'original_url':url,'previous_directory_city':old,'verified_directory_city':newparent,'verified_city_census_name':loc['confirmedLocationCityName'],'visible_area_name':a['name'],'real_area_url_retained':url,'canonical_future_draft':loc['recommendedCorrectParentAreaRoute'],'original_research_preserved':'YES','no_redirect':'YES'})
 doc['cities']={city:sorted(areas,key=lambda x:x['name'].casefold()) for city,areas in doc['cities'].items()}
 idxfile.write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
assert len(records)==622
with (REP/'FIN_622_PLANNED_AREAS_RELISTED_UNDER_CORRECT_CITY.csv').open('w',newline='',encoding='utf8') as h:
 w=csv.DictWriter(h,fieldnames=list(records[0]));w.writeheader();w.writerows(records)
summary={'relisted_under_correct_city':622,'original_draft_urls_deleted':0,'new_published_urls_created':0,'source_state_city_index_files_updated':len(state_d),'unverified_neighborhood_polygons_claimed':0,'original_draft_kept_under_historical_url':True,'zero_duplicate_area_slugs_in_target_city':True}
(REP/'FIN_622_CORRECTED_CITY_DIRECTORY_QA.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=2))
