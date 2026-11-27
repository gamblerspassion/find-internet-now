import json,collections,math
from pathlib import Path
from shapely.geometry import shape,Point
from shapely.strtree import STRtree
from pyproj import Transformer
import pyogrio
R=Path.cwd();E=R/'release-evidence/final-content-qualification';p=E/'RECOVERED_LOCALITY_POINT_AUDIT.json';out=json.loads(p.read_text());target=[r for r in out if r['status']=='POINT_NOT_IN_ORIGINAL_ASSOCIATED_ZCTA'];points=[Point(*r['point']) for r in target];tree=STRtree(points);hits=collections.defaultdict(set)
for f in (R/'public/signal/assets/boundaries/by-prefix').glob('*.json'):
 for z,g in json.load(open(f)).get('geometries',{}).items():
  poly=shape(g)
  for i in tree.query(poly):
   if poly.covers(points[int(i)]):hits[int(i)].add(z)
T=Transformer.from_crs(4326,3857,always_xy=True);geo_to_city=collections.defaultdict(list);cities=set(json.load(open(R/'public/data/seo/locked-city-first-manifest.json'))['familyPaths']['city'])
for f in (R/'public/signal/assets/region-ids/cities').glob('*.json'):
 for slug,g in json.load(open(f))['cities'].items():
  u=f'/internet/{f.stem.lower()}/{slug}'
  if u in cities:geo_to_city[str(g)].append(u)
for i,r in enumerate(target):
 zs=hits[i];r['actualPointZctas']=sorted(zs)
 if len(zs)!=1:continue
 z=next(iter(zs));m=json.load(open(R/f'public/data/markets/{z[:3]}.json'))['markets'].get(z,{})
 if m.get('state')!=r['state']:continue
 r['zip']=z;x,y=T.transform(*r['point']);pt=Point(x,y);gdf=pyogrio.read_dataframe(str(R/'public/signal/assets/tiles/place.pmtiles'),bbox=(x-150,y-150,x+150,y+150));h=sorted({str(g.geoid) for g in gdf.itertuples() if g.geometry is not None and g.geometry.contains(pt) and len(str(g.geoid))==7});r['containingPlaces']=h
 if r['parentGeoid'] and h==[str(r['parentGeoid'])]:r['status']='PARENT_AND_NEW_ZCTA_CORROBORATED';r['confirmedCity']=r['parent']
 elif len(h)==1 and len(geo_to_city[h[0]])==1:r['status']='POINT_IN_OTHER_EXISTING_CITY';r['confirmedCity']=geo_to_city[h[0]][0]
 else:r['status']='PARENT_NOT_CORROBORATED'
p.write_text(json.dumps(out,separators=(',',':'))+'\n');print(collections.Counter(x['status'] for x in out),flush=True)
