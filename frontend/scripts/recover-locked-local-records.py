#!/usr/bin/env python3
'''Restore locked destination records, never alter published eligibility or commercial catalogs.'''
import csv,json,pathlib,collections,hashlib,math,re
from functools import lru_cache
from shapely.geometry import shape
from shapely.ops import transform
from pyproj import Transformer
R=pathlib.Path(__file__).resolve().parents[1];D=R/'public/data';E=R/'release-evidence/reconstruction-2026-11-25'
@lru_cache(maxsize=1200)
def read(p):return json.loads(p.read_text()) if p.exists() else {}
def rows(p):return list(csv.DictReader(p.open(encoding='utf-8-sig')))
dirty={};audit=[]
def edit(p,default):
 if p not in dirty:dirty[p]=read(p) or default
 return dirty[p]
def note(u,k,s,**kw):audit.append(dict(route=u,kind=k,status=s,**kw))
plan=read(D/'seo/locked-city-first-manifest.json');towns={x['candidate_route'].replace("'",''):x for x in rows(R/'release-evidence/phase1-national/ADDITIONAL_TOWN_2025_MAP_TILE_STATUS.csv')};legacy={x['legacy_name_id']:x for x in rows(R/'release-evidence/phase1-national/ALL_19251_LEGACY_LOCAL_NAMES_TRIAGE.csv')};ids=set(read(R/'release-evidence/phase1-national/PMTILES_2025_PLACE_IDS.json')['geoids']);fips=read(R/'public/signal/assets/region-ids/states.json')['fips'];loc={x['zip']:x for x in read(D/'lookup/locations.json')['zips']}
missing=[];areas=[];supp=[]
for u in plan['familyPaths']['city']:
 _,_,st,s=u.split('/');st=st.upper()
 if not any(read(D/f'{k}/{st}.json').get('cities',{}).get(s) for k in ['overviews/cities_by_state','phase2-census-guides','phase2-additional-guides']):missing.append(u)
for u in plan['familyPaths']['neighborhood']:
 _,_,st,c,_,s=u.split('/');st=st.upper();a=read(D/f'named-local-areas/by-city/{st}/{c}.json').get('areas',{}).get(s);b=read(D/f'phase3-neighborhoods/by-city/{st}/{c}.json').get('areas',{}).get(s)
 if not a and not b:areas.append(u)
 elif not b or not b.get('research'):supp.append(u)
land=collections.defaultdict(list);needed={towns[u]['2025_tile_matches'] for u in missing if u in towns}
for x in csv.DictReader((R/'research_inputs/city-first-v1/tab20_zcta520_place20_natl.txt').open(encoding='utf-8-sig'),delimiter='|'):
 g=x['GEOID_PLACE_20'];a=int(x['AREALAND_PART'] or 0)
 if not g or g not in needed or a<=0 or not re.fullmatch(r'\d{5}',x['GEOID_ZCTA5_20']):continue
 pl,zl=int(x['AREALAND_PLACE_20'] or 0),int(x['AREALAND_ZCTA5_20'] or 0);land[g].append(dict(zip=x['GEOID_ZCTA5_20'],landSqM=a,placeLandSqM=pl,zctaLandSqM=zl,placeLandPct=round(100*a/pl,4) if pl else None,zctaLandPct=round(100*a/zl,4) if zl else None))
