#!/usr/bin/env python3
"""Make web-ready official neighborhood outlines from the polygon QA output.
Usage:
  python scripts/phase1/publish_official_neighborhood_map_assets.py \
    --crosswalk release-evidence/phase1-national/official-geometry/OFFICIAL_NEIGHBORHOOD_TO_ZCTA_CROSSWALK.csv \
    --out public/signal/assets/region-ids
Only polygons passing municipal/CDND geography QC are exported. Never changes SEO index status.
"""
import argparse,csv,json,collections,hashlib,pathlib,re
from shapely.geometry import mapping
import geopandas as gpd
ROOT=pathlib.Path(__file__).resolve().parents[2]

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--crosswalk',required=True);ap.add_argument('--out',default=str(ROOT/'public/signal/assets/region-ids'));ap.add_argument('--simplify-metres',type=float,default=8.0);args=ap.parse_args()
 out=pathlib.Path(args.out);rows=list(csv.DictReader(open(args.crosswalk,encoding='utf-8-sig')))
 if not rows:raise SystemExit('No validated neighborhood rows supplied; nothing will be published.')
 accepted=[r for r in rows if r['boundary_status']=='VERIFIED_MUNICIPAL_GEOMETRY']
 groups=collections.Counter((r['parent_city_url'],r['slug']) for r in accepted)
 source_cache={};index={};records=[];held=[];published=0
 for r in accepted:
  parent=r['parent_city_url'];parts=parent.split('/');st=r['state'];city=parts[-1];slug=r['slug']
  if len(parts)!=4 or parts[2]!=st.lower() or not re.fullmatch('[a-z0-9-]+',slug):
   held.append({**r,'hold_reason':'invalid_target_route'});continue
  if groups[(parent,slug)]>1:held.append({**r,'hold_reason':'duplicate_official_name_in_parent'});continue
  path=pathlib.Path(r['source_file']);key=str(path)
  if key not in source_cache:
   src=gpd.read_file(path)
   if src.crs is None:raise ValueError('Official polygon file missing coordinate reference: '+key)
   source_cache[key]=src.to_crs('EPSG:5070')
  src=source_cache[key]
  try:geom=src.loc[int(r['source_row_id'])].geometry
  except (KeyError,ValueError):held.append({**r,'hold_reason':'polygon_row_not_found'});continue
  if geom is None or geom.is_empty or geom.geom_type not in ('Polygon','MultiPolygon') or not geom.is_valid:
   held.append({**r,'hold_reason':'geometry_invalid_at_export'});continue
  simple=geom.simplify(args.simplify_metres,preserve_topology=True)
  if simple.is_empty or not simple.is_valid:held.append({**r,'hold_reason':'simplification_invalid'});continue
  wgs=gpd.GeoSeries([simple],crs='EPSG:5070').to_crs('EPSG:4326').iloc[0]
  feature={'type':'Feature','geometry':mapping(wgs),'properties':{
   'state':st,'parent_city_slug':city,'area_slug':slug,'name':r['name'],
   'source_authority':r['source_authority'],'source_url':r['source_url'],
   'source_vintage':r['source_vintage'],'intersected_zctas':r['intersected_zctas'],
   'geometry_status':'VERIFIED_MUNICIPAL_GEOMETRY','address_serviceability':'NOT_ESTABLISHED'}}
  dest=out/'official-area-geo'/st/city/(slug+'.geojson');dest.parent.mkdir(parents=True,exist_ok=True)
  dest.write_text(json.dumps(feature,separators=(',',':')))
  x=index.setdefault(st,{'schema':'fin-official-area-geometry-index-v1','state':st,
    'source':'2025 SITE_BUNDLED_OFFICIAL_CENSUS_PLACE_PMTILES_AND_CITY_DEFINED_BOUNDARIES','areas':{},'censusPlaces':{}})
  # Preserve previously verified Census place candidate map references.
  existing=out/'official-areas'/(st+'.json')
  if existing.exists() and not x['censusPlaces']:
   old=json.loads(existing.read_text());x['censusPlaces']=old.get('censusPlaces',{})
  x['areas'].setdefault(city,{})[slug]={'status':'VERIFIED_OFFICIAL_POLYGON',
   'authority':r['source_authority'],'source_url':r['source_url'],
   'source_vintage':r['source_vintage'],'associated_zctas':r['intersected_zctas'],
   'bounds':[round(float(v),7) for v in wgs.bounds],
   'map_asset':'official-area-geo/'+st+'/'+city+'/'+slug+'.geojson',
   'indexing':'STILL_REQUIRES_DISTINCT_CONTENT_AND_SHOPPING_QA'}
  records.append({'state':st,'parent_city_url':parent,'name':r['name'],'slug':slug,'candidate_url':r['candidate_url'],
   'zctas':r['intersected_zctas'],'source_url':r['source_url'],'geojson':str(dest.relative_to(out)),'geometry_sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),
   'seo_indexed':False})
  published+=1
 for st,x in index.items():
  dest=out/'official-areas'/(st+'.json');dest.parent.mkdir(parents=True,exist_ok=True)
  dest.write_text(json.dumps(x,separators=(',',':')))
 manifest={'status':'MAP_ASSETS_ONLY_NO_GOOGLE_APPROVAL','source_rows':len(rows),'accepted_polygons':len(accepted),
  'official_polygon_map_assets':published,'held_at_asset_export':len(held),'indexed_pages_auto_approved':0,
  'source':'authenticated municipal or CDND city-defined polygon via QA crosswalk',
  'caveat':'A neighborhood ZCTA intersection is not an address eligibility test.'}
 report=out/'PHASE1_OFFICIAL_AREA_MAP_ASSETS_QA.json';report.write_text(json.dumps(manifest,indent=2))
 if records:
  with (out/'PHASE1_OFFICIAL_AREA_MAP_ASSETS_REGISTER.csv').open('w') as f:
   w=csv.DictWriter(f,fieldnames=list(records[0]));w.writeheader();w.writerows(records)
 if held:
  with (out/'PHASE1_OFFICIAL_AREA_MAP_ASSET_HOLDS.csv').open('w') as f:
   w=csv.DictWriter(f,fieldnames=list(held[0]));w.writeheader();w.writerows(held)
 print(json.dumps(manifest,indent=2))
if __name__=='__main__':main()
