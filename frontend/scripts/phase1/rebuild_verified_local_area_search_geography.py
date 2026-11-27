#!/usr/bin/env python3
"""Correct ZIP->local-area discovery with exact map/ZCTA evidence or a verified source point.

Does NOT rewrite historical FCC ZIP research, publish any new SEO pages, or
invent neighborhood polygons. Former postal associations remain in the source
records but are no longer presented as confirmed geography in ZIP suggestions.
"""
from pathlib import Path
import json,csv,re,collections,copy
ROOT=Path(__file__).resolve().parents[2]
D=ROOT/'public/data/named-local-areas'
F=D/'zip-candidate-index'
REP=ROOT/'release-evidence/phase1-national/5602-post-colab-municipal-integration'
QA=ROOT/'release-evidence/phase1-national/final-planned-area-reconciliation/FIN_PHASE1_ALL_6287_ORIGINAL_NAMED_AREA_POINT_ZCTA_QA.csv'
with QA.open() as h:point_by_url={r['source_draft_url']:r for r in csv.DictReader(h)}
idxpaths=list(F.glob('*.json'))
original={p.stem:json.loads(p.read_text()) for p in idxpaths}
byurl={};search_template={}
for p in (D/'by-city').glob('*/*.json'):
 doc=json.loads(p.read_text())
 for a in doc['areas'].values():
  if a.get('phase1Identity'):byurl[a['url']]=a
for index in original.values():
 for vals in index['zipCandidates'].values():
  for r in vals:search_template.setdefault(r['url'],r)
newcopy=copy.deepcopy(original)
for index in newcopy.values():
 for zip,vals in list(index['zipCandidates'].items()):
  index['zipCandidates'][zip]=vals

def unique_sorted(z):return sorted({str(x) for x in z if re.fullmatch(r'\d{5}',str(x))})
changes=[];fallback=[]
for url,a in sorted(byurl.items()):
 p=a['phase1Identity'];pg=p.get('parentMunicipalGeography') or {}
 zips=[];classification='';parent_url='';parent_name='';precision='';
 if p.get('confirmedLocationCityUrl'):
  qa=point_by_url.get(url,{});zip=qa.get('zcta_containing_source_point','')
  zips=unique_sorted([zip]);classification='CENSUS_VERIFIED_SOURCE_POINT_NEARBY_AREA_NOT_NEIGHBORHOOD_POLYGON';precision='point_only'
  parent_url=p['confirmedLocationCityUrl'];parent_name=p['confirmedLocationCityName']
 elif p.get('verifiedCensusPlaceZctaOverlap'):
  zips=unique_sorted(p['verifiedCensusPlaceZctaOverlap']);classification='CONFIRMED_INDEPENDENT_2025_CENSUS_PLACE_INTERSECTING_ZCTA';precision='separate_census_place'
  parent_url=p.get('recommendedStandaloneCityRoute','') or a['parentCityUrl'];parent_name=a['name']
 elif p.get('verifiedAssociationZctaOverlap'):
  zips=unique_sorted(p['verifiedAssociationZctaOverlap']);classification='HARVARD_ASSOCIATION_FOOTPRINT_ZCTA_NOT_NEIGHBORHOOD';precision='association_footprint'
  parent_url=a['parentCityUrl'];parent_name=a['parentCity']
 elif p.get('verifiedNeighborhoodZctaOverlap'):
  zips=unique_sorted(p['verifiedNeighborhoodZctaOverlap']);classification='VERIFIED_NAMED_AREA_POLYGON_OVERLAPS_DISPLAY_ZCTA_NOT_SERVICEABILITY';precision='neighborhood_polygon'
  parent_url=a['parentCityUrl'];parent_name=a['parentCity']
 else:continue
 if not zips:
  fallback.append({'url':url,'reason':'NO_RESIDENTIAL_ZCTA_INTERSECTION','precision':precision});continue
 template=search_template.get(url)
 if template is None:
  fallback.append({'url':url,'reason':'NOT_IN_ORIGINAL_ZIP_SEARCH','precision':precision});continue
 # Remove any pre-existing ZIP suggestions that rely on old postal associations.
 previous=[]
 for x in newcopy.values():
  for zip,vals in x['zipCandidates'].items():
   if any(v['url']==url for v in vals):
    previous.append(zip)
    x['zipCandidates'][zip]=[v for v in vals if v['url']!=url]
 newentry={'name':a['name'],'url':url,'parentCityUrl':parent_url,'parentCity':parent_name,'confidence':classification,
           'geometryEvidencePrecision':precision,'noAuto301':True,
           'zipRelation':'2020_ZCTA_DISPLAY_GEOGRAPHY_NOT_RESIDENTIAL_ADDRESS_SERVICEABILITY'}
 for z in zips:
  prefix=z[:3]
  if prefix not in newcopy:newcopy[prefix]={'schema':'fin-zip-to-named-area-candidates-v1','prefix':prefix,'zipCandidates':{},'automaticRedirectsAllowed':False,'classification':'ZIP_ASSOCIATION_NOT_BOUNDARY'}
  newcopy[prefix]['zipCandidates'].setdefault(z,[]).append(dict(newentry))
 changes.append({'url':url,'name':a['name'],'kind':precision,'old_suggestion_zips':'|'.join(sorted(set(previous))),'new_geographic_zips':'|'.join(zips),'validated_parent_city_url':parent_url,'original_zip_research_intact':'YES'})
# Validate every candidate is unique per ZIP, ZIP prefixes are correct, and no auto redirects.
for p,x in newcopy.items():
 assert x['schema']=='fin-zip-to-named-area-candidates-v1' and x['automaticRedirectsAllowed']is False
 for zip,vals in x['zipCandidates'].items():
  assert zip.startswith(p) and re.fullmatch(r'\d{5}',zip)
  assert len({v['url'] for v in vals})==len(vals),(p,zip)
# Source area index records remain; no location's research is deleted.
for p,x in newcopy.items():
 if original.get(p)!=x:
  path=F/(p+'.json');path.write_text(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
counts=collections.Counter(v['kind'] for v in changes)
summary={'spatially_corrected_local_area_zip_suggestions':len(changes),'by_geo_authority':dict(counts),'no_automatic_redirects':True,
         'old_source_research_kept':True,'candidate_missing_a_discoverable_zip_or_original_search_record':len(fallback),
         'source_prefixes_before':len(original),'source_prefixes_after':len(newcopy),
         'all_corrected_622_city_links_preserved':sum(1 for v in changes if v['kind']=='point_only')==622}
(REP/'FIN_ZIP_AREA_DISCOVERY_GEO_RECONCILIATION_QA.json').write_text(json.dumps(summary,indent=2)+'\n')
for name,data in [('FIN_ZIP_AREA_DISCOVERY_GEOGRAPHIC_REASSIGNMENTS.csv',changes),('FIN_ZIP_AREA_DISCOVERY_HELD_FOR_UNCONFIRMED_ZCTA.csv',fallback)]:
 if data:
  with (REP/name).open('w',newline='',encoding='utf8') as h:
   w=csv.DictWriter(h,fieldnames=list(data[0]));w.writeheader();w.writerows(data)
print(json.dumps(summary,indent=2))
