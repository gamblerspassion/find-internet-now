#!/usr/bin/env python3
"""Reproducible national Harvard CDND municipality source-index builder.
Requires original ONM cleaned ZIP archives from doi:10.7910/DVN/02NP1O.
Does NOT invent neighborhood polygons or approve URLs.

python scripts/phase1/build_cdnd_municipal_source_index.py \
 --cdnd-dir research_inputs/phase1/official/cdnd \
 --out research_inputs/phase1/official
"""
import argparse,pathlib,glob,csv,json,collections,re,unicodedata
ROOT=pathlib.Path(__file__).resolve().parents[2]
RELEASE=ROOT/'release-evidence/phase1-national'

def compact(x):
 return re.sub(r'[^a-z0-9]', '',unicodedata.normalize('NFKD',x).encode('ascii','ignore').decode().lower())

FIELDS=['DIS_NAME','Nhood','NHOOD','NEIGHBORHOOD','NEIGHBORHD','NEIGHBRHD','NBHD_NAME','NAME','NAME10','name','neighborhood','Neighborhood','COMMUNITY','COMMUNITY_NAME','district_name','DISTRICT','DIST_NAME']

def main():
 p=argparse.ArgumentParser();p.add_argument('--cdnd-dir',required=True);p.add_argument('--out',required=True);a=p.parse_args()
 root=pathlib.Path(a.out);root.mkdir(parents=True,exist_ok=True)
 cities={}
 for r in csv.DictReader(open(RELEASE/'CITY_CENSUS_IDENTITY_26702.csv',encoding='utf8')):
  key=(r['state'],compact(r['locality_name']))
  cities.setdefault(key,[]).append(r['canonical_url'])
 imported=[];held=[];total_polygons=0
 paths=sorted(pathlib.Path(a.cdnd_dir).glob('*_onm_cleaned.zip'))
 for path in paths:
  match=re.fullmatch(r'(.+?)([A-Z]{2})_onm_cleaned\.zip',path.name)
  if not match:
   held.append({'archive':str(path),'reason':'name_state_filename_not_resolved'});continue
  place,state=match.groups();routes=cities.get((state,compact(place)),[])
  if len(routes)!=1:
   held.append({'archive':str(path),'state':state,'place':place,'reason':'non_unique_or_missing_existing_city_route','route_candidates':'|'.join(routes)});continue
  try:
   import geopandas as gpd
   df=gpd.read_file(path)
  except Exception as ex:
   held.append({'archive':str(path),'state':state,'place':place,'reason':'unreadable_polygon_archive','error':str(ex)[:160]});continue
  if df.crs is None or 'geometry' not in df.columns:
   held.append({'archive':str(path),'state':state,'place':place,'reason':'no_geometry_or_crs'});continue
  names=[x for x in FIELDS if x in df.columns and df[x].notna().sum()>0]
  if not names:
   held.append({'archive':str(path),'state':state,'place':place,'reason':'name_field_undetermined','fields':'|'.join(df.columns)});continue
  # Municipal datasets use many label columns; name-field ambiguity remains held.
  strongest=names[0]
  if df[strongest].astype(str).str.strip().eq('').mean()>0.4:
   held.append({'archive':str(path),'state':state,'place':place,'reason':'too_many_blank_names','name_field':strongest});continue
  if not df.geometry.geom_type.isin(['Polygon','MultiPolygon']).any():
   held.append({'archive':str(path),'state':state,'place':place,'reason':'not_polygon_data'});continue
  total_polygons+=len(df)
  imported.append({'state':state,'parent_city_url':routes[0],'polygon_file':str(path),'name_field':strongest,
   'source_url':'https://doi.org/10.7910/DVN/02NP1O','authority':'CDND_CITY_DEFINED','vintage':'2025'})
 for filename,rows in [('municipal_source_index.csv',imported),('MUNICIPAL_BOUNDARY_SOURCE_REVIEW.csv',held)]:
  fields=['state','parent_city_url','polygon_file','name_field','source_url','authority','vintage'] if 'index' in filename else ['archive','state','place','reason','route_candidates','fields','name_field','error']
  with (root/filename).open('w',newline='') as f:
   w=csv.DictWriter(f,fieldnames=fields,extrasaction='ignore');w.writeheader();w.writerows(rows)
 report={'schema':'fin-cdnd-city-defined-municipal-shape-discovery','cdnd_zip_archives_found':len(paths),
  'municipal_city_sources_auto_mapped':len(imported),'municipal_archive_count_held':len(held),
  'municipal_polygon_rows_in_mapped_archives':total_polygons,'not_google_index_authorized':True,
  'condition':'Verified polygons then require ZCTA intersections, local content distinctness and map QA.'}
 (root/'MUNICIPAL_BOUNDARY_SOURCE_DISCOVERY_QA.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=='__main__':main()
