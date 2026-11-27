#!/usr/bin/env python3
"""Identify the exact missing-source city queue without inventing local claims.

This is a source-first triage file, not a way to publish unresearched cities.
"""
import csv,json
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'public/data'
OUT=ROOT/'release-evidence/city-first-editorial'
OUT.mkdir(parents=True,exist_ok=True)
# Explicit *review* aliases where familiar postal city names and government place
# labels differ. No automatic geography/data migration is done here.
ALIAS_REVIEW={
 ('GA','macon'):'macon-bibb-county',
 ('HI','honolulu'):'urban-honolulu',
 ('ID','boise'):'boise-city',
 ('IN','indianapolis'):'indianapolis-city-balance',
 ('TN','nashville'):'nashville-davidson-metropolitan-government-balance',
}
rows=[];stats=Counter()
for stfile in sorted((DATA/'city-research').glob('[A-Z][A-Z].json')):
 state=stfile.stem
 cities=json.loads(stfile.read_text())['cities']
 commercial_doc=json.loads((DATA/'commercial/partner-city-by-state'/stfile.name).read_text())
 partner=commercial_doc['cities']
 candidate_only=commercial_doc.get('candidateOnlyCities',{})
 for slug,c in cities.items():
  if c['research_status']!='NEEDS_SOURCE_RESEARCH':continue
  programs=sorted({p['programId'] for prs in (partner.get(slug) or {}).values() for p in prs if p.get('programId')})
  candidate_programs=sorted({p['programId'] for prs in (candidate_only.get(slug) or {}).values() for p in prs if p.get('programId')})
  alias=ALIAS_REVIEW.get((state,slug))
  if alias and alias not in cities:raise ValueError(f'Alias source missing: {state} {slug} {alias}')
  if alias:status='CENSUS_POSTAL_NAME_SPLIT_REVIEW'
  elif c['network_zip_count']:status='DIRECT_FCC_NETWORK_DATA_NO_EDITORIAL_FINDING'
  elif not programs and candidate_programs:status='ZIP_CANDIDATE_ONLY_NO_DIRECT_LOCAL_RESEARCH'
  elif not programs:status='NO_SCOPED_PROGRAM_OR_DIRECT_ZIP_RESEARCH'
  elif programs==['starlink']:status='SATELLITE_ONLY_NO_DIRECT_ZIP_RESEARCH'
  else:status='PARTNER_PROGRAM_NO_DIRECT_ZIP_RESEARCH'
  stats[status]+=1
  rows.append({
   'canonical_url':f'/internet/{state.lower()}/{slug}',
   'city':c['city'],'state':state,'action':status,
   'residential_zips':'|'.join(a['zip'] for a in c['local_areas']),
   'direct_network_zips':str(c['network_zip_count']),
   'source_backed_speed_examples':str(len(c['speed_examples'])),
   'commercial_program_ids':'|'.join(programs),
   'shopping_candidate_program_ids':'|'.join(candidate_programs),
   'potential_alternate_census_slug':alias or '',
   'alternate_census_research_zips':str(cities[alias]['research_zip_count']) if alias else '',
   'note':('Validate municipal/place identity and transfer/reconcile geography, do not copy unrelated area measurements.' if alias else
           'Display source-backed speed/network table; original editorial finding remains missing.' if c['network_zip_count'] else
           'ZIP candidates are available for shopping; direct FCC/local editorial research still required for indexing.' if candidate_programs else
           'Review city to provider mapping and original local research; do not publish a city with no scoped shopping or source evidence.')
  })
if len(rows)!=337:raise ValueError(f'Expected 337 source gap cities, found {len(rows)}')
fields=list(rows[0]);
with (OUT/'337-city-research-and-identity-repair-queue.csv').open('w',newline='',encoding='utf8') as f:
 w=csv.DictWriter(f,fieldnames=fields);w.writeheader();w.writerows(rows)
manifest={'total_missing_original_city_findings':len(rows),'by_action':dict(sorted(stats.items())),
 'alias_research_candidates':[r for r in rows if r['potential_alternate_census_slug']],
 'network_source_note':'Original city research findings remain missing in 337; ZIP-candidate options restore shopping but do not grant editorial approval.',
 'source':'Current FIN public/data/city-research and commercial/partner-city-by-state'}
(OUT/'gap-triage-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps(manifest['by_action'],indent=2))
