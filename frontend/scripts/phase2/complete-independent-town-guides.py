#!/usr/bin/env python3
"""Build the independently identified Census towns as real city guides, not neighborhood clones.
Keep original named research intact and do not modify commercial eligibility or offers."""
import csv,json,collections,sys,hashlib
from pathlib import Path
R=Path(__file__).resolve().parents[2]; D=R/'public/data'; E=R/'release-evidence/final-content-qualification'; L=R/'release-evidence/phase1-national'
# Reuse existing vetted guide profile generator, without its national write loop.
ns={'__file__':str(R/'scripts/phase2/build_wave2_city_evidence.py')};exec((R/'scripts/phase2/build_wave2_city_evidence.py').read_text().split("phase=R/'release-evidence/phase1-national'")[0],ns)
read=ns['read']; profile=ns['profile']; insights=ns['insights']; lookup=ns['lookup']; changed=set(); docs={}
def doc(p):
 if p not in docs: docs[p]=read(p)
 return docs[p]
def save(p):
 p.write_text(json.dumps(docs[p],ensure_ascii=False,separators=(',',':'))+'\n');changed.add(str(p.relative_to(R)))
plan=read(D/'seo/locked-city-first-manifest.json');cities=set(plan['familyPaths']['city']);areas=set(plan['familyPaths']['neighborhood']);ids=set(read(L/'PMTILES_2025_PLACE_IDS.json')['geoids']);rows=list(csv.DictReader((L/'5602-post-colab-municipal-integration/FIN_110_CONFIRMED_CENSUS_TOWNS_2025_PLACE_2020_ZCTA_OVERLAPS.csv').open()));assert len(rows)==110
geos={r['2025_census_geoid'] for r in rows}; links=collections.defaultdict(list)
for x in csv.DictReader((R/'research_inputs/city-first-v1/tab20_zcta520_place20_natl.txt').open(encoding='utf-8-sig'),delimiter='|'):
 g=x['GEOID_PLACE_20'];z=x['GEOID_ZCTA5_20'];a=int(x['AREALAND_PART'] or 0)
 if g not in geos or not a or len(z)!=5:continue
 pl=int(x['AREALAND_PLACE_20']);zl=int(x['AREALAND_ZCTA5_20']);links[g].append({'zip':z,'landSqM':a,'placeLandSqM':pl,'zctaLandSqM':zl,'placeLandPct':round(100*a/pl,4) if pl else None,'zctaLandPct':round(100*a/zl,4) if zl else None})
