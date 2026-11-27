#!/usr/bin/env python3
"""Prepare (do not activate) the FIN 40,480-route city-first sitemap inventory.

The old publication manifest is ZIP-first. This file computes the replacement
canonical *candidate* inventory from the approved V1 city/ZIP roster and the
existing provider/support pages, preserving publication safety switches.
"""
import csv,json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
D=ROOT/'public/data'
R=ROOT/'research_inputs/city-first-v1'
source=json.loads((D/'seo/release-manifest.json').read_text())
read=lambda p:list(csv.DictReader(p.open(encoding='utf-8-sig',newline='')))
city_routes=[r['canonical_url'] for r in read(R/'canonical-city-zips.csv')]
local_routes=['/zip/'+r['zip'] for r in read(R/'independent-local-zips.csv')]
families={'city':sorted(city_routes),'zip':sorted(local_routes)}
for group in ['static','provider_city','provider','provider_state','comparison']:
    families[group]=sorted(source['familyPaths'][group])
expected={'city':26702,'zip':6563,'static':78,'provider_city':6849,'provider':14,'provider_state':256,'comparison':18}
assert {f:len(routes) for f,routes in families.items()}==expected
routes=[(route,f) for f,ls in families.items() for route in ls]
allroutes=[r for r,f in routes]
assert len(allroutes)==40480 and len(set(allroutes))==40480
approved=set(source['approvedPaths'])
recs=[]
for route,category in sorted(routes):
    recs.append({'path':route,'family':category,
        'previous_zip_first_source_approved':route in approved,
        'publication':'CANDIDATE_PENDING_CITY_FIRST_RENDER_AND_SEO_QA',
        'canonical':route})
manifest={'schema':'fin-city-first-canonical-candidate-v1','site':'Find Internet Now',
    'active':False,'publish_to_public_sitemap':False,
    'replaces_source_manifest_id':source['releaseId'],
    'counts':expected,'candidateTotal':len(recs),
    'city_and_local_page_policy':{'city_is_primary':True,'one_residential_zip_allowed':True,
        'one_commercial_program_allowed':True,'new_neighborhood_urls':0,
        'retained_local_zip_pages':len(local_routes)},
    'routes':recs,
    'publication_note':'No mass-indexing, live redirects or sitemap replacement. Activate only after rendered QA and local publication decisions.'}
path=D/'seo/city-first-v1-candidate-manifest.json'
path.write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+'\n')
print(json.dumps({'counts':expected,'total':len(recs),'source_approved_in_old_manifest':sum(v['previous_zip_first_source_approved'] for v in recs),'new_candidate_routes_not_in_old_approved_manifest':sum(not v['previous_zip_first_source_approved'] for v in recs)},indent=2))
