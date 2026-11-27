#!/usr/bin/env python3
"""Preserve all planned pages and record corrected parents/aliases and holds."""
import csv,json,pathlib,collections,re
R=pathlib.Path(__file__).resolve().parents[1];D=R/'public/data';E=R/'release-evidence/phase7-locked-publication';E.mkdir(exist_ok=True)
def read(p):return json.loads(p.read_text())
def out(p,rows):
 with (E/p).open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
m=read(D/'seo/locked-city-first-manifest.json');cities=set(m['familyPaths']['city']);areas=set(m['familyPaths']['neighborhood']);review=set(m['sourceReviewEligiblePaths']);allpaths=set(m['candidatePaths']);original={};extra={}
for folder,d in [('named-local-areas',original),('phase3-neighborhoods',extra)]:
 for f in (D/folder/'by-city').glob('*/*.json'):
  for slug,a in read(f)['areas'].items():
   p=f'/internet/{f.parent.name.lower()}/{f.stem}/areas/{slug}'
   if p in areas:d[p]=a
parentrows=[];holds=[];cityholds=set(cities)-review
for p in sorted(cityholds):holds.append({'route':p,'family':'city','reason':'HISTORICAL_IDENTITY_OR_NO_DIRECT_LOCAL_SOURCE','action':'PRESERVE_CONTENT_AND_LOOKUP_PENDING_EDITORIAL_QUALIFICATION'})
for p in sorted(areas):
 a=original.get(p) or extra[p]['draft']; i=a.get('phase1Identity') or {}; raw=i.get('confirmedLocationCityUrl') or a.get('parentCityUrl'); parent='/internet/ca/san-buenaventura-ventura' if raw=='/internet/ca/ventura' else raw
 assert parent in cities,(p,parent)
 parentrows.append({'route':p,'original_parent':raw,'canonical_parent':parent,'parent_in_locked_plan':'YES','parent_source_review':'YES' if parent in review else 'NO'})
 if p in review:continue
 name=a.get('name','');identity=a.get('censusPlaceIdentityStatus','');r=extra.get(p,{}).get('research') or {};scope=r.get('scope','')
 if re.fullmatch(r'\{?[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\}?',name,re.I) or not any(c.isalpha() for c in name):reason='GIS_IDENTIFIER_NOT_NEIGHBORHOOD_NAME'
 elif a.get('phase2StandaloneCityGuide') or re.search('SEPARATE_CENSUS_PLACE|CONSOLIDATED_INTO_CURRENT_CITY',identity):reason='INDEPENDENT_OR_HISTORICAL_PLACE_IDENTITY'
 else:reason='DIRECT_LOCAL_EVIDENCE_NOT_YET_QUALIFIED:'+scope
 holds.append({'route':p,'family':'neighborhood','reason':reason,'action':'PRESERVE_CONTENT_AND_LOOKUP_PENDING_EDITORIAL_QUALIFICATION'})
assert len(holds)==len(allpaths-review)
aliases=[]
for r in csv.DictReader((R/'release-evidence/locked-city-first-restoration/LOCKED_PAGE_RECONCILIATION.csv').open()):
 if r['locked_url']==r['planned_destination']:continue
 assert r['locked_url'] not in allpaths and r['planned_destination'] in allpaths
 aliases.append({'original_route':r['locked_url'],'planned_canonical':r['planned_destination'],'reason':r['decision'],'destination_source_review':'YES' if r['planned_destination'] in review else 'NO','live_redirect':'NO','action':'PRESERVE_ORIGINAL_RESEARCH_AND_VALIDATE_ALIAS_AT_RELEASE'})
assert len(aliases)==624+len(m.get('verifiedIndependentTownReclassifications',{}))
out('NAMED_AREA_PARENT_GRAPH.csv',parentrows);out('SOURCE_REVIEW_HOLDS.csv',holds);out('ORIGINAL_ROUTE_ALIAS_DISPOSITIONS.csv',aliases)
qa={'named_area_parent_links_verified':len(parentrows),'parent_links_outside_locked_plan':0,'corrected_ventura_parent_links':sum(r['canonical_parent']!=r['original_parent'] for r in parentrows),'alias_records':len(aliases),'alias_sources_in_canonical_inventory':0,'holds':len(holds),'hold_reasons':dict(collections.Counter(r['reason'] for r in holds))};(E/'GRAPH_QA.json').write_text(json.dumps(qa,indent=2)+'\n');print(json.dumps(qa,indent=2))
