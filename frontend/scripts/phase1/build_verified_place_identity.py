#!/usr/bin/env python3
"""Phase 1: audit ALL city/ZIP/name identities against owner-provided Census 2020 ZCTA<->PLACE relationship.
Produces reproducible, non-publication inventories. No auto-sitemap/redirect changes.
Always distinguishes official Census PLACE identity from ZIP catchment matches.
"""
import argparse,csv,json,collections,re,unicodedata,hashlib
from pathlib import Path

STATES = 'AL:01 AK:02 AZ:04 AR:05 CA:06 CO:08 CT:09 DE:10 DC:11 FL:12 GA:13 HI:15 ID:16 IL:17 IN:18 IA:19 KS:20 KY:21 LA:22 ME:23 MD:24 MA:25 MI:26 MN:27 MS:28 MO:29 MT:30 NE:31 NV:32 NH:33 NJ:34 NM:35 NY:36 NC:37 ND:38 OH:39 OK:40 OR:41 PA:42 RI:44 SC:45 SD:46 TN:47 TX:48 UT:49 VT:50 VA:51 WA:53 WV:54 WI:55 WY:56 PR:72 GU:66 VI:78 MP:69 AS:60'.split()
FIPS={a:b for a,b in (s.split(':') for s in STATES)}
STOP = re.compile(r'\s+(?:city(?: and borough)?|town|village|borough|CDP|municipality|plantation|unified government|consolidated government|urban county|county|city and county)(?:\s*\(balance\))?$', re.I)

def norm(value):
 value=unicodedata.normalize('NFKD',str(value or ''));value=''.join(c for c in value if not unicodedata.combining(c))
 value=value.casefold().replace('&',' and ').replace('st.','saint ')
 value=re.sub(r'[^a-z0-9]+',' ',value)
 return ' '.join(value.split())

def nplace(name):
 s=str(name).strip()
 s=STOP.sub('',s).strip()
 return norm(s)

def loadcsv(path):
 with open(path,newline='',encoding='utf-8-sig') as f:return list(csv.DictReader(f))

