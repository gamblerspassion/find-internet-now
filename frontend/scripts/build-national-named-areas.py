#!/usr/bin/env python3
"""FIN national ZIP research -> named-place editorial candidates + ZIP-by-ZIP city deep dives.

Release decisions are source-backed and explicit. Historical neighborhood points and
postal ZIP links are NOT authoritative boundaries, address serviceability or approved SEO URLs.
No redirects or sitemap/index eligibility are enabled here.
"""
from pathlib import Path
from collections import defaultdict,Counter
import csv,json,re,hashlib
ROOT=Path(__file__).resolve().parents[1]
IN=ROOT/'research_inputs/city-first-v1'
DATA=ROOT/'public/data'
OUT=DATA/'named-local-areas'
DEEP=DATA/'city-zip-deepdives'
QA=ROOT/'release-evidence/named-area-national'
for x in [OUT,DEEP,QA]:x.mkdir(parents=True,exist_ok=True)

def read(p):
 with p.open(encoding='utf-8-sig',newline='') as f: return list(csv.DictReader(f))
def dump(p,o):
 p.parent.mkdir(parents=True,exist_ok=True)
 p.write_text(json.dumps(o,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
def csvout(p,rows):
 p.parent.mkdir(parents=True,exist_ok=True)
 if not rows: return
 with p.open('w',encoding='utf8',newline='') as f:
  w=csv.DictWriter(f,rows[0].keys());w.writeheader();w.writerows(rows)

def main():
 cities=read(IN/'canonical-city-zips.csv')
 by_city={r['canonical_url']:r for r in cities}
 named=read(IN/'legacy-neighborhood-matches.csv')
 base=read(IN/'locked-v1-canonical.csv')
 registered=set(r['canonical_url'] for r in base)
 localzip={p.rsplit('/',1)[1] for p in registered if re.fullmatch(r'/zip/\d{5}',p)}
 named_by_state=defaultdict(lambda:defaultdict(dict))
 summaries=defaultdict(lambda:defaultdict(list))
 zip_candidates=defaultdict(list)
 approved=[];held=[];research_eligible=0;names_by_city=Counter(); research_cache={}
 for n in named:
  parent=n['proposed_parent_city_url']
  if parent not in by_city:continue
  zips=set(by_city[parent]['residential_zips'].split('|'))
  if len(zips)<2:continue  # one-ZIP localities are complete city pages
  if not (n['parent_city_in_v1']=='1' and n['parent_matches_associated_zcta_city']=='1'
      and n['name_matches_existing_city_url']=='0' and n['has_point_coordinates']=='1'):
   continue
  ss=sorted(zips&set(n['current_residential_zips'].split(',')))
  if not ss:continue
  st=parent.split('/')[2].upper();slug=parent.rsplit('/',1)[1];area_slug=n['neighborhood_id'].split('/',1)[1]
  research_p=DATA/'neighborhood-research'/f'{st}.json'
  
  if st not in research_cache: research_cache[st]=json.loads(research_p.read_text())['neighborhoods'] if research_p.exists() else {}
  data=research_cache[st].get(area_slug)
  notes=[f for f in ((data or {}).get('zip_research_examples') or []) if f.get('zip') in ss]
  reason='' if notes else 'NO_ORIGINAL_FINDING_WITHIN_PARENT_ZIPS'
  if reason:
   held.append({'id':n['neighborhood_id'],'name':n['name'],'parent_city':parent,'zips':'|'.join(ss),'reason':reason})
   continue
  # The name/place relation is a historical crosswalk, not legal geometry.
  # Draft pages are intentionally disallowed from public sitemaps until checked.
  url=f'{parent}/areas/{area_slug}'
  assert url not in registered,(url,'base collision')
  assert area_slug not in named_by_state[st][slug],('duplicate area',parent,area_slug)
  shared=sorted(set(ss)&localzip)
  packet={
    'schema':'fin-local-area-draft-v1','slug':area_slug,'name':n['name'],'state':st,'parentCity':by_city[parent]['city'],
    'parentCitySlug':slug,'parentCityUrl':parent,'url':url,'candidateType':'NAMED_COMMUNITY_REQUIRES_CLASSIFICATION',
    'associatedZips':ss,'zipResearch':[{**f,'scope':'REPORTED_ZIP_AREA_NOT_NEIGHBORHOOD_MEASUREMENT'} for f in notes if f.get('zip') in ss],
    'legacyGeoNamePoint':{'lat':float(n['lat']),'lon':float(n['long'])},
    'source':'2026-10-30 R21 historical GeoNames name/ZIP relationship + 2026-11-23 FIN ZIP findings',
    'geometryStatus':'NOT_VALIDATED','publicationStatus':'DRAFT_NOINDEX','postalSourceCity':n['source_parent_postal_city'],
    'retainedZipCandidates':shared,'reviewRequired': ['BOUNDARY_OR_AUTHENTIC_PLACE_ID','PLACE_TYPE_CLASSIFICATION','EDITORIAL_DISTINCTNESS','ZIP_CONTENT_EQUIVALENCE']
  }
  named_by_state[st][slug][area_slug]=packet
  summaries[st][slug].append({'name':packet['name'],'slug':area_slug,'url':url,'associatedZips':ss,'candidate':True,'publicationStatus':'DRAFT_NOINDEX'})
  names_by_city[parent]+=1
  for z in ss:zip_candidates[z].append({'name':packet['name'],'url':url,'parentCityUrl':parent,'parentCity':packet['parentCity'],'confidence':'HISTORICAL_ZIP_ASSOCIATION_NEEDS_GEOMETRY'})
  approved.append({'url':url,'name':packet['name'],'state':st,'parent_city_url':parent,
   'associated_zips':'|'.join(ss),'zip_count':len(ss),'overlapping_existing_local_zips':'|'.join(shared),
   'number_of_zip_findings':len(packet['zipResearch']),'source_status':'HISTORICAL_MATCH_WITH_ZIP_EVIDENCE','publication_status':'DRAFT_NOINDEX'})
 assert len(approved)+len(held)==6980,('candidate reconciliation changed',len(approved),len(held))
 for st,cities_areas in sorted(named_by_state.items()):
  for slug,items in sorted(cities_areas.items()):
   dump(OUT/'by-city'/st/f'{slug}.json',{'schema':'fin-local-area-city-drafts-v1','state':st,'citySlug':slug,'areas':items,'published':False})
  dump(OUT/'state-city-index'/f'{st}.json',{'schema':'fin-local-area-city-index-v1','state':st,'cities':{
   slug:sorted(summaries[st][slug],key=lambda x:x['name'].casefold()) for slug in cities_areas}})
 # One canonical ZIP search must never automatically navigate to one of many named areas.
 for prefix in sorted({z[:3] for z in zip_candidates}):
  obj={z:sorted(zip_candidates[z],key=lambda a:(a['parentCityUrl'],a['name'])) for z in zip_candidates if z.startswith(prefix)}
  dump(OUT/'zip-candidate-index'/f'{prefix}.json',{'schema':'fin-zip-to-named-area-candidates-v1','prefix':prefix,'zipCandidates':obj,
    'automaticRedirectsAllowed':False,'classification':'ZIP_ASSOCIATION_NOT_BOUNDARY'})
 # CITY-DEEP-DIVE: all multi-ZIP city ZIPs retain original findings. Stored by city,
 # loaded after shopping hero, so large metropolitan pages stay scannable.
 wanted=defaultdict(list)
 for row in cities:
  zz=row['residential_zips'].split('|')
  if len(zz)<2:continue
  for z in zz:wanted[z].append(row)
 readings={}; stats=Counter()
 for p in sorted((DATA/'markets').glob('[0-9][0-9][0-9].json')):
  blob=json.loads(p.read_text()).get('markets',{})
  for z,m in blob.items():
   if z not in wanted or m.get('geo_basis')!='2020_CENSUS_ZCTA':continue
   f=[]
   for item in sorted(m.get('findings') or [],key=lambda x:-float(x.get('significance_score') or 0)):
    if not (item.get('headline_candidate') and item.get('consumer_explanation') and item.get('evidence_refs')):continue
    if item.get('category')=='MULTIGIG_NETWORK_SOURCE_CONTEXT':
     v=item.get('measurements') or {}
     if float(v.get('max_mbps') or 0)>10000 or int(v.get('reporting_locations_2000') or 0)<10:continue
    f.append({'zip':z,'headline':item['headline_candidate'][:180],'detail':item['consumer_explanation'][:500],
      'category':item.get('category'),'sourcePeriod':item.get('source_period') or (m.get('source_periods') or [''])[0],
      'refs':item['evidence_refs'][:4],'scope':'ZIP_AREA_ONLY'})
    if len(f)>=3:break
   nets=[]
   for typ in ['fiber','cable','fixed_wireless','satellite']:
    candidates=[x for x in (m.get('networks') or []) if x.get('technology')==typ and x.get('reported_location_count',0)>=10
      and isinstance(x.get('reported_footprint_pct'),(int,float)) and x.get('source_location_universe',0)>=100]
    if candidates:
     s=max(candidates,key=lambda x:(x.get('reported_footprint_pct',0),x.get('reported_location_count',0)))
     nets.append({'technology':typ,'operator':str(s.get('reporter') or '')[:100],
      'reportedPct':round(float(s['reported_footprint_pct']),1),'reportedLocations':int(s['reported_location_count']),
      'sourceLocationUniverse':int(s['source_location_universe']),'scope':'FCC_ZCTA_SOURCE_NOT_ADDRESS_ELIGIBILITY'})
   readings[z]={'zip':z,'findings':f,'networkExamples':nets,'dataPeriod':(m.get('source_periods') or [''])[0]}
 deep_by_state=defaultdict(dict)
 for r in cities:
  zz=r['residential_zips'].split('|')
  if len(zz)<2:continue
  st=r['canonical_url'].split('/')[2].upper();slug=r['canonical_url'].rsplit('/',1)[1]
  areas=[readings.get(z,{'zip':z,'findings':[],'networkExamples':[],'dataPeriod':''}) for z in zz]
  deep_by_state[st][slug]={'city':r['city'],'zipCount':len(areas),'zips':areas,
     'sourceScope':'ZIP-AREA SOURCES; not precise city/neighborhood address qualification'}
  stats['multi_zip_cities']+=1;stats['zip_deep_dive_entries']+=len(areas);stats['zips_with_source_findings']+=sum(bool(x['findings']) for x in areas)
  stats['individual_source_findings']+=sum(len(x['findings']) for x in areas)
 for st,cities in sorted(deep_by_state.items()):
  dump(DEEP/f'{st}.json',{'schema':'fin-city-zip-deepdive-v1','state':st,'cities':cities})
 overlapped=sorted(set(z for item in approved for z in item['overlapping_existing_local_zips'].split('|') if z))
 residual=sorted(localzip-set(overlapped))
 assert len(residual)+len(overlapped)==6563
 route_rows=[{'canonical_url':r['canonical_url'],'page_family':r['page_family'],'publication_status':'EXISTING_PROPOSED_ROUTE'} for r in base if r['canonical_url'] not in {f'/zip/{z}' for z in overlapped}]
 route_rows.extend({'canonical_url':r['url'],'page_family':'NAMED_LOCAL_AREA_DRAFT','publication_status':'DRAFT_NOINDEX' } for r in approved)
 total=len(route_rows)
 assert total==26702+len(approved)+len(residual)+7215 and len({r['canonical_url'] for r in route_rows})==total,(total,len(set(r['canonical_url'] for r in route_rows)))
 csvout(QA/'NAMED_LOCAL_AREA_SOURCE_MATCHED_DRAFTS.csv',approved)
 csvout(QA/'HELD_NO_PARENT_ZIP_ORIGINAL_RESEARCH.csv',held)
 csvout(QA/'SITE_PAGE_COUNT_WORKING_REGISTER.csv',sorted(route_rows,key=lambda x:x['canonical_url']))
 csvout(QA/'ZIP_CANONICAL_REPLACEMENT_REVIEW_ONLY.csv',[{'zip':z,'old_url':f'/zip/{z}',
    'related_named_area_draft_count':len(zip_candidates[z]),'named_area_drafts':'|'.join(x['url'] for x in zip_candidates[z]),
    'decision':'ZIP_LOOKUP_CONTINUES; NO_301_UNTIL_GEOGRAPHY_AND_INTENT_MATCH'} for z in overlapped])
 stats.update({'legacy_approved_zip_seo_pages':32488,'v1_city_pages':26702,'v1_independent_zip_details':6563,
   'legacy_neighborhood_source_rows':19251,'named_area_source_matched_multi_zip_drafts':len(approved),
   'named_area_source_matched_parent_cities':len(names_by_city),'named_area_held_no_original_zip_findings':len(held),
   'overlapping_old_canonical_zip_pages_proposed_for_replacement':len(overlapped),'remaining_independent_zip_drafts':len(residual),
   'other_existing_canonical_pages':7215,'working_draft_page_count':total,'named_area_verified_geographic_polygons':0,
   'published_named_area_pages':0,'redirects_enabled':False,'all_old_zip_lookup_still_searchable':True})
 dump(QA/'NATIONAL_BUILD_AND_COUNT.json',{'schema':'fin-national-named-area-count-v1','statistics':dict(stats),
  'formula':f'26702 city/suburb + {len(approved)} source-backed local drafts + {len(residual)} residual ZIP local details + 7215 other = {total}',
  'publicationLimitations':'Candidate URL inventory only. No named area geography verified; no SEO indexation, sitemap promotion, or ZIP redirects activated. Exclude 8018 postal-only ZIP lookup IDs from canonical content page count.',
  'methodology':'Only historic named areas linked to a V1 multi-residential-ZCTA parent, with source ZIP overlap, non-colliding city name and an original ZIP research finding. ZIP-level observations are attributed only to their original ZIP.'})
 print(json.dumps(dict(stats),indent=2,sort_keys=True))

if __name__=='__main__':main()
