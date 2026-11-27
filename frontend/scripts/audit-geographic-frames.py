"""Rebuild exact route frames from the bundled Census map tiles and local source assets.
No synthetic municipality/neighborhood polygons. ZIP associations are context only.
"""
import collections,gzip,hashlib,json,math,sys
from pathlib import Path
from importlib.machinery import SourceFileLoader
F=Path(__file__).resolve().parents[1]; P=F/'public'; D=P/'data'; A=P/'signal/assets'; I=A/'region-ids'; OUT=I/'route-frames'; OUT.mkdir(exist_ok=True)
def read(p,default=None):
 try:return json.loads(p.read_text())
 except FileNotFoundError:return default if default is not None else {}
def save(p,o):p.write_text(json.dumps(o,separators=(',',':'),ensure_ascii=False))
def valid(c):return isinstance(c,list) and len(c)==2 and all(isinstance(x,(int,float)) and math.isfinite(x) for x in c) and abs(c[0])<=180 and abs(c[1])<=85
def bounds(b):return isinstance(b,list) and len(b)==4 and all(isinstance(x,(int,float)) and math.isfinite(x) for x in b) and b[0]<b[2] and b[1]<b[3] and b[2]-b[0]<180
def frame(b):
 if not bounds(b):return None
 shift=360*math.floor(((b[0]+b[2])/2+180)/360);b=[b[0]-shift,b[1],b[2]-shift,b[3]]
 return {'bounds':b,'center':[(b[0]+b[2])/2,(b[1]+b[3])/2]}
def point(c):return {'center':c,'zoom':12} if valid(c) else None
def polygon_bounds(g):
 if not isinstance(g,dict) or g.get('type') not in ('Polygon','MultiPolygon'):return None
 def points(x):
  if isinstance(x,list) and len(x)>=2 and isinstance(x[0],(float,int)) and isinstance(x[1],(float,int)):yield x[:2]
  elif isinstance(x,list):
   for y in x:yield from points(y)
 xy=list(points(g.get('coordinates',[])))
 if not xy or not all(valid(c) for c in xy):return None
 return frame([min(x[0] for x in xy),min(x[1] for x in xy),max(x[0] for x in xy),max(x[1] for x in xy)])
manifest=read(D/'seo/locked-city-first-manifest.json'); families=manifest['familyPaths']; states=read(I/'states.json')['fips']; state_cams=read(A/'official-cameras/states.json')['by_abbr']
if len(sys.argv)>1:places=read(Path(sys.argv[1]))
else:places=SourceFileLoader('place_frames',str(F/'scripts/extract-place-tile-frames.py')).load_module().collect(A/'tiles/place.pmtiles')
place_ids=set(read(F/'release-evidence/phase1-national/PMTILES_2025_PLACE_IDS.json')['geoids']);zip_records={};zip_shapes=set()
for p in (P/'zip-map/zip-index').glob('*.json.gz'):
 with gzip.open(p,'rt') as h:zip_records.update(json.load(h))
for p in (P/'zip-map/geo').glob('*.json.gz'):
 with gzip.open(p,'rt') as h:zip_shapes.update(z for z,g in json.load(h).items() if g.get('type') in ('Polygon','MultiPolygon') and g.get('coordinates'))
