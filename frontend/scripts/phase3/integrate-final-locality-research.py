#!/usr/bin/env python3
"""Add recovered local research, preserving all original fields and shopping input."""
import json,collections,csv,re,subprocess,gzip,sys
from pathlib import Path
from functools import lru_cache
R=Path(__file__).resolve().parents[2];D=R/'public/data';E=R/'release-evidence/final-content-qualification'
sys.path.insert(0,str(R/'scripts'));from merge_v11_into_markets import source_record
@lru_cache(maxsize=80)
def read(p):return json.loads(p.read_text()) if p.exists() else {}
@lru_cache(maxsize=50)
def archive(st,prefix):
 f=R/f'data/source-archives/v11/{st}/{prefix}.json.gz';return json.load(gzip.open(f,'rt'))['markets'] if f.exists() else {}
allowed=set(json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {SPECTRUM_METRO_ZIPS} from './src/content/spectrumOhioMetroZips.mjs';console.log(JSON.stringify([...SPECTRUM_METRO_ZIPS]));"],cwd=R)))
def visible(n,z):return z in allowed or not re.search(r'\bspectrum\b',json.dumps(n),re.I)
def num(x):return isinstance(x,(int,float)) and not isinstance(x,bool)
techs={'fiber':0,'cable':1,'fixed_wireless':2,'dsl':3,'satellite':4}; limits={'fiber':10000,'cable':10000,'fixed_wireless':2000,'dsl':500,'satellite':1000}
@lru_cache(maxsize=1000)
def source_rows(st,z):
 m=read(D/f'markets/{z[:3]}.json').get('markets',{}).get(z,{})
 if m.get('state')!=st or m.get('geo_basis') not in ('2020_CENSUS_ZCTA','CENSUS_2020_ZCTA'):return [],[]
 nets=[];speeds=[]
 for n in m.get('networks',[]):
  t=n.get('technology');p=n.get('reported_footprint_pct');l=n.get('reported_location_count');u=n.get('source_location_universe');period=n.get('source_period')
  if t in techs and all(num(x) for x in [p,l,u]) and 0<p<=100 and 0<l<=u and period and n.get('reporter') and visible(n,z):nets.append(dict(reporter=n['reporter'],technology=t,pct=p,locations=l,universe=u,period=period))
 def add(rows):
  for n in rows:
   t=n.get('technology');d=n.get('reported_max_download_mbps');u=n.get('reported_max_upload_mbps');l=n.get('source_reported_locations');period=n.get('period');src=n.get('source')
   if t in limits and all(num(x) for x in (d,u,l)) and 0<d<=limits[t] and 0<=u<=limits[t] and l>0 and period and src and n.get('reporter') and visible(n,z):speeds.append(dict(reporter=n['reporter'],technology=t,downMbps=d,upMbps=u,locations=l,period=period,source=src))
 add(m.get('speed_summary',[]))
 if not speeds:add([source_record(x,st,z[:3]) for x in archive(st,z[:3]).get(z,[])])
 def select(rows,key):
  out={}
  for n in sorted(rows,key=key):out.setdefault(n['technology'],n)
  return list(out.values())
 return select(nets,lambda n:(techs[n['technology']],-n['locations'],-n['pct'],n['reporter'])),select(speeds,lambda n:(techs[n['technology']],-n['locations'],-n['downMbps'],n['reporter']))
rows=read(E/'RECOVERED_LOCALITY_POINT_AUDIT.json'); groups=collections.defaultdict(list);audit=[];changed=[]
for r in rows:
 _,_,st,c,_,slug=r['route'].split('/');groups[(st.upper(),c)].append((slug,r))
for (st,c),rr in sorted(groups.items()):
 f=D/f'phase3-neighborhoods/by-city/{st}/{c}.json';doc=json.loads(f.read_text());prior=json.loads(json.dumps(doc))
 for slug,r in rr:
  research=doc['areas'][slug]['research']; z=r.get('zip'); n,s=source_rows(st,z) if z else ([],[]);has=bool(n or s)
  # Recover only research data. Even a corrected point must never alter the shopping inputs.
  info={**r,'schema':'fin-recovered-locality-research-v1','source':'Historical named-locality source; Census 2020 ZCTA and 2025 place geometry','record':{'zip':z,'basis':'CITY_ASSOCIATED_ZIP','networkExamples':n,'speedExamples':s} if has else None}
  research['finalLocalityResearch']=info
  audit.append({'route':r['route'],'status':r['status'],'zip':z or '', 'confirmedCity':r.get('confirmedCity') or '', 'networkRows':len(n),'speedRows':len(s),'directQualification':has and r['status'] in ('PARENT_AND_ORIGINAL_ZCTA_CORROBORATED','PARENT_AND_NEW_ZCTA_CORROBORATED')})
 check=json.loads(json.dumps(doc))
 for slug,r in rr:check['areas'][slug]['research'].pop('finalLocalityResearch')
 assert check==prior,f
 f.write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n');changed.append(str(f.relative_to(R)))
with (E/'LOCALITY_CONTENT_TREATMENTS.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(audit[0]));w.writeheader();w.writerows(audit)
qa={'reviewed':len(audit),'withRecoveredResearch':sum(bool(x['networkRows'] or x['speedRows']) for x in audit),'directQualification':sum(x['directQualification'] for x in audit),'networkRows':sum(x['networkRows'] for x in audit),'speedRows':sum(x['speedRows'] for x in audit),'changedShards':len(changed),'originalRecordsUnchanged':True,'shoppingInputsUnchanged':True};(E/'LOCALITY_CONTENT_QA.json').write_text(json.dumps(qa,indent=2)+'\n');(E/'changed-data-files.txt').write_text('\n'.join(changed)+'\n');print(qa)
