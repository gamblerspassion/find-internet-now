#!/usr/bin/env python3
"""Replace out-of-territory Spectrum competitor mentions with actual local provider ZIP evidence.

Underlying FCC source is retained; only consumer-facing/local shopping summaries
are changed. This avoids claiming Spectrum is offered outside the owner's turf.
"""
from pathlib import Path
import collections,json,re
R=Path(__file__).resolve().parents[1];D=R/'public/data';O=R/'reports'
seo=set(json.loads((D/'provider-cities/seo-eligibility.json').read_text())['providerCityPaths'])
metro=set(json.loads(re.search(r'SPECTRUM_METRO_CITY_SLUGS = new Set\((\[.*?\])\)',(R/'src/content/spectrumOhioMetroZips.mjs').read_text()).group(1)))
priorFile=O/'NONLOCAL_SPECTRUM_COMPARISON_REPLACEMENT_2026-11-17.json'
prior=json.loads(priorFile.read_text()) if priorFile.exists() else {'enriched_paths':[]}
records=collections.defaultdict(list)
for f in (D/'provider-cities').glob('[A-Z][A-Z].json'):
 st=f.stem;d=json.loads(f.read_text())
 for slug,city in d['cities'].items():
  for brand,r in city['brands'].items():
   route=f'/internet/{st.lower()}/{slug}/{brand}'
   if route not in seo or (st=='OH' and slug in metro):continue
   if (r.get('local_competitor_contrast') or {}).get('alternative_brand_id')=='spectrum' and not r.get('local_zip_difference') and not r.get('local_coverage_examples'):
    records[st].append((slug,brand,r['reported_zips'],r['operator_ids']))
need=set(z for entries in records.values() for _,_,zips,_ in entries for z in zips);data={}
for pre in set(z[:3] for z in need):
 p=D/'markets'/f'{pre}.json'
 if p.exists():
  d=json.loads(p.read_text())['markets']
  data.update({z:d[z] for z in need if z.startswith(pre) and z in d})
changed=[];missing=[]
for st,items in records.items():
 p=D/'provider-cities'/f'{st}.json';d=json.loads(p.read_text());dirty=False
 for slug,brand,zips,ops in items:
  options=[]
  for z in zips:
   ns=[n for n in data.get(z,{}).get('networks',[]) if n.get('operator_key') in ops and n.get('technology')!='satellite' and isinstance(n.get('reported_footprint_pct'),(float,int))]
   if ns:
    top=max(ns,key=lambda n:(float(n['reported_footprint_pct']),n.get('reported_location_count') or 0))
    options.append({'zip':z,'technology':top['technology'],'reported_footprint_pct':round(float(top['reported_footprint_pct']),2),'reported_locations':int(top.get('reported_location_count') or 0),'reported_location_universe':int(top.get('source_location_universe') or 0),'source_period':top.get('source_period')})
  options.sort(key=lambda v:(-v['reported_locations'],-v['reported_footprint_pct'],v['zip']))
  if len(options)>=2:
   d['cities'][slug]['brands'][brand]['local_coverage_examples']=options[:6];dirty=True;changed.append(f'/internet/{st.lower()}/{slug}/{brand}')
  else:missing.append(f'/internet/{st.lower()}/{slug}/{brand}')
 if dirty:p.write_text(json.dumps(d,separators=(',',':'))+'\n')
allChanged=sorted(set(prior['enriched_paths'])|set(changed))
report={'schema':'fin.nonlocal-spectrum-shopping-contrast-replacement.v1','identified':len(allChanged)+len(missing),'newly_enriched_in_this_run':len(changed),'enriched':len(allChanged),'remaining':missing,'enriched_paths':allChanged,'note':'Local merchant-relevant provider measurements replace an out-of-territory Spectrum comparison in visible shopping content. No changes to raw FCC source.'}
(O/'NONLOCAL_SPECTRUM_COMPARISON_REPLACEMENT_2026-11-17.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k not in ('enriched_paths',)},indent=2))
