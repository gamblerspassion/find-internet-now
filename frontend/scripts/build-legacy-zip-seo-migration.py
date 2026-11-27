#!/usr/bin/env python3
"""Reconcile every ORIGINAL approved SEO ZIP route, excluding postal lookup extras.
No publish/redirect: geography, content equivalence, and address-preserving UX must pass first.
"""
import csv,json
from pathlib import Path
from collections import Counter,defaultdict
ROOT=Path(__file__).resolve().parents[1]
IN=ROOT/'research_inputs/city-first-v1'
OUT=ROOT/'release-evidence/named-area-national'
legacy=json.loads((ROOT/'public/data/seo/release-manifest.json').read_text())
old=set(legacy['familyPaths']['zip'])
assert len(old)==32488
candidates=defaultdict(list)
for r in csv.DictReader((OUT/'NAMED_LOCAL_AREA_SOURCE_MATCHED_DRAFTS.csv').open()):
 for z in r['overlapping_existing_local_zips'].split('|'):
  if z:candidates[f'/zip/{z}'].append(r)
rows=[]
with (IN/'locked-v1-zip-migration.csv').open(encoding='utf-8-sig',newline='') as f:
 for r in csv.DictReader(f):
  u=r['legacy_zip_url']
  if u not in old:continue
  a=r['v1_action'];lookup=candidates.get(u,[])
  if a=='RETAIN_LOCAL_ZIP_SEO_PAGE' and lookup:
   updated='RESEARCH_NAMED_PLACE_REPLACEMENT_PENDING_GEOGRAPHY'
   status='PROVISIONAL_ZIP_RETAINED_UNTIL_NAMED_PLACE_APPROVAL'
  elif a=='RETAIN_LOCAL_ZIP_SEO_PAGE':
   updated='RETAIN_DISTINCT_ZIP_RESEARCH_PENDING_EDITORIAL_QA'
   status='PROPOSED_INDEPENDENT_ZIP'
  elif a=='MERGE_INTO_CITY_AND_REDIRECT_AFTER_QA':
   updated='CONSOLIDATE_INTO_CITY_AND_REDIRECT_AFTER_QA'
   status='HOLD_REDIRECT_UNTIL_TARGET_CONTENT_AND_UX_VERIFIED'
  elif a=='CITY_LOOKUP_NO_STANDALONE_INDEX':
   updated='CITY_CONTENT_OR_ZIP_LOOKUP_NO_SEPARATE_SEO'
   status='LOOKUP_OR_CITY_SECTION'
  else:
   updated='REPAIR_ZCTA_PARENT_BEFORE_URL_CHANGE'
   status='GEOGRAPHY_REPAIR'
  rows.append({'legacy_zip_url':u,'zip':u[-5:],'state':r['state'],'old_seo_source_decision':'SOURCE_APPROVED',
    'existing_city_page_url':r['existing_city_page_url'],'v1_action':a,
    'national_named_conversion_action':updated,'route_status':status,
    'intended_city_canonical':r['proposed_target_url'] if a=='MERGE_INTO_CITY_AND_REDIRECT_AFTER_QA' else '',
    'matched_named_draft_count':len(lookup),
    'matched_named_draft_paths':'|'.join(t['url'] for t in lookup),
    'postal_only':str(r['market_geo_basis']=='POSTAL_ONLY_ZIP'),
    'publication_gate':'CONTENT_IDENTITY_GEOGRAPHY_AND_ORDER_FLOW_QA'})
assert len(rows)==len(old)==len({r['legacy_zip_url'] for r in rows}),len(rows)
assert not any(r['postal_only']=='True' for r in rows),'postal only mixed into old residential SEO inventory'
c=Counter(r['national_named_conversion_action'] for r in rows)
expected={'CONSOLIDATE_INTO_CITY_AND_REDIRECT_AFTER_QA':23384,
 'CITY_CONTENT_OR_ZIP_LOOKUP_NO_SEPARATE_SEO':2516,
 'REPAIR_ZCTA_PARENT_BEFORE_URL_CHANGE':25,
 'RESEARCH_NAMED_PLACE_REPLACEMENT_PENDING_GEOGRAPHY':2918,
 'RETAIN_DISTINCT_ZIP_RESEARCH_PENDING_EDITORIAL_QA':3645}
assert dict(c)==expected,(dict(c),expected)
with (OUT/'ORIGINAL_32488_APPROVED_ZIP_SEO_PAGE_MIGRATION_REGISTER.csv').open('w',newline='',encoding='utf8') as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(sorted(rows,key=lambda r:r['zip']))
report={'original_zip_seo_page_count':len(old),'postal_only_in_original_approved_inventory':0,
 'original_approved_zip_family_actions':dict(c),
 'check_total':sum(c.values()),
 'status':'EXACT_ROUTE_BY_ROUTE_PROPOSED_MIGRATION; NOT DEPLOYED',
 'note':'The previous 25,925 arithmetic non-retained figure includes 23,384 city merges, 2,516 city/lookup-only pages, and 25 unresolved parent-ZCTA cases. 2,918 currently independent ZIP pages intersect historical named candidates; none has been redirected.'}
(OUT/'ORIGINAL_32488_ZIP_SEO_MIGRATION_AUDIT.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
