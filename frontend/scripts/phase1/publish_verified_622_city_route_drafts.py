#!/usr/bin/env python3
"""Materialize all 622 verified municipality reassignments as usable DRAFT routes.

Preserve every original source URL and historical ZIP research. Do not publish,
index, or redirect. Update city-directory and ZIP discovery URLs to the actual
new, resolvable route and use source-point ZCTA (not historic postal ZIPs) for
location-scoped discovery. Source evidence: the Phase1 verified 622 CSV.
"""
import collections
import copy
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'public/data/named-local-areas'
EVIDENCE = ROOT / 'release-evidence/phase1-national/5602-post-colab-municipal-integration'
MOVED = EVIDENCE / 'FIN_622_PLANNED_AREAS_RELISTED_UNDER_CORRECT_CITY.csv'
QA = EVIDENCE / 'FIN_PHASE1_622_CANONICAL_DRAFT_ROUTES_QA.json'
ROUTES_CSV = EVIDENCE / 'FIN_PHASE1_622_CANONICAL_DRAFT_ROUTES_CREATED.csv'
ROUTES_JSON = EVIDENCE / 'FIN_PHASE1_622_CANONICAL_DRAFT_ROUTES_CREATED.json'
TOUCHED_CSV = EVIDENCE / 'FIN_PHASE1_622_CANONICAL_DRAFT_TOUCHED_FILES.txt'