lookup=read(D/'lookup/locations.json')['zips']; lookupz={r['zip']:r for r in lookup}; zcams={}
for p in (A/'official-cameras/by-prefix').glob('*.json'):zcams.update(read(p).get('cameras',{}))
allowed={'CDND_CITY_DEFINED','MUNICIPAL_GIS_OFFICIAL','CDND_ASSOCIATION_BOUNDARY','CDND_HOA_BOUNDARY'}; statuses={'VERIFIED_OFFICIAL_POLYGON','VERIFIED_SOURCE_POLYGON_WITH_LIMITED_SCOPE'}
geomcache={}; results={}; audit={}; issues=[]
for st,fips in states.items():
 city_ids=read(I/f'cities/{st}.json').get('cities',{});zctas=read(I/f'city-zcta-ids/{st}.json').get('cities',{});overviews=read(D/f'overviews/cities_by_state/{st}.json').get('cities',{});guides={}
 for folder in ['phase2-additional-guides','phase2-census-guides']:guides.update(read(D/f'{folder}/{st}.json').get('cities',{}))
 for canonical,alias,geoid in {'MO':[('o-fallon','ofallon','2954074')],'ID':[('coeur-d-alene','coeur-dalene','1616750')]}.get(st,[]):
  if alias in guides and guides[alias].get('geoid')==geoid:guides.setdefault(canonical,guides[alias])
 areas=read(I/f'official-areas/{st}.json');cityframes={};localframes={}
 def place(g):
  if isinstance(g,str) and g.startswith(fips) and g in place_ids and g in places:
   return {'kind':'place','geoid':g,**places[g]}
 def city(slug):
  if slug in cityframes:return cityframes[slug]
  g=guides.get(slug,{}) or {};o=overviews.get(slug,{}) or g.get('overview',{}) or {}; r=place(city_ids.get(slug)) or place(g.get('geoid'))
  if not r and st=='GA' and slug in ('augusta','macon'):
   canonical={'augusta':'augusta-richmond-county-consolidated-government-balance','macon':'macon-bibb-county'}[slug];r=place(city_ids.get(canonical))
   if r:r['scopeLabel']='Census consolidated government boundary'
  if not r:
   zs=list(zctas.get(slug) or [])+[x.get('zip') if isinstance(x,dict) else x for x in o.get('zips',[])]; zs=sorted({z for z in zs if z in zcams and z in zip_shapes and lookupz.get(z,{}).get('state')==st and bounds(zcams[z].get('bounds'))})
   if zs:
    bs=[zcams[z]['bounds'] for z in zs]; f=frame([min(x[0] for x in bs),min(x[1] for x in bs),max(x[2] for x in bs),max(x[3] for x in bs)])
    if f:r={'kind':'zcta-list','zips':zs,**f}
   if not r and point(g.get('center')):r={'kind':'point',**point(g['center']),'basis':'Census guide location'}
  cityframes[slug]=r or {'kind':'unavailable'};return cityframes[slug]
 for slug in set(city_ids)|set(overviews)|set(guides)|set(zctas):city(slug)
 for path in families['city']+families['provider_city']:
  s=path.split('/');
  if s[2].upper()==st:city(s[3])
 # Match the runtime adapter: legacy draft wins, then phase3 draft.
 drafts={}
 for folder in ['phase3-neighborhoods','named-local-areas']:
  for p in (D/f'{folder}/by-city'/st).glob('*.json'):
   doc=read(p);parent=doc.get('citySlug',p.stem)
   for slug,v in doc.get('areas',{}).items():
    a=v.get('draft') if folder=='phase3-neighborhoods' else v
    if a and a.get('state')==st and a.get('parentCitySlug')==parent and a.get('slug')==slug:drafts[(parent,slug)]=a
 for (parent,slug),a in drafts.items():
  if True:
   key=parent+'/'+slug; r=None;row=areas.get('areas',{}).get(parent,{}).get(slug); cp=areas.get('censusPlaces',{}).get(parent,{}).get(slug)
   if row and row.get('status') in statuses and row.get('authority') in allowed:
    asset=row.get('map_asset') or f'official-area-geo/{st}/{parent}/{slug}.geojson'; fp=I/asset
    if asset not in geomcache:
     d=read(fp);features=d.get('features',[]) if d.get('type')=='FeatureCollection' else [d];geomcache[asset]={(f.get('properties',{}).get('state'),f.get('properties',{}).get('parent_city_slug'),f.get('properties',{}).get('area_slug')):f for f in features}
    f=geomcache[asset].get((st,parent,slug)); bbox=polygon_bounds(f.get('geometry')) if f and f.get('properties',{}).get('source_authority')==row['authority'] else None
    if bbox:r={'kind':'neighborhood',**bbox,'authority':row['authority']}
    else:issues.append({'path':a.get('url'),'reason':'registered_boundary_asset_missing_or_invalid'})
   if not r and cp and cp.get('status')=='CENSUS_PLACE_ID_EXISTS_IN_2025_TILES':r=place(cp.get('geoid'))
   ident=a.get('phase1Identity') or {}
   if not r:
    for k in ['verifiedCensusPlaceCenter','verifiedNeighborhoodMapCenter','verifiedAssociationMapCenter']:
     if point(ident.get(k)):r={'kind':'point',**point(ident[k]),'basis':k};break
   if not r and (ident.get('safeOriginalPointCamera') is True or ident.get('verifiedSourcePointZctas')):
    pnt=a.get('legacyGeoNamePoint') or {}
    try:c=[float(pnt['lon']),float(pnt['lat'])]
    except (KeyError,TypeError,ValueError):c=None
    if point(c):r={'kind':'point',**point(c),'basis':'verified locality point'}
   localframes[key]=r or {'kind':'unavailable'}
 sf=frame(state_cams.get(st,{}).get('bounds')); sf={'kind':'state','geoid':fips,**sf} if sf else {'kind':'unavailable'}
 results[st]={'schema':'fin-route-geographic-frames-v1','state':st,'stateFrame':sf,'cities':cityframes,'areas':localframes}
 save(OUT/f'{st}.json',results[st])
for family in ['city','provider_city','provider_state','neighborhood','zip']:
 counts=collections.Counter();rows=[]
 for path in families[family]:
  s=path.split('/')
  if family=='zip':
   z=s[-1];rec=zip_records.get(z);kind='zcta' if rec and rec[2]=='zcta' and z in zip_shapes and bounds(rec[3]) else 'point' if rec and valid(rec[4]) else 'unavailable';r={'kind':kind}
  elif family=='provider_state':r=results.get(s[-1].upper(),{}).get('stateFrame',{'kind':'unavailable'})
  elif family=='neighborhood':r=results.get(s[2].upper(),{}).get('areas',{}).get(s[3]+'/'+s[-1],{'kind':'unavailable'})
  else:r=results.get(s[2].upper(),{}).get('cities',{}).get(s[3],{'kind':'unavailable'})
  counts[r['kind']]+=1
  if r['kind'] in ('unavailable','point','zcta-list'):rows.append({'path':path,'kind':r['kind']})
 audit[family]={'total':len(families[family]),'counts':dict(counts),'not_exact_boundary':rows}
audit['state']={'counts':dict(collections.Counter(r['stateFrame']['kind'] for r in results.values()))}
audit['all_lookup_zips']={'total':len(lookup),'counts':dict(collections.Counter('zcta' if (r:=zip_records.get(z['zip'])) and r[2]=='zcta' and z['zip'] in zip_shapes and bounds(r[3]) else 'point' if r and valid(r[4]) else 'unavailable' for z in lookup))}
audit['registered_polygon_issues']=issues;audit['source_candidate_sha256']=manifest['candidateSha256'];audit['place_tile_sha256']=hashlib.file_digest(open(A/'tiles/place.pmtiles','rb'),'sha256').hexdigest();audit['scope']='Asset/route validation, not browser/tile network verification.'
save(F/'reports/ROUTE_GEOGRAPHIC_FRAME_AUDIT_2026-11-25.json',audit)
print(json.dumps({k:v.get('counts') if isinstance(v,dict) and 'counts'in v else len(v) if isinstance(v,list) else v for k,v in audit.items()},indent=2))
