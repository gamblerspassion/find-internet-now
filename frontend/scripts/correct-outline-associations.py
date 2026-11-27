"""Correct pinned context using actual same-state ZCTA polygons; no invented geometry."""
import collections,gzip,json,math,pathlib,functools,re,unicodedata
from shapely.geometry import shape,Point
from shapely.strtree import STRtree
ROOT=pathlib.Path(__file__).resolve().parents[1]; PUBLIC=ROOT/'public'; REG=PUBLIC/'zip-map/phase3/registry'
FILES=sorted(REG.rglob('*.json.gz')); docs={p:json.loads(gzip.decompress(p.read_bytes())) for p in FILES}; records={('zip:'+k if k.isdigit() else k):r for d in docs.values() for k,r in d.items()}
def merc(y):return math.degrees(math.asinh(math.tan(math.radians(max(-85.05112878,min(85.05112878,y))))))
def inv(y):return math.degrees(math.atan(math.sinh(math.radians(y))))
def bucket(s):
 h=2166136261
 for c in s:h=((h^ord(c))*16777619)&0xffffffff
 return f'{h%16:02x}'
@functools.lru_cache(maxsize=48)
def read(p):return json.loads(gzip.decompress(p.read_bytes()))
@functools.lru_cache(maxsize=4096)
def geom(ref,state):
 if ref.startswith('z:'):
  z=ref[2:];g=shape(read(PUBLIC/'zip-map/geo'/f'{z[:3]}.json.gz')[z]);return g,True
 g=shape(read(PUBLIC/'zip-map/phase3/geometry/regions'/state/f'{bucket(ref)}.json.gz')[ref]['geometry']);return g,False
by=collections.defaultdict(list)
for key,r in records.items():
 if key.startswith('zip:') and r['kind']=='ZIP boundary':
  g,_=geom(r['refs'][0],r['state']);by[r['state']].append((key,g,r))
trees={s:STRtree([x[1] for x in rows]) for s,rows in by.items()}
def point_for(r,is_zip):
 x,y=r['labelPoint'];return Point(x,inv(y) if is_zip else y)
def anchor_in(r,g,is_zip):
 p=g.representative_point();return [p.x,merc(p.y) if is_zip else p.y]
def normalized(s):return re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()).strip('-')
changes=[]; stats=collections.Counter();changed=set()
for f,d in docs.items():
 for k,r in d.items():
  key='zip:'+k if k.isdigit() else k
  if r['kind']=='State area' and key.startswith('zip:'):
   name=r['name'].split(' — ',1)[-1].rsplit(',',1)[0]; city=records.get('city:'+r['state']+':'+normalized(name))
   if city and city['kind']!='State area':
    old=r['refs'][0];r.update(refs=city['refs'],bounds=city['bounds'],labelPoint=city['labelPoint'],kind='Local area',basis='same-state exact locality-name context (not ZIP boundary)',pin=False);changes.append({'key':key,'old':old,'new':r['refs'][0],'action':'matched locality context'});changed.add(f);stats['state_to_locality']+=1
   else:stats['state_context_unresolved']+=1
   continue
  if not r.get('pin'):continue
  g,is_zip=geom(r['refs'][0],r['state']);p=point_for(r,is_zip)
  if g.covers(p):continue
  stats['outside_before']+=1;old=r['refs'][0];lon,lat=r['point'];loc=Point(lon,lat);tree=trees.get(r['state']);rows=by.get(r['state'],[])
  matches=[] if tree is None else [rows[int(i)] for i in tree.query(loc,predicate='covered_by')]
  if r['kind']!='ZIP boundary' and matches:
   _,newg,new=min(matches,key=lambda x:(x[1].area,x[0]));r.update(refs=new['refs'],bounds=new['bounds'],labelPoint=[lon,merc(lat)],basis='same-state ZCTA containing source location (local context, not exact postal boundary)');action='containing source ZIP context';stats['reassociated']+=1
  else:
   r['labelPoint']=anchor_in(r,g,is_zip);r['pin']=False;r['pinReview']='Source point outside available outline; geographic label only until independent point evidence';action='outline retained; unsupported pin omitted';stats['pin_omitted']+=1
  changed.add(f);changes.append({'key':key,'old':old,'new':r['refs'][0],'action':action})
for f in changed:f.write_bytes(gzip.compress(json.dumps(docs[f],ensure_ascii=False,separators=(',',':')).encode(),compresslevel=9,mtime=0))
remaining=[];pins=0
for key,r in records.items():
 if r.get('pin'):
  pins+=1;g,z=geom(r['refs'][0],r['state']);
  if not g.covers(point_for(r,z)):remaining.append(key)
report={'records':len(records),'pins':pins,'counts':dict(stats),'outside_pins_after':remaining,'changed_shards':len(changed),'changes':changes}
output=ROOT/'release-evidence/corrective';output.mkdir(parents=True,exist_ok=True);(output/'outline-associations.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items() if k!='changes'},indent=2));assert not remaining
