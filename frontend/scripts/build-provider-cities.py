#!/usr/bin/env python3
"""Build provider+city pages from the *actual* national city/market reports.
No name-similarity merging, offers, invented city household counts or synthetic availability.
Every source ZIP must be an independently documented provider market.
"""
from __future__ import annotations
import json, csv, os, re, pathlib, collections, hashlib
BASE = pathlib.Path(__file__).resolve().parents[1] / 'public' / 'data'
OUT = BASE/'provider-cities'
OUT.mkdir(exist_ok=True)

def load(p): return json.loads(p.read_text(encoding='utf-8'))
def write(p,j):
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(json.dumps(j,separators=(',',':'),ensure_ascii=False)+'\n',encoding='utf-8')

brands=load(BASE/'providers/consumer-brands.json')['brands']
reg=load(BASE/'providers/registry.json')['providers']
idx=load(BASE/'providers/market-zip-index.json')['providers']
all_ids = [p for b in brands.values() for p in b['operator_ids']]
assert len(all_ids)==len(set(all_ids)), 'One operator claimed by multiple consumer brands'
for bid,b in brands.items():
  for op in b['operator_ids']:
    assert op in reg and op in idx, f'Unverified operator id: {bid} / {op}'
    if bid=='tmobile': assert reg[op]['name']=='T-Mobile', 'T-Mobile report identity changed'
    if bid=='att': assert reg[op]['name']=='AT&T'

zipsets={op:set(idx[op]['zips']) for op in all_ids}
brand_indices=collections.defaultdict(list)
summary={"schema":"fin.provider-city-manifest.v1","total_zip_lookup":41730,"brands":len(brands),"states":0,"valid_pairs":0,"index_candidates":0,"not_index_candidates":0,"by_brand":{},"by_state":{},"checks":{"unmapped_operator_count":len(reg)-len(all_ids)}}
all_routes=[]
seen_routes=set()
for path in sorted((BASE/'overviews/cities_by_state').glob('*.json')):
  st=path.stem
  state_file=load(path)
  cities={}
  for slug,c in sorted(state_file['cities'].items()):
    city_zips=list(dict.fromkeys(x['zip'] for x in c.get('zips',[])))
    local=set(city_zips)
    if not local:continue
    rolled={r['providerId']:r for r in c.get('networkRollup',[])}
    matches={}
    for bid,b in brands.items():
      ops=[id for id in b['operator_ids'] if id in rolled]
      if not ops:continue
      found=sorted(set().union(*(zipsets[id] & local for id in ops)))
      if len(found)<2:continue
      techs=sorted({tech for id in ops for tech in rolled[id].get('technologies',[])})
      down=[rolled[id].get('maxDownMbps') for id in ops]
      down=[x for x in down if isinstance(x,(int,float)) and x>0]
      max_down=max(down) if down else None
      # Satellite reports generally span most areas and do not, on their own,
      # justify hundreds of duplicative provider-in-city SEO destinations.
      if set(techs)=={'satellite'}:continue
      # Show ZIP-level reporting and technology differences; don't imply a citywide
      # household or address coverage percentage from overlapping postal geography.
      matches[bid]={"brand_id":bid,"brand_name":b['name'],"operator_ids":ops,"city":c['city'],"city_slug":slug,
        "state":st,"city_zip_count":len(local),"reported_zip_count":len(found),"reported_zips":found,
        "technologies":techs,"max_reported_download_mbps":max_down,
        "service_note":b.get('service_note'),"source_basis":"FCC provider-reported ZIP-area network records; not an address qualification"}
    if not matches:continue
    # Cross-brand alternatives are shown from the same city, independent of any sales channel.
    for bid,rec in matches.items():
      others=[d for k,d in matches.items() if k!=bid]
      others.sort(key=lambda v:(not any(t in ('fiber','cable') for t in v['technologies']),-v['reported_zip_count'],v['brand_name']))
      rec['alternatives']=[{'brand_id':a['brand_id'],'name':a['brand_name'],'reported_zip_count':a['reported_zip_count'],'technologies':a['technologies']} for a in others[:8]]
      substantive=bool(rec['technologies']) and rec['reported_zip_count']>=2 and (len(others)>=1 or len(rec['technologies'])>=2)
      rec['index_candidate']=substantive
      rec['index_reason']='multiple_source_backed_zip_areas_and_comparison' if substantive else 'limited_or_overlapping_local_evidence'
      url=f'/internet/{st.lower()}/{slug}/{bid}'
      assert url not in seen_routes
      seen_routes.add(url)
      all_routes.append({'path':url,'brand':bid,'state':st,'city':slug,'reported_zip_count':rec['reported_zip_count'],'index_candidate':substantive})
      brand_indices[bid].append({'state':st,'city':c['city'],'city_slug':slug,'reported_zip_count':rec['reported_zip_count'],'zip_count':len(local),'index_candidate':substantive})
      summary['valid_pairs']+=1
      summary['index_candidates' if substantive else 'not_index_candidates']+=1
    cities[slug]={'city':c['city'],'state':st,'brands':matches}
  write(OUT/(st+'.json'),{'schema':'fin.provider-city-shard.v1','state':st,'cities':cities})
  summary['by_state'][st]={'cities':len(cities),'pairs':sum(len(c['brands']) for c in cities.values())}
  summary['states']+=1
