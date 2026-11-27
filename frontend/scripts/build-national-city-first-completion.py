#!/usr/bin/env python3
"""Build and audit the complete proposed FIN V1 national city/ZIP/locality graph.

Source route and geographic decisions are immutable inputs, not inferred from
marketing labels. This builds every city/ZIP/neighbor research row and emits
no active redirect, sitemap or publication approval without downstream QA.
"""
from __future__ import annotations
import csv, json, re, hashlib, collections, pathlib, sys
from urllib.parse import quote

ROOT=pathlib.Path(__file__).resolve().parents[1]
DATA=ROOT/'public/data'
IN=ROOT/'research_inputs/city-first-v1'
OUT=DATA/'national-city-first'
QA=ROOT/'release-evidence/national-city-first'
OUT.mkdir(parents=True,exist_ok=True)
QA.mkdir(parents=True,exist_ok=True)

def read(name):
    with (IN/name).open(encoding='utf-8-sig',newline='') as fh:
        return list(csv.DictReader(fh))
def js(path):return json.loads(path.read_text(encoding='utf-8'))
def dump(path, value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
def csvout(path,header,rows):
    path.parent.mkdir(parents=True,exist_ok=True)
    with path.open('w',encoding='utf-8',newline='') as f:
        w=csv.DictWriter(f,fieldnames=header,extrasaction='ignore');w.writeheader();w.writerows(rows)
def sha(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for b in iter(lambda:f.read(1048576),b''):h.update(b)
    return h.hexdigest()

canon=read('locked-v1-canonical.csv'); zips=read('locked-v1-zip-migration.csv'); targets=read('actual-city-targeting.csv'); old_redirects=read('24150-proposed-redirects.csv')
paths=[r['canonical_url'] for r in canon]
pathset=set(paths)
assert len(paths)==len(pathset)==40480,('V1 route count',len(paths),len(pathset))
families=collections.Counter(r['page_family'] for r in canon)
assert families=={'CITY_SINGLE_ZCTA':24057,'CITY_MULTI_ZCTA':2645,'LOCAL_ZIP_DETAIL':6563,'PROVIDER_CITY':6849,'PROVIDER_STATE':256,'PROVIDER':14,'COMPARISON':18,'STATIC':78},families
city_routes={p for p in pathset if re.fullmatch(r'/internet/[a-z]{2}/[a-z0-9-]+',p)}
assert len(city_routes)==26702
local_urls={p for p in pathset if re.fullmatch(r'/zip/\d{5}',p)}
assert len(local_urls)==6563
assert len(zips)==41730 and len({z['zip'] for z in zips})==41730
tr={r['existing_city_url_path']:r for r in targets}
assert len(tr)==28527 and city_routes.issubset(tr.keys())

research={};overview={};neighbor={}
for p in (DATA/'city-research').glob('[A-Z][A-Z].json'):
    state=p.stem
    research[state]=js(p)['cities']
    overview[state]=js(DATA/'overviews/cities_by_state'/p.name)['cities']
    np=DATA/'neighborhood-research'/p.name
    neighbor[state]=js(np).get('neighborhoods',{}) if np.exists() else {}

city_q=[];state_catalog=collections.defaultdict(list); quality_counts=collections.Counter(); content_scope=collections.Counter(); city_geo_gap=[]
for record in canon:
    url=record['canonical_url']
    if url not in city_routes:continue
    m=re.fullmatch(r'/internet/([a-z]{2})/([a-z0-9-]+)',url)
    st,slug=m.group(1).upper(),m.group(2)
    r=research[st][slug]; o=overview[st][slug]; tgt=tr[url]
    loc=[v['zip'] for v in r.get('local_areas',[]) if re.fullmatch(r'\d{5}',v.get('zip',''))]
    lead=r.get('lead') if isinstance(r.get('lead'),dict) else None
    supporting=[s for s in r.get('supporting',[]) if isinstance(s,dict) and s.get('detail') and s.get('refs')]
    has_src=bool(r.get('research_status')=='SOURCE_BACKED' and lead and lead.get('refs') and lead.get('detail'))
    source_findings=bool(has_src or supporting)
    speed=bool(r.get('speed_examples'))
    zip_contrasts=bool(r.get('comparisons'))
    if has_src and len(supporting)>=2 and (zip_contrasts or speed):tier='RICH_SOURCE_MATERIAL'
    elif has_src and supporting:tier='SOURCE_MATERIAL_PRESENT'
    elif has_src:tier='SOURCE_MATERIAL_LIGHT'
    elif r.get('network_zip_count',0)>0:tier='NETWORK_ONLY_NO_ORIGINAL_FINDING'
    else:tier='SOURCE_RESEARCH_GAP'
    quality_counts[tier]+=1
    source_refs=set(lead.get('refs',[]) if lead else [])
    for s in supporting:source_refs.update(s.get('refs',[]))
    area_count=int(r.get('residential_zip_count') or 0)
    local_count=len([a for a in r.get('local_areas',[]) if a.get('independent')])
    hist=neighbor.get(st,{})
    n_matches=[n.get('name') for n in hist.values() if n.get('parent_city_url')==url]
    # Zero verified neighborhoods: the old source is only point+postal-name evidence.
    city_q.append({'url':url,'state':st,'city':r.get('city') or o.get('city'),'city_slug':slug,
       'zip_count':area_count,'researched_zips':int(r.get('research_zip_count') or 0),
       'source_local_findings':len(supporting)+(1 if lead else 0),'source_refs':len(source_refs),
       'speed_examples':len(r.get('speed_examples') or []),'measured_zip_comparisons':len(r.get('comparisons') or []),
       'independent_local_zip_links':local_count,'neighborhood_name_research_matches':len(n_matches),
       'validated_neighborhood_routes':0,'content_tier':tier,'source_finding_present':has_src,
       'existing_seo_candidate':tgt.get('seo_index_candidate')=='YES',
       'priority_channel':tgt.get('city_channel',''), 'activation_wave':tgt.get('activation_wave',''),
       'activation_sequence':tgt.get('activation_sequence',''),
       'source_quality_flag':tgt.get('source_quality_flag',''),
       'ready_for_indexing':False,
       'publishing_hold':'RENDER_AND_EDITORIAL_QA_REQUIRED' if has_src else 'MISSING_ORIGINAL_SOURCE_RESEARCH',
       'source_summary':f"ZIP {lead['zip']}: {lead.get('headline','')}" if has_src else '',
       'source_period':(r.get('source_periods') or [''])[0],
       'zip_set':'|'.join(loc)})
    if not has_src:city_geo_gap.append(url)
    content_scope[record['page_family']]+=1
    state_catalog[st].append({'slug':slug,'name':o.get('city') or r.get('city'),
        'url':url,'residentialZipCount':area_count,
        'research': 'source_backed' if has_src else 'source_gap',
        'connectionFocus':tgt.get('city_channel') or 'COMPETITIVE_OR_GENERAL',
        'priorityRank':int(tgt.get('activation_sequence') or '999999'),
        'researchCount':len(supporting)+(1 if lead else 0)})
assert len(city_q)==26702
# All 55 state/territory hubs receive a directory, even when this V1 has no city route.
for statefile in (DATA/'overviews/states').glob('[A-Z][A-Z].json'):
    state_catalog.setdefault(statefile.stem, [])
assert len(city_geo_gap)==337,('source gap count',len(city_geo_gap))
assert all(s in research for s in state_catalog if state_catalog[s])
for st,entries in state_catalog.items():
    entries.sort(key=lambda x:(x['priorityRank'],str(x['name']).casefold(),x['url']))
    dump(OUT/'state-city-directories'/f'{st}.json',{'schema':'fin-national-city-directory-v1','state':st,'status':'development_city_directory','cities':entries})

# Exact disposition: V1 register overrides speculative earlier redirects.
zip_rows=[];reject=collections.Counter();held=[];eligible_301=[];seen=collections.Counter();ziptostate={}
for r in zips:
    z=r['zip'];old=f'/zip/{z}';policy=r['v1_action'];tgt=r['proposed_target_url'];is_indep=old in local_urls
    if policy=='MERGE_INTO_CITY_AND_REDIRECT_AFTER_QA':
        assert tgt in city_routes,('broken proposed city target',z,tgt)
        action='MERGE_CITY_SOURCE_THEN_301_AFTER_RENDER_AND_ADDRESS_QA';eligible_301.append((old,tgt))
    elif policy=='RETAIN_LOCAL_ZIP_SEO_PAGE':
        assert is_indep and tgt==old,('wrong preserved local ZIP',z,tgt)
        action='KEEP_DISTINCT_ZIP_REPORT'
    elif policy=='POSTAL_LOOKUP_ONLY':action='POSTAL_LOOKUP_NO_SEO'
    elif policy=='CITY_LOOKUP_NO_STANDALONE_INDEX':
        action='CITY_ZIP_SECTION_OR_LOOKUP_ONLY'
    elif policy=='REPAIR_ZCTA_PARENT':action='HOLD_UNTIL_GEOGRAPHY_REPAIR'
    else:raise AssertionError((z,policy))
    seen[policy]+=1
    target_exists=tgt in pathset
    # A lookup-only /zip target is intentional and is not a missing canonical city.
    zip_rows.append({'zip':z,'state':r['state'],'old_route':old,'v1_action':action,
        'target':tgt,'target_in_canonical_v1':target_exists,
        'city_hub':r['existing_city_page_url'] if r['existing_city_page_url'] in city_routes else '',
        'residential':r['market_geo_basis']=='2020_CENSUS_ZCTA',
        'redirect_active':False,'seo_route_active':is_indep,
        'geo_basis':r['market_geo_basis']})
    ziptostate[z]=r['state']
held=[(r['zip'],r['proposed_target_url']) for r in old_redirects if r['proposed_target_url'] not in city_routes]
assert len(old_redirects)==24150 and len(eligible_301)==24057 and len(held)==93,('redirect and absent targets',len(eligible_301),len(held))
assert seen=={'MERGE_INTO_CITY_AND_REDIRECT_AFTER_QA':24057,'POSTAL_LOOKUP_ONLY':8018,'RETAIN_LOCAL_ZIP_SEO_PAGE':6563,'CITY_LOOKUP_NO_STANDALONE_INDEX':2933,'REPAIR_ZCTA_PARENT':159},seen

# City-to-ZIP map is an *offline publication candidate*, not a live redirect map.
for prefix in sorted({r['zip'][:3] for r in zip_rows}):
   entries=[r for r in zip_rows if r['zip'].startswith(prefix)]
   dump(OUT/'zip-route-decisions'/f'{prefix}.json',{'schema':'fin-national-zip-dispositions-v1','prefix':prefix,
      'publication_enabled':False,'decisions':{r['zip']:{'action':r['v1_action'],'target':r['target'],
         'exists':r['target_in_canonical_v1'],'cityHub':r['city_hub']} for r in entries}})
with (QA/'ZIP_REDIRECTS_QA_ONLY_DO_NOT_DEPLOY.txt').open('w',encoding='utf-8') as f:
    f.write('# QA ONLY -- do not activate until all target pages pass editorial/render checks.\n')
    for old,target in sorted(eligible_301):f.write(f'{old} {target}?zip={old[-5:]} 301\n')

# Strict neighborhood overlay: preserve research IDs, but never imply validated
# boundaries or publish a canonical neighborhood without the missing geometry.
nei_out=[];nei_seen=set();neigh_parent=collections.Counter()
for st,ns in sorted(neighbor.items()):
    for slug,n in sorted(ns.items()):
        nid=n.get('id') or st.lower()+'/'+slug
        if nid in nei_seen:continue
        nei_seen.add(nid)
        parent=n.get('parent_city_url') or ''
        if parent not in city_routes:continue
        matches=[z for z in n.get('association_zips',[]) if z in ziptostate and ziptostate[z]==st]
        retained=[z for z in matches if f'/zip/{z}' in local_urls]
        nei_out.append({'neighborhood_id':nid,'name':n.get('name',''),'state':st,'city_route':parent,
           'historical_zip_count':len(matches),'independent_zip_overlap_count':len(retained),
           'candidate_subpage':f"{parent}/neighborhood/{slug}",
           'official_polygon_verified':False,'independent_page_allowed':False,
           'status':'RESEARCH_POINT_AND_POSTAL_LINKS_ONLY_NO_PUBLIC_URL',
           'associated_zips':'|'.join(matches),'retained_zip_overlap':'|'.join(retained)})
        neigh_parent[parent]+=1

# Full requested V1 publication register is reconciled, but deliberately held
# until actual HTML/prerender, canonical, and order-path QA all pass.
pubrows=[]
city_meta={x['url']:x for x in city_q}
for r in canon:
    url=r['canonical_url'];family=r['page_family'];is_city=url in city_meta
    pubrows.append({'canonical_url':url,'family':family,'state':r['state'],
       'parent_city_url':r['parent_city_url'],
       'source_approved_older':r['source_seo_approved'],
       'editorial_evidence':'SOURCE_BACKED' if is_city and city_meta[url]['source_finding_present'] else 'REVIEW_REQUIRED' if is_city else 'PRIOR_SOURCE_APPROVED',
       'release_state':'CANDIDATE_UNTIL_RENDER_QA',
       'indexing_activated':False,'sitemap_activated':False})

csvout(QA/'ALL_26702_CITY_CONTENT_AND_GEO_QA.csv',list(city_q[0]),city_q)
csvout(QA/'ALL_41730_ZIP_DISPOSITION_EXECUTION.csv',list(zip_rows[0]),zip_rows)
csvout(QA/'ALL_40480_CANONICAL_PUBLISHING_QA.csv',list(pubrows[0]),pubrows)
csvout(QA/'ALL_NEIGHBORHOOD_POINT_RESEARCH_NO_PUBLICATION.csv',list(nei_out[0]) if nei_out else ['neighborhood_id'],nei_out)
csvout(QA/'93_CITY_TARGET_ABSENT_REDIRECT_HOLDS.csv',['zip','invalid_proposed_target'],[{'zip':z,'invalid_proposed_target':t} for z,t in held])
csvout(QA/'337_MISSING_ORIGINAL_CITY_RESEARCH.csv',list(city_q[0]),[r for r in city_q if not r['source_finding_present']])

# Do not alter source editorials/canonical/sitemaps under this switch.
release={'schema':'fin-national-city-first-build-v1','release_status':'SOURCE_BUILT_PENDING_RENDER_AND_LIVE_ORDER_QA',
   'enabled':False,'sitemap_enabled':False,'redirects_enabled':False,
   'canonicals':len(canon),'cities':len(city_q),'city_content_source_backed':len(city_q)-len(city_geo_gap),
   'city_missing_original_findings':len(city_geo_gap),'local_zip_pages':len(local_urls),
   'zip_lookup_total':len(zips),'zip_pending_city_merge':len(eligible_301),'zip_absent_target_hold':len(held),
   'postal_only_lookup':seen['POSTAL_LOOKUP_ONLY'],'unmapped_residential_zip':seen['REPAIR_ZCTA_PARENT'],
   'historical_neighborhood_candidates_with_v1_city_parent':len(nei_out),
   'neighborhood_verified_public_routes':0,'other_pages':len(canon)-len(city_q)-len(local_urls),
   'state_directories':len(state_catalog),'city_content_tiers':dict(quality_counts),
   'source_hashes':{'canonical':sha(IN/'locked-v1-canonical.csv'),'zip_migration':sha(IN/'locked-v1-zip-migration.csv'),'city_targets':sha(IN/'actual-city-targeting.csv')},
   'notes':['All ZIPs remain searchable; only 6,563 existing local ZIP pages are candidate independent SEO content.',
            'A select-market program is not address verified; page-level content does not make a retail eligibility claim.',
            'City and ZIP source records still require rendered QA before any SEO or redirects are activated.',
            'Historic neighborhood names and points are not valid municipal polygons.']}
dump(OUT/'national-release.json',release)
dump(QA/'NATIONAL_BUILD_QA.json',release)
print(json.dumps(release,indent=2))
