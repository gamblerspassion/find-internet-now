#!/usr/bin/env python3
'''Restore five historical lookup guides and one documented Census rename without expanding publication eligibility.'''
from pathlib import Path
# Reuse the audited market validation and source parsing without executing its write loop.
R=Path(__file__).resolve().parents[1];sourcefile=R/'scripts/recover-locked-local-records.py'
exec(compile(sourcefile.read_text().split('for u in missing:\n')[0],str(sourcefile),'exec'),{'__file__':str(sourcefile)}) if False else None
ns={'__file__':str(sourcefile)};exec(compile(sourcefile.read_text().split('for u in missing:\n')[0],str(sourcefile),'exec'),ns)
import csv,json,collections
D=R/'public/data';E=R/'release-evidence/reconstruction-2026-11-25';read=ns['read'];source=ns['source'];legacy=ns['legacy'];loc=ns['loc'];plan=ns['plan'];towns=ns['towns'];ids=ns['ids'];audit=[];changed=set();docs={}
old_alias='/internet/la/fort-polk-north';fort='/internet/la/fort-johnson-north';targets=ns['missing'];expected={fort,'/internet/ar/bethel-heights','/internet/la/shenandoah','/internet/la/oak-hills-place','/internet/la/village-saint-george','/internet/la/old-jefferson'};assert set(targets)==expected
oldids={u:towns[old_alias if u==fort else u]['census_2020_geoids'] for u in targets};land=collections.defaultdict(list)
for x in csv.DictReader((R/'research_inputs/city-first-v1/tab20_zcta520_place20_natl.txt').open(encoding='utf-8-sig'),delimiter='|'):
 g=x['GEOID_PLACE_20'];z=x['GEOID_ZCTA5_20'];a=int(x['AREALAND_PART'] or 0)
 if g not in oldids.values() or a<=0 or len(z)!=5:continue
 pl,zl=int(x['AREALAND_PLACE_20'] or 0),int(x['AREALAND_ZCTA5_20'] or 0);land[g].append(dict(zip=z,landSqM=a,placeLandSqM=pl,zctaLandSqM=zl,placeLandPct=round(100*a/pl,4) if pl else None,zctaLandPct=round(100*a/zl,4) if zl else None))
def edit(p,default):
 if p not in docs:docs[p]=read(p) or default
 return docs[p]
for u in targets:
 _,_,st,s=u.split('/');st=st.upper();oldslug='fort-polk-north' if u==fort else s;row=legacy[f'{st.lower()}/{oldslug}'];oldid=oldids[u];g='2226674' if u==fort else oldid;name='Fort Johnson North' if u==fort else row['name'];center=[-93.1792895,31.1030781] if u==fort else [float(row['lon_original_point']),float(row['lat_original_point'])];historical=u!=fort;assert historical==(u in plan['lookupOnlyPaths']);assert historical or g in ids
 ints=sorted(land[oldid],key=lambda x:(-x['landSqM'],x['zip']));ps=[]
 for x in ints:
  n,sp=source(st,x['zip'])
  if n or sp:ps.append({**x,'networks':n,'speeds':sp,'direct':bool(n),'shoppingEvidence':None})
 assert ps,u
 status='HISTORICAL_CDP_CURRENT_ID_REVIEW' if historical else 'CURRENT_CENSUS_RENAMED_PLACE';context={'kind':status,'relatedRoute':'','relatedName':'','note':'Historical 2020 Census place relationships retained; current boundary/identity not verified. No current independent municipality or serviceability asserted.'}
 if u=='/internet/ar/bethel-heights':status='HISTORICAL_MUNICIPALITY';context={'kind':status,'relatedRoute':'/internet/ar/springdale','relatedName':'Springdale','note':'Prior Phase 1 identity decision documents consolidation; retain historical ZIP research, not a present-day independent municipality.'}
 if u==fort:context={'kind':status,'relatedRoute':'','relatedName':'Fort Polk North','note':'Official 2020 and 2025 Census records share ANSI 02402501, center and land area; renamed CDP. 2020 ZIP relationships retain old GEOID 2226746. Current map uses 2226674.','sources':['https://tigerweb.geo.census.gov/tigerwebmain/Files/tab20/tigerweb_tab20_cdp_2020_la.html','https://tigerweb.geo.census.gov/tigerwebmain/Files/acs25/tigerweb_acs25_cdp_la.html']}
 state_name=read(D/f'overviews/states/{st}.json').get('stateName',st);ov={'kind':'city','state':st,'stateName':state_name,'city':name,'citySlug':s,'zips':[{'zip':p['zip'],'areaLabel':loc.get(p['zip'],{}).get('area_label',p['zip']),'city':name} for p in ps],'cities':[{'city':name,'slug':s,'zipCount':len(ps)}],'markets':[],'networkRollup':[],'center':center,'seoIndexCandidate':False,'phase2DraftNoindex':True}
 d=edit(D/f'phase2-additional-guides/{st}.json',{'schema':'fin-phase2-census-guides-state-v1','state':st,'cities':{}});d['cities'][s]={'schema':'fin-phase2-census-city-guide-v1','state':st,'slug':s,'name':name,'geoid':g,'historicalGeoid':oldid,'officialType':('Former municipality' if status=='HISTORICAL_MUNICIPALITY' else 'Historical Census place' if historical else 'Fort Johnson North CDP'),'identityStatus':status,'identityContext':context,'center':center,'sourceDraftUrl':None,'newOverview':True,'geographyVintage':2020 if historical else 2025,'zipRelationshipVintage':2020,'historicalZctaIntersections':ints,'profiles':ps,'historicalZipResearch':[],'historicalAssociatedZips':row['all_source_zips'].split('|'),'commercialStatus':'ADDRESS_REQUEST_ONLY','publicationStatus':'DRAFT_NOINDEX','comparisons':[],'overview':ov,'reconstructedFromVerifiedSource':True}
 if not historical:
  d=edit(R/f'public/signal/assets/region-ids/cities/{st}.json',{});assert d['cities'].get(s,g)==g;d['cities'][s]=g
 d=edit(D/f'lookup/phase2-city-search/{s[0]}.json',{'schema':'fin-phase2-city-search-v1','initial':s[0],'cities':[]});d['cities']=[x for x in d['cities'] if x['url']!=u]+[{'name':name,'state':st,'url':u,'provisional':historical}];d['cities'].sort(key=lambda x:(x['name'].casefold(),x['state']))
 audit.append({'route':u,'kind':'city','status':'RECOVERED_HISTORICAL_LOOKUP' if historical else 'RECOVERED_OFFICIAL_RENAME','geoid':g,'historicalGeoid':oldid,'zips':[p['zip'] for p in ps],'networkRows':sum(len(p['networks']) for p in ps),'speedRows':sum(len(p['speeds']) for p in ps),'identityContext':context})
for p,d in docs.items():p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n');changed.add(str(p.relative_to(R)))
q={'records':audit,'changed_files':sorted(changed),'public_authorization_changed':False};(E/'IDENTITY_EXCEPTION_RECOVERY_QA.json').write_text(json.dumps(q,indent=2)+'\n');print([(a['route'],a['status'],a['zips']) for a in audit])
