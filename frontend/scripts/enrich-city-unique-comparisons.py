#!/usr/bin/env python3
"""Use real neighboring ZIP network evidence to make held city pages useful.

Never invent coverage or providers. Fills only cities without pre-existing
geo18Comparison or cityNetworkComparison. Leaves truly indistinguishable city
pages for editorial review rather than padding them with generic text.
"""
from pathlib import Path
import json,collections,re
ROOT=Path(__file__).resolve().parents[1];D=ROOT/'public/data';OUT=ROOT/'reports';OUT.mkdir(exist_ok=True)
script=(ROOT/'src/content/spectrumOhioMetroZips.mjs').read_text()
allowed=set(json.loads(re.search(r'SPECTRUM_METRO_ZIPS = new Set\((\[.*?\])\)',script).group(1)))
stateFiles=list((D/'overviews/cities_by_state').glob('[A-Z][A-Z].json'))
needed={}
for p in stateFiles:
 d=json.loads(p.read_text())
 for slug,city in d['cities'].items():
  if city.get('seoIndexCandidate') and (city.get('cityEditorialQuality')or{}).get('decision')=='QUALITY_CANDIDATE' and not city.get('geo18Comparison') and not city.get('cityNetworkComparison'):
   needed[(p.stem,slug)]=city
zips=set(x['zip'] for c in needed.values() for x in c.get('zips',[])); prefixes={z[:3] for z in zips};markets={}
for prefix in prefixes:
 p=D/'markets'/f'{prefix}.json'
 if not p.exists():continue
 for z,r in json.loads(p.read_text()).get('markets',{}).items():
  if z in zips:markets[z]=r
# Guard against different towns with the same name being grouped as a city.
# The existing Census ZIP-border graph is local evidence; do not compare ZIPs
# with no direct / 2-hop / 3-hop geographic relationship as "across town".
prefixCache={}
def peers(zipcode):
 pre=zipcode[:3]
 if pre not in prefixCache:
  p=D/'markets'/f'{pre}.json'
  prefixCache[pre]=json.loads(p.read_text()).get('markets',{}) if p.exists() else {}
 return {row['zip'] for row in (prefixCache[pre].get(zipcode,{}) or {}).get('official_border_peers',[])}
def nearby(a,b):
 if a==b:return False
 frontier={a};seen={a}
 for depth in range(3):
  nextset=set()
  for z in frontier:
   nextset.update(peers(z))
  if b in nextset:return True
  frontier=nextset-seen;seen.update(nextset)
  if not frontier:break
 return False
labels={'fiber':'fiber' ,'cable':'cable','fixed_wireless':'fixed wireless','dsl':'DSL'}
results=collections.Counter();not_enriched=[];updatedFiles=[];enriched=[]
for p in stateFiles:
 d=json.loads(p.read_text());changed=False
 for slug,c in d['cities'].items():
  if (p.stem,slug) not in needed:continue
  key=(p.stem,slug)
  if c.get('cityLocalChoice'):
   prior=c['cityLocalChoice']
   if nearby(prior['lower']['zip'],prior['higher']['zip']):
    results['already_enriched']+=1;continue
   del c['cityLocalChoice'];changed=True;results['geography_held_prior_choice']+=1
  observations=collections.defaultdict(list)
  for z in {x['zip'] for x in c.get('zips',[])}:
   r=markets.get(z,{})
   if r.get('network_data_status')!='DIRECT':continue
   nets=[n for n in r.get('networks',[]) if n.get('technology') in labels and (n.get('operator_key')!='spectrum' or z in allowed)]
   for tech in labels:
    t=[n for n in nets if n.get('technology')==tech and n.get('reported_footprint_pct') is not None]
    if t:
     n=max(t,key=lambda x:(float(x.get('reported_footprint_pct') or 0),float(x.get('reported_location_count') or 0)))
     observations['pct_'+tech].append({'zip':z,'value':round(float(n.get('reported_footprint_pct')),2),'provider':n.get('reporter') or n.get('operator_key'),'technology':tech,'period':n.get('source_period') or '2025-12-31'})
   wired={n.get('operator_key') for n in nets if n.get('technology') in ('fiber','cable','dsl')}
   observations['wired_networks'].append({'zip':z,'value':len(wired),'provider':'','technology':'wired','period':(r.get('source_periods') or ['2025-12-31'])[0]})
  choices=[]
  for metric,values in observations.items():
   if len(values)<2:continue
   nearby_pairs=[(hi,lo) for hi in values for lo in values if hi['value']>lo['value'] and nearby(hi['zip'],lo['zip'])]
   if not nearby_pairs:continue
   high,low=max(nearby_pairs,key=lambda pair:pair[0]['value']-pair[1]['value']);delta=round(high['value']-low['value'],2)
   if metric.startswith('pct_') and delta>=4:
    tech=metric.split('_',1)[1]
    # Visible local source difference with no claim about specific homes.
    score=delta + {'fiber':10,'cable':8,'fixed_wireless':4,'dsl':0}[tech]
    choices.append((score,{'kind':'technology_footprint','metric':labels[tech],'lower':low,'higher':high,'difference':delta,'source_period':high['period']}))
   if metric=='wired_networks' and delta>=1:
    choices.append((delta*6,{'kind':'wired_choice_count','metric':'wired provider reports','lower':low,'higher':high,'difference':delta,'source_period':high['period']}))
  if choices:
   _,chosen=max(choices,key=lambda x:x[0])
   c['cityLocalChoice']=chosen;changed=True;results['enriched']+=1
   enriched.append({'state':p.stem,'city':c['city'],'slug':slug,'metric':chosen['metric'],'lower_zip':chosen['lower']['zip'],'higher_zip':chosen['higher']['zip'],'difference':chosen['difference']})
  else:
   results['held']+=1;not_enriched.append({'state':p.stem,'city':c['city'],'slug':slug,'zips':[x['zip'] for x in c.get('zips',[])]})
 if changed:
  p.write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False)+'\n')
  updatedFiles.append(p.relative_to(ROOT).as_posix())
report={'schema':'fin.city-comparisons-from-fcc-v1','reviewed':len(needed),'enriched':results['enriched']+results['already_enriched'],'newly_enriched_in_this_run':results['enriched'],'already_enriched':results['already_enriched'],'held_previous_nonlocal_comparison':results['geography_held_prior_choice'],'held_no_distinct_numeric_contrast':results['held'],'changed_state_files':len(updatedFiles),'changed_files':updatedFiles,'held_cities':sorted(not_enriched,key=lambda x:(x['state'],x['city'])),'sample_enriched':sorted(enriched,key=lambda x:(-x['difference'],x['city']))[:20],'source_note':'Direct local FCC ZIP network evidence only. Full residential eligibility is not claimed. Distinct measured comparisons generated only when meaningful difference exists.'}
(OUT/'CITY_LOCALLY_UNIQUE_ENRICHMENT_2026-11-17.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k not in ('changed_files','sample_enriched')},indent=2))
