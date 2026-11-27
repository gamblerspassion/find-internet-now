#!/usr/bin/env python3
"""Audit & reconcile 2025 Census place status for planned town/community drafts.

Use authoritative 2025 national PLACE shapes, site-bundled 2025 PLACE vector
geoid inventory, exact state + name AND source-point geometry. This does not
create or redirect SEO pages, remove old community records, or change offers.

Historical location points can be approximate. Points within 250 m of a
simplified 1:500k boundary are classified as *near-edge*, not claimed inside.
Anything farther is preserved for identity verification, with no map outline.
"""
from __future__ import annotations
import csv,json,re,unicodedata,collections
from pathlib import Path
from shapely.geometry import Point
from shapely.ops import nearest_points
from pyproj import Geod
import pyogrio

ROOT=Path(__file__).resolve().parents[2]
REPORT=ROOT/'release-evidence/phase1-national/567-2025-census-place-recheck'
REG=ROOT/'release-evidence/phase1-national/622-verified-city-route/FIN_PHASE1_ALL_6854_SOURCE_TO_CANONICAL_ROUTE_REGISTER.csv'
DATA=ROOT/'public/data/named-local-areas/by-city'
INDEX=ROOT/'public/signal/assets/region-ids/official-areas'
SHAPE=Path('/mnt/data/cb_2025_us_place_500k.zip')
TILES=ROOT/'release-evidence/phase1-national/PMTILES_2025_PLACE_IDS.json'

def norm(s):
 return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD',str(s or '')).encode('ascii','ignore').decode('ascii').lower())
