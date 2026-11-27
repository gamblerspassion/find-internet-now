#!/usr/bin/env python3
"""Integrate evidence-qualified Harvard association/HOA footprints, with honest scope.

IMPORTANT: The polygon is the association's area, not an invented municipal
or customary neighborhood boundary. No route/indexing/redirect changes.
"""
from __future__ import annotations
import json,csv,re,collections,math,hashlib
from pathlib import Path
from shapely import wkt
from shapely.geometry import Point, mapping
from shapely.ops import transform,unary_union
from shapely.strtree import STRtree
from pyproj import Transformer
import pyogrio
ROOT=Path(__file__).resolve().parents[2]
REPORT=ROOT/'release-evidence/phase1-national/5602-post-colab-municipal-integration'
CAND=REPORT/'FIN_5514_HARVARD_ASSOCIATION_HOA_BOUNDARY_CANDIDATES.csv'
MAPS=ROOT/'public/signal/assets/region-ids/official-city-neighborhoods'
INDEX=ROOT/'public/signal/assets/region-ids/official-areas'
DRAFT=ROOT/'public/data/named-local-areas/by-city'
DIR=ROOT/'public/data/named-local-areas/state-city-index'
CONTEXT=ROOT/'public/data/national-city-first/verified-neighborhood-zip-context'
TILES=ROOT/'public/signal/assets/tiles/zcta.pmtiles'
ORIGINALS=ROOT/'release-evidence/phase1-national/ORIGINAL_32488_ZIP_SEO_DECISIONS_VERIFIED.csv'
DOI='https://doi.org/10.7910/DVN/02NP1O'
TO3857=Transformer.from_crs('EPSG:4326','EPSG:3857',always_xy=True).transform

def csvread(p):
 with p.open('r',newline='',encoding='utf-8') as h:return list(csv.DictReader(h))
def dump(p,v):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
def csvwrite(p,v):
 with p.open('w',newline='',encoding='utf-8') as h:
  w=csv.DictWriter(h,fieldnames=list(v[0]));w.writeheader();w.writerows(v)

def check_identity(r,doc):
 slug=r['planned_url'].split('/')[-1];a=doc['areas'][slug];p=a['phase1Identity'];loc=a.get('legacyGeoNamePoint')or{}
 if a['url']!=r['planned_url'] or a['name']!=r['name'] or a['publicationStatus']!='DRAFT_NOINDEX':return None
 if p.get('boundaryAsset') or a.get('geometryStatus')!='NOT_VALIDATED':return None
 if p.get('parentMunicipalGeography',{}).get('classification')!='NAMED_AREA_SOURCE_POINT_INSIDE_PARENT_CITY':return None
 if not isinstance(loc.get('lat'),(int,float)) or not isinstance(loc.get('lon'),(int,float)):return None
 return a

rows=csvread(CAND)
assert len(rows)==135,len(rows)
remaining=csvread(REPORT/'FIN_5602_ALL_PLANNED_REVIEW_AND_INTEGRATION_DECISIONS.csv')
assert len(remaining)==5602
allowed={r['planned_url'] for r in remaining if r['post_colab_status']!='INTEGRATED_VERIFIED_MUNICIPAL_OR_STATISTICAL_POLYGON'}
selected=[];held=[];tally=collections.Counter()
for r in rows:
 reasons=[]
 if r['planned_url'] not in allowed:reasons.append('NOT_IN_CURRENT_5514')
 if r['point_within_polygon']!='True':reasons.append('SOURCE_POINT_NOT_IN_SHAPE')
 if r['match_method'] not in ('exact','suffix_trimmed'):reasons.append('WEAK_NAME_MATCH')
 st=r['state'];ct=r['city'];draftfile=DRAFT/st/(ct+'.json')
 try: doc=json.loads(draftfile.read_text());a=check_identity(r,doc)
 except Exception:a=None
 if not a:reasons.append('PARENT_CITY_SOURCE_RECORD_OR_ALREADY_MAPPED')
 poly=wkt.loads(r['geometry_wkt'])
 if poly.is_empty or not poly.is_valid or poly.geom_type not in ('Polygon','MultiPolygon'):reasons.append('INVALID_GEOMETRY')
 if not(-180<poly.bounds[0]<poly.bounds[2]<180 and -90<poly.bounds[1]<poly.bounds[3]<90):reasons.append('OUT_OF_RANGE')
 if a is not None and not poly.covers(Point(a['legacyGeoNamePoint']['lon'],a['legacyGeoNamePoint']['lat'])):reasons.append('POINT_NOT_IN_POLYGON')
 if reasons:held.append({**{k:v for k,v in r.items() if k!='geometry_wkt'},'hold_reason':'|'.join(reasons)});tally.update(reasons);continue
 selected.append((r,poly))
