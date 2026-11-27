#!/usr/bin/env python3
"""Build map-only 2025 Census place outline references for candidate towns/suburbs.
Never converts a 2020 overlap identity into a neighborhood polygon or indexable URL.
Source: actual geoids decoded from production site-bundled 2025 place.pmtiles.
"""
import json,csv,collections,pathlib
ROOT=pathlib.Path(__file__).resolve().parents[2]
RELEASE=ROOT/'release-evidence/phase1-national';DATA=ROOT/'public/data/named-local-areas/by-city';OUT=ROOT/'public/signal/assets/region-ids/official-areas'
ids=set(json.loads((RELEASE/'PMTILES_2025_PLACE_IDS.json').read_text())['geoids'])
by_state=collections.defaultdict(lambda:dict(schema='fin-official-area-geometry-index-v1',state='',source='2025 US Census Place.pmtiles and verified GIS municipal polygons only',areas={},censusPlaces={}))
stats=collections.Counter()
for filename in sorted(DATA.glob('*/*.json')):
 doc=json.loads(filename.read_text());st=doc['state'];city=doc['citySlug'];box=by_state[st];box['state']=st
 for slug,a in doc.get('areas',{}).items():
  stats['named_drafts']+=1
  if a.get('censusPlaceIdentityStatus')!='MATCHED_CENSUS_PLACE_SEPARATE_IDENTITY_REVIEW':continue
  matches=a.get('census2020PlaceMatches') or []
  geoids={str(m.get('placeId')) for m in matches if m.get('placeId')}
  if len(geoids)!=1:stats['census_id_ambiguous']+=1;continue
  geoid=next(iter(geoids));stats['separate_town_drafts']+=1
  if geoid not in ids:stats['separate_towns_missing_2025_map_tile']+=1;continue
  box['censusPlaces'].setdefault(city,{})[slug]={'status':'CENSUS_PLACE_ID_EXISTS_IN_2025_TILES','geoid':geoid,'source':'2025 SITE_BUNDLED_OFFICIAL_CENSUS_PLACE_PMTILES','google_index':'NEVER_APPROVE_FROM_MAP_MATCH_ALONE'}
  stats['separate_towns_with_official_2025_map_outline']+=1
OUT.mkdir(parents=True,exist_ok=True)
for st,doc in by_state.items():(OUT/f'{st}.json').write_text(json.dumps(doc,separators=(',',':')))
report={'schema':'fin-area-map-readiness-2026-11-23','map_status':'SOURCE_MAP_OUTLINES_READY_NEIGHBORHOOD_GIS_NOT_INGESTED','counts':dict(stats),'state_files':len(by_state),'official_neighborhood_features_imported':0,'no_unverified_zip_context_accepted_as_neighborhood_outline':True,'no_seo_status_changed':True}
(RELEASE/'OFFICIAL_AREA_MAP_READY_QA.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