def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))
def write_json(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')

planned = list(csv.DictReader(MOVED.open(newline='', encoding='utf-8')))
assert len(planned) == 622, len(planned)
source_docs = {}
new_docs = {}
city_docs = {}
zip_docs = {}
changes = collections.Counter()
new_routes = []
by_old = {}
changed_files = set()

for row in planned:
    old = row['original_url']
    parts = old.strip('/').split('/')
    assert len(parts)==5 and parts[0]=='internet' and parts[3]=='areas', old
    _, st, old_parent, _, slug = parts
    state = st.upper()
    city = row['verified_directory_city']
    new_url = row['canonical_future_draft']
    assert new_url == f'/internet/{st}/{city}/areas/{slug}', row
    old_file = DATA / 'by-city' / state / (old_parent+'.json')
    new_file = DATA / 'by-city' / state / (city+'.json')
    if old_file not in source_docs: source_docs[old_file] = read_json(old_file)
    old_rec = source_docs[old_file]['areas'][slug]
    assert old_rec['url'] == old and old_rec['parentCitySlug'] == old_parent
    ident = old_rec['phase1Identity']
    assert ident.get('confirmedLocationCityUrl') == f'/internet/{st}/{city}'
    assert ident.get('recommendedCorrectParentAreaRoute') == new_url
    point_zips = ident.get('originalPointContainedZctas') or []
    assert len(point_zips) == 1 and len(point_zips[0]) == 5, (old, point_zips)
    assert row['verified_city_census_name'] == ident.get('confirmedLocationCityName')
    if new_file not in new_docs:
        if new_file.exists():new_docs[new_file]=read_json(new_file)
        else:new_docs[new_file]={'schema':'fin-local-area-city-drafts-v1','state':state,'citySlug':city,'areas':{},'published':False}
    prior=new_docs[new_file]['areas'].get(slug)
    assert prior is None or prior.get('url') == new_url and prior.get('phase1Identity',{}).get('historicalResearchSourceRoute') == old, (old,new_url)
    clone = copy.deepcopy(old_rec)
    clone['url'] = new_url
    clone['parentCity'] = row['verified_city_census_name']
    clone['parentCitySlug'] = city
    clone['parentCityUrl'] = f'/internet/{st}/{city}'
    clone['publicationStatus']='DRAFT_NOINDEX'
    clone['candidateType']='LOCAL_AREA_WITH_CENSUS_VERIFIED_CORRECT_PARENT_CITY'
    updated = clone['phase1Identity']
    old_scope=copy.deepcopy(updated.get('parentMunicipalGeography',{}))
    updated['historicalParentMunicipalGeography']=old_scope
    updated['parentMunicipalGeography']={
        'classification':'NAMED_AREA_POINT_IN_VERIFIED_PARENT_CENSUS_CITY',
        'sourcePointInsideCurrentParentCensusPlace':True,
        'currentParentCityUrl':clone['parentCityUrl'],
        'currentParent2025CensusPlaceId':updated['confirmedLocationCityCensusGeoid2025'],
        'oldParentCityUrl':old_rec['parentCityUrl'],
        'historicalResearchOnly':False,
        'customaryNeighborhoodPolygonVerified':False,
    }
    updated['historicalResearchSourceRoute']=old
    updated['originalParentCityName']=old_rec['parentCity']
    updated['canonicalDraftRoute']=new_url
    updated['recommendedRouteForLaterReview']=new_url
    updated['recommendedCorrectParentAreaRoute']=new_url
    updated['verifiedSourcePointZctas']=point_zips
    updated['safeOriginalPointCamera']=True
    updated['status']='CENSUS_VERIFIED_SOURCE_POINT_IN_CORRECT_CITY_NO_CUSTOMARY_POLYGON'
    updated['geographicScope']='VERIFIED_CENSUS_CITY_AND_SOURCE_POINT_ZCTA_ONLY_NO_CUSTOMARY_AREA_POLYGON'
    updated['readyToIndex']=False
    updated['readyToRedirect']=False
    clone['phase1Identity']=updated
    new_docs[new_file]['areas'][slug]=clone
    changed_files.add(new_file)
    by_old[old] = {'new':new_url,'parent':clone['parentCity'],'parent_url':clone['parentCityUrl'],'zips':point_zips,'name':clone['name']}
    new_routes.append({
        'original_source_url':old,
        'verified_city_route':clone['parentCityUrl'],
        'canonical_draft_url':new_url,
        'name':clone['name'],
        'verified_point_zcta':point_zips[0],
        'original_historical_research_zips':'|'.join(clone['associatedZips']),
        'source_research_retained':'YES',
        'old_source_draft_retained':'YES',
        'new_route_status':'DRAFT_NOINDEX',
    })
    changes['new_routes']+=1
    if not new_file.exists():changes['new_city_files_needed']+=1

assert len(by_old)==622
by_new={v['new']:old for old,v in by_old.items()}
# Verify every existing index record can be re-pointed without assuming any
# other route is safe to redirect. These are already sorted under the true city.
for index in (DATA/'state-city-index').glob('*.json'):
    doc=read_json(index)
    changed=False
    for city, records in doc.get('cities',{}).items():
        for rec in records:
            orig=rec.get('historicalResearchUrl') or rec.get('url')
            info=by_old.get(orig)
            if not info:continue
            assert info['parent_url'].endswith('/'+city), (index,city,orig)
            rec['historicalResearchUrl']=orig
            rec['url']=info['new']
            rec['associatedZips']=info['zips']
            rec['historicalResearchZipsPreservedInSource']=True
            rec['phase1RouteIsHistoricalResearchDraftAlias']=False
            rec['phase1ParentCityCorrectedInDirectory']=True
            rec['publicationStatus']='DRAFT_NOINDEX'
            changes['city_directory_links_fixed']+=1
            changed=True
    if changed:
        city_docs[index]=doc
        changed_files.add(index)

assert changes['city_directory_links_fixed'] == 622, changes

# Don't suggest the wrong ZIP. ZIP-discovery records are references, not the
# underlying historical source evidence. Repoint valid point-ZCTA suggestions
# to the new canonical draft route, remove stale mismatched suggestions.
for index in (DATA/'zip-candidate-index').glob('*.json'):
    doc=read_json(index)
    changed=False
    for z, records in doc.get('zipCandidates',{}).items():
        revised=[]
        for rec in records:
            origin=rec.get('historicalResearchUrl') or rec.get('url')
            if origin not in by_old:origin=by_new.get(rec.get('url'),origin)
            info=by_old.get(origin)
            if not info:
                revised.append(rec);continue
            changed=True
            if z not in info['zips']:
                changes['stale_incorrect_zip_suggestions_removed']+=1
                continue
            rec['historicalResearchUrl']=origin
            rec['url']=info['new']
            rec['parentCityUrl']=info['parent_url']
            rec['parentCity']=info['parent']
            rec['noAuto301']=True
            rec['confidence']='CENSUS_VERIFIED_CORRECT_CITY_AND_SOURCE_POINT_ZCTA_NOT_BOUNDARY'
            changes['zip_discovery_links_fixed']+=1
            revised.append(rec)
        if len(revised)!=len(records):doc['zipCandidates'][z]=revised
    if changed:
        zip_docs[index]=doc
        changed_files.add(index)

# Insert verified candidates for sources that had no prior ZIP index entry.
# This is a source-point search index only: no claim of address serviceability.
existing=set()
for file in (DATA/'zip-candidate-index').glob('*.json'):
    doc=zip_docs.get(file) or read_json(file)
    for z, records in doc.get('zipCandidates',{}).items():
        for rec in records:existing.add((z,rec.get('url')))
for old,info in by_old.items():
    for z in info['zips']:
        if (z,info['new']) in existing:continue
        file=DATA/'zip-candidate-index'/(z[:3]+'.json')
        if file not in zip_docs:
            zip_docs[file] = read_json(file) if file.exists() else {
                'schema':'fin-zip-to-named-area-candidates-v1','prefix':z[:3],
                'zipCandidates':{},'automaticRedirectsAllowed':False,
                'classification':'PLACE_NAME_DISCOVERY_NOT_ADDRESS_SERVICEABILITY'
            }
        zip_docs[file]['zipCandidates'].setdefault(z,[]).append({
            'name':info['name'],'url':info['new'],
            'parentCityUrl':info['parent_url'],'parentCity':info['parent'],
            'confidence':'CENSUS_VERIFIED_CORRECT_CITY_AND_SOURCE_POINT_ZCTA_NOT_BOUNDARY',
            'geometryEvidencePrecision':'source_point_only','noAuto301':True,
            'historicalResearchUrl':old,
            'zipRelation':'2020_ZCTA_DISPLAY_GEOGRAPHY_NOT_RESIDENTIAL_ADDRESS_SERVICEABILITY'
        })
        existing.add((z,info['new']))
        changes['missing_verified_point_zip_suggestions_added']+=1
        changed_files.add(file)

# Name search is a separate consumer entrypoint from city directory and ZIP
# search; it must never send the visitor back to the old, wrong municipality.
search_docs={}
for index in (DATA/'search-initial').glob('*.json'):
    doc=read_json(index);changed=False
    for rec in doc.get('areas',[]):
        original=rec.get('historicalResearchUrl') or rec.get('url')
        info=by_old.get(original)
        if info:
            rec['historicalResearchUrl']=original
            rec['url']=info['new']
            rec['city']=info['parent']
            rec['zips']=info['zips']
            rec['locationEvidence']='CENSUS_VERIFIED_CITY_AND_SOURCE_POINT_ZCTA'
            rec['publicationStatus']='DRAFT_NOINDEX'
            changes['name_search_links_fixed']+=1
            changed=True
    if changed:
        search_docs[index]=doc
        changed_files.add(index)
assert changes['name_search_links_fixed']==622,changes

# Commit only after all contract checks above passed.
for path,doc in {**new_docs,**city_docs,**zip_docs,**search_docs}.items():write_json(path,doc)
for row in new_routes:
    # Directly assert route resolution for all new and original paths.
    p=row['canonical_draft_url'].strip('/').split('/')
    d=read_json(DATA/'by-city'/p[1].upper()/(p[2]+'.json'))
    a=d['areas'][p[4]]
    assert a['url']==row['canonical_draft_url'] and a['parentCitySlug']==p[2]
    q=row['original_source_url'].strip('/').split('/')
    old=read_json(DATA/'by-city'/q[1].upper()/(q[2]+'.json'))['areas'][q[4]]
    assert old['url']==row['original_source_url']

with ROUTES_CSV.open('w',encoding='utf-8',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(new_routes[0]));w.writeheader();w.writerows(new_routes)
changed_files.add(ROUTES_CSV)
write_json(ROUTES_JSON,new_routes)
changed_files.add(ROUTES_JSON)
summary={
    'schema':'fin-phase1-622-real-canonical-draft-route-qa-v1',
    'original_source_routes_preserved':622,
    'new_correct_parent_city_draft_routes_available':changes['new_routes'],
    'correct_city_directory_links_fixed':changes['city_directory_links_fixed'],
    'name_search_links_fixed':changes['name_search_links_fixed'],
    'zip_discovery_links_fixed':changes['zip_discovery_links_fixed'],
    'incorrect_old_zip_suggestions_removed_from_index_not_underlying_research':changes['stale_incorrect_zip_suggestions_removed'],
    'missing_verified_point_zcta_index_suggestions_added':changes['missing_verified_point_zip_suggestions_added'],
    'original_area_research_still_present':True,
    'automatic_redirects_or_seo_approval_created':0,
    'canonical_drafts_noindex':True,
    'all_new_routes_source_test_resolvable':True,
    'changed_website_files':len(changed_files),
}
write_json(QA,summary)
changed_files.add(QA)
TOUCHED_CSV.write_text('\n'.join(sorted(str(p.relative_to(ROOT)) for p in changed_files))+'\n')
print(json.dumps(summary,indent=2))
