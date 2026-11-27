#!/usr/bin/env python3
"""Check that the actual Research60/FCC editorial packets survived and are used by this site.
Does not generate text or pretend automated originality equals search ranking.
"""
import json,pathlib,collections,hashlib
root=pathlib.Path(__file__).resolve().parent.parent; data=root/'public/data'; output=root/'reports'
summary=collections.Counter();cats=collections.Counter();qs=collections.Counter();roles=collections.Counter();mismatch=[];lead_unique=collections.Counter();facts_count=0
for file in sorted((data/'markets').glob('*.json')):
 if not (len(file.stem)==3 and file.stem.isdigit()):continue
 prefix=file.stem
 d=json.load(open(file));bp=json.load(open(data/'page-blueprints'/file.name))['pages']
 for zip,market in d['markets'].items():
  summary['zip_total']+=1
  blue=bp.get(zip)
  if not blue: mismatch.append('missing blueprint:'+zip);continue
  summary['blueprint_linked']+=1
  status=market['network_data_status'];summary['zip_'+status.lower()]+=1
  findings=market.get('findings') or []
  if findings:summary['with_findings']+=1
  if market.get('speed_summary'):summary['speed_summary_present']+=1
  if blue.get('research_questions'):summary['questions_present']+=1
  if blue.get('buyer_guidance_topics'):summary['buyer_guidance_present']+=1
  if blue.get('lead_research'):
   lead=blue['lead_research'];category=lead.get('category','')
   cats[category]+=1;qs[lead.get('question_group','')]+=1;summary['with_lead']+=1
   if not any(f.get('category')==category for f in findings):mismatch.append('lead_missing_source_finding:'+zip)
   else:summary['lead_matches_market_finding']+=1
   lead_unique[(category,lead.get('question_group'),str(lead.get('measurements'))[:120])]+=1
  if blue.get('supporting_research'):summary['with_supporting_findings']+=1
  facts_count+=len(findings)
for f in sorted((data/'provider-cities').glob('[A-Z][A-Z].json')):
 r=json.load(open(f))
 for city,entry in r['cities'].items():
  for brand,record in entry.get('brands',{}).items():
   summary['provider_city_pages']+=1
   v=record.get('local_zip_difference')
   if v and v.get('difference_points',0)>=12:summary['provider_city_local_difference_leads']+=1
   elif {'fiber','dsl'}<=set(record.get('technologies') or []):summary['provider_city_multi_service_leads']+=1
   elif {'fiber','fixed_wireless'}<=set(record.get('technologies') or []):summary['provider_city_multi_service_leads']+=1
   elif {'cable','fiber'}<=set(record.get('technologies') or []):summary['provider_city_multi_service_leads']+=1
res={'status':'PASS' if summary['zip_total']==41730 and summary['blueprint_linked']==41730 else 'FAIL',
 'totals':dict(summary),'market_finding_records':facts_count,'lead_category_counts':dict(cats.most_common()),'consumer_question_families':dict(qs.most_common()),
 'distinct_lead_measurement_fingerprints':len(lead_unique),'lead_mismatch_count':len(mismatch),'lead_mismatch_examples':mismatch[:25],
 'content_usage':['ZIP pages read source-backed market findings and their selected lead from page-blueprints.','City pages read entire city ZIP rollups and local findings.','Provider-city introductions now interpret verified local footprint variation and connection type differences.','The historical keyword mapping only targets real route IDs; it does not auto-publish pages.'],
 'limitations':['This is source/data integration QA, NOT full human editorial review or guarantee of Google indexing.','The historic Research60 observation period is not combined mathematically with current FCC reporting.','Only verified offer feeds may supply retail prices.']}
output.mkdir(exist_ok=True); (output/'NATIONAL_CONTENT_ENGINE_WIRING_QA.json').write_text(json.dumps(res,indent=2))
print(json.dumps({k:v for k,v in res.items() if k not in ('lead_category_counts','consumer_question_families','lead_mismatch_examples')},indent=2))
if res['status']!='PASS':raise SystemExit(1)
