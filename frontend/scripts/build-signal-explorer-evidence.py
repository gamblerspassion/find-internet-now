"""Create explorer-only ZIP lenses from direct FCC market records, never context-only rows.
The value is the highest individual reporter's footprint, not a union or address claim.
"""
from pathlib import Path
import json, gzip, collections
root=Path(__file__).resolve().parents[1]
public=root/'public'; out=public/'signal/assets/explorer';out.mkdir(parents=True,exist_ok=True)
zips=set()
for p in (public/'zip-map/geo').glob('*.json.gz'):
    zips.update(json.loads(gzip.decompress(p.read_bytes())))
techs=('fixed_wireless','satellite','dsl'); groups={t:[[],[],[],[]] for t in techs}; excluded=collections.Counter(); direct=0; periods=set()
for p in sorted((public/'data/markets').glob('*.json')):
    for z,m in json.loads(p.read_text())['markets'].items():
        if m.get('network_data_status')!='DIRECT':continue
        direct+=1
        if z not in zips:continue
        best={}
        for n in m.get('networks',[]):
            t=n.get('technology');v=n.get('reported_footprint_pct'); count=n.get('reported_location_count'); universe=n.get('source_location_universe')
            if t not in groups:continue
            if not isinstance(v,(int,float)) or not 0<v<=100 or not isinstance(count,int) or not isinstance(universe,int) or not 0<count<=universe:continue
            if n.get('source_period')!='2025-12-31':excluded['other_period']+=1;continue
            periods.add(n['source_period']);best[t]=max(v,best.get(t,0))
        for t,v in best.items():groups[t][0 if v<25 else 1 if v<50 else 2 if v<75 else 3].append(z)
for t,b in groups.items():
    d={'schema':'fin-explorer-zip-evidence-v1','technology':t,'period':'2025-12-31','basis':'maximum individual reporter footprint; no provider union','bins':[sorted(x) for x in b]}
    (out/f'{t}.json').write_text(json.dumps(d,separators=(',',':'))+'\n')
print(json.dumps({'direct':direct,'geometry_zip_count':len(zips),'periods':sorted(periods),'counts':{t:[len(x) for x in b] for t,b in groups.items()},'excluded':excluded},indent=2))
