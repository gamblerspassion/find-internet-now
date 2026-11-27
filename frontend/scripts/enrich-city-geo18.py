#!/usr/bin/env python3
"""Create GEO18 source-backed differences across city-associated ZIPs.

A city association is NOT an exact municipal footprint. Percentages are the
largest *single* fiber reporter in each separate ZIP's comparable FCC period.
"""
import collections,json,pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1]
DATA=ROOT/'public/data';REPORT=ROOT/'reports'
facts={}
for p in sorted((DATA/'markets').glob('[0-9][0-9][0-9].json')):
 for z,market in json.loads(p.read_text())['markets'].items():
  if market.get('network_data_status')!='DIRECT' or market.get('source_periods')!=['2025-12-31']:continue
  options=[n for n in market.get('networks',[]) if n.get('technology')=='fiber' and n.get('source_period')=='2025-12-31' and isinstance(n.get('reported_footprint_pct'),(int,float))]
  if options:
   top=max(options,key=lambda n:n['reported_footprint_pct']);facts[z]=(round(top['reported_footprint_pct'],2),top['operator_key'])
stats=collections.Counter();samples=[];holds=[]
for p in sorted((DATA/'overviews/cities_by_state').glob('[A-Z][A-Z].json')):
 shard=json.loads(p.read_text());edited=False
 for slug,city in shard['cities'].items():
  if not city.get('seoIndexCandidate'):continue
  stats['seo_city_candidates_examined']+=1
  options=[(str(z['zip']),facts[str(z['zip'])]) for z in city.get('zips',[]) if str(z['zip']) in facts]
  if len(options)<2:
   stats['insufficient_comparable_zip_evidence']+=1;continue
  lo,hi=min(options,key=lambda x:x[1][0]),max(options,key=lambda x:x[1][0]);gap=round(hi[1][0]-lo[1][0],2)
  if gap<20 or lo[0]==hi[0]:
   stats['no_material_fiber_variation']+=1;continue
  city['geo18Comparison']={
   'source_period':'2025-12-31','metric':'Largest single reported fiber network footprint within each ZIP-area source',
   'lower_zip':lo[0],'lower_pct':lo[1][0],'higher_zip':hi[0],'higher_pct':hi[1][0],
   'difference_percentage_points':gap,'comparable_direct_zip_count':len(options),
   'city_associated_zip_count':len(city['zips']),
   'source_references':[f'FCC:2025-12-31:ZCTA:{lo[0]}',f'FCC:2025-12-31:ZCTA:{hi[0]}'],
   'caveat':'City-associated Census ZIP areas, not exact municipal BSL totals; distinct provider networks may lead different ZIPs, and address qualification is not established.'}
  edited=True;stats['geo18_measured_city_comparisons']+=1
  if len(samples)<12:samples.append({'state':p.stem,'city':city['city'],'slug':slug,'lower':lo,'higher':hi})
 if edited:p.write_text(json.dumps(shard,separators=(',',':'))+'\n')
report={'schema':'fin.city-geo18-analysis.v1','national_statistics':dict(stats),'samples':samples,'source_note':'Comparisons use source period 2025-12-31 and separate ZIP denominators, not city-wide household shares.'}
(REPORT/'CITY_GEO18_COMPARISONS_QA.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
