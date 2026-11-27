#!/usr/bin/env python3
"""Account for every final hold; preserve lookup and the existing release gate."""
import csv,json,collections
from pathlib import Path
R=Path(__file__).resolve().parents[1]; E=R/'release-evidence/final-content-qualification'; P=R/'public/data/seo/locked-city-first-manifest.json'
p=json.loads(P.read_text()); eligible=set(p['sourceReviewEligiblePaths']); planned=set(p['candidatePaths']); moves=p['verifiedIndependentTownReclassifications']; original=list(csv.DictReader((E/'ORIGINAL_1162_HOLDS.csv').open())); loc={r['route']:r for r in csv.DictReader((E/'LOCALITY_CONTENT_TREATMENTS.csv').open())}; out=[]; lookup={}
for r in original:
 old=r['route']; dest=moves.get(old,old); reason=r['reason']; related=''; assert dest in planned
 if old in moves: disposition='STANDALONE_CITY_RECLASSIFICATION'; related=dest; assert dest in eligible
 elif old in eligible: disposition='CORROBORATED_LOCALITY_SOURCE'; assert loc[old]['directQualification']=='True'
 else:
  if old in loc:
   a=loc[old]; reason=a['status'];related=a['confirmedCity'] if a['status']=='POINT_IN_OTHER_EXISTING_CITY' else ''
  elif reason=='INDEPENDENT_OR_HISTORICAL_PLACE_IDENTITY':
   _,_,st,c,_,slug=old.split('/'); f=R/f'public/data/named-local-areas/by-city/{st.upper()}/{c}.json'; a=json.loads(f.read_text())['areas'][slug] if f.exists() else {}; target=a.get('phase2StandaloneCityGuide')
   if target in planned: related=target;reason='EXISTING_STANDALONE_CITY'
   else: reason='CROSS_STATE_OR_HISTORICAL_IDENTITY'
  disposition='RETAINED_LOOKUP_NOT_INDEPENDENT_INDEX_TARGET';lookup[dest]=reason
 out.append({'original_route':old,'planned_route':dest,'disposition':disposition,'reason':reason,'related_city':related,'source_review_eligible':dest in eligible,'original_lookup_retained':True,'public_approved':False})
assert len(out)==1162 and len(lookup)==752 and set(lookup)==planned-eligible and len(eligible)==55029
p['lookupOnlyPaths']=sorted(lookup);p['lookupOnlyReasons']=lookup;P.write_text(json.dumps(p,separators=(',',':'))+'\n')
with (E/'ALL_1162_FINAL_TREATMENTS.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(out[0]));w.writeheader();w.writerows(out)
qa={'original_holds':len(out),'dispositions':dict(collections.Counter(x['disposition'] for x in out)),'lookup_reasons':dict(collections.Counter(lookup.values())),'source_review_eligible':len(eligible),'planned_destinations':len(planned),'public_approved':0,'redirects_activated':0};(E/'FINAL_DISPOSITION_QA.json').write_text(json.dumps(qa,indent=2)+'\n');print(qa)
