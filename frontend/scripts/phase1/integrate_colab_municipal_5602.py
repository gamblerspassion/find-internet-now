#!/usr/bin/env python3
"""Integrate rigorously verified municipal/local-statistical polygons from Colab.

Only applies polygons which (1) match the original *planned* route, (2) match the
parent Census city and local source point, (3) are in the three reviewed municipal
sources, (4) have a credible matching name, and (5) have valid geometry.
Does not create/de-index any routes, rewrite provider offers, or alter zip records.
"""
from __future__ import annotations
import collections,csv,hashlib,json,re
from pathlib import Path
from datetime import datetime,timezone
import pyogrio
from pyproj import Transformer
from shapely.geometry import shape
from shapely.ops import transform,unary_union
from shapely.strtree import STRtree

ROOT=Path(__file__).resolve().parents[2]
IN=Path('/mnt/data/FIN_5602_COLAB_RESULTS')
QAFILE=Path('/mnt/data/FIN_5602_COLAB_CANDIDATE_PARENT_GEO_QA.csv')
REPORT=ROOT/'release-evidence/phase1-national/5602-post-colab-municipal-integration'
REPORT.mkdir(parents=True,exist_ok=True)
INDEX=ROOT/'public/signal/assets/region-ids/official-areas'
MAPS=ROOT/'public/signal/assets/region-ids/official-city-neighborhoods'
DRAFT=ROOT/'public/data/named-local-areas/by-city'
DIR=ROOT/'public/data/named-local-areas/state-city-index'
ZIPCONTEXT=ROOT/'public/data/national-city-first/verified-neighborhood-zip-context'
TILES=ROOT/'public/signal/assets/tiles/zcta.pmtiles'

# Designations are DIFFERENT. NYC NTA is a planning/statistical proxy, NOT an
# assertion that the polygon is the legally exact border of the street name.
SOURCES={
 'chicago_community_areas': ('IL','chicago','MUNICIPAL_COMMUNITY_AREA','Chicago community area','municipal_designated'),
 'philadelphia_planning_neighborhoods': ('PA','philadelphia','MUNICIPAL_PLANNING_NEIGHBORHOOD','Philadelphia planning neighborhood','municipal_planning'),
 'nyc_2020_nta': ('NY','new-york','NYC_2020_NEIGHBORHOOD_TABULATION_AREA','New York City neighborhood tabulation area (approximation)','statistical_approximation'),
}

def readcsv(f):
 with open(f,encoding='utf-8-sig',newline='') as h:return list(csv.DictReader(h))

def writecsv(f,rows):
 if not rows:return
 with open(f,'w',encoding='utf-8',newline='') as h:
  w=csv.DictWriter(h,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)

def dump(f,obj): f.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')

baseline=readcsv(IN/'FIN_5602_ALL_PLANNED_RECONCILED_AFTER_SOURCE_SEARCH.csv')
assert len(baseline)==5602 and len({r['planned_url'] for r in baseline})==5602
originals={r['planned_url']:r for r in baseline}
geometry={ (r['planned_url'],r['source'],r['source_record_id']):r for r in readcsv(IN/'FIN_5602_NEW_BOUNDARY_MATCH_CANDIDATES_WITH_GEOMETRY.csv')}
review=readcsv(QAFILE)
assert len(review)==404

