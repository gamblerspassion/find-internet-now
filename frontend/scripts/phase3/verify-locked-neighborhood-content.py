#!/usr/bin/env python3
"""Independent source-row and additive-change verification for Phase 3."""
import json,gzip,sys,csv,collections,hashlib
from pathlib import Path
from functools import lru_cache
R=Path(__file__).resolve().parents[2];D=R/'public/data';E=R/'release-evidence/phase3-locked-content';sys.path.insert(0,str(R/'scripts'));from merge_v11_into_markets import source_record
@lru_cache(maxsize=80)
def read(p):return json.loads(p.read_text()) if p.exists() else {}
@lru_cache(maxsize=50)
def archive(st,prefix):
 f=R/f'data/source-archives/v11/{st}/{prefix}.json.gz';return json.load(gzip.open(f,'rt'))['markets'] if f.exists() else {}
queue=json.loads((E/'original-neighborhood-queue.json').read_text());matched=collections.Counter();bad=[]
for route in queue:
 _,_,s,c,_,a=route.split('/');st=s.upper();r=read(D/f'phase3-neighborhoods/by-city/{st}/{c}.json')['areas'][a]['research']['phase3DecisionResearch']
 for x in r['records']:
  z=x['zip'];m=read(D/f'markets/{z[:3]}.json')['markets'][z];assert m['state']==st
  for n in x['networkExamples']:
   if any(n['reporter']==p['reporter'] and n['technology']==p['technology'] and n['pct']==p['reported_footprint_pct'] and n['locations']==p['reported_location_count'] and n['universe']==p['source_location_universe'] and n['period']==p['source_period'] for p in m['networks']):matched['networkRows']+=1
   else:bad.append([route,z,'NETWORK',n])
  sources=m['speed_summary']
  for n in x['speedExamples']:
   def match(p):return n['reporter']==p['reporter'] and n['technology']==p['technology'] and n['downMbps']==p['reported_max_download_mbps'] and n['upMbps']==p['reported_max_upload_mbps'] and n['source']==p['source'] and n['period']==p['period'] and n['locations']==p['source_reported_locations']
   if any(match(p) for p in sources) or any(match(source_record(p,st,z[:3])) for p in archive(st,z[:3]).get(z,[])):matched['speedRows']+=1
   else:bad.append([route,z,'SPEED',n])
report={'matched':dict(matched),'unmatched':bad};(E/'ORIGINAL_SOURCE_ROW_VERIFICATION.json').write_text(json.dumps(report,indent=2)+'\n');assert not bad;print(report)
if len(sys.argv)>1:
 baseline=Path(sys.argv[1]);orig=baseline/'phase3-neighborhoods';cur=D/'phase3-neighborhoods';oldfiles={p.relative_to(orig) for p in orig.rglob('*.json')};newfiles={p.relative_to(cur) for p in cur.rglob('*.json')};assert oldfiles==newfiles
 modified=0;added=0
 for p in sorted(oldfiles):
  a,b=orig/p,cur/p
  if a.read_bytes()==b.read_bytes():continue
  modified+=1;old=json.loads(a.read_text());new=json.loads(b.read_text());assert 'areas' in new
  for k,v in new['areas'].items():
   if v['research'].pop('phase3DecisionResearch',None) is not None:added+=1
  assert old==new,p
 plan=read(D/'seo/locked-city-first-manifest.json');before=read(baseline/'locked-city-first-manifest.json');assert all(plan[k]==before[k] for k in before if k not in ('sourceReviewEligiblePaths','sourceReviewCounts'));assert set(before['sourceReviewEligiblePaths'])<=set(plan['sourceReviewEligiblePaths']);out={'originalDataFiles':len(oldfiles),'unchangedDataFiles':len(oldfiles)-modified,'additiveDataFiles':modified,'researchAdditions':added,'removedOrAlteredOriginalRecords':0,'inventoryUnchanged':True,'priorEligiblePreserved':True};assert added==len(queue);(E/'ADDITIVE_BASELINE_COMPARISON.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
