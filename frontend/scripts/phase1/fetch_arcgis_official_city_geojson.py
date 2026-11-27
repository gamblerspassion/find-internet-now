#!/usr/bin/env python3
"""Download authoritative municipal neighborhood polygons from a city ArcGIS layer.
Unlike postal aliases, these represent mapped named areas (subject to source authority).
Example:
 python scripts/phase1/fetch_arcgis_official_city_geojson.py \
  --layer 'https://arcgis.cincinnati-oh.gov/arcgis/rest/services/Core/miscellaneous/MapServer/1' \
  --out research_inputs/phase1/official/cincinnati_neighborhoods.geojson
No requests are made unless explicitly run. Source copyright/terms must be checked per layer.
"""
import argparse,requests,json,hashlib
from pathlib import Path

def run():
 p=argparse.ArgumentParser();p.add_argument('--layer',required=True);p.add_argument('--out',required=True);p.add_argument('--name-field',default='DIS_NAME');p.add_argument('--max-features',type=int,default=10000);a=p.parse_args()
 layer=a.layer.rstrip('/');url=layer+'/query';all_features=[];offset=0;batch=500
 while offset<a.max_features:
  params={'where':'1=1','outFields':'*','returnGeometry':'true','outSR':'4326','f':'geojson','resultOffset':str(offset),'resultRecordCount':str(min(batch,a.max_features-offset)),'orderByFields':'OBJECTID ASC'}
  resp=requests.get(url,params=params,timeout=90);resp.raise_for_status();data=resp.json()
  if 'error' in data:raise RuntimeError(str(data['error']))
  features=data.get('features')
  if not isinstance(features,list):raise RuntimeError('No GeoJSON features; layer may not support paging or geoJSON')
  all_features+=features;offset+=len(features)
  if len(features)<batch:break
  if len(features)==0:break
 if not all_features:raise RuntimeError('No neighborhoods returned; source not usable')
 if len(all_features)>=a.max_features:raise RuntimeError('Max features reached; refusing silently truncated source')
 missing=[i for i,f in enumerate(all_features) if not str(f.get('properties',{}).get(a.name_field,'')).strip()]
 if missing:raise RuntimeError(f'Missing required name field {a.name_field} for {len(missing)} features')
 for i,f in enumerate(all_features):
  if not f.get('geometry') or f['geometry'].get('type') not in ('Polygon','MultiPolygon'):raise RuntimeError('Non-polygon official geometry at row '+str(i))
 body=json.dumps({'type':'FeatureCollection','features':all_features,'metadata':{'source_layer':layer,'name_field':a.name_field,'coordinate_system':'EPSG:4326'}},ensure_ascii=False,separators=(',',':')).encode()
 out=Path(a.out);out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(body)
 print(json.dumps({'source_url':layer,'name_field':a.name_field,'feature_count':len(all_features),'sha256':hashlib.sha256(body).hexdigest(),'output':str(out)},indent=2))
if __name__=='__main__':run()
