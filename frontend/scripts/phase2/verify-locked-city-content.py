#!/usr/bin/env python3
"""Independently match newly displayed numeric research to original FCC records."""
import json,gzip,re,csv,sys
from pathlib import Path
from functools import lru_cache
R=Path(__file__).resolve().parents[2];D=R/'public/data';E=R/'release-evidence/phase2-locked-content';sys.path.insert(0,str(R/'scripts'));from merge_v11_into_markets import source_record
@lru_cache(maxsize=120)
def read(p):return json.loads(p.read_text()) if p.exists() else {}
@lru_cache(maxsize=80)
def archive(s,p):
 f=R/f'data/source-archives/v11/{s}/{p}.json.gz';return json.load(gzip.open(f,'rt'))['markets'] if f.exists() else {}
queue=json.loads((E/'original-city-queue.json').read_text());matched={'networkRows':0,'speedRows':0,'originalLeadRecords':0};bad=[]
for route in queue:
 _,_,s,k=route.split('/');st=s.upper();c=read(D/f'city-research/{st}.json').get('cities',{}).get(k,{})
 if c.get('phase2PriorLeadId'):
  # Every moved lead is an existing source finding, and the old one remains present.
  assert any(x['id']==c['phase2PriorLeadId'] for x in c['supporting']);matched['originalLeadRecords']+=1;continue
 u=read(D/f'phase2-city-supplements/{st}.json')['cities'][k];rr=u['phase2DecisionResearch']['records']
 for r in rr:
  z=r['zip'];m=read(D/f'markets/{z[:3]}.json')['markets'][z];assert m['state']==st
  for n in r['networkExamples']:
   if not any(n['reporter']==x['reporter'] and n['technology']==x['technology'] and abs(n['pct']-x['reported_footprint_pct'])<.011 and n['locations']==x['reported_location_count'] and n['universe']==x['source_location_universe'] and n['period']==x['source_period'] for x in m['networks']):bad.append([route,z,'NETWORK',n])
   else:matched['networkRows']+=1
  sources=[source_record(x,st,z[:3]) for x in archive(st,z[:3]).get(z,[])]+m['speed_summary']
  for n in r['speedExamples']:
   if not any(n['reporter']==x['reporter'] and n['technology']==x['technology'] and n['downMbps']==x['reported_max_download_mbps'] and n['upMbps']==x['reported_max_upload_mbps'] and n['source']==x['source'] and n['period']==x['period'] and ('locations' not in n or n['locations']==x['source_reported_locations']) for x in sources):bad.append([route,z,'SPEED',n])
   else:matched['speedRows']+=1
out={'matched':matched,'unmatched':bad};(E/'ORIGINAL_SOURCE_ROW_VERIFICATION.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({'matched':matched,'unmatched':len(bad),'examples':bad[:3]},indent=2));assert not bad