selected=[];holds=[];issue_counts=collections.Counter()
for r in review:
 if r['source'] not in SOURCES:continue
 key=(r['planned_url'],r['source'],r['source_record_id'])
 raw=geometry.get(key)
 if raw is None:raise RuntimeError('Colab geometry missing for '+str(key))
 st,ct,kind,label,precision=SOURCES[r['source']]
 why=[]
 if originals.get(r['planned_url'],{}).get('parent_city_url')!=f'/internet/{st.lower()}/{ct}':why.append('NOT_THE_OFFICIAL_PARENT_CITY')
 if r['qa_status']!='REVIEW_CANDIDATE_NO_AUTO_PUBLISH' or r['qa_issues']:why.append('GEOGRAPHY_QA_FAILED')
 if float(r['name_score'])<95:why.append('NAME_SCORE_LT_95')
 if r['match_grade'].startswith('LOOSE'):why.append('LOOSE_NAME_MATCH')
 g=shape(json.loads(raw['geometry_json']))
 if not g.is_valid:why.append('INVALID_POLYGON')
 if g.is_empty or g.geom_type not in ('Polygon','MultiPolygon'):why.append('NOT_POLYGON')
 if len(g.bounds)!=4 or not -180<g.bounds[0]<g.bounds[2]<180 or not -90<g.bounds[1]<g.bounds[3]<90:why.append('OUT_OF_RANGE_GEOMETRY')
 if why:
  issue_counts.update(why)
  holds.append({**{k:v for k,v in r.items() if k not in ['qa_issues']},'hold_reason':'|'.join(why)})
  continue
 selected.append((r,raw,g,kind,label,precision))
assert len(selected)==88,(len(selected),issue_counts)
assert len({x[0]['planned_url'] for x in selected})==88

# Zip polygon intersections use existing FIN ZCTA tiles (display geometry), not
# home-level coverage or formal delivery USPS ZIP polygons. This is not a
# shortcut to serviceability; preserve original broad ZIP research unchanged.
RESIDENTIAL={r['zip'] for r in readcsv(ROOT/'release-evidence/phase1-national/ORIGINAL_32488_ZIP_SEO_DECISIONS_VERIFIED.csv')}
TO3857=Transformer.from_crs('EPSG:4326','EPSG:3857',always_xy=True).transform
CITY=collections.defaultdict(list)
for row,raw,g,kind,label,precision in selected:
 st,ct,_,_,_=SOURCES[row['source']]; CITY[(st,ct)].append((row,raw,g,kind,label,precision))

