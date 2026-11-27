"""Derive national guide statistics from direct, nonfixture ZIP records, not retail territory filters.
Usage: python3 scripts/build-commercial-research.py (from frontend or any directory).
"""
import collections, json, pathlib
root=pathlib.Path(__file__).resolve().parents[1]
files=sorted((root/'public/data/markets').glob('[0-9][0-9][0-9].json'))
assert len(files)==918, f'Incomplete source: {len(files)} shards'
by=collections.defaultdict(collections.Counter); seen=set(); periods=set()
for f in files:
 doc=json.loads(f.read_text()); assert not doc.get('_fixture')
 for z,m in doc['markets'].items():
  assert z not in seen;seen.add(z)
  if m.get('network_data_status')!='DIRECT' or m.get('_fixture'):continue
  st=m.get('state'); assert st
  c=by[st];c['direct']+=1
  networks=m.get('networks',[]); tech={n.get('technology') for n in networks}
  for t in ('fiber','cable','fixed_wireless','satellite','dsl'):
   c[t]+=t in tech
  c['fiberCable']+= {'fiber','cable'}<=tech
  wired={n.get('operator_key') or n.get('frn') or n.get('provider_id') for n in networks if n.get('technology') in ('fiber','cable','dsl') and (n.get('reported_footprint_pct') or 0)>=20};wired.discard(None)
  c['wired2']+=len(wired)>=2;c['wired3']+=len(wired)>=3
  c['wirelessWithoutMajorWired']+=('fixed_wireless' in tech and not wired)
  speeds=[n for n in m.get('speed_summary',[]) if n.get('technology') in ('fiber','cable','dsl') and isinstance(n.get('reported_max_download_mbps'),(int,float)) and n['reported_max_download_mbps']>0]
  c['wiredSpeedSample']+=bool(speeds)
  c['gig']+=any(n['reported_max_download_mbps']>=1000 for n in speeds)
  c['multiGig']+=any(n['reported_max_download_mbps']>=2000 for n in speeds)
  c['gigUpload']+=any((n.get('reported_max_upload_mbps') or 0)>=1000 for n in speeds)
  for n in networks:
   if n.get('source_period'):periods.add(n['source_period'])
assert len(seen)==41730
assert periods=={'2025-12-31'},periods
national=sum(by.values(),collections.Counter());keys=list(national)
# Do not omit zero values in published state rows.
result={'schema':'fin.guide-research.v1','sourcePeriod':'2025-12-31','sourceShards':len(files),'sourceZipRecords':len(seen),'total':dict(national),'states':{s:{k:c[k] for k in keys} for s,c in sorted(by.items())}}
(root/'src/content/commercialResearch.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result['total']))
