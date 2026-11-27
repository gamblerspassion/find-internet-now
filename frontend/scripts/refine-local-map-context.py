"""Recover useful local camera and ZIP context without inventing boundaries.
Uses only existing route-identified associations and same-state ZIP index records.
"""
import collections,gzip,json,math,re,unicodedata
from pathlib import Path
F=Path(__file__).resolve().parents[1]; P=F/'public'; D=P/'data'; R=P/'signal/assets/region-ids/route-frames'
def read(p):return json.loads(p.read_text()) if p.exists() else {}
def save(p,v):p.write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')))
def valid(c):return isinstance(c,list) and len(c)==2 and all(isinstance(x,(int,float)) and math.isfinite(x) for x in c) and abs(c[0])<=180 and abs(c[1])<=85
def bb(b):return isinstance(b,list) and len(b)==4 and all(isinstance(x,(int,float)) and math.isfinite(x) for x in b) and b[0]<b[2] and b[1]<b[3] and b[2]-b[0]<180
def slug(s):return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode()).strip('-')
def distance(a,b):return math.hypot((a[0]-b[0])*math.cos(math.radians((a[1]+b[1])/2)),a[1]-b[1])*111.2
zips={}; shapes=set()
for p in (P/'zip-map/zip-index').glob('*.json.gz'):
 with gzip.open(p,'rt') as f:zips.update(json.load(f))
for p in (P/'zip-map/geo').glob('*.json.gz'):
 with gzip.open(p,'rt') as f:shapes.update(z for z,g in json.load(f).items() if g.get('type') in ('Polygon','MultiPolygon') and g.get('coordinates'))
bycity=collections.defaultdict(list)
for z,r in zips.items():
 if len(r)>=5 and valid(r[4]):bycity[(r[1],slug(r[0] or ''))].append(z)
manifest=read(D/'seo/locked-city-first-manifest.json'); counts=collections.Counter(); changes=[]
def context(old,zs,st,basis,preferred=None):
 zs=list(dict.fromkeys(z for z in zs if isinstance(z,str) and z in zips and zips[z][1]==st and valid(zips[z][4])))
 if not zs:return None
 anchor=old.get('center') if valid(old.get('center')) else zips[preferred][4] if preferred in zs else zips[zs[0]][4]
 zs.sort(key=lambda z:(distance(anchor,zips[z][4]),z))
 # Keep useful local scope; do not zoom out to distant/disjoint historic associations.
 close=[z for z in zs if distance(anchor,zips[z][4])<=40]
 if old.get('kind')=='point' and not close:return None
 zs=close[:5] or zs[:1]
 outlines=[z for z in zs if z in shapes and zips[z][2]=='zcta' and bb(zips[z][3]) and (old.get('kind')!='point' or distance(anchor,zips[z][4])<=20)]
 if outlines:
  b=[min(zips[z][3][0] for z in outlines),min(zips[z][3][1] for z in outlines),max(zips[z][3][2] for z in outlines),max(zips[z][3][3] for z in outlines)]
  if old.get('kind')=='point':b=[min(b[0],anchor[0]),min(b[1],anchor[1]),max(b[2],anchor[0]),max(b[3],anchor[1])]
  return {'kind':'zcta-list','zips':outlines,'bounds':b,'center':[(b[0]+b[2])/2,(b[1]+b[3])/2],'basis':basis,**({'localityPoint':anchor} if old.get('kind')=='point' else {})}
 if old.get('kind')=='point':return None
 return {'kind':'point','center':zips[zs[0]][4],'zoom':11,'basis':basis,'contextZip':zs[0]}
for p in sorted(R.glob('*.json')):
 st=p.stem;d=read(p);over=read(D/f'overviews/cities_by_state/{st}.json').get('cities',{});guides={}
 for folder in ['phase2-additional-guides','phase2-census-guides']:guides.update(read(D/f'{folder}/{st}.json').get('cities',{}))
 for city,old in d['cities'].items():
  if old.get('kind') not in ('unavailable','point'):continue
  o=over.get(city) or guides.get(city,{}).get('overview',{});assoc=[z.get('zip') if isinstance(z,dict) else z for z in o.get('zips',[])];assoc+=bycity.get((st,city),[])
  r=context(old,assoc,st,'route-associated ZIP location')
  if r:d['cities'][city]=r;changes.append([f'/internet/{st.lower()}/{city}',old['kind'],r['kind']])
 drafts={}
 for folder in ['phase3-neighborhoods','named-local-areas']:
  for f in (D/f'{folder}/by-city'/st).glob('*.json'):
   doc=read(f);parent=doc.get('citySlug',f.stem)
   for s,v in doc.get('areas',{}).items():
    a=v.get('draft') if folder=='phase3-neighborhoods' else v
    if a and a.get('state')==st and a.get('parentCitySlug')==parent and a.get('slug')==s:drafts[parent+'/'+s]=a
 for key,old in d['areas'].items():
  if old.get('kind') not in ('unavailable','point'):continue
  a=drafts.get(key,{}) or {};i=a.get('phase1Identity') or {};verified=i.get('verifiedSourcePointZctas') or i.get('originalPointContainedZctas') or []; assoc=a.get('associatedZips') or [];preferred=i.get('verifiedNeighborhoodPrimaryZcta')
  r=context(old,list(verified)+list(assoc),st,'verified locality point and associated ZIP' if old.get('kind')=='point' else 'source-associated ZIP context (locality boundary unavailable)',preferred)
  if r:d['areas'][key]=r;changes.append([f'/internet/{st.lower()}/{key.replace("/","/areas/",1)}',old['kind'],r['kind']])
 save(p,d)
# Reconcile locked route families, not arbitrary draft count.
frames={p.stem:read(p) for p in R.glob('*.json')}; results={};remaining=[]
for family in ('city','neighborhood','provider_city','provider_state','zip'):
 c=collections.Counter()
 for path in manifest['familyPaths'][family]:
  s=path.split('/');r={}
  if family=='zip':
   row=zips.get(s[-1]);kind='zcta' if row and row[2]=='zcta' and s[-1] in shapes and bb(row[3]) else 'point' if row and valid(row[4]) else 'unavailable'
  else:
   d=frames.get(s[-1].upper() if family=='provider_state' else s[2].upper(),{});r=d.get('stateFrame',{}) if family=='provider_state' else d.get('areas',{}).get(s[3]+'/'+s[-1],{}) if family=='neighborhood' else d.get('cities',{}).get(s[3],{});kind=r.get('kind','unavailable')
  c[kind]+=1
  if kind=='unavailable':remaining.append(path)
 results[family]=dict(c)
report={'schema':'fin-local-context-audit-v1','counts':results,'changes':changes,'remainingUnavailable':remaining,'scope':'ZIP context is not a municipal or neighborhood boundary; point views do not imply coverage. Source-level only.'};save(F/'reports/FIN_LOCAL_CONTEXT_REFINEMENT_2026-11-25.json',report)
print(json.dumps({'counts':results,'changed':len(changes),'remainingUnavailable':len(remaining)},indent=2))