techs={'fiber':10000,'cable':10000,'fixed_wireless':2000,'dsl':500,'satellite':1000}
def num(x):return isinstance(x,(int,float)) and not isinstance(x,bool) and math.isfinite(x)
@lru_cache(maxsize=3000)
def source(st,z):
 m=read(D/f'markets/{z[:3]}.json').get('markets',{}).get(z,{})
 if m.get('state')!=st or m.get('geo_basis') not in ('2020_CENSUS_ZCTA','CENSUS_2020_ZCTA') or m.get('network_data_status')!='DIRECT':return [],[]
 ns=[];ss=[]
 for n in m.get('networks',[]):
  t=n.get('technology');p=n.get('reported_footprint_pct');a=n.get('reported_location_count');b=n.get('source_location_universe')
  if t in techs and all(num(v) for v in [p,a,b]) and 0<p<=100 and 0<a<=b and n.get('reporter') and n.get('source_period'):ns.append(dict(reporter=n['reporter'],technology=t,pct=p,locations=a,universe=b,period=n['source_period']))
 for n in m.get('speed_summary',[]):
  t=n.get('technology');a=n.get('reported_max_download_mbps');b=n.get('reported_max_upload_mbps');l=n.get('source_reported_locations')
  if t in techs and all(num(v) for v in [a,b,l]) and 0<a<=techs[t] and 0<=b<=techs[t] and l>0 and n.get('reporter') and n.get('period') and n.get('source'):ss.append(dict(reporter=n['reporter'],technology=t,downMbps=a,upMbps=b,locations=l,period=n['period'],source=n['source']))
 return sorted(ns,key=lambda n:(list(techs).index(n['technology']),-n['locations'],n['reporter'])),sorted(ss,key=lambda n:(-n['downMbps'],n['reporter']))
def leaders(rs):
 d={}
 for n in rs:d.setdefault(n['technology'],n)
 return list(d.values())
for u in missing:
 _,_,st,s=u.split('/');st=st.upper();t=towns.get(u);l=legacy.get(f'{st.lower()}/{s}');g=t and t['2025_tile_matches']
 if not (t and l and g in ids and g[:2]==fips.get(st) and g==t['census_2020_geoids']):note(u,'city','IDENTITY_REVIEW_REQUIRED');continue
 ints=sorted(land[g],key=lambda x:(-x['landSqM'],x['zip']));ps=[]
 for x in ints:
  n,sp=source(st,x['zip'])
  if n or sp:ps.append({**x,'networks':n,'speeds':sp,'direct':bool(n),'shoppingEvidence':None})
 if not ps:note(u,'city','NO_MATCHED_DIRECT_FCC_ROWS',geoid=g);continue
 name=t['name'];center=[float(l['lon_original_point']),float(l['lat_original_point'])];state_name=read(D/f'overviews/states/{st}.json').get('stateName',st)
 ov={'kind':'city','state':st,'stateName':state_name,'city':name,'citySlug':s,'zips':[{'zip':p['zip'],'areaLabel':loc.get(p['zip'],{}).get('area_label',p['zip']),'city':name} for p in ps],'cities':[{'city':name,'slug':s,'zipCount':len(ps)}],'markets':[],'networkRollup':[],'center':center,'seoIndexCandidate':False,'phase2DraftNoindex':True}
 groups=collections.defaultdict(dict);comparisons=[]
 for p in ps:
  for n in p['networks']:groups[(n['technology'],n['period'])].setdefault(p['zip'],n)
 for (tech,period),rs in groups.items():
  if len(rs)<2:continue
  lo=min(rs,key=lambda z:rs[z]['pct']);hi=max(rs,key=lambda z:rs[z]['pct']);gap=round(rs[hi]['pct']-rs[lo]['pct'],1)
  if gap>=10:comparisons.append(dict(technology=tech,period=period,gap=gap,lower={'zip':lo,**rs[lo]},higher={'zip':hi,**rs[hi]}))
 d=edit(D/f'phase2-additional-guides/{st}.json',{'schema':'fin-phase2-census-guides-state-v1','state':st,'cities':{}});d['cities'][s]={'schema':'fin-phase2-census-city-guide-v1','state':st,'slug':s,'name':name,'geoid':g,'officialType':'Census place','identityStatus':'2020_NAME_2025_ID_MATCH_CURRENT_NAME_PENDING','center':center,'sourceDraftUrl':None,'newOverview':True,'geographyVintage':2025,'zipRelationshipVintage':2020,'historicalZctaIntersections':ints,'profiles':ps,'historicalZipResearch':[],'historicalAssociatedZips':l['all_source_zips'].split('|'),'commercialStatus':'ADDRESS_REQUEST_ONLY','publicationStatus':'DRAFT_NOINDEX','comparisons':comparisons,'overview':ov,'reconstructedFromVerifiedSource':True,'centerBasis':'HISTORICAL_LOCALITY_POINT_NOT_POLYGON_CENTROID'}
 d=edit(R/f'public/signal/assets/region-ids/cities/{st}.json',{});assert d['cities'].get(s,g)==g;d['cities'][s]=g
 d=edit(D/f'lookup/phase2-city-search/{s[0]}.json',{'schema':'fin-phase2-city-search-v1','initial':s[0],'cities':[]});d['cities']=[x for x in d['cities'] if x['url']!=u]+[{'name':name,'state':st,'url':u,'provisional':True}];d['cities'].sort(key=lambda x:(x['name'].casefold(),x['state']))
 note(u,'city','RECOVERED_CENSUS_ID_AND_FCC',geoid=g,zips=[p['zip'] for p in ps],networkRows=sum(len(p['networks']) for p in ps),speedRows=sum(len(p['speeds']) for p in ps))
