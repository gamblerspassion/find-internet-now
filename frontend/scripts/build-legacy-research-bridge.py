#!/usr/bin/env python3
"""Preserve the original Internet4ALL R13/R20/R23/R24 and historical research inputs
inside Find Internet Now development source, with source-aware, NON-PUBLIC SQLite.
No retail offer activation, site indexing changes, deployment or pricing promotion.
"""
from __future__ import annotations
import os, json, csv, gzip, sqlite3, hashlib, shutil, io, sys, collections, datetime, argparse
from pathlib import Path
from zipfile import ZipFile

parser=argparse.ArgumentParser(description='Rebuild private historical Internet4ALL evidence bridge; never publishes sale prices')
parser.add_argument('--frontend', type=Path, default=Path(__file__).resolve().parents[1])
parser.add_argument('--input-dir', type=Path, default=None, help='Directory of original source archives for --refresh; if omitted, rebuild from preserved source extracts')
parser.add_argument('--refresh', action='store_true', help='Re-extract originals from --input-dir and rewrite source manifest')
args=parser.parse_args()
FRONT=args.frontend.resolve()
INPUT=args.input_dir.resolve() if args.input_dir else None
ROOT=FRONT/'data/source-archives/internet4all/recovered-national-sources'
RAW=ROOT/'raw'
RAW.mkdir(parents=True,exist_ok=True)
SCRIPTS=FRONT/'scripts'
DB=ROOT/'LEGACY_NATIONAL_SOURCE_EVIDENCE.sqlite'
VERS={'R13':'SIGNAL_R13_APPROVED_PRICING_MARKET_ENGINE_2026-10-30.zip','R20':'SIGNAL_R20_NATIONAL_INTELLIGENCE_AND_PROVIDER_UPDATES_2026-10-30.zip','R23':'SIGNAL_R23_NATIONAL_COMMERCE_INTELLIGENCE_2026-10-30.zip','R24':'SIGNAL_R24_NATIONAL_FCC_COMMERCE_RECOVERY_2026-10-30.zip'}
PICK={
'R13':['public/approved_pv_catalog.json','public/other_provider_reference_catalog.json','R13_PRICE_SOURCE_RECONCILIATION.csv','R13_PROVIDER_MARKET_COUNTS.csv','R13_ARCHIVED_PRICE_CONFLICTS.csv','QA_RESULTS.json'],
'R20':['SIGNAL_R20/inputs/provider_registry.json','SIGNAL_R20/inputs/pv_approved_catalog.json','SIGNAL_R20/outputs/internal/evidence_backed_comparisons.csv.gz','SIGNAL_R20/outputs/internal/ranked_plan_market.csv.gz','SIGNAL_R20/outputs/internal/market_keyword_theme_candidates.csv.gz','SIGNAL_R20/outputs/public/market_insights.csv.gz','SIGNAL_R20/outputs/internal/provider_configuration_snapshot.json'],
'R23':['SIGNAL_R23/outputs/R23_COMMERCIAL_CANDIDATES.csv.gz','SIGNAL_R23/outputs/R23_MARKET_STRATEGY_ALL_POSTAL.csv.gz','SIGNAL_R23/outputs/R23_ENGINE_METRICS.json'],
'R24':['SIGNAL_R24/outputs/R24_COMMERCIAL_EVIDENCE.csv.gz','SIGNAL_R24/outputs/R24_LOW_SPEED_RECOVERY.csv.gz','SIGNAL_R24/outputs/R24_ALL_FCC_REPORTER_TECH.csv.gz','SIGNAL_R24/outputs/R24_BRAND_TECH_COVERAGE.csv.gz','SIGNAL_R24/outputs/R24_MARKET_FCC_CONTEXT.csv.gz','SIGNAL_R24/outputs/R24_NATIONAL_POSTAL_DECISIONS.csv.gz','SIGNAL_R24/outputs/R24_RECONCILIATION.csv.gz']}
OTHERS=['Internet4ALL_COMPLETE_25PCT_PROVIDER_CITY_LIST_2026-10-23.csv','Internet4ALL_COMPLETE_25PCT_PROVIDER_ZIP_NETWORKS_2026-10-23.csv','Internet4ALL_Keyword_Inventory_Audited_2026-10-23.csv','Internet4ALL_High_Intent_Keyword_Candidates_2026-10-23.csv','Stance_Complete_Provider_ZIP_Matrix_2026-10-18.csv','Internet4ALL_Provider_Offer_Mismatch_Audit_2026-10-23.csv','Internet4All_Provider_Extraction_Roster_2026-10-22.csv','41_PLAN_REVIEW_QUEUE.csv']
files=[]
if args.refresh:
 if INPUT is None: raise SystemExit('--refresh requires --input-dir pointing to the original source ZIPs')
 for ver,pkg in VERS.items():
  src=INPUT/pkg
  with ZipFile(src) as z:
   for n in PICK[ver]:
    out=RAW/ver/Path(n)
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_bytes(z.read(n))
    files.append({'source_release':ver,'original_zip':pkg,'original_member':n,'relative_path':str(out.relative_to(ROOT)),'bytes':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest()})
 orig=ROOT/'ORIGINAL_SIGNAL_R13_APPROVED_PRICING_MARKET_ENGINE_2026-10-30.zip'
 shutil.copy2(INPUT/VERS['R13'],orig)
 files.append({'source_release':'R13','original_zip':VERS['R13'],'original_member':'WHOLE_ARCHIVE','relative_path':orig.name,'bytes':orig.stat().st_size,'sha256':hashlib.sha256(orig.read_bytes()).hexdigest()})
 for name in OTHERS:
  src=INPUT/name
  if not src.exists():raise FileNotFoundError(src)
  out=RAW/'originals'/name
  out.parent.mkdir(parents=True,exist_ok=True)
  shutil.copy2(src,out)
  files.append({'source_release':'ORIGINAL','original_zip':None,'original_member':name,'relative_path':str(out.relative_to(ROOT)),'bytes':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest()})
