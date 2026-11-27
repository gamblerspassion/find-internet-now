#!/usr/bin/env python3
"""National verified municipal-neighborhood polygon to Census ZCTA crosswalk.
Inputs are downloaded, citable MUNICIPAL boundaries, NOT postal-name/GeoNames points.

Usage:
  python scripts/phase1/validate_official_neighborhood_geometry.py \
    --source-index research_inputs/phase1/official/municipal_source_index.csv \
    --zcta-polygons research_inputs/phase1/official/census/tl_2020_us_zcta520.zip \
    --out release-evidence/phase1-national/official-geometry

CSV source-index: state,parent_city_url,polygon_file,name_field,source_url,authority,vintage
  OH,/internet/oh/cincinnati,/path/to/CincinnatiOH_onm_cleaned.zip,Nhood,https://doi.org/10.7910/DVN/02NP1O,CDND_CITY_DEFINED,2025

Only city-defined/official municipal geography is accepted as evidence. HOA layers, OSM
name-only tags, postal aliases and points require independent verification.
"""
import argparse,csv,json,re,unicodedata,collections,hashlib
from pathlib import Path
from build_verified_place_identity import writecsv,norm

def slug(value):return norm(value).replace(' ','-')

def load_zcta(gpd,path):
 z=gpd.read_file(path)
 for col in ('ZCTA5CE20','ZCTA5CE10','GEOID20','GEOID'):
  if col in z.columns:zip_col=col;break
 else:raise ValueError('ZCTA polygon archive does not contain a recognized 5-digit ZIP key')
 if z.crs is None:raise ValueError('ZCTA polygons missing geographic reference CRS')
 z=z[z[zip_col].astype(str).str.match('^\\d{5}$',na=False)].copy()
 z['zip']=z[zip_col].astype(str)
 z=z.to_crs('EPSG:5070')
 z=z[['zip','geometry']]
 if z['zip'].duplicated().any():raise ValueError('duplicate ZCTA polygon keys')
 return z

def run():
 ap=argparse.ArgumentParser();ap.add_argument('--source-index',required=True);ap.add_argument('--zcta-polygons',required=True);ap.add_argument('--out',required=True);a=ap.parse_args()
 import geopandas as gpd
 index=list(csv.DictReader(open(a.source_index,encoding='utf-8-sig',newline='')))
 assert index,'Source index must include at least one authenticated municipal dataset.'
 zctas=load_zcta(gpd,a.zcta_polygons)
 outdir=Path(a.out);outdir.mkdir(parents=True,exist_ok=True);records=[];held=[];sources=[]
 reserved={'no neighborhood','not defined','undefined','n a','none','unassigned','unincorporated','other'}
 for src in index:
  for col in ('state','parent_city_url','polygon_file','name_field','source_url','authority','vintage'):
   if not src.get(col):raise ValueError('Missing required source index field '+col)
  state=src['state'].upper();city=src['parent_city_url']
  if not re.fullmatch(r'/internet/[a-z]{2}/[a-z0-9-]+',city):raise ValueError('Malformed parent city URL '+city)
  if city.split('/')[2]!=state.lower():raise ValueError('State/parent city mismatch '+city)
  if src['authority'] not in {'CDND_CITY_DEFINED','MUNICIPAL_GIS_OFFICIAL'}:raise ValueError('Not a verified municipal polygon source '+src['authority'])
  layer=gpd.read_file(src['polygon_file'])
  namefield=src['name_field'];assert namefield in layer.columns,(src['polygon_file'],namefield,list(layer.columns))
  if layer.crs is None:raise ValueError('No CRS: '+src['polygon_file'])
  layer=layer.to_crs('EPSG:5070')
  src_hash=hashlib.sha256(Path(src['polygon_file']).read_bytes()).hexdigest() if Path(src['polygon_file']).is_file() else ''
  sources.append({'file':src['polygon_file'],'sha256':src_hash,'source_url':src['source_url'],'authority':src['authority'],'vintage':src['vintage'],'records':len(layer)})
  for i,row in layer.iterrows():
   name=str(row[namefield] or '').strip();geom=row.geometry;name_norm=norm(name)
   base={'name':name,'state':state,'parent_city_url':city,'source_url':src['source_url'],'source_authority':src['authority'],'source_vintage':src['vintage'],'source_file':src['polygon_file'],'source_row_id':str(i)}
   if not name_norm or name_norm in reserved:held.append({**base,'reason':'unassigned_or_generic_label'});continue
   if geom is None or geom.is_empty:held.append({**base,'reason':'empty_geometry'});continue
   if not geom.is_valid:geom=geom.buffer(0)
   if geom.is_empty or not geom.is_valid:held.append({**base,'reason':'invalid_polygon'});continue
   if geom.geom_type not in ('Polygon','MultiPolygon'):held.append({**base,'reason':'not_polygon'});continue
   if geom.area<=0:held.append({**base,'reason':'zero_area'});continue
   overlaps=[]
   for _,zrow in zctas.iloc[list(zctas.sindex.query(geom,predicate='intersects'))].iterrows():
    area=geom.intersection(zrow.geometry).area
    # 1% of neighborhood area avoids tiny boundary slivers; keep exact area evidence.
    ratio=area/geom.area
    if ratio>=0.01 and area>=100:overlaps.append((zrow['zip'],round(ratio,6),round(area,2)))
   overlaps.sort(key=lambda item:(-item[1],item[0]))
   if not overlaps:held.append({**base,'reason':'no_substantive_2020_zcta_polygon_overlap'});continue
   records.append({**base,'slug':slug(name),'candidate_url':city+'/areas/'+slug(name),'intersected_zctas':'|'.join(z[0] for z in overlaps),'neighborhood_area_m2':round(geom.area,2),'zcta_overlap_ratios':'|'.join(str(z[1]) for z in overlaps),'boundary_status':'VERIFIED_MUNICIPAL_GEOMETRY','address_eligibility':'NEVER_ASSERT_FROM_SPATIAL_INTERSECTION','content_status':'NEEDS_UNIQUE_LOCAL_RESEARCH_BEFORE_INDEX'})
 # Reject ambiguous same-name subplaces instead of silently picking one.
 groups=collections.defaultdict(list)
 for row in records:groups[(row['parent_city_url'],row['slug'])].append(row)
 for key,rows in groups.items():
  if len(rows)>1:
   for row in rows:row['boundary_status']='DUPLICATE_NAMED_POLYGON_REQUIRES_RECONCILIATION'
 if records:writecsv(outdir/'OFFICIAL_NEIGHBORHOOD_TO_ZCTA_CROSSWALK.csv',records,list(records[0]))
 if held:writecsv(outdir/'OFFICIAL_POLYGON_GEOMETRY_HOLDS.csv',held,list(held[0]))
 manifest={'sources_read':sources,'verified_geographic_polygons':sum(r['boundary_status']=='VERIFIED_MUNICIPAL_GEOMETRY' for r in records),'duplicate_named_polygons_to_reconcile':sum(r['boundary_status'].startswith('DUPLICATE') for r in records),'held_geometries':len(held),'source_polygons_processed':len(records)+len(held),'ZIP_evidence':'2020 Census ZIP Code Tabulation Area polygons, not USPS ZIP/address service boundaries','final_index_count_approved':0,'description':'Only geography is validated; content originality, commercial eligibility, parent city and SEO pages still require independent site QA'}
 (outdir/'OFFICIAL_GEOGRAPHY_IMPORT_QA.json').write_text(json.dumps(manifest,indent=2))
 print(json.dumps({k:v for k,v in manifest.items() if k!='sources_read'},indent=2))
if __name__=='__main__':run()