verified=collections.defaultdict(list)
for f in (D/'lookup/verified-zip-area-links').glob('*.json'):
 for z,ls in read(f).get('zipAreas',{}).items():
  for x in ls:
   if num(x.get('sharePct')) and 0<x['sharePct']<=100:verified[x['url']].append((z,x))
project=Transformer.from_crs(4326,6933,always_xy=True).transform
for u in areas+supp:
 _,_,st,c,_,s=u.split('/');st=st.upper();a=read(D/f'named-local-areas/by-city/{st}/{c}.json').get('areas',{}).get(s);new=u in areas;geo=None
 if new:
  asset=f'official-city-neighborhoods/{st}/{c}.geojson';fs=read(R/'public/signal/assets/region-ids'/asset).get('features',[]);matches=[x for x in fs if x.get('properties',{}).get('area_slug')==s]
  if len(matches)!=1 or not verified[u]:note(u,'area','MISSING_UNIQUE_POLYGON_OR_OVERLAP');continue
  f=matches[0];g=shape(f['geometry']);props=f['properties'];g=g if g.is_valid else g.buffer(0);p=transform(project,g);area=p.area/1e6;center=g.representative_point();zs=[]
  for z,rec in verified[u]:
   zp=read(R/f'public/signal/assets/boundaries/by-prefix/{z[:3]}.json').get('geometries',{}).get(z)
   if not zp:continue
   zg=shape(zp);zg=zg if zg.is_valid else zg.buffer(0);inter=p.intersection(transform(project,zg)).area/1e6
   if inter>0:zs.append({'zip':z,'areaSqKm':round(inter,5),'sharePct':round(100*inter/area,4)})
  if not zs:note(u,'area','NO_POSITIVE_RECOMPUTED_INTERSECTION');continue
  zs.sort(key=lambda x:-x['sharePct']);zips=[x['zip'] for x in zs];parent=verified[u][0][1]['city'];src=props['source_url'];a={'schema':'fin-local-area-draft-v1','slug':s,'name':props['name'],'state':st,'parentCity':parent,'parentCitySlug':c,'parentCityUrl':f'/internet/{st.lower()}/{c}','url':u,'candidateType':'PHASE3_CITY_DEFINED_AREA_DRAFT','associatedZips':zips,'zipResearch':[],'geometryStatus':'SOURCE_VERIFIED_CITY_DEFINED_POLYGON','source':src,'publicationStatus':'DRAFT_NOINDEX','phase1Identity':{'status':'PHASE3_CITY_DEFINED_POLYGON','municipalBoundaryDescription':'City-defined neighborhood or planning-area polygon from the City Defined Neighborhood Database','geometrySourceUrl':src,'verifiedNeighborhoodMapCenter':[center.x,center.y],'verifiedNeighborhoodZctaOverlap':zips,'verifiedNeighborhoodPrimaryZcta':zips[0],'readyToIndex':False,'readyToRedirect':False,'preserveHistoricResearch':True},'phase3Source':{'areaSqKm':round(area,5),'sourceAsset':asset,'sourceFeatureSlug':s,'serviceabilityVerified':False}}
  geo={'schema':'fin-area-geographic-context-v1','areaSqKm':round(area,5),'scope':'MAPPED_NEIGHBORHOOD_ZCTA','sourceAuthority':props['source_authority'],'sourceUrl':src,'geometryAsset':asset,'featureSlug':s,'zipBoundaryBasis':'2020 Census cartographic ZCTA polygons; recalculated in EPSG:6933','zipIntersections':zs,'missingZipPolygons':[],'measurement':'POLYGON_AREA_ONLY_NOT_HOUSEHOLDS_OR_SERVICEABILITY','commercialQualificationUnchanged':True}
 if not a:note(u,'area_research','MISSING_DRAFT');continue
 zips=list(dict.fromkeys(z for z in a.get('associatedZips',[]) if isinstance(z,str) and re.fullmatch(r'\d{5}',z)));profiles=[];decision=[]
 for z in zips:
  ns,ss=source(st,z);leads=leaders(ns)
  if ns:
   period=collections.Counter(n['period'] for n in ns).most_common(1)[0][0];same=[n for n in ns if n['period']==period];leads=leaders(same);profiles.append({'zip':z,'period':period,'technologyLeaders':[dict(technology=n['technology'],reporter=n['reporter'],footprintPct=n['pct'],reporterCount=sum(x['technology']==n['technology'] for x in same)) for n in leads],'reporterCount':len({n['reporter'] for n in same}),'ref':f'FCC:{period}:ZCTA:{z}'})
  if ns or ss:decision.append({'zip':z,'basis':'MAPPED_AREA_ZIP' if geo else 'ASSOCIATED_ZIP_RESEARCH','networkExamples':leads,'speedExamples':leaders(ss),**({'areaSharePct':next(x['sharePct'] for x in geo['zipIntersections'] if x['zip']==z)} if geo else {})})
 if not decision and not new:note(u,'area_research','NO_MATCHED_DIRECT_SOURCE_ROWS');continue
 scope='MAPPED_NEIGHBORHOOD_ZCTA' if geo else 'HISTORICAL_ZIP_CONTEXT_ONLY';res={'scope':scope,'researchZips':zips,'profiles':profiles,'status':'ZIP_NETWORK_EVIDENCE' if profiles else 'NO_DIRECT_NETWORK_EVIDENCE','contentFingerprint':hashlib.sha256(json.dumps({'route':u,'profiles':profiles,'scope':scope},sort_keys=True).encode()).hexdigest(),'addressLevelVerified':False,'publicationApproved':False,'phase3DecisionResearch':{'schema':'fin-neighborhood-decision-research-v1','records':decision,'independentCityTarget':a.get('phase2StandaloneCityGuide'),'separatePlace':bool(a.get('phase2StandaloneCityGuide')),'parentCorroboratedPointZips':[]},'reconstructedFromVerifiedSource':True,**({'geographicContext':geo} if geo else {})}
 d=edit(D/f'phase3-neighborhoods/by-city/{st}/{c}.json',{'schema':'fin-phase3-area-guides-v1','state':st,'citySlug':c,'areas':{}});d['areas'][s]={'research':res,**({'draft':a} if new else {})}
 if new:
  d=edit(D/f'phase3-neighborhoods/state-city-index/{st}.json',{'schema':'fin-local-area-city-index-v1','state':st,'cities':{}});ls=d['cities'].setdefault(c,[])
  if not any(x['url']==u for x in ls):ls.append({'name':a['name'],'slug':s,'url':u,'associatedZips':zips,'candidate':True,'publicationStatus':'DRAFT_NOINDEX','phase1VerifiedZctaOverlaps':zips,'phase1IdentityStatus':'PHASE3_CITY_DEFINED_POLYGON'})
 note(u,'area' if new else 'area_research','RECOVERED_SOURCE_BACKED' if decision else 'GEOGRAPHY_ONLY',zips=zips,networkRows=sum(len(x['networkExamples']) for x in decision),speedRows=sum(len(x['speedExamples']) for x in decision),geographicContext=bool(geo))
for p,d in dirty.items():p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n')
qa={'before':{'city':len(missing),'area':len(areas),'area_research':len(supp)},'dispositions':dict(collections.Counter(x['kind']+':'+x['status'] for x in audit)),'records':audit,'changed_files':sorted(str(p.relative_to(R)) for p in dirty),'publication_policy_modified':False,'commercial_data_modified':False,'source_network_rows_modified':False};(E/'MISSING_LOCAL_RECORD_RECOVERY_QA.json').write_text(json.dumps(qa,indent=2)+'\n');print({k:v for k,v in qa.items() if k not in ('records','changed_files')},'files',len(dirty))
