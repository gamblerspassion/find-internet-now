#!/usr/bin/env python3
"""Reconstruct missing independent-place guides from verified Phase 1 identity,
Census land intersections, and the retained FCC market rows. Never invent a
network or authorize an order or publication. Retain previous source files.
"""
import csv,json,collections,pathlib,re,hashlib
R=pathlib.Path(__file__).resolve().parents[1]; D=R/'public/data'; E=R/'release-evidence/reconstruction-2026-11-25'; E.mkdir(parents=True,exist_ok=True)
read=lambda p:json.loads(p.read_text())
cache={}; changed=set()
def load(p):
 if p not in cache:cache[p]=read(p) if p.is_file() else None
 return cache[p]
def save(p,d):
 p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False)+'\n');changed.add(str(p.relative_to(R)))
h=list(csv.DictReader((R/'release-evidence/phase1-national/567-2025-census-place-recheck/FIN_566_PHASE2_CENSUS_CITY_SUBURB_PAGE_HANDOFF.csv').open())); assert len(h)==566
ids={x['official_2025_census_place_geoid'] for x in h}; assert len(ids)==566
land=collections.defaultdict(list)
for x in csv.DictReader((R/'research_inputs/city-first-v1/tab20_zcta520_place20_natl.txt').open(encoding='utf-8-sig'),delimiter='|'):
 g,z=x['GEOID_PLACE_20'],x['GEOID_ZCTA5_20']; a=int(x['AREALAND_PART'] or 0)
 if g not in ids or not re.fullmatch(r'\d{5}',z) or a<=0:continue
 pl,zl=int(x['AREALAND_PLACE_20']),int(x['AREALAND_ZCTA5_20']);land[g].append(dict(zip=z,landSqM=a,placeLandSqM=pl,zctaLandSqM=zl,placeLandPct=round(100*a/pl,4),zctaLandPct=round(100*a/zl,4)))
lookup={x['zip']:x for x in read(D/'lookup/locations.json')['zips']}; known_ids=set(read(R/'release-evidence/phase1-national/PMTILES_2025_PLACE_IDS.json')['geoids']); ceilings={'fiber':10000,'cable':10000,'fixed_wireless':2000,'satellite':1000,'dsl':1000}; guides={}; audit=[]; dirty={};
def edit(p):
 if p not in dirty:dirty[p]=load(p)
 return dirty[p]
def valid_number(x):return isinstance(x,(int,float)) and not isinstance(x,bool)
def profile(x,st):
 z=x['zip']; m=(load(D/f'markets/{z[:3]}.json') or {}).get('markets',{}).get(z)
 if not m or m.get('state')!=st:return None
 direct=m.get('network_data_status')=='DIRECT';nets=[];speeds=[]
 if direct:
  for n in m.get('networks',[]):
   t=n.get('technology');p=n.get('reported_footprint_pct');count=n.get('reported_location_count');u=n.get('source_location_universe');period=n.get('source_period');reporter=n.get('reporter')
   if t in ceilings and reporter and period and all(valid_number(v) for v in (p,count,u)) and 0<p<=100 and 0<count<=u:nets.append(dict(reporter=reporter,technology=t,pct=p,locations=count,universe=u,period=period))
  for n in m.get('speed_summary',[]):
   t=n.get('technology');dn=n.get('reported_max_download_mbps');up=n.get('reported_max_upload_mbps');
   if t in ceilings and n.get('reporter') and n.get('period') and valid_number(dn) and 0<dn<=ceilings[t]:speeds.append(dict(reporter=n['reporter'],technology=t,downMbps=dn,upMbps=up if valid_number(up) and 0<=up<=ceilings[t] else None,source=n.get('source'),period=n['period']))
  nets.sort(key=lambda n:(list(ceilings).index(n['technology']),-n['pct'],n['reporter']));speeds.sort(key=lambda n:(-n['downMbps'],n['reporter'],n['technology']))
 return {**x,'networks':nets,'speeds':speeds,'direct':bool(direct and nets),'shoppingEvidence':None}
