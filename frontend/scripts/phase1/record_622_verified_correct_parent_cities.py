#!/usr/bin/env python3
"""Document the proven canonical city of 622 historically misparented local-area drafts.

No automatic 301s, page duplication, URL destruction, or fake polygon assignment.
"""
import json,csv,collections
from pathlib import Path
import pyogrio
ROOT=Path(__file__).resolve().parents[2]
BASE=ROOT/'public/data/named-local-areas/by-city'
REPORT=ROOT/'release-evidence/phase1-national/5602-post-colab-municipal-integration'
with (ROOT/'release-evidence/phase1-national/CITY_CENSUS_IDENTITY_26702.csv').open() as f:
 cities={r['canonical_url']:r for r in csv.DictReader(f)}
shapes=pyogrio.read_dataframe('/mnt/data/cb_2025_us_place_500k.zip',read_geometry=False)
names=dict(zip(shapes.GEOID,shapes.NAME));out=[];modified=0
for file in sorted(BASE.glob('*/*.json')):
 doc=json.loads(file.read_text());state=doc['state'];changed=False
 for slug,area in doc['areas'].items():
  p=area.get('phase1Identity')or {};geo=p.get('parentMunicipalGeography')or{}
  if geo.get('classification')!='NAMED_AREA_POINT_IN_ANOTHER_EXISTING_CITY':continue
  assert geo['sourcePointInsideOriginalParentCensusPlace']is False
  original=area['url'];corrected=geo.get('strongAlternateCityRoute');gids=geo.get('alternateCensusPlaceAtPoint')or[]
  assert corrected in cities and len(gids)==1 and cities[corrected]['census_2020_geoid']==gids[0],(original,corrected,gids)
  actualname=str(names[gids[0]]);assert actualname
  future=f'{corrected}/areas/{slug}'
  p.update({'status':'SOURCE_POINT_VERIFIED_IN_DIFFERENT_CENSUS_CITY_OR_TOWN',
            'confirmedLocationCityUrl':corrected,'confirmedLocationCityName':actualname,
            'confirmedLocationCityCensusGeoid2025':gids[0],
            'recommendedCorrectParentAreaRoute':future,
            'originalParentCityUrlPreserved':area['parentCityUrl'],
            'exactNamedAreaBoundaryVerified':False,
            'geographicScope':'ONLY_ORIGINAL_SOURCE_POINT_IN_DIFFERENT_VERIFIED_2025_CENSUS_CITY',
            'readyToIndex':False,'readyToRedirect':False})
  area['phase1Identity']=p
  area['candidateType']='NAMED_AREA_MISPARENTED_WITH_CONFIRMED_ALTERNATE_CITY_DRAFT'
  out.append({'original_planned_url':original,'original_parent':area['parentCityUrl'],'correct_city':corrected,'correct_city_census_name':actualname,'2025_census_place_geoid':gids[0],'recommended_city_linked_candidate':future,'source_point_inside_correct_city':'YES','exact_named_area_polygon':'NO','original_record_preserved':'YES','publication_approved':'NO'})
  changed=True
 if changed:
  file.write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8');modified+=1
assert len(out)==622,len(out)
with (REPORT/'FIN_622_WRONGLY_PARENTED_AREAS_CONFIRMED_CORRECT_CITIES.csv').open('w',newline='',encoding='utf8') as f:
 w=csv.DictWriter(f,fieldnames=list(out[0]));w.writeheader();w.writerows(out)
summary={'records_with_confirmed_correct_parent_city':len(out),'source_files_changed':modified,'all_622_matched_2025_census_city_ids':True,'canonical_candidate_stored_as_future_review_not_published':True,'original_urls_preserved':True,'original_zip_research_preserved':True,'auto_redirects_created':False,'neighborhood_polygon_fabricated':False}
(REPORT/'FIN_622_WRONG_CITY_CORRECTIONS_QA.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=2))
