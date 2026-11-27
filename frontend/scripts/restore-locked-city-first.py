#!/usr/bin/env python3
"""Restore the owner-locked 55,824 record city-first architecture.
Do not use historical ZIP eligibility as the target site inventory. No live redirects.
"""
import csv,json,collections,hashlib,pathlib,re
R=pathlib.Path(__file__).resolve().parents[1]; D=R/'public/data'; E=R/'release-evidence'; L=E/'phase1-national'; O=E/'locked-city-first-restoration'; O.mkdir(exist_ok=True)
def read(p): return json.loads(p.read_text())
def rows(p): return list(csv.DictReader(p.open(newline='',encoding='utf-8-sig')))
def write(p,v): p.write_text(json.dumps(v,separators=(',',':'),ensure_ascii=False)+'\n')
def csvout(p,rr):
 with p.open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(rr[0]));w.writeheader();w.writerows(rr)
def sha(paths): return hashlib.sha256(('\n'.join(paths)+'\n').encode()).hexdigest()
lock=rows(L/'FIN_PHASE1_LOCKED_COMBINED_55824_NO_DROP_CANDIDATE_REGISTER.csv'); assert len(lock)==55824
assert len({r['canonical_candidate_url'] for r in lock})==55824
city={r['route']:r for r in rows(E/'phase2-wave2/PHASE2_ALL_28589_DISPOSITIONS.csv')}; areas={r['candidate_url']:r for r in rows(E/'phase3-national/PHASE3_16375_CANDIDATE_DISPOSITIONS.csv')}
corrected={r['source_url']:r['canonical_directory_and_name_search_route'] for r in rows(L/'622-verified-city-route/FIN_PHASE1_ALL_6854_SOURCE_TO_CANONICAL_ROUTE_REGISTER.csv') if r['canonical_draft_route_implemented']=='YES'}
ident={r['original_route']:r for r in rows(E/'completion/IDENTITY_IMPLEMENTATION.csv')}
quality={r['route']:r for r in rows(E/'FIN_PHASE5_NEIGHBORHOOD_EDITORIAL_GATE.csv')}
rank={r['route']:int(r['family_rank']) for r in rows(E/'completion/COVERAGE_PAGE_PRIORITY_REGISTER.csv')}
old=read(D/'seo/release-manifest.json'); oldapproved=set(old['approvedPaths']); drift=set(read(E/'completion/SOURCE_RETENTION_CANDIDATES.json'))
# Inspect actual loader-compatible city and named-area records, not just old CSV assertions.
city_sources={}; city_zips={}
for f in (D/'overviews/cities_by_state').glob('??.json'):
 for s,x in read(f)['cities'].items():
  p=f'/internet/{f.stem.lower()}/{s}';city_sources[p]='CITY_OVERVIEW';city_zips[p]={z['zip'] for z in x.get('zips',[])}
for folder in ['phase2-additional-guides','phase2-census-guides']:
 for f in (D/folder).glob('??.json'):
  for s,x in read(f)['cities'].items():
   if x.get('newOverview') and x.get('overview') and x.get('slug')==s and re.fullmatch(r'\d{7}',x.get('geoid','')):
    p=f'/internet/{f.stem.lower()}/{s}';city_sources[p]='CENSUS_CITY_OVERVIEW';city_zips[p]={z['zip'] for z in x['overview'].get('zips',[])}
area_sources=set()
for folder in ['named-local-areas','phase3-neighborhoods']:
 for f in (D/folder/'by-city').glob('*/*.json'):
  data=read(f);st=f.parent.name;slug=f.stem
  for a,v in data['areas'].items():
   x=v if folder=='named-local-areas' else v.get('draft')
   if x and x.get('parentCitySlug')==slug and x.get('state')==st and x.get('slug')==a:area_sources.add(f'/internet/{st.lower()}/{slug}/areas/{a}')
records=[];families=collections.defaultdict(set);source_ready=set()
for r in lock:
 p=r['canonical_candidate_url']; target=p;phase=r['next_content_phase']; family='city' if phase.startswith('PHASE2') else 'neighborhood' if phase.startswith('PHASE3') else 'zip' if phase.startswith('PHASE4') else r['source_family'].lower(); reason='LOCKED_ROUTE_PRESERVED'
 if family=='city':
  assert p in city,p
  # A named replacement is already implemented; old page still serves historical research.
  i=ident.get(p,{})
  if i.get('implemented_disposition')=='RENAMED_CDP_NEW_ROUTE_CANDIDATE' and i['related_route'] in city_sources:target=i['related_route'];reason='IMPLEMENTED_RENAMED_CITY'
  exists=target in city_sources
 elif family=='neighborhood':
  assert p in areas,p
  target=corrected.get(p,areas[p]['actual_draft_route'])
  if target!=p:reason='IMPLEMENTED_PARENT_CITY_CORRECTION'
  exists=target in area_sources
 elif family=='zip':exists=p in old['decisions']
 else:exists=p in old['decisions']
 if exists:families[family].add(target)
 if exists and target in oldapproved:source_ready.add(target)
 records.append(dict(locked_url=p,planned_destination=target,family=family,source_route_exists='YES' if exists else 'NO',decision=reason,prior_source_eligibility='YES' if target in oldapproved else 'NO',publication='STAGING_REVIEW_ONLY',coverage_rank=rank.get(target,''),research_disposition=city.get(p,{}).get('disposition','') if family=='city' else quality.get(target,{}).get('source_classification','') if family=='neighborhood' else ''))