for row in h:
 st=row['state']; g=row['official_2025_census_place_geoid']; slug=row['candidate_city_page_url'].split('/')[-1]; name=row['census_place_name']; old=row['source_historical_named_area_draft'];_,_,_,parent,_,area=old.split('/');ap=D/f'named-local-areas/by-city/{st}/{parent}.json';a=edit(ap)['areas'][area];i=a['phase1Identity']; assert i['verifiedCensusPlaceGeoid']==g and g in known_ids
 center=i['verifiedCensusPlaceCenter']; intersections=sorted(land[g],key=lambda x:(-x['landSqM'],x['zip'])); profiles=[p for x in intersections if (p:=profile(x,st))]; direct=sum(p['direct'] for p in profiles)
 existing=(load(D/f'overviews/cities_by_state/{st}.json') or {}).get('cities',{}).get(slug); state_name=(load(D/f'overviews/states/{st}.json') or {}).get('stateName',st)
 overview={'kind':'city','state':st,'stateName':state_name,'city':name,'citySlug':slug,'zips':[{'zip':p['zip'],'areaLabel':lookup.get(p['zip'],{}).get('area_label',p['zip']),'city':name} for p in profiles],'cities':[{'city':name,'slug':slug,'zipCount':len(profiles)}],'markets':[],'networkRollup':[],'center':center,'seoIndexCandidate':False,'phase2DraftNoindex':True}
 guide={'schema':'fin-phase2-census-city-guide-v1','state':st,'slug':slug,'name':name,'geoid':g,'officialType':i.get('censusPlaceOfficialType',name),'center':center,'sourceDraftUrl':old,'newOverview':not bool(existing),'geographyVintage':2025,'zipRelationshipVintage':2020,'historicalZctaIntersections':intersections,'profiles':profiles,'historicalZipResearch':a.get('zipResearch',[]),'historicalAssociatedZips':a.get('associatedZips',[]),'commercialStatus':'EXISTING_ROUTE_UNCHANGED' if existing else 'ADDRESS_REQUEST_ONLY','publicationStatus':'DRAFT_NOINDEX','comparisons':[],'reconstructedFromVerifiedSource':True,**({'overview':overview} if not existing else {})}
 # Compare strongest same-technology reports from independent ZIPs on the same date.
 groups=collections.defaultdict(dict)
 for p in profiles:
  for n in p['networks']:
   key=(n['technology'],n['period']); groups[key].setdefault(p['zip'],n)
 for (tech,period),rs in groups.items():
  if len(rs)<2:continue
  low,high=min(rs,key=lambda z:rs[z]['pct']),max(rs,key=lambda z:rs[z]['pct']);gap=round(rs[high]['pct']-rs[low]['pct'],1)
  if gap>=10 and low!=high:guide['comparisons'].append({'technology':tech,'period':period,'gap':gap,'lower':{'zip':low,**rs[low]},'higher':{'zip':high,**rs[high]}})
 guides.setdefault(st,{'schema':'fin-phase2-census-guides-state-v1','state':st,'cities':{}})['cities'][slug]=guide
 a['phase2StandaloneCityGuide']=row['candidate_city_page_url'];mp=R/f'public/signal/assets/region-ids/cities/{st}.json';m=edit(mp);assert m['cities'].get(slug,g)==g;m['cities'][slug]=g
 audit.append({'state':st,'slug':slug,'geoid':g,'source_route':old,'target':row['candidate_city_page_url'],'new_overview':not bool(existing),'historical_intersections':len(intersections),'source_zip_profiles':len(profiles),'direct_zip_profiles':direct,'source_network_rows':sum(len(p['networks']) for p in profiles),'source_speed_rows':sum(len(p['speeds']) for p in profiles)})
for st,d in guides.items():save(D/f'phase2-census-guides/{st}.json',d)
for p,d in dirty.items():save(p,d)
qa={'reconstructed_guides':len(audit),'states':len(guides),'new_overviews':sum(x['new_overview'] for x in audit),'existing_overviews_preserved':sum(not x['new_overview'] for x in audit),'direct_evidence_guides':sum(x['direct_zip_profiles']>0 for x in audit),'missing_direct_evidence':[x['target'] for x in audit if not x['direct_zip_profiles']],'original_market_data_modified':False,'publication_authorized':False,'commercial_status':'ADDRESS_REQUEST_ONLY for new overviews; existing route eligibility unchanged','changed_files':sorted(changed)}
(E/'CENSUS_GUIDE_RECONSTRUCTION_QA.json').write_text(json.dumps(qa,indent=2)+'\n')
with (E/'CENSUS_GUIDE_RECONSTRUCTION_AUDIT.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(audit[0]));w.writeheader();w.writerows(audit)
print({k:v for k,v in qa.items() if k!='changed_files'})
