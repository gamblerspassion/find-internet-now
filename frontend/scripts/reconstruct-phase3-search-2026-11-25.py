#!/usr/bin/env python3
"""Recreate search indexes from present drafts; never create speculative ZIP associations."""
import json, pathlib, re, collections, unicodedata
R=pathlib.Path(__file__).resolve().parents[1];D=R/'public/data';P=D/'phase3-neighborhoods';E=R/'release-evidence/reconstruction-2026-11-25'
read=lambda p:json.loads(p.read_text()); changes=[]
verified=collections.defaultdict(set)
for p in (D/'lookup/verified-zip-area-links').glob('*.json'):
 for z,rows in read(p).get('zipAreas',{}).items():
  for row in rows:
   if re.fullmatch(r'\d{5}',z) and isinstance(row.get('sharePct'),(int,float)) and 0<row['sharePct']<=100:verified[row['url']].add(z)
search=collections.defaultdict(list); byzip=collections.defaultdict(lambda:collections.defaultdict(list));seen=set();missing=[]
for p in sorted((P/'by-city').glob('*/*.json')):
 st,city=p.parent.name,p.stem
 orig=D/f'named-local-areas/by-city/{st}/{city}.json';oa=read(orig).get('areas',{}) if orig.is_file() else {}
 for slug,s in read(p).get('areas',{}).items():
  a=oa.get(slug) or s.get('draft');url=f'/internet/{st.lower()}/{city}/areas/{slug}'
  if not a or a.get('url')!=url or not a.get('name') or not a.get('parentCity'):missing.append(url);continue
  if url in seen:continue
  seen.add(url);i=a.get('phase1Identity',{}); zips=sorted(verified[url]);historical='HISTORICAL' in i.get('status','');separate=bool(i.get('verifiedCensusPlaceGeoid'))
  row={'name':a['name'],'state':st,'city':a['parentCity'],'url':url,'zips':zips,'publicationStatus':'DRAFT_NOINDEX','searchScope':'RESEARCH_PREVIEW','phase1SeparateCensusPlace':separate,'phase1HistoricalMergedCommunity':historical,'phase1ReconciledDiscoveryZctas':zips}
  key=unicodedata.normalize('NFKD',a['name']).encode('ascii','ignore').decode().lower()[:1]
  if re.fullmatch('[a-z]',key):search[key].append(row)
  for z in zips:
   byzip[z[:3]][z].append({**row,'parentCity':a['parentCity'],'parentCityUrl':a['parentCityUrl'],'confidence':'VERIFIED_POLYGON_ZCTA_OVERLAP'})
def save(p,d):
 p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False)+'\n');changes.append(str(p.relative_to(R)))
for key,rows in search.items():save(P/f'search-initial/{key}.json',{'schema':'fin-named-area-search-v1','initial':key,'areas':sorted(rows,key=lambda r:(r['name'].casefold(),r['state'],r['url']))})
for prefix,rows in byzip.items():save(P/f'zip-candidate-index/{prefix}.json',{'schema':'fin-zip-to-named-area-candidates-v1','prefix':prefix,'zipCandidates':dict(rows),'automaticRedirectsAllowed':False})
qa={'validated_area_routes':len(seen),'name_search_rows':sum(map(len,search.values())),'zip_associations':sum(len(v) for x in byzip.values() for v in x.values()),'source_missing_or_invalid':missing,'zip_scope':'verified polygon overlap only','changed_files':changes}
(E/'PHASE3_SEARCH_RECONSTRUCTION_QA.json').write_text(json.dumps(qa,indent=2)+'\n');print({k:v for k,v in qa.items() if k not in ('changed_files','source_missing_or_invalid')},'unresolved',len(missing))
