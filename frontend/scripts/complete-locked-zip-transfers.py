#!/usr/bin/env python3
"""Resolve Phase 4 content destinations against the locked inventory, without
changing ZIP lookup, provider selection, or enabling redirects. A mapped area
is a valid research destination, not proof of whole-ZIP canonical equivalence."""
import collections as C, csv, json, pathlib, re
R=pathlib.Path(__file__).resolve().parents[1]; D=R/'public/data'; E=R/'release-evidence/phase4-locked-transfers'; E.mkdir(exist_ok=True)
def read(p):return json.loads(p.read_text())
def write(p,x):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n')
def csvout(p,rows):
 with p.open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
plan=read(D/'seo/locked-city-first-manifest.json'); cities=set(plan['familyPaths']['city']); areas=set(plan['familyPaths']['neighborhood']); retained=set(plan['familyPaths']['zip'])
citydata={}; city_by_zip=C.defaultdict(set); area_by_zip=C.defaultdict(dict); area_data={}; originals={}; changes=[]
for f in (D/'overviews/cities_by_state').glob('??.json'):
 for s,o in read(f)['cities'].items():
  p=f'/internet/{f.stem.lower()}/{s}'
  if p in cities:citydata[p]=o
# Same precedence as phase2 city adapter: census guide takes precedence.
for folder in ['phase2-additional-guides','phase2-census-guides']:
 for f in (D/folder).glob('??.json'):
  for s,g in read(f)['cities'].items():
   p=f'/internet/{f.stem.lower()}/{s}'
   if p in cities and g.get('newOverview') and g.get('overview'):citydata[p]=g['overview']
assert set(citydata)==cities
for p,o in citydata.items():
 for z in o.get('zips',[]):city_by_zip[z['zip']].add(p)
for f in (D/'named-local-areas/by-city').glob('*/*.json'):
 for s,a in read(f)['areas'].items(): originals[f'/internet/{f.parent.name.lower()}/{f.stem}/areas/{s}']=a
for f in (D/'phase3-neighborhoods/by-city').glob('*/*.json'):
 for s,e in read(f)['areas'].items():
  p=f'/internet/{f.parent.name.lower()}/{f.stem}/areas/{s}'
  if p not in areas:continue
  a=originals.get(p) or e.get('draft'); assert a,p
  area_data[p]=a
  i=a.get('phase1Identity') or {}; research=e.get('research') or {}; parent=i.get('parentMunicipalGeography') or {}
  # Independent or displaced identities never stand in for a ZIP neighborhood.
  if a.get('phase2StandaloneCityGuide') or re.search('SEPARATE_CENSUS_PLACE|CONSOLIDATED_INTO_CURRENT_CITY',a.get('censusPlaceIdentityStatus','')) or parent.get('classification') in ['NAMED_AREA_POINT_IN_ANOTHER_EXISTING_CITY','NAMED_AREA_POINT_IN_SEPARATE_CENSUS_PLACE','NAMED_AREA_OUTSIDE_CITY_UNINCORPORATED_OR_UNRESOLVED']:continue
  overlap=set(i.get('verifiedNeighborhoodZctaOverlap') or i.get('verifiedAssociationZctaOverlap') or [])
  overlap|={x['zip'] for x in (research.get('geographicContext') or {}).get('zipIntersections',[]) if x.get('sharePct',0)>0}
  point=set(i.get('verifiedSourcePointZctas') or [])
  lp=research.get('localPointContext') or {}
  if lp.get('basis')=='CORROBORATED_LOCALITY_POINT_INSIDE_2020_CENSUS_ZCTA' and lp.get('zip'):point.add(lp['zip'])
  if parent.get('sourcePointInsideOriginalParentCensusPlace') is True:point.update(i.get('originalPointContainedZctas') or [])
  focus=set(i.get('verifiedNeighborhoodZctaOverlap') or i.get('verifiedCensusPlaceZctaOverlap') or i.get('verifiedAssociationZctaOverlap') or i.get('verifiedSourcePointZctas') or (a.get('associatedZips') if i.get('safeOriginalPointCamera') else []) or [])
  for z in overlap|point:
   if re.fullmatch(r'\d{5}',z):area_by_zip[z][p]={'url':p,'name':a['name'],'city':a['parentCity'],'state':a['state'],'kind':'neighborhood','basis':'MAPPED_AREA_INTERSECTION' if z in overlap else 'CORROBORATED_LOCALITY_POINT','canFocusZip':z in focus}
# Original-only source records without a phase3 supplement are preserved, not presumed equivalent.
assert set(area_data)| (set(originals)&areas)==areas
rank={r['route']:int(r['family_rank']) for r in csv.DictReader((R/'release-evidence/completion/COVERAGE_PAGE_PRIORITY_REGISTER.csv').open())}
transfer=C.defaultdict(set); rows=[]; summaries=C.Counter(); lookup=set()
def city_choice(p,z):
 o=citydata[p]; return {'url':p,'name':o['city'],'state':o['state'],'kind':'city','basis':'CITY_ASSOCIATED_RESIDENTIAL_ZIP','canFocusZip':True}
