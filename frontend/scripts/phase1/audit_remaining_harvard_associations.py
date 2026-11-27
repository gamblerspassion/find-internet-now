#!/usr/bin/env python3
"""Match overlooked Harvard NHA / HOA shapes to planned sites (non-destructive)."""
import csv, zipfile, tempfile, pathlib, re, json, collections, os, unicodedata, traceback
from difflib import SequenceMatcher
import pyogrio
from shapely.geometry import Point
from pyproj import Transformer
from shapely.ops import transform
ROOT=pathlib.Path(__file__).resolve().parents[2]
H=pathlib.Path('/mnt/data/FIN_HARVARD_VALIDATED_PHASE1_GEOGRAPHY_2026-11-23')
REPORT=ROOT/'release-evidence/phase1-national/5602-post-colab-municipal-integration'
CAND=REPORT/'FIN_5602_ALL_PLANNED_REVIEW_AND_INTEGRATION_DECISIONS.csv'
CAT=H/'HARVARD_CITY_DATASETS_AUDIT.csv'
ARCH=pathlib.Path('/mnt/data/dataverse_files.zip')
assert ARCH.exists()
def loadcsv(path):
 with open(path,encoding='utf8',newline='') as f:return list(csv.DictReader(f))
rows=loadcsv(CAND); rows=[r for r in rows if r['post_colab_status']!='INTEGRATED_VERIFIED_MUNICIPAL_OR_STATISTICAL_POLYGON']
assert len(rows)==5514,len(rows)
def norm(n):return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',n or '').encode('ascii','ignore').decode('ascii').casefold())
def trims(n):
 s=re.sub(r'\b(?:homeowners?|property owners?|neighborhood|civic|community|residents?)\s+(?:association|associates|club|organization|council|committee)\b','',str(n),flags=re.I)
 s=re.sub(r'\b(?:hoa|nha|association|inc)\b','',s,flags=re.I)
 return norm(s)
cityareas=collections.defaultdict(list)
for r in rows:
 parts=r['parent_city_url'].split('/')
 if len(parts)<4:continue
 state,city=parts[2].upper(),parts[3]
 cityareas[(state,norm(city))].append(r)
planned_name_set={(state,city) for state,city in cityareas}
output=[];issues=[];counts=collections.Counter();attempts=collections.Counter()
with zipfile.ZipFile(ARCH) as outer, tempfile.TemporaryDirectory(prefix='fin_community_shapes_') as td:
 for item in loadcsv(CAT):
  if item['kind'] not in ('ASSOCIATION','HOA'):continue
  k=item['city_key'];state=item['state'];city=norm(k[:-2]); entries=cityareas.get((state,city))
  if not entries:continue
  path=item['source_path']
  if path not in outer.namelist():
   issues.append({'path':path,'error':'missing'});continue
  try:
   raw=outer.read(path)
   fn=pathlib.Path(td)/re.sub('[^a-zA-Z0-9]','_',k+item['kind']);fn=fn.with_suffix('.zip');fn.write_bytes(raw)
   with zipfile.ZipFile(fn) as inner:
    shp=next((x for x in inner.namelist() if x.lower().endswith('.shp')),None)
    if not shp:issues.append({'path':path,'error':'no shp'});continue
   ds='/vsizip/'+str(fn)+'/'+shp
   gdf=pyogrio.read_dataframe(ds)
   if gdf.crs is not None and str(gdf.crs).upper()!='EPSG:4326':gdf=gdf.to_crs('EPSG:4326')
   label=item['label_field']
   if not label or label not in gdf.columns:
    labs=[c for c in gdf.columns if c.lower() in ('name','nha','nbhd','hoa','subdivision','community')]
    if labs:label=labs[0]
    else:
     attempts['no_label']+=1;continue
   attempts[item['kind']]+=len(gdf)
   name_lookup=collections.defaultdict(list)
   for _,rec in gdf.iterrows():
    name=str(rec[label]) if rec[label] is not None else ''; geom=rec.geometry
    if not name.strip() or name.lower() in ('nan','null','none') or not geom or geom.is_empty or geom.geom_type not in ('Polygon','MultiPolygon'):continue
    name_lookup[norm(name)].append((name,geom,'exact'))
    n=trims(name)
    if n and n!=norm(name):name_lookup[n].append((name,geom,'suffix_trimmed'))
   for r in entries:
    target_name=r['name'];name=norm(target_name)
    for original,poly,style in name_lookup.get(name,[]):
     # Preserve evidence: a matching name alone is not strong enough to confirm a polygon.
     url=r['planned_url']; citydraft=ROOT/'public/data/named-local-areas/by-city'/state/(url.split('/')[3]+'.json');
     try:draft=json.loads(citydraft.read_text())['areas'][url.split('/')[-1]]
     except Exception as e:issues.append({'path':str(citydraft),'error':str(e)[:90]});continue
     point=draft.get('legacyGeoNamePoint') or {};lat=point.get('lat');lon=point.get('lon')
     if not isinstance(lat,(int,float)) or not isinstance(lon,(int,float)):within=False;dist=None
     else:
      pt=Point(lon,lat);within=poly.covers(pt);dist=round(float(poly.distance(pt)),6)
     output.append({'planned_url':url,'name':target_name,'parent_city_url':r['parent_city_url'],'state':state,'city':url.split('/')[3],'source_path':path,'source_city_key':k,'source_type':item['kind'],'source_name':original,'match_method':style,'point_within_polygon':within,'point_distance_degrees':dist,'geometry_type':poly.geom_type,'geometry_wkt':poly.wkt,'area_degrees_squared':round(float(poly.area),8),'geometry_crs':'EPSG:4326'})
  except Exception as e:
   issues.append({'path':path,'error':str(e)[:250]})
  finally:
   try:fn.unlink()
   except:pass
cols=list(output[0]) if output else ['planned_url']
for filename,rs in [('FIN_5514_HARVARD_ASSOCIATION_HOA_BOUNDARY_CANDIDATES.csv',output),('FIN_5514_HARVARD_ASSOCIATION_HOA_ERROR_REPORT.csv',issues)]:
 if not rs:continue
 with (REPORT/filename).open('w',newline='',encoding='utf8') as f:
  w=csv.DictWriter(f,fieldnames=list(rs[0]));w.writeheader();w.writerows(rs)
print(json.dumps({'remaining_records':len(rows),'associations_and_hoa_shapes_inspected':dict(attempts),'matched_candidate_rows':len(output),'matched_distinct_planned_areas':len(set(r['planned_url'] for r in output)), 'exact_in_polygon_planned':len(set(r['planned_url'] for r in output if r['point_within_polygon'])),'kind_breakdown':dict(collections.Counter(r['source_type'] for r in output)),'errors':issues[:12],'error_count':len(issues)},indent=2))
