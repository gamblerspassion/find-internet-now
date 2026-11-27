"""Repair missing geometry context using only existing verified map polygons and ZIP links."""
import collections, json, pathlib, hashlib, sys
from shapely.geometry import shape
from shapely.ops import transform
from pyproj import Transformer
R=pathlib.Path(__file__).resolve().parents[1];D=R/'public/data';G=R/'public/signal/assets';read=lambda p:json.loads(p.read_text());project=Transformer.from_crs(4326,6933,always_xy=True).transform
keys=collections.defaultdict(list); changed={}; report=[]; updates={}
for p in (D/'lookup/verified-zip-area-links').glob('*.json'):
 for z,rows in read(p)['zipAreas'].items():
  for r in rows:
   _,_,st,c,_,s=r['url'].split('/');keys[st.upper(),c].append((p,z,r,s))
def write(p,d):
 changed[str(p.relative_to(R.parent))]=hashlib.sha256(p.read_bytes()).hexdigest();p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n')
for (st,c),rows in keys.items():
 p=D/f'phase3-neighborhoods/by-city/{st}/{c}.json';doc=read(p);missing=collections.defaultdict(list)
 for file,z,r,s in rows:
  if not doc['areas'][s].get('research',{}).get('geographicContext'):missing[s].append((file,z,r))
 for s,links in missing.items():
  asset=f'official-city-neighborhoods/{st}/{c}.geojson';features=[f for f in read(G/'region-ids'/asset)['features'] if f['properties'].get('area_slug')==s];assert len(features)==1,(st,c,s)
  f=features[0];props=f['properties'];g=shape(f['geometry']);g=g if g.is_valid else g.buffer(0);g=transform(project,g);area=g.area/1e6;inter=[]
  for file,z,r in links:
   zg=shape(read(G/f'boundaries/by-prefix/{z[:3]}.json')['geometries'][z]);zg=zg if zg.is_valid else zg.buffer(0);a=g.intersection(transform(project,zg)).area/1e6;assert a>0,(s,z);pct=round(100*a/area,4);assert abs(pct-r['sharePct'])<.1,(s,z,pct,r['sharePct']);inter.append({'zip':z,'areaSqKm':round(a,5),'sharePct':pct});updates[file,z,r['url']]=pct
  inter.sort(key=lambda x:-x['sharePct']);doc['areas'][s]['research']['geographicContext']={'schema':'fin-area-geographic-context-v1','areaSqKm':round(area,5),'scope':'MAPPED_NEIGHBORHOOD_ZCTA','sourceAuthority':props['source_authority'],'sourceUrl':props['source_url'],'geometryAsset':asset,'featureSlug':s,'zipBoundaryBasis':'2020 Census cartographic ZCTA polygons; recalculated in EPSG:6933','zipIntersections':inter,'missingZipPolygons':[],'measurement':'POLYGON_AREA_ONLY_NOT_HOUSEHOLDS_OR_SERVICEABILITY','commercialQualificationUnchanged':True};report.append({'state':st,'city':c,'area':s,'intersections':inter})
 if missing:write(p,doc)
for p in {k[0] for k in updates}:
 d=read(p)
 for z,rows in d['zipAreas'].items():
  for r in rows:
   if (p,z,r['url']) in updates:r['sharePct']=updates[p,z,r['url']]
 write(p,d)
print(json.dumps({'repairs':report,'before_sha256':changed},indent=2))
