#!/usr/bin/env python3
"""Assess all 19,251 legacy place names instead of treating 6,854 preselected names as complete.
Result is a national geographic identity *research* queue, not permission to publish SEO pages.
"""
import csv,json,sys,collections,re,unicodedata,hashlib
from pathlib import Path
from build_verified_place_identity import norm,nplace,FIPS,loadcsv,writecsv
F=Path(__file__).resolve().parents[2];OUT=F/'release-evidence/phase1-national';OUT.mkdir(parents=True,exist_ok=True)
names=json.loads((F/'research_inputs/phase1/legacy_neighborhood_name_records_19251.json').read_text())
assert len(names)==19251
cityrows=loadcsv(F/'research_inputs/city-first-v1/canonical-city-zips.csv')
city_by_state_name=collections.defaultdict(list);city_by_state_url={}
for c in cityrows:
 st=c['canonical_url'].split('/')[2].upper();key=(st,norm(c['city']));city_by_state_name[key].append(c);city_by_state_url[c['canonical_url']]=c
old_zip=loadcsv(F/'release-evidence/named-area-national/ORIGINAL_32488_APPROVED_ZIP_SEO_PAGE_MIGRATION_REGISTER.csv');old_zip_set={r['zip'] for r in old_zip}
existing_names=set((r['st'],r['s']) for r in names)
source_drafts=loadcsv(F/'release-evidence/named-area-national/NAMED_LOCAL_AREA_SOURCE_MATCHED_DRAFTS.csv')
source_draft_slug={(d['state'],d['url'].split('/')[-1]) for d in source_drafts}
# 2020 places by ZIP, including names and stable GEOIDs
z_places=collections.defaultdict(list);residential_zip=set()
with open(F/'research_inputs/city-first-v1/tab20_zcta520_place20_natl.txt',encoding='utf-8-sig',newline='') as fh:
 for r in csv.DictReader(fh,delimiter='|'):
  st=r.get('GEOID_PLACE_20','')[:2];z=r.get('GEOID_ZCTA5_20','').strip();pid=r.get('GEOID_PLACE_20','').strip();n=r.get('NAMELSAD_PLACE_20','').strip()
  if z and len(z)==5:residential_zip.add(z)
  if z and st and pid and n:z_places[(st,z)].append((pid,nplace(n),n))

def main_parent(name,state,zset):
 cands=city_by_state_name.get((state,norm(name)),[])
 if not cands:return None,None
 scored=sorted(((len(set(c['residential_zips'].split('|')) & zset), c['canonical_url'],c) for c in cands),reverse=True)
 if not scored or scored[0][0]==0:return None,None
 if len(scored)>1 and scored[1][0]==scored[0][0]:return None,'AMBIGUOUS_CITY_PARENT_SAME_NAME'
 return scored[0][2],None