for bid,rows in sorted(brand_indices.items()):
  rows.sort(key=lambda d:(-d['reported_zip_count'],d['state'],d['city_slug']))
  write(OUT/'by-brand'/(bid+'.json'),{'schema':'fin.provider-city-directory.v1','brand_id':bid,'cities':rows})
  summary['by_brand'][bid]={'cities':len(rows),'index_candidates':sum(1 for x in rows if x['index_candidate'])}
# Attach the exact same-technology ZIP-to-ZIP comparison when the source supports
# a genuine difference. Do not compare DSL reach with fiber reach or mix periods.
operator_brand={op:bid for bid,b in brands.items() for op in b['operator_ids']}
by_zip=collections.defaultdict(lambda:collections.defaultdict(list))
for shard_path in sorted((BASE/'markets').glob('[0-9][0-9][0-9].json')):
  shard=load(shard_path)
  assert shard['schema']=='signal.market-shard.v1.2'
  for zip,market in shard['markets'].items():
    if market.get('network_data_status')!='DIRECT':continue
    for n in market.get('networks',[]):
      bid=operator_brand.get(n.get('operator_key'))
      if not bid:continue
      pct=n.get('reported_footprint_pct')
      if not isinstance(pct,(int,float)) or pct<0 or pct>100:continue
      by_zip[zip][bid].append({'zip':zip,'technology':n.get('technology'),'pct':round(pct,2),'source_period':n.get('source_period')})

variations=0
for path in sorted(OUT.glob('[A-Z][A-Z].json')):
  shard=load(path)
  for city in shard['cities'].values():
    for bid,record in city['brands'].items():
      by_tech=collections.defaultdict(list)
      for z in record['reported_zips']:
        for row in by_zip.get(z,{}).get(bid,[]):
          if row['technology'] in ('fiber','cable','fixed_wireless','dsl'):
            by_tech[(row['technology'],row['source_period'])].append(row)
      best=None
      for tech in ['fiber','cable','fixed_wireless','dsl']:
        for (t,period),rows in by_tech.items():
          if t!=tech:continue
          # If a brand has duplicate aliases in one ZIP, choose one observation
          # for this tech in this period. Never sum overlapping footprints.
          grouped={}
          for row in rows:
            if row['zip'] not in grouped or row['pct']>grouped[row['zip']]['pct']:grouped[row['zip']]=row
          ordered=sorted(grouped.values(),key=lambda r:(r['pct'],r['zip']))
          if len(ordered)<2:continue
          low,high=ordered[0],ordered[-1]
          delta=round(high['pct']-low['pct'],2)
          if delta>=15 and (not best or delta>best['difference_points']):
            best={'technology':t,'source_period':period,'lower_zip':low['zip'],'lower_pct':low['pct'],'higher_zip':high['zip'],'higher_pct':high['pct'],'difference_points':delta}
      record['local_zip_difference']=best
      if best:variations+=1
  write(path,shard)
summary['local_variation_pairs']=variations

all_routes.sort(key=lambda x:x['path'])
with (OUT/'route-manifest.jsonl').open('w',encoding='utf-8') as f:
  for row in all_routes:f.write(json.dumps(row,separators=(',',':'))+'\n')
write(OUT/'manifest.json',summary)
print(json.dumps({k:v for k,v in summary.items() if k not in ('by_state','by_brand')},indent=2))
