#!/usr/bin/env python3
"""Read-only FCC cross-check of Pass 6 source counts in published provider-city records.
Does not fetch data, change records, or infer address-level availability.
"""
import argparse, collections, json, pathlib, sys

def verify(frontend):
  base=frontend/'public/data'
  release=json.loads((base/'seo/release-manifest.json').read_text())
  needed=collections.defaultdict(list)
  issues=[];states={};total=0;non_numeric=0
  for route in release['familyPaths']['provider_city']:
    _,_,st,slug,brand=route.split('/'); ST=st.upper()
    if ST not in states: states[ST]=json.loads((base/'provider-cities'/f'{ST}.json').read_text())['cities']
    r=states[ST][slug]['brands'][brand];d=r.get('local_zip_difference')
    if not d:
      non_numeric+=1;continue
    counts=r.get('local_zip_difference_source_counts');total+=1
    if not counts:issues.append([route,'missing both source counts']);continue
    for side in ('higher','lower'):
      if not counts.get(side):issues.append([route,f'missing {side}']);continue
      needed[d[side+'_zip'][:3]].append((route,d[side+'_zip'],side,d['technology'],round(float(d[side+'_pct']),2),d['source_period'],tuple(r['operator_ids']),counts[side]))
  checked=0;sparse_routes=set();other_routes=set()
  for prefix,rows in sorted(needed.items()):
    p=base/'markets'/f'{prefix}.json'
    if not p.exists():issues.append([prefix,'missing market shard']);continue
    markets=json.loads(p.read_text())['markets']
    for route,z,side,tech,pct,period,ops,counts in rows:
      raw=markets.get(z)
      if not raw or raw.get('network_data_status')!='DIRECT':issues.append([route,z,'missing direct source']);continue
      match=[n for n in raw.get('networks',[]) if n.get('operator_key') in ops and n.get('technology')==tech and
             n.get('source_period')==period and round(float(n.get('reported_footprint_pct',-100)),2)==pct]
      if not match:issues.append([route,z,'no FCC match']);continue
      verified=(min(int(n['reported_location_count']) for n in match),min(int(n['source_location_universe']) for n in match))
      expected=(counts['reported_locations'],counts['source_location_universe'])
      if verified!=expected:issues.append([route,z,'source count differs',expected,verified]);continue
      checked+=1
      if verified[0]<10 or verified[1]<100:sparse_routes.add(route)
      else:other_routes.add(route)
  summary={'approved_city_pages':len(release['familyPaths']['city']),'approved_provider_city_pages':len(release['familyPaths']['provider_city']),
    'provider_city_pages_with_zip_differences':total,'direct_fcc_observations_verified':checked,
    'pages_with_sparse_source':len(sparse_routes),'pages_with_strong_both_zip_sources':total-len(sparse_routes),
    'pages_without_zip_difference':non_numeric,'issues':len(issues),'examples':issues[:12],
    'raw_market_shards_updated':False,'read_only':True}
  return summary

if __name__=='__main__':
  ap=argparse.ArgumentParser();ap.add_argument('--frontend',type=pathlib.Path,default=pathlib.Path(__file__).resolve().parents[1]);ap.add_argument('--output',type=pathlib.Path)
  args=ap.parse_args();result=verify(args.frontend)
  if args.output:args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(json.dumps(result,indent=2)+'\n')
  print(json.dumps(result,indent=2));sys.exit(2 if result['issues'] or result['direct_fcc_observations_verified']!=10408 else 0)