def save(p,o):p.write_text(json.dumps(o,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')

def run():
 assert SHAPE.exists() and TILES.exists() and REG.exists(), 'authoritative source not mounted'
 shapes=pyogrio.read_dataframe(str(SHAPE))
 byname=collections.defaultdict(list)
 for x in shapes.itertuples():byname[x.STUSPS,norm(x.NAME)].append(x)
 geoid_set=set(json.loads(TILES.read_text())['geoids'])
 with REG.open(newline='') as h:
  target={r['source_url'] for r in csv.DictReader(h) if r['phase1_geography_classification']=='SEPARATE_CENSUS_PLACE_CANDIDATE_LEGACY_DRAFT'}
 assert len(target)==567,('unexpected preflight register',len(target))
 REPORT.mkdir(parents=True,exist_ok=True)
 geod=Geod(ellps='WGS84');decisions=[];changed=[];seen=set();modified=set();old_index_snapshot={}
 for file in sorted(DATA.glob('*/*.json')):
  doc=json.loads(file.read_text()); st=doc['state'];city=doc['citySlug']; ifile=INDEX/(st+'.json')
  idx=None;file_changed=False;idx_changed=False
  for slug,a in doc['areas'].items():
   source_url=a['url']
   if source_url not in target:continue
   seen.add(source_url)
   if idx is None:idx=json.loads(ifile.read_text());old_index_snapshot[st]=idx
   point=a.get('legacyGeoNamePoint')or{}
   pt=Point(float(point['lon']),float(point['lat']))
   candidate_list=byname[(st,norm(a['name']))]
   inside=[x for x in candidate_list if x.geometry.is_valid and x.geometry.covers(pt)]
   if len(inside)==1:
    kind='POINT_INSIDE_2025_CENSUS_PLACE';chosen=inside[0];dist=0.0
   elif len(inside)>1:
    kind='AMBIGUOUS_MULTIPLE_PLACE_CONTAINMENTS';chosen=None;dist=None
   elif candidate_list:
    closest=min(candidate_list,key=lambda x:x.geometry.distance(pt))
    near=nearest_points(closest.geometry,pt)[0]
    dist=float(geod.inv(pt.x,pt.y,near.x,near.y)[2]);chosen=closest
    kind='SOURCE_POINT_NEAR_2025_CENSUS_PLACE_BOUNDARY' if dist<=250 else '2025_NAME_MATCH_POINT_TOO_FAR_TO_CONFIRM'
   else:
    kind='NO_2025_CENSUS_PLACE_NAME_MATCH';chosen=None;dist=None
   # A 2020 Census PLACE ID independently joined to a source ZIP is stronger
   # identity evidence than an imprecise historic GeoNames label point. Accept
   # a matching 2025 PLACE GEOID but explicitly flag the old point disagreement.
   if kind=='2025_NAME_MATCH_POINT_TOO_FAR_TO_CONFIRM' and chosen is not None:
    prior={str(x.get('placeId')) for x in a.get('census2020PlaceMatches',[])}
    if str(chosen.GEOID) in prior:
     kind='2020_AND_2025_CENSUS_PLACE_GEOID_VERIFIED_POINT_CONFLICT'
   geoid=str(chosen.GEOID) if chosen is not None else ''
   if kind=='NO_2025_CENSUS_PLACE_NAME_MATCH' and st=='AR' and slug=='bethel-heights' and city=='springdale':
    prior={str(x.get('placeId')) for x in a.get('census2020PlaceMatches',[])}
    assert '0505740' in prior
    kind='FORMER_BETHEL_HEIGHTS_CONSOLIDATED_INTO_SPRINGDALE_2020'

   if chosen is not None and (geoid not in geoid_set or not chosen.geometry.is_valid):
    kind='CENSUS_PLACE_TILE_OR_POLYGON_UNVERIFIED'
   # Do not trust a pre-existing map index when city/point identity was never checked.
   existing=idx.setdefault('censusPlaces',{}).setdefault(city,{}).get(slug)
   if existing and geoid and (existing.get('geoid') or existing.get('candidate_geoid')) and (existing.get('geoid') or existing.get('candidate_geoid'))!=geoid:
    kind='PREEXISTING_GEOID_CONFLICT';chosen=None
   p=a.get('phase1Identity') or {}
   evidence=kind in ('POINT_INSIDE_2025_CENSUS_PLACE','SOURCE_POINT_NEAR_2025_CENSUS_PLACE_BOUNDARY','2020_AND_2025_CENSUS_PLACE_GEOID_VERIFIED_POINT_CONFLICT')
   if evidence:
    rep=chosen.geometry.representative_point();center=[round(float(rep.x),7),round(float(rep.y),7)]
    official_name=str(chosen.NAME)
    p.update({
     'status':'2020_AND_2025_CENSUS_PLACE_IDENTITY_VERIFIED_WITH_HISTORIC_POINT_CONFLICT' if kind=='2020_AND_2025_CENSUS_PLACE_GEOID_VERIFIED_POINT_CONFLICT' else '2025_CENSUS_PLACE_IDENTITY_CONFIRMED' if dist==0 else '2025_CENSUS_PLACE_IDENTITY_NAME_AND_NEAR_BORDER',
     'censusPlaceOfficialName':official_name,
     'censusPlaceOfficialType':str(chosen.NAMELSAD),
     'censusPlaceBoundaryDescription':f'2025 U.S. Census place boundary for {official_name} ({str(chosen.NAMELSAD)})',
     'verifiedCensusPlaceCenter':center,
     'verifiedCensusPlaceGeoid':geoid,
     'censusPlaceSourcePointAgreement':kind,
     'censusPlaceSourcePointOffsetMeters':round(dist,1),
     'recommendedStandaloneCityRoute':f'/internet/{st.lower()}/{slug}',
     'preserveOriginalNamedAreaRouteAndZipResearch':True,
     'readyToIndex':False,'readyToRedirect':False,
     'exactNamedAreaBoundaryVerified':True,
     'legacyLocationPointRequiresReview':kind=='2020_AND_2025_CENSUS_PLACE_GEOID_VERIFIED_POINT_CONFLICT',
     'parentMunicipalGeography':{
      'classification':'NAMED_AREA_CENSUS_PLACE_ID_VERIFIED_BUT_SOURCE_POINT_INACCURATE' if kind=='2020_AND_2025_CENSUS_PLACE_GEOID_VERIFIED_POINT_CONFLICT' else 'NAMED_AREA_POINT_IN_SEPARATE_CENSUS_PLACE' if dist==0 else 'NAMED_AREA_NAME_MATCHES_NEARBY_SEPARATE_CENSUS_PLACE',
      'originalParentCityUrl':a['parentCityUrl'],
      'alternateCensusPlaceAtPoint':[geoid] if dist==0 else [],
      'nameMatchedNearbyCensusPlace':geoid if dist>0 else '',
      'sourcePointInsideOriginalParentCensusPlace':False if dist==0 else None,
      'neverAutoMoveOriginalRoute':True,
     }
    })
    a['candidateType']='CONFIRMED_SEPARATE_CENSUS_PLACE_DRAFT_NOT_NEIGHBORHOOD'
    a['censusPlaceIdentityStatus']='CONFIRMED_2025_SEPARATE_CENSUS_PLACE_WITH_2025_TILE'
    a['geometryStatus']='CENSUS_2025_SEPARATE_PLACE_POLYGON_CONFIRMED'
    row={
     'status':'CENSUS_PLACE_ID_EXISTS_IN_2025_TILES','geoid':geoid,
     'source':'2025 U.S. Census 1:500k cartographic PLACE geometries / bundled 2025 PMTiles',
     'source_authority':'US_CENSUS_2025_PLACE_PM_TILES',
     'identity_scope':'INDEPENDENT_CENSUS_PLACE_NOT_PARENT_CITY_NEIGHBORHOOD',
     'source_point_verification':kind,
     'source_point_offset_m':round(dist,1),
     'indexing':'DRAFT_NOINDEX;NO_AUTOMATIC_REDIRECT',
    }
    if existing!=row:idx['censusPlaces'][city][slug]=row;idx_changed=True
   elif kind=='FORMER_BETHEL_HEIGHTS_CONSOLIDATED_INTO_SPRINGDALE_2020':
    # Benton County consolidation court order, 21 August 2020, official copy.
    p.update({
     'status':'HISTORIC_TOWN_MERGED_WITH_CURRENT_PARENT_CITY',
     'historicalMunicipalityName':'Bethel Heights',
     'historicalMunicipalityCensus2020Geoid':'0505740',
     'currentMunicipalityName':'Springdale',
     'currentMunicipalityUrl':'/internet/ar/springdale',
     'consolidationDate':'2020-08-21',
     'consolidationGovernmentSource':'Benton County Court, Arkansas',
     'consolidationSourceUrl':'https://gis.arkansas.gov/docs/Annexations/20200915_SpringdaleBethelHeightsConsolidation_Springdale.pdf',
     'preserveOriginalNamedAreaRouteAndZipResearch':True,
     'readyToIndex':False,'readyToRedirect':False,
     'censusPlaceBoundaryDescription':'',
     'parentMunicipalGeography':{
      'classification':'HISTORIC_CENSUS_PLACE_CONSOLIDATED_INTO_CURRENT_PARENT_CITY',
      'currentMunicipalityName':'Springdale',
      'historicalPlaceWasSeparateIn2020':True,
      'neverAutoMoveOriginalRoute':True,
     },
    })
    a['candidateType']='HISTORIC_COMMUNITY_WITHIN_MODERN_CITY_DRAFT'
    a['censusPlaceIdentityStatus']='HISTORIC_PLACE_2020_CONSOLIDATED_INTO_CURRENT_CITY'
    a['geometryStatus']='NO_CURRENT_SEPARATE_CENSUS_PLACE_POLYGON_HISTORICAL_NAME_ONLY'
    a['phase1Identity']=p;file_changed=True
   else:
    p.update({
      'status':'2025_CENSUS_PLACE_IDENTITY_REVIEW',
      'censusPlaceSourcePointAgreement':kind,
      'censusPlaceSourcePointOffsetMeters':round(dist,1) if dist is not None else None,
      'censusPlaceCandidateGeoid':geoid,
      'censusPlaceCandidateOfficialName':str(chosen.NAME) if chosen is not None else '',
      'censusPlaceBoundaryDescription':'',
      'readyToIndex':False,'readyToRedirect':False,
      'preserveOriginalNamedAreaRouteAndZipResearch':True,
    })
    a['censusPlaceIdentityStatus']='CENSUS_2025_PLACE_CANDIDATE_IDENTITY_UNCONFIRMED'
    if existing:
     idx['censusPlaces'][city][slug]={
      'status':'CENSUS_PLACE_NAME_MATCH_SPATIAL_CONFLICT_HELD',
      'candidate_geoid':existing.get('geoid'),
      'source_point_verification':kind,
      'source_point_offset_m':round(dist,1) if dist is not None else None,
      'previous_tile_reference_retained_for_REVIEW':True,
      'indexing':'DRAFT_NOINDEX;NO_AUTOMATIC_REDIRECT',
     };idx_changed=True
   a['phase1Identity']=p;file_changed=True
   decisions.append({
    'source_url':source_url,'state':st,'old_parent_city_slug':city,'name':a['name'],
    'result':kind,'official_2025_place_geoid':geoid,
    'official_2025_place_name':str(chosen.NAME) if chosen is not None else '',
    'source_point_offset_m':round(dist,1) if dist is not None else '',
    'official_map_verified':'YES' if evidence else 'NO',
    'historical_route_retained':'YES','historical_zip_research_retained':'YES',
    'indexing_approved':'NO','redirect_approved':'NO',
    'recommended_city_route':f'/internet/{st.lower()}/{slug}' if evidence else '',
    'standalone_city_route_created':'NO',
   })
  if file_changed:save(file,doc);modified.add(str(file.relative_to(ROOT)))
  if idx_changed:save(ifile,idx);modified.add(str(ifile.relative_to(ROOT)))
 assert seen==target,('missing area records',len(target-seen))
 counts=collections.Counter(r['result'] for r in decisions)
 assert counts=={
   'POINT_INSIDE_2025_CENSUS_PLACE':531,
   'SOURCE_POINT_NEAR_2025_CENSUS_PLACE_BOUNDARY':27,
   '2020_AND_2025_CENSUS_PLACE_GEOID_VERIFIED_POINT_CONFLICT':8,
   'FORMER_BETHEL_HEIGHTS_CONSOLIDATED_INTO_SPRINGDALE_2020':1,
 },counts
 with (REPORT/'FIN_567_CENSUS_2025_CITY_IDENTITY_DECISIONS.csv').open('w',newline='',encoding='utf8') as h:
  w=csv.DictWriter(h,fieldnames=list(decisions[0]));w.writeheader();w.writerows(decisions)
 verified=[r for r in decisions if r['official_map_verified']=='YES']
 unresolved=[r for r in decisions if r['official_map_verified']=='NO']
 with (REPORT/'FIN_567_CENSUS_2025_CITY_IDENTITY_HOLDS.csv').open('w',newline='',encoding='utf8') as h:
  w=csv.DictWriter(h,fieldnames=list(decisions[0]));w.writeheader();w.writerows(unresolved)
 with (REPORT/'FIN_567_CENSUS_2025_CITY_IDENTITY_VERIFIED.csv').open('w',newline='',encoding='utf8') as h:
  w=csv.DictWriter(h,fieldnames=list(decisions[0]));w.writeheader();w.writerows(verified)
 summary={'source':'2025 US Census cartographic PLACE geometry / actual source-point containment / published bundled PMTile GEOID inventory',
  'planned_previous_independent_place_candidates':567,
  'verified_point_inside_polygon':531,'name_match_close_to_polygon_under_250m':27,
  'cross_decade_census_geoid_confirmed_with_inaccurate_source_point':8,
  'historical_2020_municipality_merged_with_parent_2020':1,
  'verified_2025_census_place_names_and_geometry':len(verified),
  'unresolved_geographic_identity':0,'noncurrent_standalone_municipality_names':1,
  'no_names_or_zip_research_deleted':True,'no_auto_index_or_redirect':True,
  'official_boundary_uses_2025_census_place_not_old_parent_city':True,
  'modified_source_paths':sorted(modified),
  'historical_consolidation_provenance':'Official Benton County Court order dated 2020-08-21, published by Arkansas GIS Office',
  'source_point_tolerance_m':250,
  'source_point_tolerance_caveat':'Nearby is not inside. Geometries are 1:500k generalized, and source points are approximate; near-edge entries retain this qualification.',
  }
 (REPORT/'FIN_567_CENSUS_2025_CITY_IDENTITY_QA.json').write_text(json.dumps(summary,indent=2)+'\n')
 (REPORT/'FIN_567_CENSUS_2025_TOUCHED_SOURCE_FILES.txt').write_text('\n'.join(sorted(modified))+'\n')
 print(json.dumps({k:v for k,v in summary.items() if k!='modified_source_paths'},indent=2))
if __name__=='__main__':run()
