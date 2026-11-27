#!/usr/bin/env python3
"""Apply saved, verified coverage priority to discovery only. No commercial changes.
Generate an offline SEO handoff from the exact retained candidate set.
"""
import csv,json,collections,hashlib,pathlib
raise SystemExit("Superseded by restore-locked-city-first.py; historical ZIP retention audit is preserved as evidence, not an active publication input.")
R=pathlib.Path(__file__).resolve().parents[1];D=R/'public/data';E=R/'release-evidence/completion';O=E/'final-discovery';O.mkdir(exist_ok=True)
def read(p):return json.loads(p.read_text())
def save(p,v):p.write_text(json.dumps(v,separators=(',',':'),ensure_ascii=False)+'\n')
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
rank={x['route']:x for x in csv.DictReader((E/'COVERAGE_PAGE_PRIORITY_REGISTER.csv').open())}
assert len(rank)==89785
changed=[];counts=collections.Counter();missing=[]
def update_rows(rows,family,where):
 for x in rows:
  path=x.get('url');r=rank.get(path)
  if not r or r['family']!=family:
   missing.append((where,path));continue
  x['coveragePageRank']=int(r['family_rank'])
  if family=='city':x['marketPriorityScore']=float(r['priority_score'])
  counts[family]+=1
 rows.sort(key=lambda x:(x.get('coveragePageRank',10**9),x.get('name',''),x.get('url','')))
for p in sorted((D/'national-city-first/state-city-directories').glob('*.json')):
 d=read(p)
 for k in ('cities','phase2DraftCities','phase2AdditionalDraftCities'):update_rows(d.get(k,[]),'city',str(p.relative_to(R)))
 save(p,d);changed.append(str(p.relative_to(R)))
for folder in ('named-local-areas','phase3-neighborhoods'):
 for p in sorted((D/folder/'state-city-index').glob('*.json')):
  d=read(p)
  for rows in d['cities'].values():update_rows(rows,'neighborhood',str(p.relative_to(R)))
  save(p,d);changed.append(str(p.relative_to(R)))
for p in sorted((D/'lookup/verified-zip-area-links').glob('*.json')):
 d=read(p)
 for rows in d['zipAreas'].values():update_rows(rows,'neighborhood',str(p.relative_to(R)))
 save(p,d);changed.append(str(p.relative_to(R)))
# Reconcile provisional names against the existing official 2020 name table and 2025 ID list.
source={r['GEOID_PLACE_20']:r['NAMELSAD_PLACE_20'] for r in csv.DictReader((R/'research_inputs/city-first-v1/tab20_zcta520_place20_natl.txt').open(encoding='utf-8-sig'),delimiter='|') if r['GEOID_PLACE_20']}
ids=[];identity=[]
for folder in ('phase2-census-guides','phase2-additional-guides'):
 for p in sorted((D/folder).glob('*.json')):
  d=read(p);tiles=read(R/f'public/signal/assets/region-ids/cities/{d["state"]}.json')['cities']
  for slug,x in d['cities'].items():
   ids.append(x['geoid'])
   if x.get('identityStatus')!='2020_NAME_2025_ID_MATCH_CURRENT_NAME_PENDING':continue
   row={'route':f'/internet/{d["state"].lower()}/{slug}','name':x['name'],'geoid':x['geoid'],'2020_official_name':source.get(x['geoid'],''),'2020_name_match':x.get('officialType')==source.get(x['geoid']),'2025_map_id_match':tiles.get(slug)==x['geoid'],'current_name_freshly_verified':False,'decision':'PRESERVE_EXISTING_NAME_AND_ROUTE'};identity.append(row)
assert len(identity)==1258 and all(x['2020_name_match'] and x['2025_map_id_match'] for x in identity) and len(ids)==len(set(ids))
with (O/'CENSUS_IDENTITY_CROSSCHECK.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(identity[0]));w.writeheader();w.writerows(identity)
short=read(E/'SOURCE_RETENTION_CANDIDATES.json');m=read(D/'seo/release-manifest.json');allowed=set(m['approvedPaths']);assert len(short)==read(E/'SEO_RETENTION_QA.json')['combined_source_candidates'] and len(set(short))==len(short) and set(short)<=allowed
families=collections.defaultdict(list)
for path in short:families[m['decisions'][path]['family']].append(path)
# Keep stable, existing shortlist hash; coverage only controls review order.
manifest={'schema':'fin.source-retention-manifest.v1','status':'STAGING_ONLY','sourceShortlistSha256':hashlib.sha256(('\n'.join(short)+'\n').encode()).hexdigest(),'approvedTotal':len(short),'approvedPaths':short,'familyPaths':{k:sorted(v,key=lambda p:(int(rank[p]['family_rank']) if p in rank else 10**9,p)) for k,v in families.items()}}
p=D/'seo/source-retention-manifest.json';save(p,manifest);changed.append(str(p.relative_to(R)))
# Offline XML only; do not alter existing approval or redirect config.
for family,paths in manifest['familyPaths'].items():
 (O/f'sitemap-{family}.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>https://findinternetnow.com{path}</loc></url>\n' for path in paths)+'</urlset>\n')
with (O/'SOURCE_PUBLICATION_REVIEW_ORDER.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['path','family','coverage_family_rank','source_eligibility','publication_status'])
 for k,paths in manifest['familyPaths'].items():
  for p in paths:w.writerow([p,k,rank.get(p,{}).get('family_rank',''),'SOURCE_CANDIDATE','STAGING_ONLY'])
with (O/'UNRANKED_DISCOVERY_RECORDS.csv').open('w',newline='') as f:w=csv.writer(f);w.writerow(['file','path']);w.writerows(missing)
qa={'rank_records':len(rank),'directory_entries_ranked':dict(counts),'files_updated':len(changed),'unranked_directory_occurrences':len(missing),'stable_census_identity_matches':len(identity),'duplicate_census_geoids':len(ids)-len(set(ids)),'current_name_freshly_verified':False,'shortlist_count':len(short),'legacy_approved_paths_not_on_shortlist':len(allowed-set(short)),'family_counts':{k:len(v) for k,v in families.items()},'live_redirects_activated':0,'public_indexing_authorized':False}
save(O/'QA.json',qa);(O/'changed-files.txt').write_text('\n'.join(changed)+'\n');print(json.dumps(qa,indent=2))
