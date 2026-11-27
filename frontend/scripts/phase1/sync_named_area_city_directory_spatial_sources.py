#!/usr/bin/env python3
"""Keep city card directory in sync with Phase1 verified map and ZIP evidence."""
import json,csv,collections
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
D=ROOT/'public/data/named-local-areas'
IDX=D/'state-city-index'
REP=ROOT/'release-evidence/phase1-national/5602-post-colab-municipal-integration'
P=ROOT/'release-evidence/phase1-national/final-planned-area-reconciliation/FIN_PHASE1_ALL_6287_ORIGINAL_NAMED_AREA_POINT_ZCTA_QA.csv'
with P.open() as h:qa={r['source_draft_url']:r for r in csv.DictReader(h)}
byurl={}
for p in (D/'by-city').glob('*/*.json'):
 for a in json.loads(p.read_text())['areas'].values():byurl[a['url']]=a
count=collections.Counter();missing=[];total=0
for file in IDX.glob('*.json'):
 doc=json.loads(file.read_text());changed=False
 for city,areas in doc['cities'].items():
  for rec in areas:
   a=byurl.get(rec['url'])
   if not a:missing.append(rec['url']);continue
   total+=1
   ident=a.get('phase1Identity')or{}
   if ident.get('confirmedLocationCityUrl'):
    assert ident['confirmedLocationCityUrl'].endswith('/'+city),rec['url']
    z=qa[rec['url']]['zcta_containing_source_point'];assert len(z)==5
    rec['phase1VerifiedSourcePointZcta']=z
    rec['phase1ReconciledDiscoveryZctas']=[z]
    rec['phase1DisplayZipPrecision']='CONFIRMED_CENSUS_CITY_AND_LOCAL_SOURCE_POINT_IN_2020_ZCTA'
    rec['phase1RouteIsHistoricalResearchDraftAlias']=True
    count['verified_point_in_correct_city']+=1;changed=True
   elif ident.get('verifiedCensusPlaceZctaOverlap'):
    rec['phase1SeparateCensusPlace']=True
    rec['phase1CensusPlace2025Geoid']=ident['verifiedCensusPlaceGeoid']
    rec['phase1IdentityStatus']='MATCHED_SEPARATE_CENSUS_PLACE_WITH_OFFICIAL_2025_GEOMETRY'
    rec['phase1ReconciledDiscoveryZctas']=ident['verifiedCensusPlaceZctaOverlap']
    rec['phase1DisplayZipPrecision']='EXACT_2025_CENSUS_PLACE_INTERSECTING_2020_ZCTA'
    count['verified_census_place']+=1;changed=True
   elif ident.get('verifiedAssociationZctaOverlap'):
    rec['phase1AssociationFootprint']=True
    rec['phase1ReconciledDiscoveryZctas']=ident['verifiedAssociationZctaOverlap']
    rec['phase1DisplayZipPrecision']='NAMED_NEIGHBORHOOD_ASSOCIATION_FOOTPRINT_NOT_CUSTOMARY_NEIGHBORHOOD'
    count['mapped_association']+=1;changed=True
   elif ident.get('verifiedNeighborhoodZctaOverlap'):
    rec['phase1ReconciledDiscoveryZctas']=ident['verifiedNeighborhoodZctaOverlap']
    rec['phase1DisplayZipPrecision']='VERIFIED_NEIGHBORHOOD_POLYGON_INTERSECTING_ZCTA'
    count['mapped_neighborhood']+=1;changed=True
 if changed:file.write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
assert not missing,missing[:3]
assert total==6854,total
assert sum(count.values())==1391,(count,sum(count.values()))
summary={'total_local_area_directory_entries':total,'original_drafts_still_present':6854,'verified_zip_scope_counts':dict(count),'no_missing_draft_urls':True,'old_zip_area_research_preserved':True}
(REP/'FIN_CORRECTED_CITY_DIRECTORY_ZCTA_SOURCE_SYNC_QA.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=2))
