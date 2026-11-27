#!/usr/bin/env python3
"""Check whether each planned local-name source point actually lies within its named parent city's Census PLACE polygon.
Never equate a postal city label with legal municipality boundaries.
"""
import csv,json,collections,math
from pathlib import Path
import pyogrio
from shapely.geometry import Point
from shapely.strtree import STRtree
from pyproj import Transformer
front=Path(__file__).resolve().parents[2]
evid=front/'release-evidence/phase1-national'
folder=evid/'final-planned-area-reconciliation'
rows=list(csv.DictReader(open(folder/'FIN_PHASE1_ALL_6287_ORIGINAL_NAMED_AREA_POINT_ZCTA_QA.csv')))
city={x['canonical_url']:x for x in csv.DictReader(open(evid/'CITY_CENSUS_IDENTITY_26702.csv'))}
known_ids=set(json.load(open(evid/'PMTILES_2025_PLACE_IDS.json'))['geoids'])
byparent=collections.defaultdict(list)
tr=Transformer.from_crs('EPSG:4326','EPSG:3857',always_xy=True)
for r in rows:
 try:
  lat=float(r['source_lat']); lon=float(r['source_lon']); point=Point(*tr.transform(lon,lat))
  if not (-90<=lat<=90 and -180<=lon<=180 and math.isfinite(lat+lon)):point=None
 except Exception:point=None
 byparent[r['parent_city_url']].append((r,point))
plpath=front/'public/signal/assets/tiles/place.pmtiles'
c=collections.Counter();n=0
for parent,rr in sorted(byparent.items()):
 record=city.get(parent)
 geoid=(record or {}).get('census_2020_geoid') or ''
 if not geoid or geoid not in known_ids:
  for r,p in rr:
   r['municipal_parent_point_status']='PARENT_OFFICIAL_PLACE_GEOMETRY_UNAVAILABLE'
   r['census_2025_parent_geoid']=geoid
   r['other_census_2025_place_at_point']=''
   c[r['municipal_parent_point_status']]+=1
  continue
 points=[p for _,p in rr if p]
 if not points:
  for r,p in rr:
   r['municipal_parent_point_status']='NO_VALID_SOURCE_POINT'
   r['census_2025_parent_geoid']=geoid
   r['other_census_2025_place_at_point']=''
   c[r['municipal_parent_point_status']]+=1
  continue
 distance=25000
 xmin=min(p.x for p in points)-distance;ymin=min(p.y for p in points)-distance
 xmax=max(p.x for p in points)+distance;ymax=max(p.y for p in points)+distance
 gdf=pyogrio.read_dataframe(str(plpath),bbox=(xmin,ymin,xmax,ymax))
 polys=[];ids=[]
 for _,row in gdf.iterrows():
  geom=row.geometry;ident=str(row.geoid or '')
  if geom is not None and not geom.is_empty and len(ident)==7:
   polys.append(geom);ids.append(ident)
 tree=STRtree(polys) if polys else None
 for r,p in rr:
  if p is None:
   status='NO_VALID_SOURCE_POINT';other=''
  elif tree is None:
   status='PLACE_BOUNDARIES_MISSING_IN_LOCAL_TILE_READ';other=''
  else:
   containing={ids[int(i)] for i in tree.query(p) if polys[int(i)].covers(p)}
   other='|'.join(sorted(containing-{geoid}))
   status='SOURCE_POINT_INSIDE_2025_PARENT_CENSUS_PLACE' if geoid in containing else 'SOURCE_POINT_OUTSIDE_2025_PARENT_CENSUS_PLACE'
  r['municipal_parent_point_status']=status;r['census_2025_parent_geoid']=geoid;r['other_census_2025_place_at_point']=other
  c[status]+=1
 n+=len(rr)
 if n and n%1000<len(rr):print('city containment audited',n,flush=True)

out=folder/'FIN_PHASE1_ALL_6287_ORIGINAL_AREA_PARENT_CITY_GEOGRAPHY_QA.csv'
with out.open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
summary={'source_planned_area_rows':len(rows),'parent_point_status':dict(c),
 'method':'VERIFY_SOURCE_POINT_WITHIN_BUNDLED_2025_CENSUS_PLACE_PMTILES_MATCHED_TO_PARENT_GEOID',
 'does_not_define_neighborhood_polygon':True,'no_route_deleted':True,'no_unverified_city_id_redirects':True}
(folder/'FIN_PHASE1_PLANNED_AREA_PARENT_CITY_QA_SUMMARY.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=2))
