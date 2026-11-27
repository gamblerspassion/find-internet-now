import json,pathlib,collections,re,csv
D=pathlib.Path('public/data'); J=lambda p:json.loads((D/p).read_text()); m=J('seo/locked-city-first-manifest.json'); routes={}; errors=[]; counts=collections.Counter(); links=collections.Counter(); missing=collections.defaultdict(list); source=lambda p:routes.setdefault(p,1)
lookup=J('lookup/locations.json')['zips']; zips={r['zip']:r for r in lookup};
for z in zips:source('/zip/'+z)
for f in (D/'markets').glob('*.json'):
 if not re.fullmatch(r'\d{3}',f.stem):continue
 for z,r in json.loads(f.read_text())['markets'].items():
  counts['market_rows']+=1
  if z not in zips:errors.append(('market_not_in_lookup',z))
for f in (D/'overviews/states').glob('*.json'):source('/internet/'+f.stem.lower())
for r in lookup:
 slug=re.sub('^-|-$','',re.sub('[^a-z0-9]+','-',r['city'].lower().replace('&','and')));source('/internet/'+r['state'].lower()+'/'+slug)
for f in (D/'overviews/cities_by_state').glob('*.json'):
 for s,c in json.loads(f.read_text())['cities'].items():source('/internet/'+f.stem.lower()+'/'+s)
for folder in ['phase2-census-guides','phase2-additional-guides']:
 for f in (D/folder).glob('*.json'):
  for s,c in json.loads(f.read_text())['cities'].items():
   if c.get('newOverview') and c.get('overview'):source('/internet/'+f.stem.lower()+'/'+s)
areas={}
for folder in ['named-local-areas','phase3-neighborhoods']:
 for f in (D/folder/'by-city').glob('*/*.json'):
  for s,a in json.loads(f.read_text())['areas'].items():
   if folder=='phase3-neighborhoods':a=a.get('draft')
   if a and a.get('parentCitySlug')==f.stem and a.get('state')==f.parent.name and a.get('slug')==s:
    p=f'/internet/{f.parent.name.lower()}/{f.stem}/areas/{s}';source(p);areas[p]=a
brands=J('providers/consumer-brands.json')['brands']; reg=J('providers/registry.json')['providers']; pi=J('providers/market-zip-index.json')['providers'];
for b in set(reg)|{b for b,v in brands.items() if any(op in reg and op in pi for op in v['operator_ids'])}:source('/providers/'+b)
for f in (D/'provider-cities').glob('??.json'):
 for s,c in json.loads(f.read_text())['cities'].items():
  for b,r in c['brands'].items():
   if b=='spectrum' and (f.stem!='OH' or not set(r.get('reported_zips',[]))):continue
   source(f'/internet/{f.stem.lower()}/{s}/{b}')
for f in (D/'provider-states').glob('??.json'):
 for b,r in json.loads(f.read_text())['providers'].items():
  if b=='spectrum' and f.stem!='OH':continue
  source(f'/providers/{b}/{f.stem.lower()}')
for b in brands:
 for c in brands:
  if b!=c:source(f'/compare/{b}-vs-{c}')
for p in ['/','/find','/explore','/providers','/compare','/research','/technology','/about','/how-it-works','/methodology','/contact','/privacy','/terms','/moving','/lower-bill','/disconnected']+[f'/technology/{t}' for t in ['fiber','cable','fixed-wireless','dsl','satellite']]+['/research/'+r['slug'] for r in J('research/index.json')['articles']]:source(p)
for family,paths in m['familyPaths'].items():
 for p in paths:
  counts['planned:'+family]+=1
  if p not in routes:missing['planned:'+family].append(p)
# audit actual navigation rows, not historical aliases deliberately retained but hidden.
def link(family,p):
 if not isinstance(p,str) or not p.startswith('/'):return
 links[family]+=1
 if p.split('?')[0].rstrip('/') not in routes and p!='/':missing[family].append(p)
for f in (D/'national-city-first/state-city-directories').glob('*.json'):
 j=json.loads(f.read_text())
 for k in ['cities','phase2DraftCities','phase2AdditionalDraftCities']:
  for c in j.get(k,[]):link('state_directory',c.get('url'))
for f in (D/'lookup/phase2-city-search').glob('*.json'):
 for c in json.loads(f.read_text())['cities']:link('city_search',c.get('url'))
for folder in ['named-local-areas','phase3-neighborhoods']:
 for f in (D/folder/'state-city-index').glob('*.json'):
  for rows in json.loads(f.read_text())['cities'].values():
   for r in rows:link(folder+':city_index',r.get('url'))
 for f in (D/folder/'search-initial').glob('*.json'):
  j=json.loads(f.read_text());
  for k,v in j.items():
   if isinstance(v,list):
    for r in v:link(folder+':search',r.get('url'))
 for f in (D/folder/'zip-candidate-index').glob('*.json'):
  for rows in json.loads(f.read_text())['zipCandidates'].values():
   for r in rows:link(folder+':zip_candidates',r.get('url'))
for f in (D/'lookup/verified-zip-area-links').glob('*.json'):
 for z,rows in json.loads(f.read_text())['zipAreas'].items():
  for r in rows:link('verified_zip_area_links',r.get('url'))
for p,a in areas.items():link('named_area_parents',a.get('parentCityUrl'))
result={'route_sources':len(routes),'counts':dict(counts),'links_checked':dict(links),'missing_counts':{k:len(v) for k,v in missing.items()},'missing_distinct':{k:len(set(v)) for k,v in missing.items()},'missing':{k:sorted(set(v)) for k,v in missing.items()},'market_errors':errors}; print(json.dumps(result,indent=2)); raise SystemExit(bool(errors or missing))