for f in sorted((D/'national-city-first/zip-route-decisions').glob('*.json')):
 doc=read(f);markets=read(D/'markets'/f.name)['markets']
 for z,v in doc['decisions'].items():
  assert z not in lookup;lookup.add(z);role=v['seoRole']; choices=[];primary=''; transfers=[]; mode='LOOKUP_ONLY'; raw=markets.get(z) or {}; residential=raw.get('geo_basis') in ['2020_CENSUS_ZCTA','CENSUS_2020_ZCTA']
  if role=='INDEPENDENT_ZIP_DETAIL':mode='KEEP_INDEPENDENT_ZIP_REPORT';primary='/zip/'+z
  elif role=='CITY_CONTENT_AND_ZIP_LOOKUP':
   p=v['plannedCanonicalTarget'];assert p in city_by_zip[z] and residential
   primary=p;choices=[city_choice(p,z)];mode='CITY_CONTENT_DESTINATION';transfers=[p]
  elif role in ['NAMED_GEOGRAPHY_REVIEW_AND_ZIP_LOOKUP','CITY_SECTION_OR_ZIP_LOOKUP'] and residential:
   matched=city_by_zip[z];hub=v.get('cityHub'); candidates=area_by_zip[z] if role=='NAMED_GEOGRAPHY_REVIEW_AND_ZIP_LOOKUP' else {}
   named=sorted(candidates.values(),key=lambda a:(a['basis']!='MAPPED_AREA_INTERSECTION',rank.get(a['url'],10**9),a['url']))
   # Prefer the known parent city, never an arbitrary city or neighborhood when ambiguous.
   citytargets=([hub] if hub in matched else sorted(matched,key=lambda p:(rank.get(p,10**9),p)))
   if len(citytargets)==1:primary=citytargets[0]
   choices=named+[city_choice(p,z) for p in citytargets]
   transfers=[a['url'] for a in choices]
   mode='NAMED_AREA_CHOICES_AND_CITY_RESEARCH' if named else 'CITY_CONTENT_DESTINATION' if primary else 'CITY_CHOICES' if citytargets else 'LOOKUP_ONLY_NO_VERIFIED_DESTINATION'
  elif role=='GEOGRAPHIC_LOOKUP':mode='GEOGRAPHIC_LOOKUP_ONLY'
  elif role=='POSTAL_LOOKUP_ONLY':mode='POSTAL_LOOKUP_ONLY'
  else:mode='LOOKUP_ONLY_NO_VERIFIED_DESTINATION'
  for p in transfers:transfer[p].add(z)
  # The original role and historic candidates are retained for provenance. This is
  # the actionable content disposition; no new ZIP page or redirect is authorized.
  v['phase4ContentDisposition']={'mode':mode,'primaryCityOrZip':primary,'choices':choices,'lookupPreserved':True,'redirectAuthorized':False}
  if role=='NAMED_GEOGRAPHY_REVIEW_AND_ZIP_LOOKUP':summaries[mode]+=1
  rows.append({'zip':z,'locked_role':role,'resolved_content_disposition':mode,'primary_city_or_zip':primary,'named_choices':len([a for a in choices if a['kind']=='neighborhood']),'city_choices':len([a for a in choices if a['kind']=='city']),'transfer_destinations':'|'.join(transfers),'historical_named_candidates':'|'.join(v.get('namedDestinationCandidates',[])),'lookup_preserved':'YES','redirect_authorized':'NO'})
 write(f,doc);changes.append(str(f.relative_to(R)))
assert len(lookup)==41730 and sum(summaries.values())==2918
# Small state-specific reverse route index shared by city and named-area loaders.
by_state=C.defaultdict(dict); all_targets=cities|areas
for p,zips in transfer.items():
 assert p in all_targets;by_state[p.split('/')[2].upper()][p]=sorted(zips)
for st,d in sorted(by_state.items()):
 f=D/'national-city-first/zip-content-transfers'/f'{st}.json';write(f,{'schema':'fin-locked-zip-content-transfers-v1','state':st,'routes':d});changes.append(str(f.relative_to(R)))
csvout(E/'ALL_41730_ZIP_CONTENT_DISPOSITIONS.csv',rows)
qa={'zip_records':len(rows),'original_named_replacements_resolved':sum(summaries.values()),'named_replacement_modes':dict(summaries),'all_modes':dict(C.Counter(r['resolved_content_disposition'] for r in rows)),'transfer_city_routes':len(set(transfer)&cities),'transfer_named_routes':len(set(transfer)&areas),'transfer_route_zip_pairs':sum(map(len,transfer.values())),'retained_independent_zip_pages':len(retained),'locked_candidate_total':plan['candidateTotal'],'redirects_enabled':0};write(E/'QA.json',qa);(E/'changed-data-files.txt').write_text('\n'.join(changes)+'\n');print(json.dumps(qa,indent=2))
