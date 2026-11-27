#!/usr/bin/env python3
"""Update draft named-area content data with Phase 1 geographic evidence.

Does not delete a page, change indexing, canonical URLs, redirect, or shopping offers.
"""
import csv,json,collections
from pathlib import Path
front=Path(__file__).resolve().parents[2]
base=front/'release-evidence/phase1-national/final-planned-area-reconciliation'
records=list(csv.DictReader(open(base/'FIN_PHASE1_ALL_6287_PLANNED_NEIGHBORHOODS_RECONCILED.csv',encoding='utf-8-sig')))
camera_by_url={r['planned_original_route']:r for r in csv.DictReader(open(base/'FIN_PHASE1_ALL_6287_ORIGINAL_NAMED_AREA_POINT_ZCTA_QA.csv',encoding='utf-8-sig'))}
bycity=collections.defaultdict(dict)
for row in records:
 p=row['planned_original_route'].strip('/').split('/')
 _,st,city,_,area=p
 bycity[(st.upper(),city)][area]=row
results=collections.Counter()
for (state,city),rs in sorted(bycity.items()):
 path=front/'public/data/named-local-areas/by-city'/state/f'{city}.json'
 if not path.exists(): raise RuntimeError('missing original planned city file '+str(path))
 doc=json.loads(path.read_text(encoding='utf-8'))
 for key,row in rs.items():
  if key not in doc['areas']: raise RuntimeError('missing planned neighborhood '+row['planned_original_route'])
  a=doc['areas'][key]
  if a['url']!=row['planned_original_route']: raise RuntimeError('unexpected area URL '+a['url'])
  original=a['associatedZips']
  assert '|'.join(original)==row['associated_zips'],(row['planned_original_route'],original,row['associated_zips'])
  classification=row['identity_final_status']
  camera=camera_by_url[row['planned_original_route']]
  known_place=classification in ('SEPARATE_CENSUS_PLACE_NOT_PARENT_CITY_NEIGHBORHOOD','EXISTING_SEPARATE_CENSUS_PLACE_CITY_ROUTE')
  if known_place:
   a['censusPlaceIdentityStatus']='MATCHED_CENSUS_PLACE_SEPARATE_IDENTITY_REVIEW'
   a['candidateType']='CENSUS_PLACE_SEPARATE_FROM_PARENT_CITY'
   results['corrected_separate_place_identity']+=1
  elif classification=='MATCHED_HARVARD_CITY_DEFINED_NEIGHBORHOOD':
   a['candidateType']='VERIFIED_CITY_DEFINED_NEIGHBORHOOD_DRAFT'
   results['matched_city_neighborhood']+=1
  elif classification=='HISTORICAL_CENSUS_PLACE_2025_OUTLINE_UNCONFIRMED':
   a['candidateType']='HISTORICAL_SEPARATE_PLACE_IDENTITY_REVIEW'
   results['historical_place_identity_hold']+=1
  else: results['source_named_area_retained']+=1
  verified=[z for z in row['verified_residential_zips'].split('|') if z]
  a['phase1Identity']={
     'status':classification,
     'recommendedRouteForLaterReview':row['recommended_city_or_area_route'],
     'census2020PlaceIds':[z for z in row['census_place_geoids'].split('|') if z],
     'census2025OutlineConfirmedPlaceIds':[z for z in row['census_2025_place_tile_geoids'].split('|') if z],
     'sourceHistoricZipScope':'ZIP_WIDE_RESEARCH_NOT_NEIGHBORHOOD_SERVICEABILITY',
     'verifiedNeighborhoodZctaOverlap':verified,
     'verifiedNeighborhoodPrimaryZcta':verified[0] if verified else '',
     'legacyZipAssociationsOutsideMappedArea':[z for z in row['historic_only_zip_associations'].split('|') if z] if verified else [],
     'geographyEvidence':row['zip_relationship_status'],
     'boundaryAsset':row['harvard_boundary_asset'],
     'preserveHistoricResearch':True,
     'originalPointZctaStatus':camera['point_associated_zcta_status'],
     'originalPointContainedZctas':[z for z in camera['zcta_containing_source_point'].split('|') if z],
     'safeOriginalPointCamera':camera['safe_named_area_camera']=='YES',
     'readyToIndex':False,
     'readyToRedirect':False,
  }
  if a['publicationStatus']!='DRAFT_NOINDEX':
   raise RuntimeError('unexpected published area '+a['url'])
  results['updated_area_records']+=1
 path.write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
index_root=front/'public/data/named-local-areas/state-city-index'
for stpath in sorted(index_root.glob('*.json')):
 doc=json.loads(stpath.read_text())
 for city,areas in doc.get('cities',{}).items():
  rs=bycity.get((stpath.stem,city),{})
  for a in areas:
   src=rs.get(a['slug'])
   if not src: continue
   a['phase1IdentityStatus']=src['identity_final_status']
   a['phase1VerifiedZctaOverlaps']=[z for z in src['verified_residential_zips'].split('|') if z]
   a['phase1SeparateCensusPlace']=src['identity_final_status'] in ('SEPARATE_CENSUS_PLACE_NOT_PARENT_CITY_NEIGHBORHOOD','EXISTING_SEPARATE_CENSUS_PLACE_CITY_ROUTE')
   a['phase1OriginalPointCameraStatus']=camera_by_url[src['planned_original_route']]['point_associated_zcta_status']
   results['updated_city_directory_records']+=1
 stpath.write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
if results['updated_area_records'] != 6287:raise RuntimeError('original neighborhood loss')
summary={'source_reconciled_rows':6287,'counts':dict(results),
 'preserves_older_zip_research':True,'changes_automatic_seo_approval':False,
 'changes_provider_ranking':False,'changes_ordering_backend':False}
(base/'FIN_PHASE1_ACTUAL_WEBSITE_AREA_DATA_PATCH_QA.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=2))
