#!/usr/bin/env python3
"""Verify every originally-planned neighborhood camera point against bundled ZCTA display geometry."""
import csv,json,collections,math,re,time
from pathlib import Path
import pyogrio
from shapely.geometry import Point
from shapely.strtree import STRtree
from pyproj import Transformer
FRONT=Path(__file__).resolve().parents[2]
EVID=FRONT/'release-evidence/phase1-national/final-planned-area-reconciliation'
rows=list(csv.DictReader(open(EVID/'FIN_PHASE1_ALL_6287_PLANNED_NEIGHBORHOODS_RECONCILED.csv',encoding='utf-8-sig')))
state=FRONT/'release-evidence/phase1-national/ALL_19251_LEGACY_LOCAL_NAMES_TRIAGE.csv'
legacy={x['legacy_name_id']:x for x in csv.DictReader(open(state,encoding='utf-8-sig'))}
tr=Transformer.from_crs(4326,3857,always_xy=True)
bystate=collections.defaultdict(list)
for r in rows:
 parts=r['planned_original_route'].strip('/').split('/');st,city,area=parts[1],parts[2],parts[4]
 h=legacy.get(f'{st}/{area}')
 point=None
 if h:
  try:
   lat=float(h['lat_original_point']);lon=float(h['lon_original_point'])
   if -90 <= lat <=90 and -180<=lon<=180 and math.isfinite(lat+lon):point=Point(*tr.transform(lon,lat))
  except Exception:pass
 r['source_lat']=h.get('lat_original_point','') if h else ''
 r['source_lon']=h.get('lon_original_point','') if h else ''
 r['point_wgs84_valid']='YES' if point else 'NO'
 r['point_associated_zcta_status']='NOT_TESTED'
 r['zcta_containing_source_point']=''
 bystate[(st,city)].append((r,point))
ZPATH=FRONT/'public/signal/assets/tiles/zcta.pmtiles'
c=collections.Counter(); t=time.monotonic()
for (st,city),rr in sorted(bystate.items()):
 pts=[pt for r,pt in rr if pt is not None]
 if not pts:
  for r,pt in rr:r['point_associated_zcta_status']='MISSING_POINT';c['MISSING_POINT']+=1
  continue
 pad=15000
 bounds=(min(pt.x for pt in pts)-pad,min(pt.y for pt in pts)-pad,max(pt.x for pt in pts)+pad,max(pt.y for pt in pts)+pad)
 z=pyogrio.read_dataframe(str(ZPATH),bbox=bounds)
 shapes=[];codes=[]
 for _,zi in z.iterrows():
  geom=zi.geometry;code=str(zi.geoid or '')
  if geom is not None and not geom.is_empty and re.fullmatch(r'\d{5}',code):shapes.append(geom);codes.append(code)
 tree=STRtree(shapes) if shapes else None
 for r,pt in rr:
  if pt is None:status='MISSING_POINT'; hits=[]
  elif tree is None:status='NO_SITE_ZCTA_GEOMETRY_NEAR_SOURCE_POINT';hits=[]
  else:
   hits=sorted({codes[int(i)] for i in tree.query(pt) if shapes[int(i)].covers(pt)})
   old=set(r['associated_zips'].split('|'))
   if not hits:status='POINT_OUTSIDE_ALL_SITE_ZCTA_POLYGONS'
   elif old.intersection(hits):status='POINT_IN_ASSOCIATED_ZCTA'
   else:status='POINT_IN_OTHER_ZCTA_NOT_IN_OLD_RESEARCH'
  r['point_associated_zcta_status']=status
  r['zcta_containing_source_point']='|'.join(hits)
  r['safe_named_area_camera']='YES' if status=='POINT_IN_ASSOCIATED_ZCTA' else 'REVIEW_USE_PARENT_CITY_CAMERA'
  c[status]+=1
 if len(bystate) and (sum(c.values())%1000)<len(rr):print('camera checked',sum(c.values()),flush=True)
cols=list(rows[0]);out=EVID/'FIN_PHASE1_ALL_6287_ORIGINAL_NAMED_AREA_POINT_ZCTA_QA.csv'
with out.open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=cols);w.writeheader();w.writerows(rows)
summary={'total_planned_area_records':len(rows),'camera_status_counts':dict(c),
 'verified_camera_source':'ORIGINAL_HISTORICAL_POINT_VERIFIED_AGAINST_SITE_ZCTA_TILES',
 'unvalidated_points_use_parent_city_camera':True,
 'no_polygons_invented_from_points':True}
(EVID/'FIN_PHASE1_NAMED_AREA_CAMERA_VALIDATION_QA.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=2))