assert len(selected)==85,(len(selected),tally)
assert len({r['planned_url'] for r,p in selected})==85
RES={r['zip'] for r in csvread(ORIGINALS)}
bycity=collections.defaultdict(list)
for r,poly in selected:bycity[(r['state'],r['city'])].append((r,poly))
updated=set();output=[]
for (st,ct),parts in sorted(bycity.items()):
 idxfile=INDEX/(st+'.json');draftfile=DRAFT/st/(ct+'.json');dirfile=DIR/(st+'.json');contextfile=CONTEXT/(st+'.json')
 idx=json.loads(idxfile.read_text());doc=json.loads(draftfile.read_text());dirs=json.loads(dirfile.read_text())
 context=json.loads(contextfile.read_text())if contextfile.exists()else{'schema':'fin-phase1-named-area-zcta-context-v1','state':st,'zip_source':'site_zcta.pmtiles','relation_is_serviceability':False,'areas':{}}
 assert context['relation_is_serviceability'] is False
 mapfile=MAPS/st/(ct+'.geojson')
 if mapfile.exists():maps=json.loads(mapfile.read_text());assert maps['type']=='FeatureCollection';features=maps['features']
 else:features=[]
 exist={f['properties']['area_slug'] for f in features}
 projected=[transform(TO3857,p) for r,p in parts]
 bb=unary_union(projected).bounds
 zdf=pyogrio.read_dataframe(str(TILES),bbox=bb)
 ziplist=[];polys=[]
 for _,record in zdf.iterrows():
  z=str(record.geoid or '').zfill(5);p=record.geometry
  if re.fullmatch(r'\d{5}',z)and p is not None and not p.is_empty:ziplist.append(z);polys.append(p)
 tree=STRtree(polys) if polys else None
 for (r,poly),pr in zip(parts,projected):
  slug=r['planned_url'].split('/')[-1]
  assert slug not in exist and slug not in idx['areas'].get(ct,{}),r['planned_url']
  a=doc['areas'][slug];identity=a['phase1Identity'];typ=r['source_type'];auth={'ASSOCIATION':'CDND_ASSOCIATION_BOUNDARY','HOA':'CDND_HOA_BOUNDARY'}[typ]
  kind={'ASSOCIATION':'HARVARD_CDND_NEIGHBORHOOD_ASSOCIATION','HOA':'HARVARD_CDND_HOMEOWNERS_ASSOCIATION'}[typ]
  label='Neighborhood association footprint (not an exact neighborhood boundary)' if typ=='ASSOCIATION' else 'Homeowners association footprint (not a neighborhood boundary)'
  bb=[round(float(x),7)for x in poly.bounds]
  feats={'type':'Feature','geometry':mapping(poly),'properties':{'state':st,'parent_city_slug':ct,'area_slug':slug,'name':a['name'],'source_authority':auth,'municipal_geometry_kind':kind,'boundary_description':label,'boundary_precision':'association_footprint_not_neighborhood','source_dataset':'Harvard CDND 2025 '+typ,'source_record_id':slug,'source_feature_name':r['source_name'],'source_url':DOI,'source_archive_path':r['source_path']}}
  features.append(feats)
  asset=f'official-city-neighborhoods/{st}/{ct}.geojson'
  idx['areas'].setdefault(ct,{})[slug]={'status':'VERIFIED_SOURCE_POLYGON_WITH_LIMITED_SCOPE','authority':auth,'geometry_kind':kind,'boundary_precision':'association_footprint_not_neighborhood','boundary_description':label,'source_url':DOI,'source_dataset':'Harvard CDND 2025 '+typ,'source_record_id':slug,'bounds':bb,'map_asset':asset,'feature_slug':slug,'indexing':'STILL_REQUIRES_DISTINCT_CONTENT_AND_SHOPPING_QA'}
  sums=collections.defaultdict(list)
  if tree is not None:
   for i in tree.query(pr):
    i=int(i);z=polys[i];inter=z.intersection(pr)
    if inter.area>0:sums[ziplist[i]].append(inter)
  amounts={z:min(1,unary_union(pieces).area/pr.area)for z,pieces in sums.items()if pr.area>0}
  meaningful=sorted(((z,rat)for z,rat in amounts.items()if rat>=0.01),key=lambda k:-k[1]);residential=[z for z,rat in meaningful if z in RES]
  identity.update({'status':'VERIFIED_HARVARD_ASSOCIATION_FOOTPRINT_NOT_NEIGHBORHOOD','boundaryAsset':asset,'geometrySourceAuthority':auth,'municipalGeometryKind':kind,'associationBoundaryDescription':label,'boundaryPrecision':'association_footprint_not_neighborhood','geometrySourceUrl':DOI,'verifiedNeighborhoodMapCenter':[round(poly.representative_point().x,7),round(poly.representative_point().y,7)],'geometryReferenceCity':f'/internet/{st.lower()}/{ct}','geographyEvidence':'HARVARD_ASSOCIATION_POLYGON_AND_ZCTA_DISPLAY_INTERSECTION_NOT_NEIGHBORHOOD_BOUNDARY','verifiedAssociationZctaOverlap':residential,'verifiedAssociationPrimaryZcta':residential[0]if residential else'','readyToIndex':False,'readyToRedirect':False})
  a['geometryStatus']='VERIFIED_ASSOCIATION_FOOTPRINT_NOT_NEIGHBORHOOD';a['candidateType']='VERIFIED_HARVARD_ASSOCIATION_FOOTPRINT_DRAFT'
  for elem in dirs.get('cities',{}).get(ct,[]):
   if elem.get('slug')==slug:
    elem['geometryStatus']=a['geometryStatus'];elem['candidateType']=a['candidateType'];elem['geometrySourceAuthority']=auth
  context['areas'][f'{ct}/{slug}']={'state':st,'city':ct,'area':slug,'name':a['name'],'primary_zcta':residential[0]if residential else'','zctas':[z for z,rat in meaningful],'residential_zctas':residential,'borderline_zctas':[z for z,rat in amounts.items()if 0<rat<.01],'zcta_area_ratios':{z:round(rat,5)for z,rat in meaningful},'boundary_asset':f'{st}/{ct}.geojson','source':'Harvard CDND 2025 '+typ,'municipal_geometry_kind':kind,'boundary_precision':'association_footprint_not_neighborhood','semantic':'HARVARD_ASSOCIATION_FOOTPRINT_ZCTA_NOT_NEIGHBORHOOD_OR_SERVICEABILITY'}
  output.append({'planned_url':r['planned_url'],'state':st,'city':ct,'name':a['name'],'type':typ,'association_name':r['source_name'],'polygon_comes_from':r['source_path'],'mapped_zctas':'|'.join(residential),'original_zips_preserved':'|'.join(a['associatedZips']),'map_asset':asset,'map_scope':'ASSOCIATION_ONLY_NOT_NEIGHBORHOOD','publication_status':a['publicationStatus']})
 dump(mapfile,{'type':'FeatureCollection','features':features})
 dump(idxfile,idx);dump(draftfile,doc);dump(dirfile,dirs);dump(contextfile,context)
 updated.update({str(p.relative_to(ROOT))for p in [mapfile,idxfile,draftfile,dirfile,contextfile]})
