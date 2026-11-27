#!/usr/bin/env python3
"""Fix customer-visible city comparisons that previously featured Spectrum outside Cincinnati/Dayton.

Keep each already approved city useful. Prefer two documented, overlapping
NON-Spectrum consumer brands; if only one, use distinct local network measurements
when supported. Hold cities where the source has no meaningful comparison.
Raw FCC/source market shards are never edited.
"""
from pathlib import Path
from collections import defaultdict, Counter
import json,re
R=Path(__file__).resolve().parents[1]
D=R/'public/data';REPORT=R/'reports'
read=lambda p:json.loads(p.read_text())
sep=lambda p,obj:p.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
metro_src=(R/'src/content/spectrumOhioMetroZips.mjs').read_text()
metro_cities=set(json.loads(re.search(r'SPECTRUM_METRO_CITY_SLUGS = new Set\((\[.*?\])\)',metro_src).group(1)))
metro_zips=set(json.loads(re.search(r'SPECTRUM_METRO_ZIPS = new Set\((\[.*?\])\)',metro_src).group(1)))
public_paths=set(read(D/'provider-cities/seo-eligibility.json')['cityPaths'])
marketing_order=['metronet','frontier','kinetic','att','brightspeed','verizon','spectrum','optimum','xfinity','starlink']
rank=lambda b: marketing_order.index(b) if b in marketing_order else 100
status=Counter();invalid=[];sample=[];files=[]
market_cache={}
def get_market(zip):
 pre=zip[:3]
 if pre not in market_cache:
  p=D/'markets'/f'{pre}.json'
  market_cache[pre]=read(p)['markets'] if p.exists() else {}
 return market_cache[pre].get(zip,{})

def local_fallback(city):
 """Choose a measured *local* contrast using existing 3-hop ZIP border geography."""
 candidates={}
 for row in city.get('zips',[]):
  z=row['zip']; market=get_market(z)
  if market.get('network_data_status')!='DIRECT':continue
  ns=[n for n in market.get('networks',[]) if n.get('operator_key')!='spectrum' or z in metro_zips]
  for tech in ('fiber','cable','fixed_wireless','dsl'):
   usable=[n for n in ns if n.get('technology')==tech and isinstance(n.get('reported_footprint_pct'),(int,float))]
   if usable:
    x=max(usable,key=lambda v:(v['reported_footprint_pct'],v.get('reported_location_count') or 0))
    candidates[(z,tech)]={'zip':z,'value':round(float(x['reported_footprint_pct']),2),'provider':x.get('reporter') or x.get('operator_key'), 'technology':tech, 'period':x.get('source_period') or '2025-12-31'}
 if len(candidates)<2:return None
 def neighbors(z):return set(v['zip'] for v in get_market(z).get('official_border_peers',[]))
 def nearby(a,b):
  if a==b:return False
  fringe={a};visited={a}
  for _ in range(3):
   nxt=set().union(*(neighbors(z) for z in fringe)) if fringe else set()
   if b in nxt:return True
   fringe=nxt-visited;visited.update(nxt)
  return False
 best=None
 for (a,t),ra in candidates.items():
  for (b,u),rb in candidates.items():
   if t!=u or ra['value']<=rb['value'] or not nearby(a,b):continue
   difference=round(ra['value']-rb['value'],2)
   if difference<4:continue
   score=difference+{'fiber':10,'cable':7,'fixed_wireless':3,'dsl':0}[t]
   if best is None or score>best[0]:
    best=(score,{'kind':'technology_footprint','metric':t.replace('_',' '),'lower':rb,'higher':ra,'difference':difference,'source_period':ra['period']})
 return best[1] if best else None

for f in sorted((D/'overviews/cities_by_state').glob('[A-Z][A-Z].json')):
 st=f.stem;d=read(f);pcfile=D/'provider-cities'/f'{st}.json';pc=read(pcfile)['cities'] if pcfile.exists() else {}
 changed=False
 for slug,city in d['cities'].items():
  route=f'/internet/{st.lower()}/{slug}'
  if route not in public_paths or (st=='OH' and slug in metro_cities):continue
  old=city.get('cityNetworkComparison') or {}
  if not any(str(old.get(k,'')).lower()=='spectrum' for k in ('a_id','b_id')):continue
  status['affected']+=1
  brandrecords=pc.get(slug,{}).get('brands',{})
  pairs=[]
  members=[(b,v) for b,v in brandrecords.items() if b!='spectrum' and len(v.get('reported_zips',[]))>=2]
  for i,(ba,a) in enumerate(members):
   za=set(a['reported_zips']);ta=set(a.get('technologies',[]))
   for bb,b in members[i+1:]:
    zb=set(b['reported_zips']);tb=set(b.get('technologies',[]));common=za&zb
    if len(common)<2:continue
    different=(bool('fiber' in ta and 'cable' in tb) or bool('cable' in ta and 'fiber' in tb) or bool((ta&{'fiber','cable','dsl'}) and 'fixed_wireless' in tb) or bool((tb&{'fiber','cable','dsl'}) and 'fixed_wireless' in ta))
    score=(int(different),len(common),-min(rank(ba),rank(bb)))
    pairs.append((score,(ba,a,ta),(bb,b,tb),common))
  if pairs:
   _,aa,bb,common=max(pairs,key=lambda x:x[0]);ba,a,ta=aa;bc,b,tb=bb
   # Preserve owner's display order inside the comparison.
   if rank(bc)<rank(ba):ba,a,ta,bc,b,tb=bc,b,tb,ba,a,ta
   city['cityNetworkComparison']={
    'a_id':ba,'a_name':a['brand_name'],'a_technologies':sorted(ta),
    'b_id':bc,'b_name':b['brand_name'],'b_technologies':sorted(tb),
    'shared_reported_zip_count':len(common),'example_shared_zips':sorted(common)[:6],
    'connection_types_differ':bool(ta!=tb),
    'source_period':old.get('source_period') or '2025-12-31',
    'source_basis':'Two named local provider network reports overlap in these city-associated ZIP areas.'}
   status['replacement_brand_pair']+=1
  else:
   city.pop('cityNetworkComparison',None)
   if not city.get('geo18Comparison') and not city.get('cityLocalChoice'):
    choice=local_fallback(city)
    if choice:city['cityLocalChoice']=choice;status['local_numeric_fallback']+=1
    else:
     status['no_supported_alternative']+=1
     invalid.append(route)
   else:status['existing_numeric_fallback']+=1
  changed=True
  if len(sample)<25:sample.append({'route':route,'old':[old.get('a_id'),old.get('b_id')],'replacement': [city.get('cityNetworkComparison',{}).get('a_id'),city.get('cityNetworkComparison',{}).get('b_id')], 'numeric':bool(city.get('cityLocalChoice'))})
 if changed:sep(f,d);files.append(f.relative_to(R).as_posix())
report={'schema':'fin.out-of-territory-spectrum-city-repair.v1','totals':dict(status),'hold_routes':invalid,'changed_files':files,'samples':sample,'note':'Commercial city comparisons now use verified non-Spectrum provider ZIP overlap; no raw FCC data altered. Incomplete city comparisons are withheld from SEO.'}
(REPORT/'SPECTRUM_OUT_OF_TERRITORY_CITY_CONTENT_REPAIR_2026-11-17.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'totals':report['totals'],'hold_routes':invalid,'changedFiles':len(files),'sample':sample[:4]},indent=2))
