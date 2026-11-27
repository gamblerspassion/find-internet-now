import pathlib,tarfile,sys,hashlib,zipfile,subprocess,glob,json,re
R=pathlib.Path('/mnt/data'); W=R/'work5'
def protected(p):
 return p.startswith(('public/data/markets/','public/data/commercial-candidates/','public/data/commercial/','public/data/offers/','public/data/providers/','public/data/provider-cities/','public/data/provider-states/','public/signal/','src/components/checkout/','src/components/providers/','src/data/providers/','src/pages/Provider','src/pages/Compare/')) or bool(re.match(r'src/(?:content|data/adapters)/(?:provider|commercial|offer|partner|cityPartner|territory|spectrum)',p,re.I))
def hashb(b):return hashlib.sha256(b).hexdigest()
h={};parts=sorted(glob.glob(str(R/'files/FIN_PHASE1_517PASS_FULL_WEBSITE_SOURCE_2026-11-24.tar.zst.part*.bin')))
# zstd stream from concatenated binary parts; only record protected members.
p1=subprocess.Popen(['cat',*parts],stdout=subprocess.PIPE);p2=subprocess.Popen(['zstd','-dc'],stdin=p1.stdout,stdout=subprocess.PIPE);p1.stdout.close()
with tarfile.open(fileobj=p2.stdout,mode='r|') as tar:
 for m in tar:
  p=m.name.removeprefix('./');
  if m.isfile() and protected(p):h[p]=hashb(tar.extractfile(m).read())
assert p2.wait()==0 and p1.wait()==0
for name in ['FIN_CONSOLIDATED_CUMULATIVE_SOURCE_PATCH.zip','FIN_DISCOVERY_SEO_UPDATE_PATCH.zip','FIN_MARKET_RESEARCH_SEO_UPDATE.zip']:
 with zipfile.ZipFile(R/name) as z:
  for info in z.infolist():
   p=info.filename.removeprefix('frontend/');
   if not info.is_dir() and protected(p):h[p]=hashb(z.read(info))
changed=[p for p,v in h.items() if not (W/p).is_file() or hashb((W/p).read_bytes())!=v]
actual={str(p.relative_to(W)) for p in W.rglob('*') if p.is_file() and protected(str(p.relative_to(W)))}
extra=sorted(actual-set(h));out={'protected_files':len(h),'unchanged':len(h)-len(changed),'changed_or_missing':changed,'additional_protected_paths':extra,'baseline':'517-test base with saved consolidated, discovery and market-research patches applied'}
print(json.dumps(out,indent=2));(W/'release-evidence/locked-city-first-restoration/PROTECTED_SOURCE_COMPARISON.json').write_text(json.dumps(out,indent=2)+'\n');assert not changed and not extra