# Save all non-destructive verification evidence.
csvwrite(REPORT/'FIN_5514_HARVARD_ASSOCIATION_85_PRECISE_SCOPE_MAPS_INTEGRATED.csv',output)
csvwrite(REPORT/'FIN_5514_HARVARD_ASSOCIATION_MATCHES_HELD.csv',held)
prev=next(r for r in remaining if r['post_colab_status']=='NEEDS_TARGETED_LOCAL_BOUNDARY_SOURCE')
for r in remaining:
 if r['planned_url'] in {x['planned_url'] for x in output}:
  r['post_colab_status']='VERIFIED_ASSOCIATION_FOOTPRINT_NOT_EXACT_NEIGHBORHOOD'
  r['integrated_geometry_source']='Harvard CDND association/HOA'
  r['integrated_geometry_precision']='association_footprint_not_neighborhood'
  r['next_verification_action']='Map association footprint truthfully. Independently verify customary neighborhood boundary if one exists.'
  r['still_needs_manual_geometry_source']='True'  # exact customary boundary still unknown
csvwrite(REPORT/'FIN_5602_ALL_PLANNED_REVIEW_AND_INTEGRATION_DECISIONS_AFTER_ASSOCIATIONS.csv',remaining)
summary={'input_remaining_no_individual_boundary':5514,'new_harvard_association_footprints_integrated':len(output),'association_kind_counts':dict(collections.Counter(x['type']for x in output)),'still_lacking_customary_neighborhood_boundaries':5514,'city_groups_with_new_source_geometry':len(bycity),'all_5602_planned_area_records_preserved':True,'all_original_zip_research_preserved':True,'no_new_SEO_pages_approved':True,'no_fabricated_customary_neighborhood_outline':True,'status':'ADDITIONAL_ASSOCIATION_MAP_EVIDENCE_IN_SOURCE; INDEPENDENT_NEIGHBORHOOD_BOUNDARY_QA_STILL_REQUIRED','updated_files':sorted(updated),'nonapproved_source_candidates_held':len(held)}
dump(REPORT/'FIN_5514_HARVARD_ASSOCIATION_ADDENDUM_QA.json',summary)
print(json.dumps(summary,indent=2))
