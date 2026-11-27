#!/usr/bin/env python3
"""Enrich the fixed Phase 3 queue from the original FCC market and speed records.
Research is additive; never change the geographic roster used by shopping."""
import csv,json,gzip,re,sys,subprocess,collections
from pathlib import Path
from functools import lru_cache
from shapely.geometry import shape,Point
R=Path(__file__).resolve().parents[2]; D=R/'public/data'; E=R/'release-evidence/phase3-locked-content'
sys.path.insert(0,str(R/'scripts'));from merge_v11_into_markets import source_record
@lru_cache(maxsize=100)
def read(p):
 f=D/p;return json.loads(f.read_text()) if f.exists() else {}
@lru_cache(maxsize=60)
def boundaries(prefix):
 f=R/f'public/signal/assets/boundaries/by-prefix/{prefix}.json';return json.loads(f.read_text()).get('geometries',{}) if f.exists() else {}
@lru_cache(maxsize=60)
def archive(st,prefix):
 f=R/f'data/source-archives/v11/{st}/{prefix}.json.gz';return json.load(gzip.open(f,'rt'))['markets'] if f.exists() else {}
allowed=set(json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {SPECTRUM_METRO_ZIPS} from './src/content/spectrumOhioMetroZips.mjs';console.log(JSON.stringify([...SPECTRUM_METRO_ZIPS]));"],cwd=R)))
def visible(n,z):return z in allowed or not re.search(r'\bspectrum\b',json.dumps(n),re.I)
techs={'fiber':0,'cable':1,'fixed_wireless':2,'dsl':3,'satellite':4}; limits={'fiber':10000,'cable':10000,'fixed_wireless':2000,'dsl':500,'satellite':1000}
def market(z):return read(f'markets/{z[:3]}.json').get('markets',{}).get(z,{})
def goodnum(n):return isinstance(n,(int,float)) and not isinstance(n,bool)
def validzip(z):return isinstance(z,str) and re.fullmatch(r'\d{5}',z)
def point_zips(a):
 i=a.get('phase1Identity',{});g=i.get('parentMunicipalGeography',{});p=a.get('legacyGeoNamePoint') or {};xy=[p.get('lon'),p.get('lat')]
 if not all(goodnum(x) for x in xy):return []
 # Existing nationwide municipal check is required to describe a point as inside its parent city.
 if g.get('classification')!='NAMED_AREA_SOURCE_POINT_INSIDE_PARENT_CITY' or g.get('sourcePointInsideOriginalParentCensusPlace') is not True:return []
 return [z for z in i.get('originalPointContainedZctas',[]) if validzip(z) and z in boundaries(z[:3]) and shape(boundaries(z[:3])[z]).covers(Point(*xy))]
@lru_cache(maxsize=2000)
def source_rows(st,z):
 m=market(z)
 if m.get('state')!=st or m.get('geo_basis') not in ('2020_CENSUS_ZCTA','CENSUS_2020_ZCTA') or z not in boundaries(z[:3]):return [],[]
 nets=[];speeds=[]
 for n in m.get('networks',[]):
  t=n.get('technology');p=n.get('reported_footprint_pct');l=n.get('reported_location_count');u=n.get('source_location_universe');period=n.get('source_period')
  if t in techs and all(goodnum(x) for x in [p,l,u]) and 0<p<=100 and 0<l<=u and period and n.get('reporter') and visible(n,z):nets.append(dict(reporter=n['reporter'],technology=t,pct=p,locations=l,universe=u,period=period))
 def add_speeds(rows):
  for n in rows:
   t=n.get('technology');d=n.get('reported_max_download_mbps');u=n.get('reported_max_upload_mbps');l=n.get('source_reported_locations');period=n.get('period');src=n.get('source')
   if t in limits and all(goodnum(x) for x in (d,u,l)) and 0<d<=limits[t] and 0<=u<=limits[t] and l>0 and period and src and n.get('reporter') and visible(n,z):speeds.append(dict(reporter=n['reporter'],technology=t,downMbps=d,upMbps=u,locations=l,period=period,source=src))
 add_speeds(m.get('speed_summary',[]))
 if not speeds:add_speeds([source_record(x,st,z[:3]) for x in archive(st,z[:3]).get(z,[])])
 def select(rows,key):
  out={}
  for n in sorted(rows,key=key):out.setdefault(n['technology'],n)
  return list(out.values())
 return select(nets,lambda n:(techs[n['technology']],-n['locations'],-n['pct'],n['reporter'])),select(speeds,lambda n:(techs[n['technology']],-n['locations'],-n['downMbps'],n['reporter']))
plan=read('seo/locked-city-first-manifest.json');citypaths=set(plan['familyPaths']['city']);queue=json.loads((E/'original-neighborhood-queue.json').read_text());assert len(queue)==1384
changed=[];audit=[];groups=collections.defaultdict(list)
for u in queue:
 _,_,st,city,_,slug=u.split('/');groups[(st.upper(),city)].append((u,slug))
for (st,city),routes in sorted(groups.items()):
 f=D/f'phase3-neighborhoods/by-city/{st}/{city}.json';doc=json.loads(f.read_text());old=read(f'named-local-areas/by-city/{st}/{city}.json').get('areas',{});parent=read(f'overviews/cities_by_state/{st}.json').get('cities',{}).get(city,{})
 for u,slug in routes:
  a=old.get(slug) or doc['areas'][slug]['draft'];r=doc['areas'][slug]['research'];i=a.get('phase1Identity',{});identity=a.get('censusPlaceIdentityStatus','');separate=bool(a.get('phase2StandaloneCityGuide') or re.search('SEPARATE_CENSUS_PLACE|CONSOLIDATED_INTO_CURRENT_CITY',identity));target=a.get('phase2StandaloneCityGuide') or i.get('recommendedStandaloneCityRoute');target=target if separate and target in citypaths else None
  bases={};shares={}
  for row in (r.get('geographicContext') or {}).get('zipIntersections',[]):
   if row.get('sharePct',0)>0:bases[row['zip']]='MAPPED_AREA_ZIP';shares[row['zip']]=row['sharePct']
  for key in ('verifiedNeighborhoodZctaOverlap','verifiedAssociationZctaOverlap','verifiedCensusPlaceZctaOverlap'):
   for z in i.get(key,[]):bases.setdefault(z,'MAPPED_AREA_ZIP')
  for z in point_zips(a):bases.setdefault(z,'CITY_CORROBORATED_POINT_ZIP')
  pt=r.get('localPointContext') or {}
  if pt.get('zip') and pt.get('basis')=='CORROBORATED_LOCALITY_POINT_INSIDE_2020_CENSUS_ZCTA':bases.setdefault(pt['zip'],'CORROBORATED_POINT_ZIP')
  for z in r.get('researchZips',[]):bases.setdefault(z,'ASSOCIATED_ZIP_RESEARCH')
  records=[]
  for z,basis in bases.items():
   if not validzip(z):continue
   n,s=source_rows(st,z)
   if n or s:records.append(dict(zip=z,basis=basis,networkExamples=n,speedExamples=s,**({'areaSharePct':shares[z]} if z in shares else {})))
  if not records:
   near=(r.get('supplementalSpeedResearch') or {}).get('relatedZipResearch',[])
   for z in dict.fromkeys([x['zip'] for x in near]+[x['zip'] for x in parent.get('zips',[])]):
    if not validzip(z):continue
    n,s=source_rows(st,z)
    if n or s:records.append(dict(zip=z,basis='RELATED_CITY_OR_ADJACENT_ZIP',networkExamples=n,speedExamples=s))
    if len(records)>=3:break
  order={'MAPPED_AREA_ZIP':0,'CITY_CORROBORATED_POINT_ZIP':1,'CORROBORATED_POINT_ZIP':1,'ASSOCIATED_ZIP_RESEARCH':2,'RELATED_CITY_OR_ADJACENT_ZIP':3}
  records.sort(key=lambda x:(order[x['basis']],-x.get('areaSharePct',0),-max([n['locations'] for n in x['networkExamples'] if n['technology'] in ('fiber','cable')]+[0]),x['zip']))
  # Existing data and all original reports stay in place. This is an additional decision module.
  r['phase3DecisionResearch']={'schema':'fin-neighborhood-decision-research-v1','records':records,'independentCityTarget':target,'separatePlace':separate,'parentCorroboratedPointZips':point_zips(a)}
  basis=records[0]['basis'] if records else 'NO_MATCHED_REPORT';audit.append(dict(route=u,treatment='INDEPENDENT_PLACE_CONTENT' if separate else basis,primary_zip=records[0]['zip'] if records else '',primary_basis=basis,all_research_zips='|'.join(x['zip'] for x in records),direct_point_zips='|'.join(point_zips(a)),network_rows=sum(len(x['networkExamples']) for x in records),speed_rows=sum(len(x['speedExamples']) for x in records),independent_city_target=target or '',original_content_preserved='YES'))
 f.write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n');changed.append(str(f.relative_to(R)))
with (E/'NEIGHBORHOOD_CONTENT_TREATMENTS.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(audit[0]));w.writeheader();w.writerows(audit)
qa={'queue':len(audit),'treatments':dict(collections.Counter(a['treatment'] for a in audit)),'networkRows':sum(a['network_rows'] for a in audit),'speedRows':sum(a['speed_rows'] for a in audit),'independentCityLinks':sum(bool(a['independent_city_target']) for a in audit),'changedDataFiles':len(changed),'inventoryChanged':False,'shoppingInputChanged':False};(E/'QA.json').write_text(json.dumps(qa,indent=2)+'\n');(E/'changed-data-files.txt').write_text('\n'.join(changed)+'\n');print(json.dumps(qa,indent=2))