out_rows=[];updates=[];total_zips=0;bad_reference=[]
for (st,ct),entries in sorted(CITY.items()):
 # Bound its input to the city features. More efficient than loading national
 # ZIP-area tiles. pyogrio returns tile geometry in EPSG:3857.
 projected=[transform(TO3857,it[2]) for it in entries]
 bb=unary_union(projected).bounds
 df=pyogrio.read_dataframe(str(TILES),bbox=bb)
 zips=[]; polys=[]
 for _,r in df.iterrows():
  z=str(r.geoid or '').zfill(5);p=r.geometry
  if re.fullmatch(r'\d{5}',z) and p is not None and not p.is_empty:
   zips.append(z);polys.append(p)
 tree=STRtree(polys) if polys else None
 features=[]
 indexfile=INDEX/(st+'.json'); idx=json.loads(indexfile.read_text())
 assert idx['schema']=='fin-official-area-geometry-index-v1' and idx['state']==st
 draftfile=DRAFT/st/(ct+'.json');doc=json.loads(draftfile.read_text())
 dirfile=DIR/(st+'.json'); directory=json.loads(dirfile.read_text())
 contextfile=ZIPCONTEXT/(st+'.json');context=json.loads(contextfile.read_text()) if contextfile.exists() else {'schema':'fin-phase1-named-area-zcta-context-v1','state':st,'zip_source':'site_zcta.pmtiles','relation_is_serviceability':False,'areas':{}}
 assert context.get('relation_is_serviceability') is False
 for (r,raw,g,kind,label,precision),projected_poly in zip(entries,projected):
  slug=r['planned_url'].split('/')[-1]
  if slug not in doc['areas']:raise RuntimeError('Original planned city draft missing '+r['planned_url'])
  draft=doc['areas'][slug]
  if draft.get('url')!=r['planned_url'] or draft['publicationStatus']!='DRAFT_NOINDEX':raise RuntimeError('Draft not in expected state: '+r['planned_url'])
  if slug in idx['areas'].get(ct,{}):raise RuntimeError('Refusing to overwrite pre-existing verified boundary '+r['planned_url'])
  overlap=collections.defaultdict(list)
  if tree is not None and projected_poly.area>0:
   for item in tree.query(projected_poly):
    i=int(item);z=polys[i]
    if not z.intersects(projected_poly):continue
    inter=z.intersection(projected_poly)
    if inter.area>0:overlap[zips[i]].append(inter)
  amounts={zip:min(1.,unary_union(parts).area/projected_poly.area) for zip,parts in overlap.items()}
  meaningful=sorted(((z,score) for z,score in amounts.items() if score>=.01),key=lambda k:-k[1])
  residential=[z for z,score in meaningful if z in RESIDENTIAL]
  bounds=[round(float(v),7) for v in g.bounds]
  desc='Official Chicago community area' if kind=='MUNICIPAL_COMMUNITY_AREA' else 'Philadelphia City Planning neighborhood' if kind=='MUNICIPAL_PLANNING_NEIGHBORHOOD' else 'NYC 2020 Neighborhood Tabulation Area; statistical approximation, not an exact neighborhood border'
  feat={'type':'Feature','geometry':json.loads(raw['geometry_json']),
       'properties':{'state':st,'parent_city_slug':ct,'area_slug':slug,'name':draft['name'],
                     'source_authority':'MUNICIPAL_GIS_OFFICIAL','municipal_geometry_kind':kind,
                     'boundary_description':desc,'boundary_precision':precision,
                     'source_dataset':r['source'],'source_record_id':r['source_record_id'],
                     'source_feature_name':r['source_name'],'source_url':r['source_url'],
                     'source_vintage':'2020' if kind=='NYC_2020_NEIGHBORHOOD_TABULATION_AREA' else 'provided municipal dataset'}}
  features.append(feat)
  target=f'official-city-neighborhoods/{st}/{ct}.geojson'
  idx['areas'].setdefault(ct,{})[slug]={
       'status':'VERIFIED_OFFICIAL_POLYGON','authority':'MUNICIPAL_GIS_OFFICIAL',
       'geometry_kind':kind,'boundary_precision':precision,'boundary_description':desc,
       'source_url':r['source_url'],'source_dataset':r['source'],'source_record_id':r['source_record_id'],
       'bounds':bounds,'map_asset':target,'feature_slug':slug,
       'indexing':'STILL_REQUIRES_DISTINCT_CONTENT_AND_SHOPPING_QA'}
  identity=draft['phase1Identity']
  if identity.get('boundaryAsset'):raise RuntimeError('Previously mapped planned area should not be selected '+r['planned_url'])
  identity.update({'status':'VERIFIED_MUNICIPAL_AREA_GEOMETRY_WITH_SCOPE','boundaryAsset':target,
                   'geometrySourceAuthority':'MUNICIPAL_GIS_OFFICIAL','municipalGeometryKind':kind,
                   'municipalBoundaryDescription':desc,'boundaryPrecision':precision,
                   'geometrySourceUrl':r['source_url'],
                   'verifiedNeighborhoodMapCenter':[round(g.representative_point().x,7),round(g.representative_point().y,7)],
                   'geometryReferenceCity':f'/internet/{st.lower()}/{ct}',
                   'geographyEvidence':'MUNICIPAL_BOUNDARY_AND_ZCTA_DISPLAY_TILE_INTERSECTION_NOT_ADDRESS_SERVICEABILITY',
                   'verifiedNeighborhoodZctaOverlap':residential,'verifiedNeighborhoodPrimaryZcta':residential[0] if residential else '',
                   'legacyZipAssociationsOutsideMappedArea':sorted(set(draft['associatedZips'])-set(residential)),
                   'readyToIndex':False,'readyToRedirect':False})
  draft['geometryStatus']='VERIFIED_SOURCE_GEOMETRY_W_TYPE';draft['candidateType']='VERIFIED_MUNICIPAL_PLANNING_AREA_DRAFT' if precision!='statistical_approximation' else 'NYC_NTA_STATISTICAL_RESEARCH_DRAFT'
  for item in directory.get('cities',{}).get(ct,[]):
   if item.get('slug')==slug:
    item['phase1IdentityStatus']=identity['status'];item['phase1VerifiedZctaOverlaps']=residential
    item['phase1GeometryKind']=kind;item['phase1BoundaryPrecision']=precision
    break
  else:raise RuntimeError('Directory entry missing: '+r['planned_url'])
  context['areas'][f'{ct}/{slug}']={'city':ct,'area':slug,'name':draft['name'],'primary_zcta':residential[0] if residential else '',
     'zctas':[z for z,_ in meaningful],'residential_zctas':residential,
     'borderline_zctas':[z for z,value in amounts.items() if 0<value<.01],
     'zcta_area_ratios':{z:round(value,5) for z,value in meaningful},'boundary_asset':f'{st}/{ct}.geojson',
     'source':r['source'],'municipal_geometry_kind':kind,'boundary_precision':precision,
     'semantic':'ZCTA_POLYGON_INTERSECTION_NOT_ADDRESS_SERVICEABILITY'}
  total_zips+=len(residential)
  out_rows.append({'planned_url':r['planned_url'],'state':st,'city':ct,'slug':slug,
     'source':r['source'],'source_feature_name':r['source_name'],'geometry_kind':kind,
     'precision':precision,'name_score':r['name_score'],'polygon_area_km2':r['polygon_area_sq_km'],
     'mapped_residential_zips':'|'.join(residential),'nonresidential_zcta_intersections':'|'.join(z for z,_ in meaningful if z not in RESIDENTIAL),
     'legacy_zip_research_preserved':'YES','publication_status':'DRAFT_NOINDEX',
     'map_asset':target,'not_address_level_serviceability':'YES'})
 # One GeoJSON per city; no city-specific duplicate or guessing.
 (MAPS/st).mkdir(parents=True,exist_ok=True)
 mapfile=MAPS/st/(ct+'.geojson')
 if mapfile.exists():raise RuntimeError('Already exists; refusing to overwrite '+str(mapfile))
 dump(mapfile,{'type':'FeatureCollection','features':features})
 dump(indexfile,idx);dump(draftfile,doc);dump(dirfile,directory);dump(contextfile,context)
 updates.extend([str(mapfile.relative_to(ROOT)),str(indexfile.relative_to(ROOT)),str(draftfile.relative_to(ROOT)),str(dirfile.relative_to(ROOT)),str(contextfile.relative_to(ROOT))])

