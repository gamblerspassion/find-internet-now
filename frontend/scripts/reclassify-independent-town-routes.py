#!/usr/bin/env python3
"""One-for-one replacement of verified independent-place URL destinations.
Original research routes and historical candidate links are kept as source aliases."""
import json,csv,hashlib,collections,bisect
from pathlib import Path
R=Path(__file__).resolve().parents[1];D=R/'public/data';E=R/'release-evidence/final-content-qualification';L=R/'release-evidence/locked-city-first-restoration';
def read(p):return json.loads(p.read_text())
def write(p,x):p.write_text(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n')
def table(p,rr):
 with p.open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(rr[0]));w.writeheader();w.writerows(rr)
m=read(E/'INDEPENDENT_TOWN_ROUTE_MAP.json');p=D/'seo/locked-city-first-manifest.json';plan=read(p);assert len(m)==109;assert set(m)<=set(plan['familyPaths']['neighborhood']);assert not set(m.values())&set(plan['candidatePaths'])
rankrows=list(csv.DictReader((R/'release-evidence/completion/COVERAGE_PAGE_PRIORITY_REGISTER.csv').open()));rank={r['route']:r for r in rankrows};scores=sorted([(-int(r['priority_tier']),-float(r['priority_score'])) for r in rankrows if r['family']=='city']);townrows=list(csv.DictReader((E/'INDEPENDENT_TOWN_ROUTE_TREATMENTS.csv').open()));townrank={};directory_count=0
for r in townrows:
 u=r['city_route'];zs=list(dict.fromkeys(r['mapped_zips'].split('|')));zz=[rank['/zip/'+z] for z in zs if '/zip/'+z in rank];assert zz
 score=round(sum(float(x['priority_score']) for x in zz),2);tier=max(int(x['priority_tier']) for x in zz);market_rank=bisect.bisect_left(scores,(-tier,-score))+1
 townrank[u]={'route':u,'priority_score':score,'priority_tier':tier,'coveragePageRank':int(rank[u]['family_rank']) if u in rank else market_rank,'mapped_zips':'|'.join(zs),'basis':'EXISTING_CITY_RANK' if u in rank else 'ZIP_COVERAGE_PRIORITY_SUM'}
for f in (D/'national-city-first/state-city-directories').glob('*.json'):
 d=read(f);dirty=False
 for k in ['cities','phase2DraftCities','phase2AdditionalDraftCities']:
  rr=d.get(k,[])
  for x in rr:
   if x['url'] in townrank and x.get('coveragePageRank') is None:x['coveragePageRank']=townrank[x['url']]['coveragePageRank'];x['marketPriorityScore']=townrank[x['url']]['priority_score'];dirty=True;directory_count+=1
  if dirty and k in d:d[k]=sorted(rr,key=lambda x:(x.get('coveragePageRank',10**9),x.get('name','').casefold(),x['url']))
 if dirty:write(f,d)
# Keep both the original candidate hint and the corrected target for previously archived named candidates.
replaced=0
for f in (D/'national-city-first/zip-route-decisions').glob('*.json'):
 d=read(f);dirty=False
 for z,r in d['decisions'].items():
  before=r.get('namedDestinationCandidates',[])
  if set(before)&m.keys():
   r['originalNamedDestinationCandidates']=before; r['namedDestinationCandidates']=sorted({m.get(u,u) for u in before});dirty=True;replaced+=sum(u in m for u in before)
  assert not any(c['url'] in m for c in r['phase4ContentDisposition'].get('choices',[])),(z,r)
 if dirty:write(f,d)
# Original and new named page URLs remain reachable, but the independent-city URL owns the planned destination.
oldrec=list(csv.DictReader((L/'LOCKED_PAGE_RECONCILIATION.csv').open()));table(E/'PRE_RECLASSIFICATION_LOCKED_PAGE_RECONCILIATION.csv',oldrec)
for r in oldrec:
 if r['planned_destination'] in m:r['planned_destination']=m[r['planned_destination']];r['family']='city';r['decision']='VERIFIED_INDEPENDENT_CENSUS_TOWN_CITY_ROUTE'
assert len(oldrec)==55824;table(L/'LOCKED_PAGE_RECONCILIATION.csv',oldrec)
plan['familyPaths']['neighborhood']=[u for u in plan['familyPaths']['neighborhood'] if u not in m];plan['familyPaths']['city']+=list(m.values());plan['familyPaths']['city'].sort(key=lambda u:(townrank[u]['coveragePageRank'] if u in townrank else int(rank.get(u,{}).get('family_rank',10**9)),u));plan['candidatePaths']=sorted(u for rr in plan['familyPaths'].values() for u in rr);assert len(plan['candidatePaths'])==len(set(plan['candidatePaths']))==55781;plan['candidateSha256']=hashlib.sha256(('\n'.join(plan['candidatePaths'])+'\n').encode()).hexdigest();plan['verifiedIndependentTownReclassifications']=m;write(p,plan)
assert set(r['planned_destination'] for r in oldrec)==set(plan['candidatePaths'])
q=read(L/'QA.json');q['candidate_families']={k:len(v) for k,v in plan['familyPaths'].items()};q['verified_independent_town_reclassifications']=len(m);write(L/'QA.json',q)
# Candidate XML is evidence, not a public sitemap.
for family,rr in plan['familyPaths'].items():(L/f'candidate-{family}.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>https://findinternetnow.com{u}</loc></url>\n' for u in rr)+'</urlset>\n')
# The existing area directory can guide readers to the true city without losing the archived research URL.
write(R/'src/seo/independent-town-route-map.json',m);table(E/'INDEPENDENT_TOWN_COVERAGE_PRIORITY.csv',list(townrank.values()));write(E/'TOWN_RECLASSIFICATION_QA.json',{'reclassified':len(m),'planned_count':len(plan['candidatePaths']),'original_locked_rows':len(oldrec),'family_counts':{k:len(v) for k,v in plan['familyPaths'].items()},'historic_candidate_hints_reconciled':replaced,'directory_rank_additions':directory_count,'original_area_routes_preserved':True,'live_redirects':0});print(read(E/'TOWN_RECLASSIFICATION_QA.json'))
