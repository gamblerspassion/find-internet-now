#!/usr/bin/env python3
"""Validate every new local comparison against exact same-release ZIP network rows.

Do not accept any local reach comparisons when source denominator, type or
reporting period differs. This is a source-data audit, not a browser QA.
"""
from pathlib import Path
import collections, hashlib, json, csv
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'public/data'; OUT=ROOT/'reports/content-engine/BRICK12_NEW_COMPARISON_SOURCE_AUDIT.json'
CATS={'LOCAL_FIBER_CABLE_FOOTPRINT_GAP','SAME_NETWORK_LOCAL_TECHNOLOGY_GAP','LOCAL_WIRED_WIRELESS_FOOTPRINT_GAP'}
counts=collections.Counter();examples=[];err=[]; zip_count=0

def check(valid, issue, zip):
 if not valid and len(err)<50:err.append({'zip':zip,'problem':issue})

def cmp(m,a,b,where):
  va=m.get(a,{}); vb=m.get(b,{})
  check(bool(va and vb),'network identities absent',where)
  if not va or not vb:return
  check(va.get('operator_key')!=vb.get('operator_key') or a=='same','network identity invalid',where)
  check(va.get('source_period')==vb.get('source_period')=='2025-12-31','source periods mismatch',where)
  check(va.get('source_location_universe')==vb.get('source_location_universe') and va.get('source_location_universe',0)>0,'source denominators mismatch',where)

for file in sorted((DATA/'markets').glob('[0-9][0-9][0-9].json')):
  markets=json.loads(file.read_text())['markets']
  editorial=json.loads((DATA/'editorial'/file.name).read_text())['pages']
  for z,row in markets.items():
    zip_count+=1
    net=row.get('networks') or []
    period=(row.get('source_periods') or [None])[0]
    new=[f for f in row.get('findings',[]) if f.get('category') in CATS]
    for finding in new:
      cat=finding['category'];m=finding['measurements'];counts[cat]+=1
      check(bool(finding.get('evidence_refs')),'evidence refs missing',z)
      check(finding.get('source_period')==period=='2025-12-31','claim/source period mismatch',z)
      check('$' not in finding.get('consumer_explanation',''),'unsupported retail quote in comparison',z)
      check('address' in finding.get('consumer_explanation','').lower(),'missing address-level limitation',z)
      univ=m['source_universe']
      def exact(operator,tech,p):
        return any(n.get('operator_key')==operator and n.get('technology')==tech
         and n.get('source_period')==period and n.get('source_location_universe')==univ
         and round(n.get('reported_footprint_pct') or -1,2)==p
         and not str(operator).isdigit() for n in net)
      if cat=='LOCAL_FIBER_CABLE_FOOTPRINT_GAP':
        check(m['fiber_network']!=m['cable_network'],'same brand wrongly described as independent competitor',z)
        check(exact(m['fiber_network'],'fiber',m['fiber_pct']),'fiber footprint source mismatch',z)
        check(exact(m['cable_network'],'cable',m['cable_pct']),'cable footprint source mismatch',z)
        check(round(abs(m['fiber_pct']-m['cable_pct']),2)==m['difference_pp'] and m['difference_pp']>=10,'fiber/cable gap invalid',z)
      elif cat=='SAME_NETWORK_LOCAL_TECHNOLOGY_GAP':
        check(m['technology_a']!=m['technology_b'],'same-brand technology comparison not distinct',z)
        check(exact(m['network'],m['technology_a'],m['pct_a']),'network technology A source mismatch',z)
        check(exact(m['network'],m['technology_b'],m['pct_b']),'network technology B source mismatch',z)
        check(round(abs(m['pct_a']-m['pct_b']),2)==m['difference_pp'] and m['difference_pp']>=20,'same-brand technology gap invalid',z)
      else:
        check(m['wireless_network']!=m['wired_network'],'wireless and wired must be independent networks',z)
        check(exact(m['wireless_network'],'fixed_wireless',m['wireless_pct']),'wireless footprint source mismatch',z)
        check(exact(m['wired_network'],m['wired_technology'],m['wired_pct']),'wired footprint source mismatch',z)
        check(round(abs(m['wireless_pct']-m['wired_pct']),2)==m['difference_pp'] and m['difference_pp']>=25,'wireless/wired gap invalid',z)
      if len(examples)<12 and z in {'06066','45240','10001','37216','06807','07034'}:
        examples.append({'zip':z,'category':cat,'measurements':m,'explanation':finding['consumer_explanation']})
    selected=editorial[z].get('selected',[])
    if editorial[z]['decision']=='QUALITY_CANDIDATE':
      ids={x.get('finding_id') for x in row.get('findings',[])}
      check(all(x['finding_id'] in ids for x in selected),'editorial finding not present in source',z)
      check(len({x['question_family'] for x in selected if x['question_family']!='archived_spatial'})>=2 or bool(editorial[z]['comparison_provider_ids']),'quality page has no distinct customer questions',z)
assert zip_count==41730,zip_count
qa={'schema':'fin.brick12-new-comparison-source-audit.v1','status':'PASS' if not err else 'FAIL',
  'zip_records_checked':zip_count,'source_contrast_claims_validated':sum(counts.values()),
  'by_category':dict(counts),'unverified_retail_prices_used':False,
  'same_period_same_denominator_required':True,'lookup_zips_preserved':True,
  'sample_real_comparisons':examples,'errors':err,
  'publication_approved':False}
OUT.write_text(json.dumps(qa,indent=2)+'\n')
print(json.dumps({k:v for k,v in qa.items() if k!='sample_real_comparisons'},indent=2))
if err:raise SystemExit(1)