def writecsv(path,records,columns):
 with open(path,'w',encoding='utf-8',newline='') as f:
  w=csv.DictWriter(f,fieldnames=columns,extrasaction='ignore');w.writeheader();w.writerows(records)

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--frontend',default=str(Path(__file__).resolve().parents[2])); ap.add_argument('--census-file',default='');ap.add_argument('--output',default=''); a=ap.parse_args()
 front=Path(a.frontend);rel=front/'release-evidence/named-area-national';out=Path(a.output) if a.output else front/'release-evidence/phase1-national';out.mkdir(parents=True,exist_ok=True)
 census=Path(a.census_file) if a.census_file else front/'research_inputs/city-first-v1/tab20_zcta520_place20_natl.txt'
 # Read official relationship file. PLACE and ZCTA columns are national 2020 Census identifiers.
 z_to_place=collections.defaultdict(dict); places={}; census_lines=0;census_valid=0
 with open(census,'r',encoding='utf-8-sig',newline='') as f:
  for row in csv.DictReader(f,delimiter='|'):
   census_lines+=1;gid=row.get('GEOID_PLACE_20','').strip();zip_=row.get('GEOID_ZCTA5_20','').strip();name=row.get('NAMELSAD_PLACE_20','').strip()
   if not (gid and zip_ and name and len(zip_)==5 and len(gid)==7):continue
   census_valid+=1
   area=int(row.get('AREALAND_PART') or 0)
   pl=places.setdefault(gid,{'geoid':gid,'state_fips':gid[:2],'name':name,'norm':nplace(name),'zips':set(),'area_parts':0})
   pl['zips'].add(zip_);pl['area_parts']+=area
   z_to_place[(gid[:2],zip_)][gid]=z_to_place[(gid[:2],zip_)].get(gid,0)+area
 name_lookup=collections.defaultdict(list)
 for gid,pl in places.items():name_lookup[(pl['state_fips'],pl['norm'])].append(gid)
 cities=loadcsv(front/'research_inputs/city-first-v1/canonical-city-zips.csv')
 working=loadcsv(rel/'WORKING_44416_PAGE_REGISTER_WITH_PLACE_TYPE_GATES.csv')
 area_rows=loadcsv(rel/'NAMED_AREA_CENSUS_PLACE_IDENTITY_REVIEW.csv')
 originals=loadcsv(rel/'ORIGINAL_32488_APPROVED_ZIP_SEO_PAGE_MIGRATION_REGISTER.csv')
 approved_cities={r['url'] for r in working if r['working_page_type'].startswith('CITY_')}
 assert len(cities)==26702 and len(approved_cities)==26702
 assert len(originals)==32488 and len(area_rows)==6854
 assert sum(r['status'].startswith('MATCHED') for r in area_rows)==567
 
 # Every city source row gets a traceable official-place identity assessment.
 city_rows=[];place_geoids_used=collections.defaultdict(list)
 for item in cities:
  url=item['canonical_url'];st=url.split('/')[2].upper();sf=FIPS.get(st,'');label=item['city'];zips=set(filter(None,item['residential_zips'].split('|')))
  cands={}
  for z in zips:
   for pid,area in z_to_place.get((sf,z),{}).items():
    pl=places[pid]
    if pl['norm']==norm(label) or pl['norm']==nplace(label):
     v=cands.setdefault(pid,{'count':0,'area':0,'matching_zips':[]});v['count']+=1;v['area']+=area;v['matching_zips'].append(z)
  rank=sorted(cands.items(),key=lambda x:(-x[1]['count'],-x[1]['area'],x[0]))
  if not rank:
   fallback=sorted(name_lookup.get((sf,norm(label)),[]))
   status=('UNIQUE_CENSUS_NAME_BUT_ZIP_DISJOINT' if len(fallback)==1 else 'MULTIPLE_CENSUS_NAMES_BUT_ZIP_DISJOINT' if len(fallback)>1 else 'NO_CENSUS_NAME_IN_STATE')
   pick='';matched_zips='';name='';nmatch=len(fallback)
  elif len(rank)==1:status='ONE_CENSUS_PLACE_WITH_ZCTA_OVERLAP';pick=rank[0][0];matched_zips='|'.join(sorted(rank[0][1]['matching_zips']));name=places[pick]['name'];nmatch=1
  else:status='MULTIPLE_CENSUS_PLACE_IDENTITIES_SAME_LABEL';pick='';matched_zips='';name='';nmatch=len(rank)
  result={'canonical_url':url,'state':st,'locality_name':label,'residential_zips':'|'.join(sorted(zips)),'residential_zip_count':len(zips),'census_2020_geoid':pick,'census_2020_place_name':name,'census_matching_zips':matched_zips,'census_candidate_geoids':'|'.join(x[0] for x in rank) if rank else '|'.join(fallback),'census_geoid_candidate_count':nmatch,'census_identity_status':status,'canonical_action':'KEEP_CURRENT_CITY_ROUTE_NO_REDIRECT','identity_evidence':'CENSUS_2020_ZCTA_PLACE_LAND_OVERLAP','validation_caveat':'ZIPs can cross city limits; require 2025 PLACE polygon verification for boundary-sensitive claims'}
  city_rows.append(result)
  if pick:place_geoids_used[pick].append(url)
 assert len(city_rows)==26702
 # Potential duplicate city URLs sharing the SAME official 2020 Census PLACE GEOID.
 city_by_url={c['canonical_url']:c for c in city_rows}
 duplicate_city_rows=[]
 for gid,urls in sorted(place_geoids_used.items()):
  if len(urls)<2:continue
  ranking=sorted(urls,key=lambda u:(('balance' in u or 'government' in u),len(u),u))
  keep=ranking[0];all_zips=sorted({z for u in urls for z in filter(None,city_by_url[u]['residential_zips'].split('|'))})
  duplicate_city_rows.append({'census_2020_place_geoid':gid,'census_2020_name':places[gid]['name'],'duplicate_city_urls':'|'.join(urls),'preferred_canonical_after_CONTENT_QA':keep,'distinct_source_zip_count':len(all_zips),'merged_source_zips':'|'.join(all_zips),'action':'MERGE_ALL_CITY_CONTENT_AND_ZIPS_THEN_REVIEW_301','publication_gate':'DO_NOT_REDIRECT_BEFORE_CITY_CONTENT_AND_SEARCH_QA'})
 if duplicate_city_rows:writecsv(out/'CENSUS_2020_DUPLICATE_MAIN_CITY_IDENTITIES.csv',duplicate_city_rows,list(duplicate_city_rows[0].keys()))
 
 # Potential Census-PLACE drafts are separated from parent-neighborhoods; label matches are not new SEO approval.
 extra=[];seen_targets=set()
 for item in area_rows:
  if item['status']!='MATCHED_CENSUS_PLACE_SEPARATE_IDENTITY_REVIEW':continue
  paths=item['url'].strip('/').split('/');st=paths[1].upper();slug=paths[-1];target='/internet/'+st.lower()+'/'+slug
  raw_geoids=item['census_place_geoids'].split('|')
  matches=sorted({pid for pid in raw_geoids if pid in places and places[pid]['state_fips']==FIPS.get(st)})
  overlapping=set(filter(None,item['matching_zips'].split('|')))
  # Validate again against matched geoid and named identity; no trusting previous flag alone.
  verified=[pid for pid in matches if places[pid]['norm']==norm(item['name']) and (places[pid]['zips'] & overlapping)]
  if target in approved_cities:status='EXISTING_MAIN_CITY_ROUTE_USE_EXISTING';action='CONSOLIDATE_ALIAS_INTO_EXISTING_CITY'
  elif len(verified)==1:status='SINGLE_2020_CENSUS_PLACE_IDENTITY';action='PROPOSE_SEPARATE_CITY_SUBURB_CDP_DRAFT'
  elif len(verified)>1:status='MULTIPLE_2020_CENSUS_PLACE_IDENTITIES';action='HOLD_IDENTITY_DISAMBIGUATION'
  else:status='CENSUS_PLACE_IDENTITY_NOT_REPRODUCED';action='HOLD_BAD_SOURCE_JOIN'
  outrow={'source_draft_url':item['url'],'proposed_main_city_url':target,'name':item['name'],'state':st,'old_parent_city':item['parent_city'],'candidate_2020_geoids':'|'.join(matches),'verified_2020_geoids':'|'.join(verified),'2020_census_place_name':places[verified[0]]['name'] if len(verified)==1 else '', 'associated_zips':item['associated_zips'],'matching_zips':item['matching_zips'],'identity_status':status,'proposed_action':action,'public_seo_status':'HELD_MUST_VALIDATE_2025_PLACE_AND_CONTENT','already_in_main_city_register':str(target in approved_cities),'source':'2020 Census ZCTA to PLACE relation file'}
  extra.append(outrow)
  if target in seen_targets:raise AssertionError('duplicate proposed main place '+target)
  seen_targets.add(target)
 assert len(extra)==567
 
 # Neighborhood candidates: preserve all original records, but place tags do not prove polygons.
 other=[r for r in area_rows if r['status']=='NO_SAME_NAME_CENSUS_PLACE_ON_ASSOCIATED_ZIPS']
 area_group=collections.defaultdict(list)
 for item in other:
  # Associated ZIPs are never promoted into exact neighborhood boundaries.
  area_group[(item['parent_city'],tuple(sorted(filter(None,item['associated_zips'].split('|')))))].append(item['url'])
 area_checks=[]
 for item in other:
  key=(item['parent_city'],tuple(sorted(filter(None,item['associated_zips'].split('|')))))
  peers=area_group[key];n=len(peers)
  area_checks.append({'source_draft_url':item['url'],'place_name':item['name'],'parent_city_url':item['parent_city'],'associated_zips':item['associated_zips'],'associated_zip_count':len(key[1]),'same_parent_zip_footprint_names':n,'same_footprint_peer_urls':'|'.join(peers[:12]),'identity_decision':'NEIGHBORHOOD_OR_COMMUNITY_UNVERIFIED','duplicate_context_flag':str(n>1),'content_evidence':'ZIP_RESEARCH_IS_ZIP_WIDE_NOT_NEIGHBORHOOD_EXCLUSIVE','publication_gate':'OFFICIAL_NEIGHBORHOOD_BOUNDARY_OR_LOCAL_GIS_AND_DISTINCT_CONTENT_REQUIRED','allowed_now':'SEARCH_SUGGESTION_AND_CITY_SECTION_ONLY_NOT_INDEXING'})
 assert len(area_checks)==6287
 
 # 32,488 original SEO ZIPs: deterministic crosswalk and preserve exact disposition.
 zip_rows=[];unique=set()
 valid_actions={'CONSOLIDATE_INTO_CITY_AND_REDIRECT_AFTER_QA','RETAIN_DISTINCT_ZIP_RESEARCH_PENDING_EDITORIAL_QA','RESEARCH_NAMED_PLACE_REPLACEMENT_PENDING_GEOGRAPHY','CITY_CONTENT_OR_ZIP_LOOKUP_NO_SEPARATE_SEO','REPAIR_ZCTA_PARENT_BEFORE_URL_CHANGE'}
 for r in originals:
  z=r['zip'];assert z not in unique and len(z)==5 and z.isdigit();unique.add(z)
  assert r['national_named_conversion_action'] in valid_actions
  assert r['postal_only'].lower()=='false',z
  approved=r['national_named_conversion_action'];proposed=r['intended_city_canonical'];zip_rows.append({'zip':z,'original_seo_url':r['legacy_zip_url'],'state':r['state'],'original_seo_status':'SOURCE_APPROVED_2026_11_22','old_city_url':r['existing_city_page_url'],'proposed_parent_url':proposed,'national_migration_decision':approved,'named_place_candidate_count':r['matched_named_draft_count'],'publication_action':'NO_REDIRECT_UNTIL_TARGET_VALIDATED','postal_only':'NO','geography_status':'REPAIR' if approved=='REPAIR_ZCTA_PARENT_BEFORE_URL_CHANGE' else 'REVIEW_OR_READY_FOR_EDITORIAL','source':r['old_seo_source_decision']})
 assert len(zip_rows)==32488
 
 # Full proposed inventory: same 44,416 working URL rows, not a spurious new list.
 enriched=[]
 extra_map={x['source_draft_url']:x for x in extra};area_map={x['source_draft_url']:x for x in area_checks}
 for row in working:
  url=row['url'];type_=row['working_page_type'];stage='ORIGINAL_SUPPORTING_CONTENT_QA';geo='ORIGINAL';redirect='NONE'
  if type_.startswith('CITY_'):stage='SOURCE_CITY_PAGE_CONTENT_AND_GEOGRAPHY_QA';geo='CENSUS_CHECKED_IN_CITY_REGISTER'
  elif type_=='POTENTIAL_SEPARATE_CENSUS_TOWN_OR_SUBURB_DRAFT':stage='HOLD_2025_PLACE_GEOMETRY_OR_CONTENT';geo=extra_map[url]['identity_status'];redirect='NO_REDIRECT'
  elif type_=='UNVERIFIED_NAMED_NEIGHBORHOOD_DRAFT':stage='HOLD_VERIFIED_NEIGHBORHOOD_GEOMETRY_AND_UNIQUE_CONTENT';geo='SAME_ZIP_CONTEXT' if area_map[url]['duplicate_context_flag']=='True' else 'BOUNDARY_MISSING';redirect='NO_REDIRECT'
  elif type_=='RETAINED_DIFFERENTIATED_ZIP_LOCAL_REPORT':stage='HOLD_FINAL_LOCAL_DISTINCTNESS_AND_TARGET_QA';geo='ZIP_ZCTA';redirect='NONE'
  enriched.append({**row,'phase1_geography_status':geo,'phase1_publication_gate':stage,'redirect_state':redirect})
 assert len(enriched)==44416 and len(set(x['url'] for x in enriched))==44416
 
 cols=lambda rows:list(rows[0].keys())
 for name,rows in [('CITY_CENSUS_IDENTITY_26702.csv',city_rows),('SEPARATE_CENSUS_PLACES_567_REVIEW.csv',extra),('NEIGHBORHOOD_CANDIDATES_6287_QA.csv',area_checks),('ORIGINAL_32488_ZIP_SEO_DECISIONS_VERIFIED.csv',zip_rows),('WORKING_44416_URL_REGISTER_GEOGRAPHY_GATED.csv',enriched)]:writecsv(out/name,rows,cols(rows))
 city_counts=collections.Counter(x['census_identity_status'] for x in city_rows)
 extra_counts=collections.Counter(x['identity_status'] for x in extra)
 dup_count=sum(x['duplicate_context_flag']=='True' for x in area_checks)
 grouped=sum(len(v)>1 for v in area_group.values())
 action_counts=collections.Counter(x['national_migration_decision'] for x in zip_rows)
 report={'version':'FIN-PHASE1-CENSUS2020-IDENTITY-CROSSWALK-2026-11-23','status':'COMPLETE_SOURCE_2020_JOIN_PENDING_OFFICIAL_NEIGHBORHOOD_AND_2025_PLACE_GEOMETRY','integrity':{'original_zip_seo_records':len(zip_rows),'postal_only_in_original':0,'existing_city_pages':len(city_rows),'potential_independent_census_places':len(extra),'named_area_candidates':len(area_checks),'site_working_urls':len(enriched),'duplicate_working_urls':0},'city_census_identity':dict(city_counts),'duplicate_main_city_place_geoids':len(duplicate_city_rows),'duplicate_main_city_urls_in_excess':sum(len(r['duplicate_city_urls'].split('|'))-1 for r in duplicate_city_rows),'potential_census_place_identity':dict(extra_counts),'neighborhood_zip_context':{'with_shared_parent_zip_evidence':dup_count,'same_zip_context_groups':grouped,'exact_context_groups':len(area_group)},'old_zip_actions':dict(action_counts),'working_url_types':dict(collections.Counter(r['working_page_type'] for r in working)),'sources':{'2020_census_file':str(census),'2020_census_sha256':hashlib.sha256(census.read_bytes()).hexdigest(),'source_old_zip':'release-evidence/named-area-national/ORIGINAL_32488_APPROVED_ZIP_SEO_PAGE_MIGRATION_REGISTER.csv','source_working_url':'release-evidence/named-area-national/WORKING_44416_PAGE_REGISTER_WITH_PLACE_TYPE_GATES.csv','source_named':'release-evidence/named-area-national/NAMED_AREA_CENSUS_PLACE_IDENTITY_REVIEW.csv','method':'2020 Census ZCTA/PLACE file exact normalized name within ZIP, not street-address geometry'},'honest_limits':['A matching Census place name in overlapping ZCTAs does not independently certify precise municipality overlap or address serviceability.','Neighborhood association ZIPs do not certify polygons; no 6,287 pages are approved for the sitemap.','2025 PLACE boundaries and 2025 Harvard CDND neighborhood polygons have not been imported; public canonical page total is not final.','No automatic site redirects or SEO index updates were made.']}
 (out/'PHASE1_NATIONAL_QA_MANIFEST.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
 print(json.dumps({'integrity':report['integrity'],'city_census_identity':city_counts,'extra_identity':extra_counts,'zip_actions':action_counts,'shared_zip_rows':dup_count},indent=2))
if __name__=='__main__':main()