out=[]
for n in names:
 state=n['st'];slug=n['s'];nname=n['n'];zips=sorted(set(str(z) for z in n.get('z',[]) if re.fullmatch(r'\d{5}',str(z))))
 zset=set(zips);zres=zset&residential_zip;on_site=zset&old_zip_set
 sf=FIPS.get(state,''); official=collections.defaultdict(set)
 for z in zres:
  for pid,official_norm,display in z_places.get((sf,z),[]):
   if official_norm==norm(nname):official[pid].add(z)
 # Most common USPS parent city, optional metro city are only leads, never legal parent certainty.
 psource='';p=None;parent_note=''
 for col in ('pc','m'):
  if n.get(col):
   p,why=main_parent(n[col],state,zres)
   if p:psource=col;break
   elif why:parent_note=why
 c_exact=city_by_state_name.get((state,norm(nname)),[])
 already_city=[c['canonical_url'] for c in c_exact if set(c['residential_zips'].split('|')) & zres]
 same_name_other_city=[c['canonical_url'] for c in c_exact if not (set(c['residential_zips'].split('|')) & zres)]
 if already_city:status='NAME_ALREADY_HAS_MAIN_CITY_URL_AND_OVERLAPPING_ZIP';action='USE_EXISTING_CITY_OR_REVIEW_ALIAS'
 elif len(official)==1 and same_name_other_city:status='OFFICIAL_CENSUS_PLACE_WITH_NAME_COLLISION_ON_EXISTING_CITY';action='DISAMBIGUATE_CITY_GEOID_AND_CANONICAL_ROUTE'
 elif len(official)==1:status='INDEPENDENT_CENSUS_PLACE_RESEARCH_CANDIDATE';action='VERIFY_CENSUS_PLACE_2025_AND_PARTNER_COVERAGE'
 elif len(official)>1:status='SAME_NAME_MULTIPLE_CENSUS_PLACE_IDS';action='DISAMBIGUATE_OFFICIAL_PLACE'
 elif same_name_other_city:status='SAME_NAME_CITY_WITHOUT_SHARED_RESIDENTIAL_ZIPS';action='CHECK_IDENTITY_AND_PARENT_PLACE' 
 elif not zres:status='NO_CENSUS_ZCTA_SOURCE';action='HOLD_OUT_OF_SEO_REGISTER'
 elif p and len(p['residential_zips'].split('|'))==1:status='SINGLE_ZIP_PARENT_CITY_SECTION';action='INTEGRATE_IN_PARENT_CITY_NO_CHILD_NEIGHBORHOOD'
 elif p:status='MULTI_ZIP_CITY_LOCAL_AREA_RESEARCH';action='VERIFY_NAMED_POLYGON_AND_UNIQUE_CONTENT'
 else:status='UNRESOLVED_PARENT_OR_ALIAS';action='REVIEW_AUTHORITATIVE_PLACE_IDENTITY'
 report={'legacy_name_id':state.lower()+'/'+slug,'name':nname,'state':state,'source_postal_city':n.get('pc',''),'source_metro_label':n.get('m',''),'source_parent_candidate':p['canonical_url'] if p else '','parent_source_field':psource,'site_city_url_same_name':'|'.join(sorted(set(already_city+same_name_other_city))),'all_source_zips':'|'.join(zips),'census_2020_zctas':'|'.join(sorted(zres)),'original_32488_approved_zips':'|'.join(sorted(on_site)),'official_census_place_geoids':'|'.join(sorted(official)),'official_census_zip_overlap_count':sum(len(z) for z in official.values()),'same_name_already_main_city':str(bool(already_city)),'present_in_prior_6854_named_drafts':str((state,slug) in source_draft_slug),'provisional_class':status,'proposed_action':action,'publication':'NOINDEX_GEO_AND_CONTENT_REVIEW','source_vintage':'Historical Internet4All March2026 names + 2020 Census ZCTA-PLACE','lat_original_point':n.get('lat',''),'lon_original_point':n.get('lng',''),'critical_note':'Source point and postal ZIP association do not prove municipal/neighborhood boundary'}
 out.append(report)
assert len(out)==len(names)
writecsv(OUT/'ALL_19251_LEGACY_LOCAL_NAMES_TRIAGE.csv',out,list(out[0]))
ctr=collections.Counter(r['provisional_class'] for r in out)
sums={'historical_total':len(out),'statuses':dict(ctr),'matched_prior_6854_drafts':sum(r['present_in_prior_6854_named_drafts']=='True' for r in out),'legacy_names_with_original_approved_zips':sum(bool(r['original_32488_approved_zips']) for r in out),'legacy_names_with_residential_zctas':sum(bool(r['census_2020_zctas']) for r in out),'names_eligible_for_immediate_new_website_indexing':0,'missing_names_not_in_legacy_cannot_be_counted_without_official_dataset':True,'source':'legacy 2026-03 neighborhood-pages.ts + 2020 Census ZIP-to-PLACE relationship'}
(OUT/'ALL_19251_HISTORICAL_NAMES_QA.json').write_text(json.dumps(sums,indent=2))
print(json.dumps(sums,indent=2));
# Export owner-friendly example list of official place matches absent from draft subset.
unseen=[r for r in out if r['provisional_class']=='INDEPENDENT_CENSUS_PLACE_RESEARCH_CANDIDATE' and r['present_in_prior_6854_named_drafts']!='True']
writecsv(OUT/'ADDITIONAL_CENSUS_PLACE_GAPS_OUTSIDE_PRIOR_6854.csv',unseen,list(out[0]))
print('additional census place gaps outside 6854:',len(unseen))

