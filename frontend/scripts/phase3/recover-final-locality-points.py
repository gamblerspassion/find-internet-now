#!/usr/bin/env python3
"""Recover original named locality points and test their parent/ZIP independently.
Does not change identity, map, commercial input, or canonical route records."""
import csv,json,collections,math
from pathlib import Path
from functools import lru_cache
import pyogrio
from shapely.geometry import shape,Point
from pyproj import Transformer
R=Path(__file__).resolve().parents[2]; D=R/'public/data'; E=R/'release-evidence/final-content-qualification'
@lru_cache(maxsize=80)
def read(p):return json.loads(p.read_text()) if p.exists() else {}
legacy=collections.defaultdict(list)
for x in read(R/'research_inputs/phase1/legacy_neighborhood_name_records_19251.json'):legacy[x['st'],x['s']].append(x)
plan=read(D/'seo/locked-city-first-manifest.json'); cities=set(plan['familyPaths']['city']); geo_to_city=collections.defaultdict(list)
for p in (R/'public/signal/assets/region-ids/cities').glob('*.json'):
 for slug,g in read(p)['cities'].items():
  u=f'/internet/{p.stem.lower()}/{slug}'
  if u in cities:geo_to_city[str(g)].append(u)
T=Transformer.from_crs(4326,3857,always_xy=True)
@lru_cache(maxsize=64)
def boundaries(prefix):return read(R/f'public/signal/assets/boundaries/by-prefix/{prefix}.json').get('geometries',{})
queue=[x for x in csv.DictReader((E/'ORIGINAL_1162_HOLDS.csv').open()) if 'HISTORICAL_ZIP_CONTEXT_ONLY' in x['reason']];assert len(queue)==766
out=[];groups=collections.defaultdict(list)
for row in queue:
 u=row['route']; _,_,s,c,_,slug=u.split('/'); st=s.upper(); f=D/f'phase3-neighborhoods/by-city/{st}/{c}.json';e=read(f)['areas'][slug];a=read(D/f'named-local-areas/by-city/{st}/{c}.json').get('areas',{}).get(slug) or e['draft']; parent='/'.join(u.split('/')[:4]); pgeo=read(R/f'public/signal/assets/region-ids/cities/{st}.json').get('cities',{}).get(c,'')
 matches=[x for x in legacy[st,slug] if x['n'].casefold()==a['name'].casefold() and set(x['z'])&set(a['associatedZips'])]; r=dict(route=u,name=a['name'],state=st,parent=parent,parentGeoid=pgeo,point=None,zip=None,containingPlaces=[],confirmedCity=None,status='NO_UNIQUE_HISTORICAL_NAME_MATCH')
 if len(matches)==1:
  m=matches[0];xy=[m.get('lng'),m.get('lat')];r['legacySourceId']=f'{st.lower()}/{slug}'
  if all(isinstance(v,(float,int)) and math.isfinite(v) for v in xy) and -180<=xy[0]<=180 and -85<=xy[1]<=85 and xy!=[0,0]:
   r['point']=xy; point=Point(*xy); zips=[z for z in sorted(set(m['z'])&set(a['associatedZips'])) if z in boundaries(z[:3]) and shape(boundaries(z[:3])[z]).covers(point)]
   r['status']='POINT_NOT_IN_ORIGINAL_ASSOCIATED_ZCTA' if len(zips)!=1 else 'PENDING_PARENT_CHECK';r['zip']=zips[0] if len(zips)==1 else None
   if r['zip']:groups[parent].append(r)
 out.append(r)
for parent,rows in sorted(groups.items()):
 for r in rows:
  x,y=T.transform(*r['point']);pt=Point(x,y)
  gdf=pyogrio.read_dataframe(str(R/'public/signal/assets/tiles/place.pmtiles'),bbox=(x-150,y-150,x+150,y+150))
  # Avoid classifying points at simplified tile boundaries: require a polygon interior.
  hits=sorted({str(g.geoid) for g in gdf.itertuples() if g.geometry is not None and g.geometry.contains(pt) and len(str(g.geoid))==7})
  r['containingPlaces']=hits
  if r['parentGeoid'] and hits==[str(r['parentGeoid'])]:r['status']='PARENT_AND_ORIGINAL_ZCTA_CORROBORATED';r['confirmedCity']=parent
  elif len(hits)==1 and len(geo_to_city[hits[0]])==1:r['status']='POINT_IN_OTHER_EXISTING_CITY';r['confirmedCity']=geo_to_city[hits[0]][0]
  else:r['status']='PARENT_NOT_CORROBORATED'
(E/'RECOVERED_LOCALITY_POINT_AUDIT.json').write_text(json.dumps(out,separators=(',',':'))+'\n');print(collections.Counter(x['status'] for x in out),flush=True)
