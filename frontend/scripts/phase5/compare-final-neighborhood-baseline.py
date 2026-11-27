import pathlib,subprocess,tarfile,hashlib,json
R=pathlib.Path('/mnt/data');W=R/'work5';E=W/'release-evidence/phase5-final-content'
allowed={'frontend/'+x for x in ['src/content/namedAreaNetworkDecision.mjs','src/seo/cityFirstEvidence.mjs','src/data/adapters/namedLocalAreaAdapter.mjs','src/data/adapters/namedAreaSearchAdapter.mjs','src/pages/Area/NamedLocalAreaPage.jsx','src/components/research/GeographicDestinationLinks.jsx','src/components/research/ZipMappedAreaLinks.jsx','src/components/research/NeighborhoodGeographicContext.jsx','tests/phase1-567-census-2025-place-identities-2026-11-24.test.mjs','tests/phase3-neighborhood-guides.test.mjs','tests/national-named-local-areas-2026-11-23.test.mjs','tests/phase5-locked-quality.test.mjs','tests/phase3-locked-neighborhood-content.test.mjs','tests/locked-city-first-restoration.test.mjs','release-evidence/locked-city-first-restoration/SOURCE_REVIEW_QA.json']}
source_archive=R/'FIN_CITY_FIRST_PHASE5_SOURCE.tar.zst'
p=subprocess.Popen(['zstd','-dc',str(source_archive)],stdout=subprocess.PIPE);known=set();changes=[];missing=[];unexpected=[];protected=0;unchanged=0;data_shards=0;original_peers_preserved=0;new_peers=0;raw_label_exclusions=0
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
    for k,v in b['areas'].items():
     orig=a['areas'][k]['research'];curr=v['research'];old=orig.get('phase5PeerComparison');active=curr.get('phase5PeerComparison');prior=curr.get('phase5PriorPeerComparison')
     if old and old!=active:assert prior==old,(n,k);original_peers_preserved+=1
     if active and active!=old:new_peers+=1
     curr.pop('phase5PriorPeerComparison',None)
     if old:curr['phase5PeerComparison']=old
     else:curr.pop('phase5PeerComparison',None)
    assert a==b,n;data_shards+=1
   elif n=='frontend/public/data/seo/locked-city-first-manifest.json':
    a=json.loads(data);b=json.loads(now);a_eligible=set(a.pop('sourceReviewEligiblePaths'));b_eligible=set(b.pop('sourceReviewEligiblePaths'));a.pop('sourceReviewCounts');b.pop('sourceReviewCounts');assert a==b;assert b_eligible<=a_eligible
    held={line.split(',')[0].strip('"') for line in (E/'UNNAMED_GIS_RECORDS.csv').read_text().splitlines()[1:]};assert a_eligible-b_eligible==held;raw_label_exclusions=len(held)
   elif n not in allowed:unexpected.append(n)
  if n!='frontend/public/data/seo/locked-city-first-manifest.json' and n.startswith(('frontend/public/data/markets/','frontend/public/data/commercial','frontend/public/data/offers/','frontend/public/data/providers/','frontend/public/data/seo/','frontend/src/components/providers/','frontend/src/components/checkout/','frontend/public/signal/','backend/','netlify/')):protected+=1;assert equal,n
assert p.wait()==0
extra=sorted('frontend/'+str(f.relative_to(W)) for f in W.rglob('*') if f.is_file() and 'frontend/'+str(f.relative_to(W)) not in known and '__pycache__' not in str(f))
r={'baseline':source_archive.name,'unchanged':unchanged,'changed':changes,'modifiedNeighborhoodShards':data_shards,'oldPeerComparisonsPreservedInSource':original_peers_preserved,'newPeerComparisons':new_peers,'rawLabelSourceReviewExclusions':raw_label_exclusions,'new':extra,'missing':missing,'unexpectedChanges':unexpected,'protectedFilesCompared':protected};(E/'BASELINE_COMPARISON.json').write_text(json.dumps(r,indent=2)+'\n');print({k:len(v) if isinstance(v,list) and k not in ('missing','unexpectedChanges') else v for k,v in r.items()});assert not missing and not unexpected