else:
 manifest_path=ROOT/'SOURCE_FILE_MANIFEST.json'
 if not manifest_path.exists():raise SystemExit('Missing preserved source manifest; provide --input-dir and --refresh')
 files=json.loads(manifest_path.read_text())
 for item in files:
  f=ROOT/item['relative_path']
  if not f.exists() or f.stat().st_size!=item['bytes'] or hashlib.sha256(f.read_bytes()).hexdigest()!=item['sha256']:
   raise SystemExit(f'Source integrity failure: {f}')

# Preserve historic provenance. Do NOT generate public routes or prices from this bridge.
if DB.exists(): DB.unlink()
c=sqlite3.connect(DB)
c.execute('PRAGMA journal_mode=OFF');c.execute('PRAGMA synchronous=OFF')
c.execute('CREATE TABLE source_members (release TEXT, original_archive TEXT, original_member TEXT, relative_path TEXT, bytes INTEGER, sha256 TEXT)')
c.executemany('INSERT INTO source_members VALUES(?,?,?,?,?,?)',[(x['source_release'],x['original_zip'],x['original_member'],x['relative_path'],x['bytes'],x['sha256']) for x in files]);
c.execute('CREATE INDEX source_members_release ON source_members(release)')

# Current market register is the only authoritative current website route universe.
c.execute('CREATE TABLE current_zip_registry (zip TEXT PRIMARY KEY, state TEXT, context_status TEXT, speed_loaded INTEGER)')
cur=[]
for f in sorted((FRONT/'public/data/markets').glob('???.json')):
 data=json.loads(f.read_text())
 for z,x in data['markets'].items():cur.append((z,x.get('state'),x.get('network_data_status'),int(bool(x.get('speed_summary')))))
c.executemany('INSERT INTO current_zip_registry VALUES(?,?,?,?)',cur)
current_zips=set(x[0] for x in cur)

# Preserve all 185,206 old provider-market observations; nothing is treated as an active offer.
c.execute('CREATE TABLE r13_provider_market (zip TEXT, state TEXT, provider TEXT, program TEXT, technology TEXT, tier TEXT, historical_fcc_pct REAL, historical_10020_locations INTEGER, archived_advertised_price REAL, archived_price_status TEXT, present_in_new_site INTEGER, source_release TEXT)')
zip_r13=set();count=0
with ZipFile(ROOT/'ORIGINAL_SIGNAL_R13_APPROVED_PRICING_MARKET_ENGINE_2026-10-30.zip') as z:
 for name in z.namelist():
  if not name.startswith('public/market_shards/') or not name.endswith('.json'):continue
  shard=json.loads(z.read(name))
  rows=[]
  for zipcode,x in shard['zip_markets'].items():
   zip_r13.add(zipcode)
   for p in x.get('providers',[]):
    rows.append((zipcode,x.get('state'),p.get('provider'),p.get('program'),p.get('tech'),p.get('tier'),p.get('fcc_coverage_pct'),p.get('fcc_covered_100_20_locations'),p.get('advertised_starting_price_usd'),p.get('price_status'),int(zipcode in current_zips),'R13_2026-10-30'))
  c.executemany('INSERT INTO r13_provider_market VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',rows);count+=len(rows)
c.execute('CREATE INDEX r13_market_zip ON r13_provider_market(zip)')
c.execute('CREATE INDEX r13_market_program ON r13_provider_market(program,zip)')
assert count==185206,(count,'expected original 185206')

