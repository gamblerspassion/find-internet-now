import pathlib,subprocess,tarfile,hashlib,json
R=pathlib.Path('/mnt/data');W=R/'work5';E=W/'release-evidence/phase5-locked-quality'
allowed={'frontend/'+x for x in ['src/components/research/CityZipDeepDive.jsx','src/pages/Area/NamedLocalAreaPage.jsx','src/pages/Area/AreaPages.jsx']}
p=subprocess.Popen(['zstd','-dc',str(R/'FIN_CITY_FIRST_PHASE4_COMPLETE_SOURCE.tar.zst')],stdout=subprocess.PIPE);known=set();changes=[];missing=[];unexpected=[];protected=0;unchanged=0;additive=0;peer=0;speed=0
with tarfile.open(fileobj=p.stdout,mode='r|') as t:
 for m in t:
  if not m.isfile():continue
  n=m.name.removeprefix('./');known.add(n);f=W/n.removeprefix('frontend/') if n.startswith('frontend/') else R/n;data=t.extractfile(m).read()
  if not f.is_file():missing.append(n);continue
  now=f.read_bytes();equal=hashlib.sha256(data).digest()==hashlib.sha256(now).digest()
  if equal:unchanged+=1
  else:
   changes.append(n)
   if n.startswith('frontend/public/data/phase3-neighborhoods/by-city/'):
    a=json.loads(data);b=json.loads(now)
    for v in b['areas'].values():
     if v['research'].pop('phase5PeerComparison',None):peer+=1
    assert a==b,n;additive+=1
   elif n.startswith('frontend/public/data/city-zip-deepdives/'):
    a=json.loads(data);b=json.loads(now)
    for slug,c in b['cities'].items():
     for i,r in enumerate(c['zips']):
      old=a['cities'][slug]['zips'][i]
      if 'speeds' not in old and r.pop('speeds',None):speed+=1
    assert a==b,n;additive+=1
   elif n not in allowed:unexpected.append(n)
  if n.startswith(('frontend/public/data/markets/','frontend/public/data/commercial','frontend/public/data/offers/','frontend/public/data/providers/','frontend/public/data/seo/','frontend/src/components/providers/','frontend/src/components/checkout/','frontend/public/signal/','backend/','netlify/')):protected+=1;assert equal,n
assert p.wait()==0
extra=sorted('frontend/'+str(f.relative_to(W)) for f in W.rglob('*') if f.is_file() and 'frontend/'+str(f.relative_to(W)) not in known and '__pycache__' not in str(f))
r={'unchanged':unchanged,'changed':changes,'additiveDataShards':additive,'peerRecordsAdded':peer,'speedPacketsAdded':speed,'new':extra,'missing':missing,'unexpectedChanges':unexpected,'protectedFilesCompared':protected};(E/'BASELINE_COMPARISON.json').write_text(json.dumps(r,indent=2)+'\n');print({k:len(v) if isinstance(v,list) and k not in ('missing','unexpectedChanges') else v for k,v in r.items()});assert not missing and not unexpected
