#!/usr/bin/env python3
"""National 2025 boundary asset QA for *every* planned page and named-area draft.
Matches source-approved city URLs to actual site-owned 2025 Census vector-tile feature IDs.
The result is map readiness, not canonical publication authorization.
"""
import csv,json,pathlib,collections
ROOT=pathlib.Path(__file__).resolve().parents[2];RELEASE=ROOT/'release-evidence/phase1-national';PUB=ROOT/'public'
def csvrows(fn):return list(csv.DictReader(open(fn,encoding='utf-8-sig')))

def main():
 geoid_ids=set(json.loads((RELEASE/'PMTILES_2025_PLACE_IDS.json').read_text())['geoids'])
 register=csvrows(RELEASE/'PHASE1_EXPANDED_46056_CANDIDATE_PAGE_REGISTER.csv')
 cityids={}
 for f in (PUB/'signal/assets/region-ids/cities').glob('*.json'):
  v=json.loads(f.read_text());state=v['state'];
  for slug,geoid in v.get('cities',{}).items():cityids[f'/internet/{state.lower()}/{slug}']=geoid
 cityCensus={r['canonical_url']:r for r in csvrows(RELEASE/'CITY_CENSUS_IDENTITY_26702.csv')}
 candidates=csvrows(RELEASE/'ALL_19251_LEGACY_LOCAL_NAMES_TRIAGE.csv')
 mainCities=set(cityCensus)
 towns={}
 for r in candidates:
  if r['provisional_class']!='INDEPENDENT_CENSUS_PLACE_RESEARCH_CANDIDATE':continue
  if r['site_city_url_same_name']:continue
  # Keep key consistent with candidate URL builder's normalization from source register.
  vals=[x.strip() for x in r['official_census_place_geoids'].split('|') if x.strip()]
  towns[(r['state'],r['name'].lower())]=vals
 camera=json.loads((PUB/'signal/assets/official-cameras/cities.json').read_text())['cities']
 cameraFallback={}
 for f in (PUB/'signal/assets/official-cameras/city-fallback-by-state').glob('*.json'):
  x=json.loads(f.read_text());cameraFallback[x['state']]=x.get('cities',{})
 rows=[];count=collections.Counter();examples=[]
 for r in register:
  u=r['canonical_candidate_url'];fam=r['source_family'];parts=u.split('/');st=parts[2].upper() if len(parts)>2 and parts[1]=='internet' else ''
  hasBoundary='NO';boundStatus='NO_POLYGON_APPLICABLE';mapAsset='';geoId='';cameraStatus='NOT_A_CITY'
  if u in mainCities:
   geoId=cityids.get(u,'')
   if geoId and geoId in geoid_ids:
    hasBoundary='YES';boundStatus='OFFICIAL_2025_CENSUS_PLACE_OUTLINE';mapAsset='signal/assets/tiles/place.pmtiles';count['main_city_official_outline']+=1
   elif geoId:
    boundStatus='CENSUS_PLACE_ID_NOT_IN_2025_VECTOR_TILES';count['main_city_bad_outline_ID']+=1
   else:
    boundStatus='NO_INDEPENDENT_CENSUS_PLACE_OUTLINE_USE_CAMERA_ONLY';count['main_city_camera_only_no_polygon']+=1
   if camera.get(f"{cityCensus[u]['locality_name'].strip().lower()}|{st}"):
    cameraStatus='CITY_CONTEXT_CAMERA';count['city_camera_current']+=1
   elif f"{cityCensus[u]['locality_name'].strip().lower()}|{st}" in cameraFallback.get(st,{}):
    cameraStatus='CITY_FALLBACK_CAMERA';count['city_camera_fallback']+=1
   else:
    cameraStatus='CAMERA_NOT_FOUND_REVIEW';count['city_camera_missing']+=1
  elif fam in ('POTENTIAL_SEPARATE_CENSUS_TOWN_OR_SUBURB_DRAFT','INDEPENDENT_CENSUS_PLACE_NEW_CANDIDATE') or r['phase1_classification']=='ADDITIONAL_2020_CENSUS_PLACE_CANDIDATE':
   ids=[v for v in r['census_2020_place_geoids'].split('|') if v] if 'census_2020_place_geoids' in r else []
   good=[v for v in ids if v in geoid_ids]
   if len(good)==1:
    hasBoundary='YES';geoId=good[0];boundStatus='OFFICIAL_2025_CENSUS_PLACE_OUTLINE_DRAFT';mapAsset='signal/assets/tiles/place.pmtiles';count['new_town_official_outline']+=1
   else:boundStatus='POTENTIAL_TOWN_CENSUS_ID_UNVERIFIED';count['new_town_held']+=1
  elif fam in ('UNVERIFIED_NAMED_NEIGHBORHOOD_DRAFT','NEIGHBORHOOD_NEW_RESEARCH_CANDIDATE','NAMED_COMMUNITY_REVIEW') or r['phase1_classification']=='ADDITIONAL_LOCAL_NAME_TO_MULTI_ZIP_CITY':
   boundStatus='NO_OFFICIAL_NEIGHBORHOOD_POLYGON_IMPORTED';count['named_area_no_official_polygon']+=1
  elif fam=='RETAINED_DIFFERENTIATED_ZIP_LOCAL_REPORT':
   boundStatus='OFFICIAL_CENSUS_ZCTA_SOURCE_SEPARATE_ZIP_PAGE';mapAsset='signal/assets/tiles/zcta.pmtiles';count['independent_zip_map']+=1
  else:count['non_local_supporting']+=1
  rows.append({'page_url':u,'page_family':fam,'has_verified_source_outline':hasBoundary,'boundary_status':boundStatus,'census_place_id':geoId,'map_asset':mapAsset,'map_camera_status':cameraStatus,'google_index_status':r['planned_google_index_status']})
 count['register_total']=len(rows)
 with (RELEASE/'PHASE1_ALL_CANDIDATE_PAGE_MAP_READINESS.csv').open('w') as f:
  w=csv.DictWriter(f,fieldnames=rows[0].keys());w.writeheader();w.writerows(rows)
 report={'schema':'fin-phase1-2025-national-map-readiness','source':'site-bundled actual 2025 Census Place PMTiles, ZCTA tiles, 2020 identity audit, official city cameras','counts':dict(count),
  'full_page_inventory_covered':len(rows)==46056,'false_neighborhood_outlines_enabled':0,'official_neighborhood_geojson_imported':0,
  'site_satellite_palette':'V19 Esri night imagery, ZIP widget dark teal tint, mint #61e4c3 edge',
  'must_import_official_neighborhoods':'CDND 2025 city-defined + municipal polygons. Not available in this environment.',
  'limitations':['2025 tile GEOID presence verifies a map feature, not geographic name-to-catchment truth for non-Census localities.','ZIP-based FCC footprints are not an address-specific sales availability check.','Missing official polygon = camera-only, never a substituted ZIP boundary as the neighborhood perimeter.','This map QA does not certify neighborhood editorial distinctness or approve Google indexing.']}
 (RELEASE/'PHASE1_NATIONAL_MAP_READINESS_QA.json').write_text(json.dumps(report,indent=2))
 print(json.dumps(report,indent=2))
if __name__=='__main__':main()