# Reconstruct source lines from zipped original extracts (no internal material accidentally public).
def load_gz_csv(where,table,cols):
 path=RAW/where;c.execute('CREATE TABLE '+table+' ('+','.join('"'+x+'" TEXT' for x in cols)+')');count=0
 with gzip.open(path,'rt',newline='',encoding='utf8') as f:
  r=csv.DictReader(f)
  if list(r.fieldnames)!=cols:raise ValueError((table,r.fieldnames,cols))
  buf=[]
  for row in r:
   buf.append(tuple(row[k] for k in cols))
   if len(buf)>=5000:c.executemany('INSERT INTO '+table+' VALUES('+','.join('?' for _ in cols)+')',buf);count+=len(buf);buf=[]
  if buf:c.executemany('INSERT INTO '+table+' VALUES('+','.join('?' for _ in cols)+')',buf);count+=len(buf)
 if 'zip' in cols:c.execute('CREATE INDEX '+table+'_zip ON '+table+'(zip)')
 elif 'zcta' in cols:c.execute('CREATE INDEX '+table+'_zcta ON '+table+'(zcta)')
 return count

# Specific full national source records.
TABLES={
 'r23_commercial_candidates':'R23/SIGNAL_R23/outputs/R23_COMMERCIAL_CANDIDATES.csv.gz',
 'r24_commercial_evidence':'R24/SIGNAL_R24/outputs/R24_COMMERCIAL_EVIDENCE.csv.gz',
 'r24_low_speed_recovery':'R24/SIGNAL_R24/outputs/R24_LOW_SPEED_RECOVERY.csv.gz',
 'r24_fcc_reporter_technology':'R24/SIGNAL_R24/outputs/R24_ALL_FCC_REPORTER_TECH.csv.gz',
 'r24_brand_technology':'R24/SIGNAL_R24/outputs/R24_BRAND_TECH_COVERAGE.csv.gz',
}
tcounts={}
for table,where in TABLES.items():
 with gzip.open(RAW/where,'rt',newline='',encoding='utf8') as f:header=next(csv.reader(f))
 tcounts[table]=load_gz_csv(where,table,header)

# Original source ZIP, keyword and 25pct research source rows are retained in queryable tables.
ORIG_TABLES={
 'old_25pct_city':'Internet4ALL_COMPLETE_25PCT_PROVIDER_CITY_LIST_2026-10-23.csv',
 'old_25pct_zip':'Internet4ALL_COMPLETE_25PCT_PROVIDER_ZIP_NETWORKS_2026-10-23.csv',
 'old_provider_zip_matrix':'Stance_Complete_Provider_ZIP_Matrix_2026-10-18.csv',
 'old_keyword_ledger':'Internet4ALL_Keyword_Inventory_Audited_2026-10-23.csv',
 'old_high_intent_keywords':'Internet4ALL_High_Intent_Keyword_Candidates_2026-10-23.csv',
 'old_plan_review_queue':'41_PLAN_REVIEW_QUEUE.csv',
}
for table,name in ORIG_TABLES.items():
 with (RAW/'originals'/name).open(newline='',encoding='utf-8-sig') as f:
  reader=csv.reader(f);hdr=next(reader)
  safe=[]
  for i,h in enumerate(hdr):
   h=h.strip().lower().replace(' ','_').replace('/','_').replace('-','_').replace('.','_').replace('(','').replace(')','').replace('%','pct').replace('$','usd')
   if not h or h in safe:h=(h or 'column')+f'_{i}'
   safe.append(h)
  c.execute('CREATE TABLE '+table+' ('+','.join('"'+h+'" TEXT' for h in safe)+')')
  buf=[];n=0
  for row in reader:
   if len(row)!=len(safe):continue
   buf.append(tuple(row));
   if len(buf)>=3000:c.executemany('INSERT INTO '+table+' VALUES('+','.join('?' for _ in safe)+')',buf);n+=len(buf);buf=[]
  if buf:c.executemany('INSERT INTO '+table+' VALUES('+','.join('?' for _ in safe)+')',buf);n+=len(buf)
  tcounts[table]=n

# A PV-approved 2026-10-26 *old-site* snapshot is a source credential, not today's price approval.
cat=json.loads((RAW/'R13/public/approved_pv_catalog.json').read_text())
c.execute('CREATE TABLE r13_approved_oldsite_plans(provider TEXT, plan_id TEXT, name TEXT, download_mbps REAL, monthly_price REAL, source_basis TEXT, source_file_sha TEXT, current_sale_approved INTEGER)')
for p in cat['providers']:
 for item in p['plans']:
  c.execute('INSERT INTO r13_approved_oldsite_plans VALUES(?,?,?,?,?,?,?,0)',(p['provider_id'],item['plan_id'],item['name'],item['download_mbps'],item['monthly_price'],p.get('source_basis'),item.get('source_file_sha')))

