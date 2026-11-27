#!/usr/bin/env python3
"""Generate an explicit, conservative Cincinnati/Dayton Spectrum sales-market ZIP allowlist.

Seeds: existing Ohio FCC source ZIPs labeled Cincinnati or Dayton. Expand across
at most THREE official Census ZCTA border links (no national Spectrum FCC footprint
is interpreted as our marketing contract). This permits neighboring suburbs while
excluding unrelated Ohio and out-of-state markets. Reviewable/replaceable by
owner-supplied exact sales ZIP sheet when available.
"""
from pathlib import Path
import json, collections
ROOT=Path(__file__).resolve().parents[1]
market_dir=ROOT/'public/data/markets'
source={}
for p in sorted(market_dir.glob('[0-9][0-9][0-9].json')):
 for z,r in json.loads(p.read_text()).get('markets',{}).items():
  if r.get('state')=='OH':source[z]=r
seeds={z for z,r in source.items() if str(r.get('area_label','')).lower() in {'cincinnati','dayton'}}
seen=set(seeds); frontier=set(seeds)
for i in range(3):
 nxt={p['zip'] for z in frontier for p in source[z].get('official_border_peers',[]) if p.get('state')=='OH' and p['zip'] in source}
 frontier=nxt-seen
 seen|=frontier
assert '45240' in seen and '45011' in seen and '45324' in seen and '45504' in seen
assert '43215' not in seen and '43004' not in seen
slugs=set()
active={z for z in seen if any(n.get('operator_key')=='spectrum' and (n.get('reported_footprint_pct') or 0)>0 for n in source[z].get('networks',[]))}
shard=json.loads((ROOT/'public/data/provider-cities/OH.json').read_text())
for slug,row in shard.get('cities',{}).items():
 rec=row.get('brands',{}).get('spectrum')
 if rec and any(z in seen for z in rec.get('reported_zips',[])):slugs.add(slug)
result=ROOT/'src/content/spectrumOhioMetroZips.mjs'
result.write_text('''/** Spectrum SALES visibility: Cincinnati & Dayton, southern Ohio only.
 * Generated from Census-border-adjacent Ohio FCC ZIPs (3 hops from ZIPs
 * labeled Cincinnati/Dayton). This is a conservative marketing-area scope,
 * NOT a claim Spectrum has no national FCC network footprint.
 * Replace with the exact Spectrum sales-turf ZIP list when supplied.
 */\n'''+f'export const SPECTRUM_METRO_ZIPS = new Set({json.dumps(sorted(seen),separators=(",",":"))});\n'+f'export const SPECTRUM_METRO_CITY_SLUGS = new Set({json.dumps(sorted(slugs),separators=(",",":"))});\n'+f'export const SPECTRUM_METRO_REPORTED_ZIPS = new Set({json.dumps(sorted(active),separators=(",",":"))});\n')
status={'rule':'Spectrum commercial visibility ONLY within Cincinnati/Dayton Ohio ZIP-border markets','seed_source':'Ohio market.area_label exactly Cincinnati or Dayton','border_expansion_hops':3,'seed_zip_count':len(seeds),'allowed_ohio_zips':len(seen),'allowed_spectrum_city_slugs':len(slugs),'allowed_spectrum_reported_zips':len(active),'sample_allowed':['45240','45011','45324','45504'],'sample_excluded':['43215','43004','41011','78250'],'note':'Metro approximation based on source adjacency, pending exact provider sales-territory ZIP list; not a nationwide FCC coverage filter.'}
(ROOT/'reports').mkdir(exist_ok=True)
(ROOT/'reports/SPECTRUM_CINCINNATI_DAYTON_TERRITORY.json').write_text(json.dumps(status,indent=2)+'\n')
print(json.dumps(status,indent=2))
