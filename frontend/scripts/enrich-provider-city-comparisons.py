#!/usr/bin/env python3
"""Make brand-city content demonstrate a real overlapping local alternative.

Uses only the released provider-city/ZCTA brand relations, not commercial
candidates, inferred address availability, provider prices, or postal city totals.
"""
import json,pathlib,collections
ROOT=pathlib.Path(__file__).resolve().parents[1]
BASE=ROOT/'public/data/provider-cities'
existing=json.loads((BASE/'seo-eligibility.json').read_text())
original=set(existing['providerCityPaths']);counts=collections.Counter();examples=[]
for fn in sorted(BASE.glob('[A-Z][A-Z].json')):
 shard=json.loads(fn.read_text());change=False
 for slug,city in shard['cities'].items():
  for brand,rec in city['brands'].items():
   route=f'/internet/{fn.stem.lower()}/{slug}/{brand}'
   if route not in original:continue
   tech=set(rec.get('technologies',[]));diff=rec.get('local_zip_difference') or {}
   has_answer=(diff.get('difference_points',0)>=12 and diff.get('higher_zip') and diff.get('lower_zip')) or (('fiber' in tech and 'dsl' in tech) or ('fiber' in tech and 'fixed_wireless' in tech) or ('fiber' in tech and 'cable' in tech))
   if has_answer:counts['existing_specific_answer']+=1;continue
   own=set(rec.get('reported_zips') or [])
   alt=[]
   for other,record in city['brands'].items():
    if brand==other:continue
    othertech=set(record.get('technologies') or []);common=own&set(record.get('reported_zips') or [])
    different=(('fixed_wireless' in tech or 'dsl' in tech) and bool(othertech&{'fiber','cable'})) or (bool(tech&{'fiber','cable'}) and 'fixed_wireless' in othertech)
    if different and len(common)>=2:
     alt.append((len(common),bool(othertech&{'fiber','cable'}),other,record,sorted(common)))
   if alt:
    overlap,_,other,r,common=max(alt,key=lambda x:(x[0],x[1],x[2]))
    rec['local_competitor_contrast']={
      'alternative_brand_id':other,'alternative_name':r['brand_name'],
      'alternative_technologies':sorted(set(r['technologies'])),
      'overlapping_reported_zip_count':overlap,
      'overlapping_reported_zips':common[:10],
      'source_period':'2025-12-31',
      'geographic_grain':'Two different consumer-brand reports within the same city-associated ZCTAs; neither an exact city share nor same-address eligibility',
      'basis':'Existing dated provider-city brand ZIP relation, not commercial carrier authorization'}
    change=True;counts['new_measured_local_contrast']+=1
    if len(examples)<12:examples.append({'page':route,'with':r['brand_name'],'shared_zips':overlap})
   else:counts['requires_editorial_hold']+=1
 if change:fn.write_text(json.dumps(shard,separators=(',',':'))+'\n')
report={'schema':'fin.provider-city-contrast-enrichment.v1','original_candidates':len(original),'summary':dict(counts),'example_comparisons':examples,'source_note':'ZIP co-reporting, not a shared-address promise; no added price claims'}
(ROOT/'reports/PROVIDER_CITY_CONTENT_ENRICHMENT_QA.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
