import json,csv,pathlib,collections,hashlib,unicodedata,re
R=pathlib.Path(__file__).resolve().parents[2];F=R/'frontend';D=F/'public/data'; E=F/'release-evidence'; read=lambda p:json.loads(p.read_text()); before={};changes={}
def write(p,d):
 k=str(p.relative_to(R));before[k]=hashlib.sha256(p.read_bytes()).hexdigest() if p.exists() else None;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n')
plan=read(D/'seo/locked-city-first-manifest.json');planned=set(plan['familyPaths']['city']);ids=set(read(E/'phase1-national/PMTILES_2025_PLACE_IDS.json')['geoids']);towns={x['candidate_route'].replace("'",''):x for x in csv.DictReader((E/'phase1-national/ADDITIONAL_TOWN_2025_MAP_TILE_STATUS.csv').open())};guides={};restored=[];stable=set()
for p in sorted((D/'phase2-additional-guides').glob('*.json')):
 d=read(p);st=d['state'];index=read(F/f'public/signal/assets/region-ids/cities/{st}.json')['cities'];dirty=False
 for slug,a in d['cities'].items():
  route=f'/internet/{st.lower()}/{slug}';guides[route]=a
  if a.get('identityContext') or a.get('independentPlaceReclassification'):continue
  t=towns[route];g=a['geoid'];assert g==t['2025_tile_matches']==t['census_2020_geoids']==index[slug] and g in ids and route in planned
  stable.add(route)
  if not a.get('geometryIdentity'):
   a['geometryIdentity']='STABLE_2020_2025_CENSUS_GEOID';restored.append(route);dirty=True
 if dirty:write(p,d)
assert len(stable)==1258 and len(restored)==259
for p in (D/'phase2-census-guides').glob('*.json'):
 d=read(p)
 for slug,a in d['cities'].items():guides[f'/internet/{d["state"].lower()}/{slug}']=a
# Existing search entries are retained, including historical research-only entries. Restore every missing planned directory link, without publishing anything.
search=D/'lookup/phase2-city-search'; docs={p.stem:read(p) for p in search.glob('*.json')};existing={r['url']:r for d in docs.values() for r in d['cities']};missing=[];adjusted=[];dirty=set();directory=set()
for p in (D/'national-city-first/state-city-directories').glob('*.json'):
 d=read(p)
 for k in ['phase2DraftCities','phase2AdditionalDraftCities']:
  for r in d.get(k,[]):
   url=r['url'];directory.add(url);assert url in planned and url in guides
   if url in existing:continue
   name=r['name'];key=unicodedata.normalize('NFKD',name).encode('ascii','ignore').decode().lower()[0];assert re.fullmatch('[a-z]',key)
   row={'name':name,'state':d['state'],'url':url,'provisional':url in stable}
   docs.setdefault(key,{'schema':'fin-phase2-city-search-v1','initial':key,'cities':[]})['cities'].append(row);dirty.add(key);existing[url]=row;missing.append(url)
# Historical research previews remain provisional; do not falsely mark them as verified stable identities.
for key,d in docs.items():
 for row in d['cities']:
  if row['url'] in stable and row.get('provisional') is not True:
   row['provisional']=True;dirty.add(key);adjusted.append(row['url'])
 if key in dirty:
  d['cities'].sort(key=lambda r:(r['name'].casefold(),r['state'],r['url']));write(search/f'{key}.json',d)
assert directory<=set(existing) and stable<=set(existing) and len(existing)==1921
# Derive disposition of omitted old area supplements. Every omission is an original named-area record outside current locked canonical set.
orig={a['url']:a for p in (D/'named-local-areas/by-city').glob('*/*.json') for a in read(p)['areas'].values()};areas={f'/internet/{p.parent.name.lower()}/{p.stem}/areas/{s}' for p in (D/'phase3-neighborhoods/by-city').glob('*/*.json') for s in read(p)['areas']};plannedareas=set(plan['familyPaths']['neighborhood']);omissions=sorted(set(orig)-areas);assert len(omissions)==538 and not plannedareas.intersection(omissions) and plannedareas<=areas
qa={'schema':'fin.current-source-reconciliation.v1','stableIdentityVerified':len(stable),'restoredGeometryFlags':restored,'directorySearchLinks':len(directory),'restoredSearchLinks':sorted(missing),'searchRoutes':len(existing),'searchShards':len(docs),'extraHistoricalSearchRoutes':sorted(set(existing)-directory),'correctedStableSearchFlags':adjusted,'plannedNeighborhoods':len(plannedareas),'plannedNeighborhoodResearchMissing':sorted(plannedareas-areas),'historicalNoncanonicalAreasWithoutSupplement':[{'route':u,'candidateType':orig[u].get('candidateType'),'sourceZips':orig[u].get('associatedZips',[]),'disposition':'ORIGINAL_NAMED_AREA_RECORD_RETAINED_NOT_A_PLANNED_CANONICAL_NEIGHBORHOOD'} for u in omissions],'publicationChanged':False,'commercialChanged':False,'originalMarketRowsChanged':False}
write(E/'reconstruction-2026-11-25/CURRENT_SOURCE_RECONCILIATION_QA.json',qa)
pathlib.Path('/tmp/fin_followup_before.json').write_text(json.dumps(before,indent=2));print(json.dumps({k:v if not isinstance(v,list) or len(v)<25 else len(v) for k,v in qa.items()},indent=2))
