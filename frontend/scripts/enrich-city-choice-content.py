#!/usr/bin/env python3
"""City buyer comparison and independent page-value decision on same source.

Only documented consumer brands and overlapping source ZIP associations count.
This is not an exact municipality coverage metric or proof of service at a home.
"""
import collections,json,pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1]; DATA=ROOT/'public/data'; REPORT=ROOT/'reports'
approved=set(json.loads((DATA/'provider-cities/seo-eligibility.json').read_text())['providerCityPaths'])
stats=collections.Counter();sample=[]
for fn in sorted((DATA/'overviews/cities_by_state').glob('[A-Z][A-Z].json')):
 cities=json.loads(fn.read_text());brandfile=DATA/'provider-cities'/fn.name
 brandcities=json.loads(brandfile.read_text())['cities'] if brandfile.exists() else {}
 for slug,city in cities['cities'].items():
  if not city.get('seoIndexCandidate'):continue
  stats['source_seo_city_candidates']+=1
  brands=brandcities.get(slug,{}).get('brands',{});members=[]
  for key,record in brands.items():
   zips=set(record.get('reported_zips',[]))
   if len(zips)>=2:members.append((key,record,set(record.get('technologies',[])),zips))
  candidates=[]
  for i,(ka,a,ta,za) in enumerate(members):
   for kb,b,tb,zb in members[i+1:]:
    common=za&zb
    different=('fiber' in ta and 'cable' in tb) or ('cable' in ta and 'fiber' in tb) or (bool(ta&{'fiber','cable','dsl'}) and 'fixed_wireless' in tb) or (bool(tb&{'fiber','cable','dsl'}) and 'fixed_wireless' in ta)
    if len(common)>=2 and different:
     candidates.append((len(common),bool('fiber' in ta or 'fiber' in tb),ka,a,ta,kb,b,tb,common))
  if candidates:
   n,_,ka,a,ta,kb,b,tb,zips=max(candidates,key=lambda x:(x[0],x[1],x[2],x[5]))
   city['cityNetworkComparison']={
    'a_id':ka,'a_name':a['brand_name'],'a_technologies':sorted(ta),
    'b_id':kb,'b_name':b['brand_name'],'b_technologies':sorted(tb),
    'shared_reported_zip_count':n,'example_shared_zips':sorted(zips)[:6],
    'source_period':'2025-12-31','source_basis':'Two curated consumer brands reported within the same city-associated ZIP areas; network and shopping claims remain separate'}
   stats['source_supported_brand_comparisons']+=1
  child=sum(f'/internet/{fn.stem.lower()}/{slug}/{brand}' in approved for brand in brands)
  reason='measured_fiber_variation' if city.get('geo18Comparison') else ('two_brand_shared_zip_technology_comparison' if candidates else ('verified_provider_city_child' if child else 'no_distinct_city_level_comparison'))
  decision='QUALITY_CANDIDATE' if reason!='no_distinct_city_level_comparison' else 'EDITORIAL_REVIEW'
  city['cityEditorialQuality']={'decision':decision,'reason':reason,'qualified_provider_city_children':child}
  stats['city_'+decision.lower()]+=1
  if decision=='EDITORIAL_REVIEW' and len(sample)<25:sample.append({'state':fn.stem,'slug':slug,'city':city['city'],'zips':len(city['zips'])})
 fn.write_text(json.dumps(cities,separators=(',',':'))+'\n')
report={'schema':'fin.city-meaningful-choice-quality.v1','national_statistics':dict(stats),'samples_editorial_hold':sample,'note':'Weak cities remain searchable as city lookups but are not automatically published to Google'}
(REPORT/'CITY_BUYER_CHOICES_QA.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