# Reconcile local new-site sources; at most source-level counts, not a new buyer UI.
new_catalog=json.loads((FRONT/'src/data/commercial/partnerCatalog.json').read_text())
new_ids={p['id'] for p in new_catalog['programs']};new_brand_ids={p['brandId'] for p in new_catalog['programs']}
rows=c.execute('SELECT provider,plan_id,name,download_mbps,monthly_price FROM r13_approved_oldsite_plans ORDER BY provider,download_mbps').fetchall()
price_audit=[]
for provider,plan_id,name,mbps,price in rows:
 p=next((x for x in new_catalog['programs'] if x['id']==provider),None)
 if not p:status='inactive_or_absent_new_site_program'
 elif any(x['name']==name and x['monthlyUsd']==price for x in p['priceExamples']):status='historical_price_and_name_match'
 elif any(x['downloadMbps']==mbps and x['monthlyUsd']==price for x in p['priceExamples']):status='historical_speed_and_price_match'
 elif any(x['downloadMbps']==mbps for x in p['priceExamples']):status='same_speed_price_conflict_or_distinct_offer'
 else:status='archived_plan_not_in_current_examples'
 price_audit.append({'provider':provider,'plan_id':plan_id,'name':name,'speed_mbps':mbps,'r13_price_usd':price,'new_site_source_example_status':status,'source_date':'2026-10-26','current_address_qualified':False})

# Compare old full commercial candidate universe to *current* market universe; source-only orphan keys are preserved.
source_join={}
for table in ['r13_provider_market',*TABLES]:
 source_join[table]={'rows':c.execute(f'SELECT count(*) FROM {table}').fetchone()[0]}
 cols=[x[1] for x in c.execute(f'PRAGMA table_info({table})')]
 col='zip' if 'zip' in cols else 'zcta' if 'zcta' in cols else None
 keys={r[0] for r in c.execute(f'SELECT DISTINCT {col} FROM {table} WHERE {col} IS NOT NULL')} if col else set()
 source_join[table].update({'distinct_zips':len(keys),'zips_in_new_site':len(keys&current_zips),'zips_not_in_new_site':len(keys-current_zips)})

# Public has no payout, route promise, channel rules, or old GSC canonical copied by this integration.
c.commit();c.execute('ANALYZE');c.execute('VACUUM');c.close()
summary={'generated_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'HISTORICAL_SOURCE_RECONCILIATION_PRIVATE_ONLY',
 'source_files_copied':len(files),'source_members_sha_verified':len(files),'current_zip_routes':len(current_zips),'current_zips_with_source_speed':sum(x[3] for x in cur),
 'r13_market_rows':count,'r13_distinct_zips':len(zip_r13),'r13_oldsite_approved_plans':len(rows),'r13_oldsite_price_validation':'approved_site_snapshot_not_current_offer',
 'source_join':source_join,'legacy_other_tables':tcounts,'legacy_plan_reconciliation_counts':dict(collections.Counter(x['new_site_source_example_status'] for x in price_audit)),
 'no_live_price_updates':True,'no_public_payout_exports':True,'no_live_checkout_changes':True}
(ROOT/'SOURCE_BRIDGE_SUMMARY.json').write_text(json.dumps(summary,indent=2)+'\n')
(ROOT/'SOURCE_FILE_MANIFEST.json').write_text(json.dumps(files,indent=2)+'\n')
with (ROOT/'R13_VS_NEW_SITE_APPROVED_PRICE_EVIDENCE.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(price_audit[0]));w.writeheader();w.writerows(price_audit)
(ROOT/'README.md').write_text('''# Internet4ALL original source bridge — Find Internet Now (private)\n\nAll artifacts here are **historical evidence for new-site source integration**, not a live product feed or an active seller agreement. The original R13/R20/R23/R24 artifacts were recovered directly from the For Richer For Poorer LLC Drive. R20/R23/R24 compressed source tables are extracted verbatim with SHA-256 provenance. R13 full original ZIP is preserved to retain its 99 market shards, approved *old site* snapshot catalog and build code. This folder belongs outside `public/` and must never be exposed as a customer download or served by a CDN.\n\nThe SQLite database joins old source evidence by ZIP and provider without modifying the current 41,730-ZIP runtime. R13's legacy EarthLink and altafiber programs remain evidence only; no historic retail plan is promoted as currently authorized or address-qualified. R23/R24 payouts, historical commercial routes, and original ZIP matrix are internal and should not enter public JS/HTML. Historical keyword volumes and old Internet4ALL canonicals do not become new-site rankings or canonicals.\n\nRebuild offline from the retained original sources with `python3 frontend/scripts/build-legacy-research-bridge.py`. To ingest a newer owner-approved source archive collection, pass `--refresh --input-dir <directory>`; no provider price is automatically activated.\n''')
print(json.dumps(summary,indent=2)[:6500]);print('DB bytes:',DB.stat().st_size)