writecsv(REPORT/'FIN_5602_COLAB_88_MUNICIPAL_AREA_OUTLINES_INTEGRATED.csv',out_rows)
writecsv(REPORT/'FIN_5602_MUNICIPAL_AREA_BOUNDARY_CANDIDATES_HELD.csv',holds)
statuscounts=collections.Counter(r['source'] for r in out_rows)
remaining=5602-len(out_rows)
assert remaining==5514
report={
 'schema':'fin-phase1-post-colab-geometry-integration-v1',
 'colab_total_planned_unmapped_input':5602,
 'colab_candidate_rows':404,
 'colab_candidate_unique_planned_routes':362,
 'accepted_by_geographic_geometry_name_validation':88,
 'accepted_sources':dict(statuscounts),
 'accepted_precision_types':dict(collections.Counter(r['precision'] for r in out_rows)),
 'remaining_planned_unmapped_at_source_stage':remaining,
 'not_promoted_overture_candidates':sum(1 for r in review if r['source']=='overture_divisions'),
 'municipal_candidate_rows_held':len(holds),
 'municipal_hold_reasons':dict(issue_counts),
 'original_planned_named_area_count':6287,
 'original_planned_area_rows_deleted':0,
 'seo_pages_auto_created_or_approved':0,
 'redirects_created':0,
 'provider_offer_or_ordering_data_changed':False,
 'existing_zip_research_altered':False,
 'published_boundary_types_distinguished':True,
 'all_municipal_geojson_features_with_matching_site_index':len(out_rows),
 'updated_files':sorted(set(updates)),
 'readiness':'SOURCE_INTEGRATED; PRODUCTION_BROWSER_QA_REQUIRED; REMAINING_AREAS_UNDER_REVIEW',
}
dump(REPORT/'FIN_5602_MUNICIPAL_POST_COLAB_INTEGRATION_QA.json',report)
print(json.dumps(report,indent=2))