assert all(r['source_route_exists']=='YES' for r in records),[r for r in records if r['source_route_exists']!='YES'][:20]
paths=sorted(set.union(*families.values()));assert sum(map(len,families.values()))==len(paths)
retained={p.rsplit('/',1)[1] for p in families['zip']};assert len(retained)==3645
assert {r['locked_url'] for r in records if r['family']=='zip'}==families['zip']
route_map={r['locked_url']:r['planned_destination'] for r in records}
# Every one of the 41,730 ZIP records retains lookup. Explicitly apply original named/ZIP disposition.
original={r['zip']:r for r in rows(L/'ORIGINAL_32488_ZIP_SEO_DECISIONS_VERIFIED.csv')};assert len(original)==32488
replacement={r['zip']:r['named_area_drafts'].split('|') for r in rows(E/'named-area-national/ZIP_CANONICAL_REPLACEMENT_REVIEW_ONLY.csv')}
# Map historic independently classified named drafts to locked city destinations as well.
for r in lock:
 if r['next_content_phase'].startswith('PHASE2') and r['source_draft_url']!=r['canonical_candidate_url']:route_map[r['source_draft_url']]=route_map[r['canonical_candidate_url']]
ziprows=[]; changed=[]
for f in sorted((D/'national-city-first/zip-route-decisions').glob('*.json')):
 doc=read(f)
 for z,v in doc['decisions'].items():
  path='/zip/'+z;o=original.get(z,{});olddecision=o.get('national_migration_decision',''); target=''; candidates=[]
  if z in retained:role='INDEPENDENT_ZIP_DETAIL';target=path
  elif 'MERGE_CITY_SOURCE' in v['action']:
   role='CITY_CONTENT_AND_ZIP_LOOKUP';target=route_map.get(v['target'],v['target']);assert target in families['city'] and z in city_zips.get(target,set()),(z,target)
  elif olddecision=='RESEARCH_NAMED_PLACE_REPLACEMENT_PENDING_GEOGRAPHY':
   role='NAMED_GEOGRAPHY_REVIEW_AND_ZIP_LOOKUP';candidates=sorted({route_map.get(p,corrected.get(p,p)) for p in replacement.get(z,[]) } & set(paths))
  elif v['action']=='POSTAL_LOOKUP_NO_SEO':role='POSTAL_LOOKUP_ONLY'
  elif v['action']=='HOLD_UNTIL_GEOGRAPHY_REPAIR':role='GEOGRAPHIC_LOOKUP'
  else:role='CITY_SECTION_OR_ZIP_LOOKUP'
  v['seoRole']=role;v['plannedCanonicalTarget']=target;v['namedDestinationCandidates']=candidates
  ziprows.append(dict(zip=z,original_seo_decision=olddecision,planned_role=role,planned_destination=target,named_candidates='|'.join(candidates),zip_lookup_preserved='YES',redirect_enabled='NO'))
 write(f,doc);changed.append(str(f.relative_to(R)))
assert len(ziprows)==41730 and len({r['zip'] for r in ziprows})==41730
# Update only local research navigation flags, not original market/partner data.
for f in sorted((D/'city-research').glob('??.json')):
 d=read(f);n=0
 for c in d['cities'].values():
  for a in c.get('local_areas',[]):
   expected=a['zip'] in retained
   if a.get('independent')!=expected:a['independent']=expected;n+=1
 if n:write(f,d);changed.append(str(f.relative_to(R)))
manifest={'schema':'fin.locked-city-first-manifest.v1','status':'STAGING_ONLY','lockedRecordCount':55824,'candidateTotal':len(paths),'candidatePaths':paths,'candidateSha256':sha(paths),'familyPaths':{k:sorted(v,key=lambda p:(rank.get(p,10**9),p)) for k,v in sorted(families.items())},'previouslySourceEligiblePaths':sorted(source_ready),'publicPublicationAuthorized':False}
write(D/'seo/locked-city-first-manifest.json',manifest);changed.append('public/data/seo/locked-city-first-manifest.json')
csvout(O/'LOCKED_PAGE_RECONCILIATION.csv',records);csvout(O/'ZIP_41730_RECONCILIATION.csv',ziprows)
# Only candidate QA lists; never expose as production sitemaps.
for f,pp in manifest['familyPaths'].items():
 (O/f'candidate-{f}.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>https://findinternetnow.com{p}</loc></url>\n' for p in pp)+'</urlset>\n')
qa={'locked_records':len(records),'source_routes_present':sum(r['source_route_exists']=='YES' for r in records),'unique_candidate_routes':len(paths),'candidate_families':{k:len(v) for k,v in families.items()},'corrected_neighborhood_routes':sum(r['decision']=='IMPLEMENTED_PARENT_CITY_CORRECTION' for r in records),'renamed_city_routes':sum(r['decision']=='IMPLEMENTED_RENAMED_CITY' for r in records),'consolidated_alias_records':len(records)-len(paths),'previously_source_eligible_in_restored_inventory':len(source_ready),'old_drift_zip_urls_removed_from_active_candidate_inventory':len({p for p in drift if p.startswith('/zip/')}-families['zip']),'zip_lookup_records':len(ziprows),'zip_roles':dict(collections.Counter(r['planned_role'] for r in ziprows)),'original_zip_migration_records':len(original),'live_redirects':0,'public_authorization':False}
write(O/'QA.json',qa);(O/'changed-files.txt').write_text('\n'.join(changed)+'\n');print(json.dumps(qa,indent=2))

# Recalculate the evidence-based review set using the same functions as the page templates.
import subprocess
subprocess.run(["node",str(R/"scripts/build-locked-source-review.mjs")],check=True)
