#!/usr/bin/env python3
"""Preserve previously approved ZIP content until a stronger destination is ready.
Offline release options only; never activate a redirect or public indexing.
"""
import csv,json,collections,hashlib,pathlib
raise SystemExit("Superseded by restore-locked-city-first.py; historical ZIP retention audit is preserved as evidence, not an active publication input.")
R=pathlib.Path(__file__).resolve().parents[1];D=R/'public/data';E=R/'release-evidence/completion';E.mkdir(exist_ok=True)
def read(p):return json.loads(p.read_text())
def rows(p):return list(csv.DictReader(p.open(newline='')))
old=set(read(D/'seo/release-manifest.json')['approvedPaths']);short=set(read(R/'release-evidence/phase7-publication/PHASE7_SOURCE_SHORTLIST.json'));markets={}
for p in (D/'markets').glob('*.json'):
 for z,m in read(p)['markets'].items():markets[z]=(m.get('geo_basis'),len(m.get('findings') or []),m.get('seo',{}).get('content_fingerprint'),bool(m.get('networks')))
counts=collections.Counter(v[2] for v in markets.values() if v[2]);out=[];retain=[]
for r in rows(R/'release-evidence/phase7-publication/PHASE7_ZIP_MIGRATION_REVIEW.csv'):
 z=r['zip'];g,n,f,has=markets.get(z,('',0,None,False));approved=r['source'] in old
 # Preserve useful existing report if destination is not currently a source candidate.
 if r['destination'] in short:decision='DESTINATION_SOURCE_CANDIDATE_KEEP_UNTIL_ACTIVATION'
 elif approved and g in ('2020_CENSUS_ZCTA','CENSUS_2020_ZCTA') and n>=3 and has and f and counts[f]==1:decision='RETAIN_STANDALONE_SOURCE_CANDIDATE';retain.append(r['source'])
 elif approved:decision='PRESERVE_EXISTING_ROUTE_NO_AUTOMATIC_CONSOLIDATION'
 else:decision='KEEP_LOOKUP_AND_RESEARCH_ROUTE'
 out.append({**r,'prior_source_approval':str(approved).upper(),'finding_count':n,'source_fingerprint_unique':str(bool(f and counts[f]==1)).upper(),'retention_disposition':decision})
with (E/'ZIP_RETENTION_DECISIONS.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(out[0]));w.writeheader();w.writerows(out)
# All exceptions preserve original ZIP lookup; no new geography or redirect inferred.
exceptions=[]
for r in rows(R/'release-evidence/phase4-location-discovery/ZIP_DISCOVERY_AUDIT.csv'):
 if r['disposition']!='HOLD_UNTIL_GEOGRAPHY_REPAIR':continue
 g,n,f,has=markets.get(r['zip'],('',0,None,False));exceptions.append({'zip':r['zip'],'original_city_hub':r['city_hub'],'source_geography':g or 'NO_MARKET_RECORD','network_records':has,'finding_count':n,'implementation':'DIRECT_ZIP_ROUTE_WITH_EXISTING_ADDRESS_LOOKUP_NO_REDIRECT','indexing':'HOLD_UNTIL_QUALITY_APPROVAL'})
with (E/'ZIP_GEOGRAPHIC_EXCEPTION_DISPOSITIONS.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(exceptions[0]));w.writeheader();w.writerows(exceptions)
# Lookup/inline-only is an older architecture choice, not a content-quality failure.
# Apply exactly the same source-backed retention rule to these ZIPs as to the
# migration proposals. Leave explicit geographic exceptions on their existing
# lookup route, and do not change the original architecture decision records.
lookup_retained=[]; lookup_audit=[]
for p in sorted((D/'national-city-first/zip-route-decisions').glob('*.json')):
 for z,r in read(p)['decisions'].items():
  path='/zip/'+z
  if r['action']!='CITY_ZIP_SECTION_OR_LOOKUP_ONLY' or path not in old or path in short or path in retain:continue
  g,n,f,has=markets.get(z,('',0,None,False))
  ok=g in ('2020_CENSUS_ZCTA','CENSUS_2020_ZCTA') and n>=3 and has and f and counts[f]==1
  if ok:lookup_retained.append(path)
  lookup_audit.append({'path':path,'former_architecture_action':r['action'],'source_approved':True,'finding_count':n,'unique_fingerprint':bool(f and counts[f]==1),'geography':g,'has_networks':has,'decision':'RETAIN_STANDALONE_SOURCE_CANDIDATE' if ok else 'PRESERVE_EXISTING_LOOKUP_ROUTE','redirect_activated':False})
with (E/'LOOKUP_ZIP_RETENTION_REVIEW.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(lookup_audit[0]));w.writeheader();w.writerows(lookup_audit)
allpaths=sorted(short|set(retain)|set(lookup_retained));(E/'SOURCE_RETENTION_CANDIDATES.json').write_text(json.dumps(allpaths)+'\n');(E/'SEO_RETENTION_QA.json').write_text(json.dumps({'original_shortlist':len(short),'additional_standalone_source_candidates':len(retain),'additional_lookup_only_source_candidates':len(lookup_retained),'lookup_only_reviewed':len(lookup_audit),'combined_source_candidates':len(allpaths),'migration_records':len(out),'exception_records':len(exceptions),'retention_decisions':dict(collections.Counter(r['retention_disposition'] for r in out)),'public_indexing_changed':False,'redirects_activated':0,'source_candidate_sha256':hashlib.sha256(('\n'.join(allpaths)+'\n').encode()).hexdigest()},indent=2)+'\n');print((E/'SEO_RETENTION_QA.json').read_text())