audit=[];mapping={};exceptions=[];fips=read(R/'public/signal/assets/region-ids/states.json')['fips']
for r in rows:
 old,target=r['original_route'],r['corrected_standalone_place_candidate'];assert old in areas and target not in cities and target not in mapping.values();g=r['2025_census_geoid'];assert g in ids
 _,_,st,pc,_,slug=old.split('/');st=st.upper();name=r['name'];assert target==f'/internet/{st.lower()}/{slug}'
 ap=D/f'named-local-areas/by-city/{st}/{pc}.json';a=doc(ap)['areas'][slug];i=a['phase1Identity'];assert i['verifiedCensusPlaceGeoid']==g and i['recommendedStandaloneCityRoute']==target
 if fips.get(st)!=g[:2]:
  exceptions.append({'old':old,'candidate':target,'geoid':g,'reason':'CROSS_STATE_PLACE_ID_DO_NOT_PROMOTE'});continue
 ov=read(D/f'overviews/cities_by_state/{st}.json')['cities'].get(slug);existing=bool(ov);center=i['verifiedCensusPlaceCenter'];mapped=set(r['mapped_residential_zctas'].split('|'));assert mapped==set(i['verifiedCensusPlaceZctaOverlap']); ls=sorted(links[g],key=lambda x:(-x['landSqM'],x['zip']));byzip={x['zip']:x for x in ls};pfs=[]
 for z in sorted(mapped,key=lambda z:(-byzip.get(z,{}).get('landSqM',0),z)):
  pr=profile(z,st)
  if not pr:continue
  # 2025 place/ZCTA mapped overlap is independently recorded; attach 2020 measured land fractions only where present.
  pfs.append({**byzip.get(z,{'zip':z,'placeLandPct':None,'zctaLandPct':None}),**pr,'mapped2025PlaceOverlap':True})
 if not pfs:
  exceptions.append({'old':old,'candidate':target,'geoid':g,'reason':'NO_SAME_STATE_SOURCE_PROFILE'});continue
 state_name=read(D/f'overviews/states/{st}.json')['stateName'];newov={'kind':'city','state':st,'stateName':state_name,'city':name,'citySlug':slug,'zips':[{'zip':x['zip'],'areaLabel':lookup[x['zip']]['area_label'],'city':name} for x in pfs],'cities':[{'city':name,'slug':slug,'zipCount':len(pfs)}],'markets':[],'networkRollup':[],'center':center,'seoIndexCandidate':False,'phase2DraftNoindex':True}
 # If the old city route has real commercial evidence, keep the original city loader and overview unchanged.
 gp=D/f'phase2-additional-guides/{st}.json';
 if not gp.exists():docs[gp]={'schema':'fin-phase2-census-guides-state-v1','state':st,'cities':{}}
 gd=doc(gp);assert slug not in gd['cities'] or gd['cities'][slug].get('sourceDraftUrl')==old,target
 gd['cities'][slug]={'schema':'fin-phase2-census-city-guide-v1','state':st,'slug':slug,'name':name,'geoid':g,'officialType':i.get('censusPlaceOfficialName',name),'center':center,'sourceDraftUrl':old,'newOverview':not existing,'geographyVintage':2025,'zipRelationshipVintage':2020,'historicalZctaIntersections':ls,'profiles':pfs,'historicalZipResearch':a.get('zipResearch',[]),'historicalAssociatedZips':a.get('associatedZips',[]),'commercialStatus':'EXISTING_ROUTE_UNCHANGED' if existing else 'ADDRESS_REQUEST_ONLY','publicationStatus':'DRAFT_NOINDEX','comparisons':insights(pfs),'independentPlaceReclassification':True,**({'overview':newov} if not existing else {})};save(gp)
 a['phase2StandaloneCityGuide']=target;save(ap)
 # Keep the original map assets; only add the already verified place ID to the city index.
 mp=R/f'public/signal/assets/region-ids/cities/{st}.json';m=doc(mp);assert m['cities'].get(slug,g)==g;m['cities'][slug]=g;save(mp)
 dp=D/f'national-city-first/state-city-directories/{st}.json';d=doc(dp);allentries=[x for k in ['cities','phase2DraftCities','phase2AdditionalDraftCities'] for x in d.get(k,[]) if x['url']==target]
 if not allentries:
  d.setdefault('phase2AdditionalDraftCities',[]).append({'slug':slug,'name':name,'url':target,'residentialZipCount':len(pfs),'research':'source_backed' if any(x['direct'] for x in pfs) else 'lookup_only','connectionFocus':'COMPETITIVE_OR_GENERAL','phase2Draft':True});save(dp)
 # Standalone city search, preserve original area lookup separately.
 initial=slug[0]; sp=D/f'lookup/phase2-city-search/{initial}.json';sd=doc(sp);sd['cities']=[x for x in sd['cities'] if x['url']!=target];sd['cities'].append({'name':name,'state':st,'url':target,'provisional':False});sd['cities'].sort(key=lambda x:(x['name'].casefold(),x['state']));save(sp)
 mapping[old]=target;audit.append({'original_route':old,'city_route':target,'geoid':g,'mapped_zips':'|'.join(sorted(mapped)),'source_profiles':len(pfs),'direct_profiles':sum(x['direct'] for x in pfs),'original_city_overview_preserved':existing,'source_network_rows':sum(len(x['networks']) for x in pfs),'source_speed_rows':sum(len(x['speeds']) for x in pfs)})
with (E/'INDEPENDENT_TOWN_ROUTE_TREATMENTS.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(audit[0]));w.writeheader();w.writerows(audit)
(E/'INDEPENDENT_TOWN_EXCEPTIONS.json').write_text(json.dumps(exceptions,indent=2)+'\n');(E/'INDEPENDENT_TOWN_ROUTE_MAP.json').write_text(json.dumps(mapping,sort_keys=True)+'\n');(E/'town-changed-files.txt').write_text('\n'.join(sorted(changed))+'\n');print({'towns':len(audit),'existing_city_overviews':sum(x['original_city_overview_preserved'] for x in audit),'with_direct':sum(bool(x['direct_profiles']) for x in audit),'network_rows':sum(x['source_network_rows'] for x in audit),'speed_rows':sum(x['source_speed_rows'] for x in audit),'changed_files':len(changed)})
