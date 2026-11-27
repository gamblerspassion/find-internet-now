#!/usr/bin/env python3
"""FIN V9 source-backed provider-city evidence pass 3.

Adds distinct, dated, directly measured FCC ZIP-area network reporting examples
only to approved provider-city pages that lack them. It never changes the SEO
manifest, coverage/source market shards, price/order logic or index eligibility.
"""
from pathlib import Path
from collections import defaultdict, Counter
import argparse, json, hashlib, math

TECH={'fiber','cable','dsl','fixed_wireless'}

def load(p): return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()

def measure(n):
    t=n.get('technology');pct=n.get('reported_footprint_pct');total=n.get('source_location_universe');count=n.get('reported_location_count');period=n.get('source_period')
    if t not in TECH or not (isinstance(pct,(int,float)) and math.isfinite(pct) and 0<=pct<=100):return None
    if not isinstance(total,int) or not isinstance(count,int) or total<=0 or count<=0 or count>total:return None
    if not isinstance(period,str) or len(period)<10:return None
    # FCC-aggregated display metric should agree with its source numerator/denominator.
    if abs(100*count/total-pct)>0.12:return None
    return {'technology':t,'reported_footprint_pct':round(float(pct),2),'reported_locations':count,
            'reported_location_universe':total,'source_period':period}

def select_examples(records):
    """Choose strongest and weakest measured ZIPs, then technology diversity and quartiles."""
    recs=sorted(records,key=lambda x:(-x['reported_footprint_pct'],x['zip']))
    if len(recs)<=6:return recs
    chosen=[recs[0],recs[-1]]
    used={x['zip'] for x in chosen}
    # Include at least one ZIP where the brand's main reported technology differs.
    for technology in sorted({r['technology'] for r in recs}):
        distinct=next((x for x in recs if x['technology']==technology and x['zip'] not in used),None)
        if distinct and len(chosen)<4:chosen.append(distinct);used.add(distinct['zip'])
    for idx in [len(recs)//4,len(recs)//2,3*len(recs)//4]:
        candidate=recs[idx]
        if candidate['zip'] not in used and len(chosen)<6:chosen.append(candidate);used.add(candidate['zip'])
    for x in recs:
        if len(chosen)>=6:break
        if x['zip'] not in used:chosen.append(x);used.add(x['zip'])
    return sorted(chosen,key=lambda x:(-x['reported_footprint_pct'],x['zip']))

def run(root, write=False):
    data=root/'public/data'; pub=load(data/'seo/release-manifest.json');routes=pub['familyPaths']['provider_city']
    states=sorted({p.split('/')[2].upper() for p in routes}); shards={s:load(data/'provider-cities'/f'{s}.json') for s in states}
    baseline={s:sha(data/'provider-cities'/f'{s}.json') for s in states}
    todo={}; byzip=defaultdict(set); locations=defaultdict(set)
    for route in routes:
        _,_,st,slug,brand=route.split('/');r=shards[st.upper()]['cities'][slug]['brands'][brand]
        if r.get('local_coverage_examples'):continue
        todo[route]=r
        for z in r['reported_zips']:
            if len(z)!=5 or not z.isdigit():raise ValueError(f'Invalid ZIP {route}: {z}')
            byzip[z[:3]].add(z); locations[z].add(route)
    measures=defaultdict(list); checked=0; skipped=Counter()
    for prefix,zips in sorted(byzip.items()):
        market_path=data/'markets'/f'{prefix}.json'; market=load(market_path)['markets']
        for z in sorted(zips):
            row=market.get(z)
            if not row or row.get('network_data_status')!='DIRECT':skipped['non_direct_zip']+=1;continue
            for n in row.get('networks',[]):
                op=n.get('operator_key')
                valid=measure(n)
                if not valid:continue
                for route in locations[z]:
                    if op in todo[route]['operator_ids']:
                        measures[route].append({'zip':z,**valid})
            checked+=1
    changed=Counter(); candidates=[]; no_evidence=[]; changed_routes=[]; distinct_brand=Counter()
    for route,r in todo.items():
        # One highest, fully checked and dated direct-network observation per ZIP.
        unique={}
        for value in measures[route]:
            z=value['zip'];p=unique.get(z)
            if p is None or (value['reported_footprint_pct'],value['reported_locations'],value['technology'])>(p['reported_footprint_pct'],p['reported_locations'],p['technology']):
                unique[z]=value
        if len(unique)<2:
            no_evidence.append({'route':route,'measured_zips':len(unique),'source_zips':len(r['reported_zips'])});continue
        chosen=select_examples(list(unique.values()))
        assert len({x['zip'] for x in chosen})==len(chosen)
        assert all(x['zip'] in r['reported_zips'] for x in chosen)
        r['local_coverage_examples']=chosen
        r['local_coverage_examples_role']='supplemental'
        changed[route.split('/')[2].upper()]+=1
        distinct_brand[r['brand_id']]+=1
        changed_routes.append(route)
        candidates.append({'route':route,'measure_zip_count':len(unique),'examples_added':len(chosen),'source_periods':sorted({x['source_period'] for x in chosen}),
                           'example_technologies':sorted({x['technology'] for x in chosen}),
                           'min_pct':min(x['reported_footprint_pct'] for x in chosen),'max_pct':max(x['reported_footprint_pct'] for x in chosen),
                           'sample_zips':[x['zip'] for x in chosen]})
    if no_evidence:raise ValueError(f'Cannot satisfy all approved records; sample {no_evidence[:8]}')
    modified=[];sha_after={}
    for st in sorted(changed):
        fn=data/'provider-cities'/f'{st}.json'
        if write:fn.write_text(json.dumps(shards[st],separators=(',',':'),ensure_ascii=False)+'\n')
        sha_after[st]=sha(fn) if write else None
        modified.append(str(fn.relative_to(root)))
    report={'schema':'fin.provider-city-evidence-pass3.v1','source_version':'FIN November 19 V9+Pass1+Pass2',
            'seo_manifest_release':pub['releaseId'],'selected_provider_city_routes':len(routes),'selected_city_routes':len(pub['familyPaths']['city']),
            'source_zip_rows_scanned':checked,'approved_routes_missing_zip_examples_before':len(todo),
            'approved_routes_newly_enriched':len(candidates),'approved_routes_held':len(no_evidence),
            'additional_measured_example_cards':sum(x['examples_added'] for x in candidates),
            'updated_state_shards':len(modified),'modified_files':modified,'brand_enrichment_counts':dict(distinct_brand),
            'source_baseline_sha256':{s:baseline[s] for s in changed},'source_updated_sha256':sha_after,
            'records':candidates,'held':no_evidence,
            'website_seo_manifest_modified':False,'page_count_modified':False,'direct_network_data_modified':False,
            'address_availability_or_prices_modified':False,'production_browser_verified':False}
    out=root/'reports/nonzip-source-v9/provider-city-evidence-pass3-report.json';out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({k:v for k,v in report.items() if k not in ('source_baseline_sha256','source_updated_sha256','records','held','modified_files')},indent=2));return report

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--frontend',type=Path,default=Path(__file__).resolve().parent);ap.add_argument('--apply',action='store_true');args=ap.parse_args();run(args.frontend,args.apply)
