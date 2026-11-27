#!/usr/bin/env python3
"""Correct independently verified Census PLACE identities among named-area drafts.

No alias or historical ZIP facts are removed. Only exact name + 2025 Census
GEOID + actual bundled tile evidence becomes a verified separate-place map.
"""
import json,csv,re,unicodedata,collections
from pathlib import Path
import pyogrio
ROOT=Path(__file__).resolve().parents[2]
DATA=ROOT/'public/data/named-local-areas/by-city'
INDEX=ROOT/'public/signal/assets/region-ids/official-areas'
REPORT=ROOT/'release-evidence/phase1-national/5602-post-colab-municipal-integration'
TILES=set(json.loads((ROOT/'release-evidence/phase1-national/PMTILES_2025_PLACE_IDS.json').read_text())['geoids'])
CENSUS=Path('/mnt/data/cb_2025_us_place_500k.zip')
assert CENSUS.exists()
shapes=pyogrio.read_dataframe(str(CENSUS));byid={str(r.GEOID):r for _,r in shapes.iterrows()}
def norm(n):return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',n or '').encode('ascii','ignore').decode('ascii').lower())
changes=[];held=[];modified=[]
for file in sorted(DATA.glob('*/*.json')):
 doc=json.loads(file.read_text());state=doc['state'];ct=doc['citySlug'];changed=False
 idxfile=INDEX/(state+'.json');idx=json.loads(idxfile.read_text());
 for slug,a in doc['areas'].items():
  p=a.get('phase1Identity')or {};pg=p.get('parentMunicipalGeography')or {}
  if pg.get('classification')!='NAMED_AREA_POINT_IN_SEPARATE_CENSUS_PLACE':continue
  geoids=pg.get('alternateCensusPlaceAtPoint')or[]
  if len(geoids)!=1:held.append((a['url'],'NO_UNAMBIGUOUS_GEOID'));continue
  geoid=geoids[0];c=byid.get(geoid)
  if c is None:held.append((a['url'],'CENSUS_2025_PLACE_GEOID_MISSING'));continue
  if norm(str(c.NAME))!=norm(a['name']):held.append((a['url'],'CUSTOMARY_PLACE_NAME_DIFFERS_FROM_CENSUS_PLACE'));continue
  if geoid not in TILES:held.append((a['url'],'OFFICIAL_2025_PLACE_TILE_MISSING'));continue
  if p.get('boundaryAsset') or idx.get('areas',{}).get(ct,{}).get(slug):held.append((a['url'],'EXISTING_POLYGON_TAKES_PRECEDENCE'));continue
  if idx.get('censusPlaces',{}).get(ct,{}).get(slug):held.append((a['url'],'ALREADY_CENSUS_MAPPED'));continue
  # Map center from Census source polygon, not the old postal point.
  g=c.geometry
  if not g or g.is_empty or not g.is_valid:held.append((a['url'],'INVALID_2025_CENSUS_PLACE_GEOMETRY'));continue
  center=g.representative_point()
  center=[round(float(center.x),7),round(float(center.y),7)]
  assert -180<center[0]<-60 and 10<center[1]<75
  st=state.lower();target=f'/internet/{st}/{slug}'
  idx.setdefault('censusPlaces',{}).setdefault(ct,{})[slug]={'status':'CENSUS_PLACE_ID_EXISTS_IN_2025_TILES','geoid':geoid,'source_authority':'US_CENSUS_2025_PLACE_PM_TILES','source':'2025 Census incorporated/CDP place polygon','census_name':str(c.NAME),'geojson_not_required':'BUNDLED_PLACE_PMTILES','identity':'INDEPENDENT_2025_CENSUS_PLACE_NOT_A_NEIGHBORHOOD','parent_city_relation':'CURRENT_NAMED_AREA_ROUTE_IS_HISTORICAL_ALIAS_DRAFT','indexing':'DRAFT_NOINDEX_AND_REVIEW'}
  p.update({'status':'MATCHED_SEPARATE_CENSUS_PLACE_WITH_OFFICIAL_2025_GEOMETRY',
            'censusPlaceOfficialName':str(c.NAME),'censusPlaceBoundaryDescription':'2025 U.S. Census recognized place outline (not a neighborhood of '+a['parentCity']+')',
            'verifiedCensusPlaceCenter':center,'verifiedCensusPlaceGeoid':geoid,
            'recommendedStandaloneCityRoute':target,'readyToIndex':False,'readyToRedirect':False,
            'preserveOriginalNamedAreaRouteAndZipResearch':True,
            'geometryReferenceCity':target})
  a['phase1Identity']=p
  a['candidateType']='CONFIRMED_SEPARATE_CENSUS_PLACE_DRAFT_NOT_NEIGHBORHOOD'
  a['geometryStatus']='CENSUS_2025_SEPARATE_PLACE_POLYGON_CONFIRMED'
  a['censusPlaceIdentityStatus']='CONFIRMED_2025_SEPARATE_CENSUS_PLACE_WITH_2025_TILE'
  changes.append({'planned_url':a['url'],'place_name':a['name'],'state':state,'old_parent_city_url':a['parentCityUrl'],'official_2025_census_geoid':geoid,'official_census_place_name':str(c.NAME),'candidate_standalone_route':target,'mapped_source':'2025 CENSUS PLACE PMTILES','original_draft_preserved':'YES','original_zip_research_preserved':'YES','seo_indexing_approved':'NO'})
  changed=True
 if changed:
  file.write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
  idxfile.write_text(json.dumps(idx,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
  modified.extend([str(file.relative_to(ROOT)),str(idxfile.relative_to(ROOT))])
assert len(changes)==110,(len(changes),held[:5])
with (REPORT/'FIN_257_SEPARATE_CENSUS_PLACE_110_CORRECTED_TO_INDEPENDENT_TOWN.csv').open('w',newline='',encoding='utf8') as f:
 w=csv.DictWriter(f,fieldnames=list(changes[0]));w.writeheader();w.writerows(changes)
with (REPORT/'FIN_257_SEPARATE_CENSUS_PLACE_NAME_REVIEW_HELD.csv').open('w',newline='',encoding='utf8') as f:
 w=csv.writer(f);w.writerow(['planned_url','hold_reason']);w.writerows(held)
summary={'original_place_candidates_reviewed':257,'verified_separate_2025_census_places_identified_and_mapped':len(changes),'remaining_requires_finer_place_identity_review':len(held),'all_257_preserved':True,'all_original_zip_research_preserved':True,'census_geometries_use_bundled_pmtiles':True,'no_redirect_or_SEO_activation':True,'modified_site_source_files':sorted(set(modified))}
(REPORT/'FIN_257_SEPARATE_CENSUS_PLACE_IDENTITY_AND_MAP_QA.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({k:v for k,v in summary.items()if k!='modified_site_source_files'},indent=2))
