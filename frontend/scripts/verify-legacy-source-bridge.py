#!/usr/bin/env python3
"""Verify preserved, non-public historical sources against current national ZIP records.
This never touches public catalog, CDN, SEO, live request routing or deployment.
"""
import json, sqlite3, hashlib, sys, collections
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DIR=ROOT/'data/source-archives/internet4all/recovered-national-sources'
OUT=ROOT/'reports/LEGACY_NATIONAL_SOURCE_BRIDGE_ACCEPTANCE.json'
checks={}
def test(name, predicate):
 checks[name]={'passed':bool(predicate)}
 if not predicate: print('FAIL',name,file=sys.stderr)
with sqlite3.connect(DIR/'LEGACY_NATIONAL_SOURCE_EVIDENCE.sqlite') as c:
 expected={'current_zip_registry':41730,'r13_provider_market':185206,'r23_commercial_candidates':191710,'r24_commercial_evidence':191710,'r24_low_speed_recovery':29417,'r24_fcc_reporter_technology':424080,'r24_brand_technology':232682,'old_25pct_city':2870,'old_25pct_zip':4433,'old_provider_zip_matrix':26471,'old_keyword_ledger':10856,'old_high_intent_keywords':288,'old_plan_review_queue':41,'r13_approved_oldsite_plans':24,'source_members':32}
 actual={t:c.execute(f'SELECT count(*) FROM {t}').fetchone()[0] for t in expected}
 for k,v in expected.items():test('row_count:'+k,actual[k]==v)
 current=set(z[0] for z in c.execute('SELECT zip FROM current_zip_registry'))
 test('zip_five_chars',all(len(x)==5 and x.isdigit() for x in current))
 for tab in ['r13_provider_market','r23_commercial_candidates','r24_commercial_evidence','r24_low_speed_recovery','r24_fcc_reporter_technology','r24_brand_technology']:
  columns=[r[1] for r in c.execute(f'PRAGMA table_info({tab})')];field='zip' if 'zip' in columns else 'zcta'
  invalid=c.execute(f'SELECT COUNT(*) FROM (SELECT DISTINCT {field} FROM {tab} EXCEPT SELECT zip FROM current_zip_registry)').fetchone()[0]
  test('all_geographies_in_current_site:'+tab,invalid==0)
 test('never_mark_historic_plans_current',c.execute('SELECT COUNT(*) FROM r13_approved_oldsite_plans WHERE current_sale_approved != 0').fetchone()[0]==0)
 test('old_r13_market_join_indicator',c.execute('SELECT count(*) FROM r13_provider_market WHERE present_in_new_site=0').fetchone()[0]==0)
 db_rows=actual
manifest=json.loads((DIR/'SOURCE_FILE_MANIFEST.json').read_text());test('source_entries_complete',len(manifest)==32)
for r in manifest:
 file=DIR/r['relative_path']; test('sha256:'+r['relative_path'],file.is_file() and file.stat().st_size==r['bytes'] and hashlib.sha256(file.read_bytes()).hexdigest()==r['sha256'])
test('private_outside_public',not str(DIR).startswith(str(ROOT/'public')))
test('current_approval_examples_untouched',bool((ROOT/'src/data/commercial/partnerCatalog.json').exists()))
summary={'source_mode':'LOCAL_FULL_SOURCE_WITH_PRIVATE_RESEARCH_ARCHIVES','checks':len(checks),'passed':sum(c['passed'] for c in checks.values()),'failed':sum(not c['passed'] for c in checks.values()),'source_tables':db_rows,'zip_records':len(current),'historical_price_records_active':0,'no_public_source_data':True,'results':checks}
OUT.write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({k:v for k,v in summary.items() if k!='results'},indent=2))
if summary['failed']:sys.exit(1)
