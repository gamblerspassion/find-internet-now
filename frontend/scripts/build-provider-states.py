#!/usr/bin/env python3
"""Source-bounded provider/state shopping guides, without statewide service claims.

Input is the already approved consumer-brand, provider-city and ZIP sources.
No historical price, sales agreement, aggregate household count or artificial
provider-state permutation can qualify a page for search publication.
"""
import collections, json, pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1]
DATA=ROOT/'public/data'
BRANDS=json.loads((DATA/'providers/consumer-brands.json').read_text())['brands']
TARGET=DATA/'provider-states';TARGET.mkdir(exist_ok=True)
index={'schema':'fin.provider-state-manifest.v1','source_period':'2025-12-31','total_states':0,
       'source_provider_state_pairs':0,'index_candidates':0,'lookup_only':0,
       'paths':[],'by_brand':{},'by_state':{},'conditions':'3+ source-supported city areas, 10+ distinct associated ZIP areas, and meaningful technology or within-city ZIP variation; still requires independent editorial approval'}
by_brand=collections.defaultdict(list);by_state={};audit=collections.Counter()
for file in sorted((DATA/'provider-cities').glob('[A-Z][A-Z].json')):
    shard=json.loads(file.read_text());st=shard['state'];groups=collections.defaultdict(list)
    for slug,city in shard['cities'].items():
        for brand,rec in city.get('brands',{}).items():
            if brand not in BRANDS or not rec.get('index_candidate'):continue
            if not rec.get('reported_zips') or not rec.get('technologies'):continue
            groups[brand].append(rec)
    records={}
    for brand,rs in sorted(groups.items()):
        cities=sorted(rs,key=lambda x:(-x['reported_zip_count'],x['city_slug']))
        zips=sorted(set(z for c in cities for z in c['reported_zips']))
        techs=sorted(set(t for c in cities for t in c['technologies']))
        contrasts=[]
        for c in cities:
            var=c.get('local_zip_difference') or {}
            if (var.get('source_period')=='2025-12-31' and
                var.get('higher_zip') in c['reported_zips'] and
                var.get('lower_zip') in c['reported_zips'] and
                isinstance(var.get('difference_points'),(int,float)) and
                var['difference_points']>=20):
                contrasts.append({'city':c['city'],'city_slug':c['city_slug'],
                  'technology':var['technology'],'higher_zip':var['higher_zip'],
                  'higher_pct':var['higher_pct'],'lower_zip':var['lower_zip'],
                  'lower_pct':var['lower_pct'],'difference_points':var['difference_points'],
                  'source_period':var['source_period']})
        contrasts.sort(key=lambda x:(-x['difference_points'],x['city_slug']))
        eligible=(len(cities)>=3 and len(zips)>=10 and (len(contrasts)>=2 or len(techs)>=2))
        record={'brand_id':brand,'brand_name':BRANDS[brand]['name'],'state':st,
                'city_count':len(cities),'reported_zip_count':len(zips),
                'technologies':techs,'cities':[{'city':c['city'],'city_slug':c['city_slug'],
                      'reported_zip_count':c['reported_zip_count'],'technologies':c['technologies']}
                     for c in cities],
                'within_city_variations':contrasts[:6],
                'source_period':'2025-12-31',
                'evidence_basis':'FCC-reported network records in directly matched Census ZIP areas associated with these cities; cities are not exact municipal boundaries',
                'index_candidate':eligible,
                'index_reason':'source_distinct_city_and_zip_market_variation' if eligible else 'provider_state_guide_lacks_sufficient_independent_local_comparison',
                'retail_offer_verified':False,
                'address_qualified_service':False}
        records[brand]=record
        by_brand[brand].append({'state':st,'index_candidate':eligible,'city_count':len(cities),'reported_zip_count':len(zips)})
        index['source_provider_state_pairs']+=1
        if eligible:
            index['index_candidates']+=1
            index['paths'].append(f'/providers/{brand}/{st.lower()}')
        else:index['lookup_only']+=1
        audit['comparison_cases']+=len(contrasts)
    by_state[st]={'brands':len(records),'index_candidates':sum(bool(x['index_candidate']) for x in records.values())}
    (TARGET/f'{st}.json').write_text(json.dumps({'schema':'fin.provider-state-shard.v1','state':st,'providers':records},separators=(',',':'))+'\n')
index['total_states']=len(by_state)
index['paths'].sort()
index['by_brand']={k:sorted(v,key=lambda x:x['state']) for k,v in sorted(by_brand.items())}
index['by_state']=by_state
(TARGET/'manifest.json').write_text(json.dumps(index,separators=(',',':'))+'\n')
report={'source_states':index['total_states'],'source_brand_state_pairs':index['source_provider_state_pairs'],
        'index_candidates':index['index_candidates'],'lookup_only':index['lookup_only'],
        'comparisons_selected':audit['comparison_cases'],'no_statewide_household_aggregation':True,
        'retail_offer_inference':False,'source':'provider-cities current approved local evidence'}
(ROOT/'reports/PROVIDER_STATE_SOURCE_AUDIT.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
