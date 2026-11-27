#!/usr/bin/env python3
"""Reconcile local SEO directories to same current territory & city-quality decision.

Preserves raw FCC market and provider-city state shards. Source-approval reports
from older releases remain unchanged; this is a commercial/SEO publication scope.
"""
from pathlib import Path
import json,re,collections
R=Path(__file__).resolve().parents[1]
D=R/'public/data'
TXT=(R/'src/content/spectrumOhioMetroZips.mjs').read_text()
SLUGS=set(json.loads(re.search(r'SPECTRUM_METRO_CITY_SLUGS = new Set\((\[.*?\])\)',TXT).group(1)))
REPORTED=set(json.loads(re.search(r'SPECTRUM_METRO_REPORTED_ZIPS = new Set\((\[.*?\])\)',TXT).group(1)))
OH=json.loads((D/'provider-cities/OH.json').read_text())['cities']
SPECTRUM_SEO_SLUGS={slug for slug in SLUGS if len(set(OH.get(slug,{}).get('brands',{}).get('spectrum',{}).get('reported_zips',[])) & REPORTED)>=2}
held=set()
for p in sorted((D/'overviews/cities_by_state').glob('[A-Z][A-Z].json')):
 d=json.loads(p.read_text())
 for slug,c in d['cities'].items():
  if c.get('seoIndexCandidate') and (c.get('cityEditorialQuality') or {}).get('decision')=='QUALITY_CANDIDATE' and len(c.get('zips',[]))>=2 and not (c.get('geo18Comparison') or c.get('cityNetworkComparison') or c.get('cityLocalChoice')):held.add(f'/internet/{p.stem.lower()}/{slug}')
manifest=D/'provider-cities/seo-eligibility.json';m=json.loads(manifest.read_text());before={k:len(m[k]) for k in ('cityPaths','providerCityPaths')}
prior=R/'reports/SPECTRUM_AND_CITY_PUBLICATION_RECONCILIATION_2026-11-17.json'
if prior.exists():before=json.loads(prior.read_text())['before']
m['cityPaths']=[p for p in m['cityPaths'] if p not in held]
m['providerCityPaths']=[p for p in m['providerCityPaths'] if not (p.endswith('/spectrum') and not (p.startswith('/internet/oh/') and p.split('/')[3] in SPECTRUM_SEO_SLUGS))]
manifest.write_text(json.dumps(m,separators=(',',':'))+'\n')
for p in sorted((D/'provider-cities/seo-cities').glob('[A-Z][A-Z].json')):
 a=json.loads(p.read_text());valid={x.split('/')[-1] for x in m['cityPaths'] if x.startswith(f'/internet/{p.stem.lower()}/')}
 a['slugs']=[s for s in a['slugs'] if s in valid]
 p.write_text(json.dumps(a,separators=(',',':'))+'\n')
p=D/'provider-cities/by-brand/spectrum.json';a=json.loads(p.read_text());a['cities']=[c for c in a['cities'] if c['state']=='OH' and c['city_slug'] in SPECTRUM_SEO_SLUGS];p.write_text(json.dumps(a,separators=(',',':'))+'\n')
p=D/'provider-states/manifest.json';st=json.loads(p.read_text());initial=len(st['paths']);st['paths']=[s for s in st['paths'] if not (s.startswith('/providers/spectrum/') and s!='/providers/spectrum/oh')];st['source_index_candidates']=st.get('source_index_candidates',st['index_candidates']);st['index_candidates']=len(st['paths']);st['territory_held_index_candidates']=st['source_index_candidates']-len(st['paths']);
for info in st['by_brand'].get('spectrum',[]):
 if info['state']!='OH' and info['index_candidate']:info['index_candidate']=False;info['territory_held']=True
for state,info in st['by_state'].items():
 info['index_candidates']=sum(1 for route in st['paths'] if route.endswith('/'+state.lower()))
p.write_text(json.dumps(st,separators=(',',':'))+'\n')
assert len(m['cityPaths'])==2481 and len(m['providerCityPaths'])==6849 and st['index_candidates']==238
assert not any('/spectrum' in p and not p.startswith('/internet/oh/') for p in m['providerCityPaths'])
report={'schema':'fin.territory-publication-reconciliation.v1','before':before,'after':{'city':len(m['cityPaths']),'provider_city':len(m['providerCityPaths']),'provider_state':st['index_candidates']},'held_cities':sorted(held),'spectrum_allowed_city_slugs':sorted(SLUGS),'spectrum_eligible_provider_city_slugs':sorted(SPECTRUM_SEO_SLUGS),'spectrum_provider_city_paths':[s for s in m['providerCityPaths'] if s.endswith('/spectrum')], 'remaining_raw_provider_state_pairs':st['source_provider_state_pairs'], 'note':'Only commercial visibility / SEO indexes changed. FCC raw data and all other provider shopping ranks unchanged.'}
(R/'reports/SPECTRUM_AND_CITY_PUBLICATION_RECONCILIATION_2026-11-17.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
