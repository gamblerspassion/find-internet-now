#!/usr/bin/env python3
"""Finish the locked city-content evidence queue; retain source records and all commercial rules."""
import csv, json, re, gzip, sys
from pathlib import Path
from collections import Counter
from functools import lru_cache
R=Path(__file__).resolve().parents[2]; D=R/'public/data'; E=R/'release-evidence/phase2-locked-content'; E.mkdir(exist_ok=True)
sys.path.insert(0,str(R/'scripts')); from merge_v11_into_markets import source_record
@lru_cache(None)
def read(p):
 f=D/p; return json.loads(f.read_text()) if f.exists() else {}
plan=read('seo/locked-city-first-manifest.json'); queue=E/'original-city-queue.json'
if queue.exists(): paths=json.loads(queue.read_text())
else:
 paths=sorted(set(plan['familyPaths']['city'])-set(plan['sourceReviewEligiblePaths']));queue.write_text(json.dumps(paths)+'\n')
assert len(paths)==715
# Reuse the exact territory allowlist rather than reinterpret provider eligibility.
# Node exports the exact set for generation; no commercial rules are changed.
import subprocess
allowed=set(json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {SPECTRUM_METRO_ZIPS} from './src/content/spectrumOhioMetroZips.mjs';console.log(JSON.stringify([...SPECTRUM_METRO_ZIPS]));"],cwd=R)))
def visible(v,z):return z in allowed or not re.search(r'\bspectrum\b',json.dumps(v),re.I)
def market(z):return read(f'markets/{z[:3]}.json').get('markets',{}).get(z,{})
def network_rows(rows,z,raw=False):
 out=[]
 for n in rows:
  if not visible(n,z):continue
  p=n.get('reported_footprint_pct' if raw else 'pct'); l=n.get('reported_location_count' if raw else 'locations'); u=n.get('source_location_universe' if raw else 'universe'); period=n.get('source_period' if raw else 'period')
  if not (isinstance(p,(int,float)) and 0<p<=100 and isinstance(l,(int,float)) and isinstance(u,(int,float)) and 0<l<=u and period and n.get('reporter')):continue
  out.append({'reporter':n['reporter'],'technology':n['technology'],'pct':p,'locations':l,'universe':u,'period':period})
 return out
@lru_cache(maxsize=80)
def archived(st,prefix):
 f=R/f'data/source-archives/v11/{st}/{prefix}.json.gz';return json.load(gzip.open(f,'rt'))['markets'] if f.exists() else {}
def speed_rows(rows,z,raw=False):
 out=[]
 for n in rows:
  if not visible(n,z):continue
  down=n.get('reported_max_download_mbps' if raw else 'downMbps',n.get('downloadMbps')); up=n.get('reported_max_upload_mbps' if raw else 'upMbps',n.get('uploadMbps')); count=n.get('source_reported_locations' if raw else 'locations'); period=n.get('period');source=n.get('source')
  if not (isinstance(down,(int,float)) and 0<down<=10000 and isinstance(up,(int,float)) and 0<=up<=10000 and period and source and n.get('reporter')):continue
  if count is not None and count<=0:continue
  out.append({'reporter':n['reporter'],'technology':n['technology'],'downMbps':down,'upMbps':up,'period':period,'source':source,**({'locations':count} if count is not None else {})})
 return out
techorder={'fiber':0,'cable':1,'fixed_wireless':2,'dsl':3,'satellite':4}
def select_networks(rows):
 by={}
 for n in sorted(rows,key=lambda n:(techorder.get(n['technology'],9),-n['locations'],-n['pct'],n['reporter'])):by.setdefault(n['technology'],n)
 return list(by.values())
def select_speeds(rows):
 by={}
 for n in sorted(rows,key=lambda n:(techorder.get(n['technology'],9),-(n.get('locations') or 0),-n['downMbps'],n['reporter'])):by.setdefault(n['technology'],n)
 return list(by.values())
def packet(z,st,basis,profile=None,speed=None):
 m=market(z);p=profile or {}; same=m.get('state')==st and m.get('geo_basis') in ('2020_CENSUS_ZCTA','CENSUS_2020_ZCTA')
 # Source ZIP observations must match state and Census ZCTA; a documented Census
 # intersection also supports a different ZIP than the postal-city label.
 if not same:return None
 n=network_rows(p.get('networks',[]),z) or network_rows(m.get('networks',[]),z,True)
 s=speed_rows(p.get('speeds',[]),z) or speed_rows((speed or {}).get('rows',[]),z) or speed_rows(m.get('speed_summary',[]),z,True)
 if not s:
  # Recovery from original ZIP/state speed archive only if the ZIP has a real polygon.
  geo=R/f'public/signal/assets/boundaries/by-prefix/{z[:3]}.json'
  if geo.exists() and z in json.loads(geo.read_text()).get('geometries',{}):
   s=speed_rows([source_record(x,st,z[:3]) for x in archived(st,z[:3]).get(z,[])],z,True)
 if not n and not s:return None
 return {'zip':z,'basis':basis,'networkExamples':select_networks(n),'speedExamples':select_speeds(s),**({'placeLandPct':p['placeLandPct']} if p.get('placeLandPct') is not None else {})}
changed=set();audit=[]
for route in paths:
 _,_,state,slug=route.split('/');st=state.upper();cp=f'city-research/{st}.json';sp=f'phase2-city-supplements/{st}.json';
 c=read(cp).get('cities',{}).get(slug);g=read(f'phase2-census-guides/{st}.json').get('cities',{}).get(slug) or read(f'phase2-additional-guides/{st}.json').get('cities',{}).get(slug);sup=read(sp).get('cities',{}).get(slug);o=g['overview'] if g and g.get('newOverview') else read(f'overviews/cities_by_state/{st}.json').get('cities',{}).get(slug,{})
 zips={z['zip'] for z in o.get('zips',[])}; identity=(g or {}).get('identityStatus',''); historical=bool(identity and identity not in ('2020_NAME_2025_ID_MATCH_CURRENT_NAME_PENDING','CURRENT_CENSUS_RENAMED_PLACE'))
 # Use the existing city editorial story if a territory-safe alternative exists.
 if c and c.get('research_status')=='SOURCE_BACKED':
  fs=[f for f in [c.get('lead'),*c.get('supporting',[])] if f and f.get('zip') in zips and f.get('headline') and f.get('detail') and f.get('refs') and visible(f,f['zip'])]
  if fs:
   old=c.get('lead');original=[f for f in [old,*c.get('supporting',[])] if f];c['lead']=fs[0];c['supporting']=[f for f in original if f!=fs[0]];
   if old!=fs[0]:c['phase2PriorLeadId']=old.get('id') if old else None
   # Update local-area preview copy to match the new source-backed lead.
   for a in c.get('local_areas',[]):
    if a['zip']==fs[0]['zip']:a.update(headline=fs[0]['headline'],category=fs[0].get('category'),period=fs[0].get('period'))
   changed.add(cp);audit.append({'route':route,'treatment':'RESELECTED_ORIGINAL_CITY_FINDING','research_zips':fs[0]['zip'],'network_rows':0,'speed_rows':0,'finding_id':fs[0].get('id'),'identity_hold':historical});continue
 # Derive actual local choice observations from mapped source ZIPs and existing recovered records.
 records={};profiles=(g or {}).get('profiles',[]) if g else (sup or {}).get('profiles',[])
 sr=(sup or {}).get('supplementalSpeedResearch',{}); speedmap={x['zip']:x for x in sr.get('zipReports',[])}
 mapped={p['zip']:p for p in profiles if p.get('placeLandPct',0)>0 and ((g or {}).get('geoid') or (sup or {}).get('historicalPlaceGeoid'))}
 for z in sorted(zips|set(mapped)):
  p=next((p for p in profiles if p['zip']==z),None);basis='CITY_ASSOCIATED_ZIP' if z in zips else 'CENSUS_PLACE_INTERSECTION'
  if (x:=packet(z,st,basis,p,speedmap.get(z))):records[z]=x
 if not records:
  for related in sr.get('relatedZipResearch',[]):
   z=related['zip'];
   if related.get('basis')=='ADJACENT_CENSUS_ZIP' and (x:=packet(z,st,'NEARBY_ZIP')):records[z]=x
 # Prefer direct evidence then real overlap, largest measured wired footprint.
 records=sorted(records.values(),key=lambda p:(p['basis']=='NEARBY_ZIP',-p.get('placeLandPct',0),-max([n['locations'] for n in p['networkExamples'] if n['technology'] in ('fiber','cable')]+[0]),p['zip']))
 if not sup:
  doc=read(sp)
  if not doc:doc.update(schema='fin-phase2-city-supplements-state-v1',state=st,cities={})
  sup={'schema':'fin-phase2-city-supplement-v1','state':st,'slug':slug,'name':o.get('city',slug),'scope':'CANONICAL_RESIDENTIAL_ZIP_ROSTER','sourceStatus':'DECISION_EVIDENCE_ONLY','historicalPlaceGeoid':None,'associatedZipCount':len(zips),'profiles':[],'comparisons':[],'phase5Decision':{'associatedZipCount':0,'evidenceZipCount':0,'examples':[]}};doc['cities'][slug]=sup
 sup['phase2DecisionResearch']={'schema':'fin-city-decision-research-v1','records':records,'historicalIdentity':historical,'placeGeoid':(g or {}).get('geoid') or sup.get('historicalPlaceGeoid'),'associatedZips':sorted(zips)};changed.add(sp)
 disposition='HISTORICAL_IDENTITY_CONTENT' if historical else 'DIRECT_OR_INTERSECTION_COMPARISON' if any(x['basis']!='NEARBY_ZIP' and x['networkExamples'] for x in records) else 'DIRECT_SPEED_COMPARISON' if any(x['basis']!='NEARBY_ZIP' and x['speedExamples'] for x in records) else 'NEARBY_NETWORK_COMPARISON' if records else 'NO_SOURCE_RECORD'
 audit.append({'route':route,'treatment':disposition,'research_zips':'|'.join(x['zip'] for x in records),'network_rows':sum(len(x['networkExamples']) for x in records),'speed_rows':sum(len(x['speedExamples']) for x in records),'finding_id':'','identity_hold':historical})
for p in sorted(changed):(D/p).write_text(json.dumps(read(p),ensure_ascii=False,separators=(',',':'))+'\n')
with (E/'CITY_CONTENT_TREATMENTS.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(audit[0]));w.writeheader();w.writerows(audit)
qa={'originalQueue':len(paths),'treatments':dict(Counter(x['treatment'] for x in audit)),'networkRows':sum(x['network_rows'] for x in audit),'speedRows':sum(x['speed_rows'] for x in audit),'changedDataFiles':len(changed),'inventoryChanged':False,'commercialDataChanged':False};(E/'QA.json').write_text(json.dumps(qa,indent=2)+'\n');(E/'changed-data-files.txt').write_text('\n'.join('public/data/'+p for p in sorted(changed))+'\n');print(json.dumps(qa,indent=2))
