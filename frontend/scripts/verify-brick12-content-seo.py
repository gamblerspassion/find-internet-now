#!/usr/bin/env python3
"""Data/source acceptance for Brick11 without running a website/React build."""
from pathlib import Path
import csv,collections,gzip,hashlib,json,re
R=Path(__file__).resolve().parents[1]
DATA=R/'public/data'; REPORT=R/'reports/content-engine'; RESULTS=R/'reports/BRICK12_SOURCE_CONTENT_SEO_ACCEPTANCE.json'
load=lambda path:json.loads(path.read_text(encoding='utf8'))
def rows(name):
 with (REPORT/name).open(newline='',encoding='utf8') as f:return list(csv.DictReader(f))
seo=load(R/'reports/SEO_PUBLICATION_AUDIT.json')
kw=rows('KEYWORD_OWNER_DECISIONS_ALL_10856.csv')
owner=rows('PAGE_INTENT_OWNERS_ALL_'+str(seo['totals']['allSelectedPaths'])+'.csv')
bridge=load(R/'research-contract/source-bridge/BRIDGE_PROVENANCE_QA.json')
zipqa=load(REPORT/'NATIONAL_INTEGRATED_CONTENT_AUDIT.json')
provider=load(R/'reports/PROVIDER_CITY_CONTENT_ENRICHMENT_QA.json')
city=load(R/'reports/CITY_BUYER_CHOICES_QA.json')
keywordQA=load(REPORT/'KEYWORD_PAGE_OWNER_RECONCILIATION_QA.json')
paths={x['path'] for x in owner}
errors=[]
def check(condition,message):
 if not condition:errors.append(message)
check(len(kw)==10856,'keyword original rows not preserved')
check(len(owner)==seo['totals']['allSelectedPaths'],'candidate route-owner rows do not match SEO inventory')
check(len(paths)==len(owner),'duplicate route owners')
check(len(kw)==keywordQA['historical_audited_terms'],'keyword QA row count mismatch')
check(len(paths)==seo['totals']['allSelectedPaths'],'SEO owner count mismatch')
check(zipqa['zip_examined']==41730,'ZIP inventory lost source records')
check(sum(zipqa['decisions'].values())==41730,'ZIP editorial decisions do not reconcile')
check(seo['totals']['sourceZips']==41730,'SEO source ZIP count changed')
check(seo['totals']['selectedZips']==sum(x['family']=='zip' for x in owner),'ZIP selected count mismatch')
check(seo['totals']['selectedCities']==sum(x['family']=='city' for x in owner),'city selected count mismatch')
check(seo['totals']['selectedProviderCities']==sum(x['family']=='provider_city' for x in owner),'provider-city selected count mismatch')
check(provider['summary']['requires_editorial_hold']==74,'provider-city held count unexpected')
check(provider['summary']['new_measured_local_contrast']==565,'measured provider-city contrasts unexpectedly absent')
check(city['national_statistics']['city_editorial_review']==90,'city held count unexpectedly absent')
check(bridge['source_zip_records']==33791,'R36/R35 bridge ZIP count changed')
check(bridge['vintage_handling'].startswith('H3 fractions are archival'),'archived research vintage note missing')
check(bridge['output_sha256']==hashlib.sha256((R/'research-contract/source-bridge/r36_r35_accepted_zip_context.json.gz').read_bytes()).hexdigest(),'research evidence bridge checksum mismatch')
check(sum(bool(x['brick11_primary_route']) for x in kw)==keywordQA['keywords_with_direct_specific_route'],'keyword QA direct ownership count mismatched')
check(all((not x['brick11_primary_route'] or x['brick11_primary_route'] in paths) for x in kw),'keyword targeted an unapproved route')
check(all((x['current_new_site_query_demand']=='UNKNOWN' and x['old_site_gsc_attribution']=='NOT_CLAIMED') for x in kw),'keyword claims fabricated current demand or old-site attribution')
check(all(x['publication_status']=='EDITORIAL_CANDIDATE_NOT_PUBLISHED' for x in owner),'candidate route mislabeled as published')
# Known inherited misleading SEO mappings must be quarantined.
samples=['google fiber','ziply fiber','fidium internet near me','cox internet deals','mediacom internet availability','earthlink fiber prices','uscellular vs verizon','t mobile magenta plans','spectrum mobile deals','at&t mobile deal']
lookup={x['keyword'].lower():x for x in kw}
for word in samples:
 x=lookup.get(word)
 check(x is not None,'missing historical keyword sample '+word)
 if x:check(not x['brick11_primary_route'],'unsupported mobile/brand sample incorrectly assigned: '+word)
check(keywordQA['no_new_routes_created'] is True,'keyword generator reports invented routes')
qa={
 'schema':'fin.brick12-source-seo-acceptance.v1',
 'status':'PASS' if not errors else 'FAIL',
 'automated_checks':24+len(samples),
 'source_research_zips':bridge['source_zip_records'],
 'all_source_zips':seo['totals']['sourceZips'],
 'candidate_routes':len(owner),
 'keyword_rows':len(kw),
 'keyword_existing_page_owners':keywordQA['keywords_with_direct_specific_route'],
 'keywords_held_or_excluded':keywordQA['keywords_held_or_excluded'],
 'unmapped_consumer_brand_keyword_holds':keywordQA['keyword_decisions'].get('HOLD_UNMAPPED_CONSUMER_BRAND',0),
 'wireless_phone_keyword_holds':keywordQA['keyword_decisions'].get('HOLD_WIRELESS_PHONE_INTENT',0),
 'provider_city_missing_local_answer_held':provider['summary']['requires_editorial_hold'],
 'new_provider_city_contrasts':provider['summary']['new_measured_local_contrast'],
 'city_content_held':city['national_statistics']['city_editorial_review'],
 'build_and_deployment_attempted':False,
 'errors':errors,
 'limitations':['Historical keyword observations are not current search volumes or new-domain rankings',
                'Research60 has unpromoted source methods and uncertified archived reporting periods',
                'No current retail offer/fees address eligibility inferred from FCC data',
                'Source-backed eligibility is not human editorial sign-off or live indexation']}
RESULTS.write_text(json.dumps(qa,indent=2)+'\n')
print(json.dumps(qa,indent=2))
if errors:raise SystemExit(1)
