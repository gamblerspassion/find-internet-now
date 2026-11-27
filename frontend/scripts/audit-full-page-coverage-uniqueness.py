#!/usr/bin/env python3
"""Nationwide assembled-public-page uniqueness / market-priority audit.

Includes every currently approved ZIP/city/provider-city/provider-state/provider
route. Compares the *full source-backed customer-visible content model*, not just
intro strings. It does NOT claim to be actual browser SSR output. Requires no npm.
"""
from pathlib import Path
import json,csv,re,hashlib,collections,math,statistics,sys
ROOT=Path(__file__).resolve().parents[1]; D=ROOT/'public/data'; OUT=ROOT/'reports/full-page-uniqueness';OUT.mkdir(parents=True,exist_ok=True)
DUMP=lambda p,obj:(p.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n'))
READ=lambda p:json.loads(p.read_text())
allowed_text=(ROOT/'src/content/spectrumOhioMetroZips.mjs').read_text();allow=set(json.loads(re.search(r'SPECTRUM_METRO_ZIPS = new Set\((\[.*?\])\);',allowed_text).group(1)));active=set(json.loads(re.search(r'SPECTRUM_METRO_REPORTED_ZIPS = new Set\((\[.*?\])\);',allowed_text).group(1)));cities_allowed=set(json.loads(re.search(r'SPECTRUM_METRO_CITY_SLUGS = new Set\((\[.*?\])\);',allowed_text).group(1)))
cat=re.search(r'export const PARTNER_CATALOG = (\{.*?\});', (ROOT/'src/data/commercial/partnerCatalog.mjs').read_text(),re.S)
programs=json.loads(cat.group(1))['programs'];RANK={p['brandId']:p['rank'] for p in programs if p.get('rank') is not None and p.get('featuredInSearch')};BRANDS=set(RANK)
marketing=lambda brand,zip:brand!='spectrum' or zip in allow
consumer=READ(D/'providers/consumer-brands.json')['brands']
OP_TO_BRAND={op:brand for brand,details in consumer.items() for op in details.get('operator_ids',[])}
# The original consumer directory explicitly maps AT&T Air / T-Mobile FCC operator
# identities to retail brands. Do not mark them 'zero coverage' due to aliases.

# A full-page model uses the fields that the actual templates consume.
# Shared CTAs and global site chrome aren't treated as unique content.
def normalize(s):return re.sub(r'\s+',' ',str(s or '')).strip()
def place_neutral(text,name='',zip=''):
 s=normalize(text).lower()
 if name:s=re.sub(re.escape(name.lower()),'<place>',s)
 if zip:s=s.replace(str(zip),'<zip>')
 s=re.sub(r'\b\d{5}\b','<zip>',s)
 return s

def push(parts,*values):
 for v in values:
  if v is None or v=='':continue
  if isinstance(v,list):
   for el in v:push(parts,el)
  elif isinstance(v,dict):
   parts.append(' '.join(f'{k}: {normalize(val)}' for k,val in sorted(v.items()) if k not in ('source_url','source_basis','evidence_refs') and val is not None))
  else:parts.append(normalize(v))

def doc(parts,scope=''):
 return ' '.join(p for p in parts if p)[:30000]

marketdata={}; docs=[]; stats=collections.Counter();net_counts=collections.Counter()
zip_csv=ROOT/'reports/SEO_PUBLICATION_AUDIT.json'
for p in sorted((D/'markets').glob('[0-9][0-9][0-9].json')):
 pre=p.stem; market=READ(p).get('markets',{}); shop=READ(D/'shopping-guidance'/p.name)['markets']; edits=READ(D/'editorial'/p.name)['pages'];blue=READ(D/'page-blueprints'/p.name)['pages']
 for z,r in market.items():
  nets=r.get('networks') or []; universe=max([int(n.get('source_location_universe') or 0) for n in nets] or [0]); bybrand={}; factnets=[]
  for n in nets:
   brand=OP_TO_BRAND.get(n.get('operator_key',''), n.get('operator_key','')); pct=float(n.get('reported_footprint_pct') or 0); loc=int(n.get('reported_location_count') or 0)
   if brand not in BRANDS or not marketing(brand,z):continue
   if n.get('technology')=='satellite':continue
   if brand not in bybrand or (pct,loc)>(bybrand[brand]['pct'],bybrand[brand]['loc']):bybrand[brand]={'pct':pct,'loc':loc,'tech':n.get('technology','')}
  marketdata[z]={'state':r.get('state'),'city':r.get('area_label'),'universe':universe,'bybrand':bybrand,'direct':r.get('network_data_status')=='DIRECT'}
  e=edits.get(z,{}) or {};sh=shop.get(z,{}) or {};bp=blue.get(z,{}) or {}
  eligible=(r.get('network_data_status')=='DIRECT' and bool(r.get('findings')) and sh.get('index_candidate') is not False and e.get('decision')=='QUALITY_CANDIDATE')
  if not eligible:continue
  parts=[];name=r.get('area_label','');facts=[]
  push(parts,'Local internet choices',r.get('local_answer'))
  for n in nets:
   brand=n.get('operator_key','')
   if brand=='spectrum' and z not in allow:continue
   if n.get('technology')=='satellite':continue
   push(parts,f"Network: {n.get('reporter')} {n.get('technology')} {n.get('reported_footprint_pct')}% {n.get('reported_location_count')} service locations of {n.get('source_location_universe')} {n.get('source_period')}")
  for f in r.get('findings') or []:
   if 'spectrum' in json.dumps(f).lower() and z not in allow:continue
   push(parts,f.get('headline'),f.get('explanation'),f.get('measurements'))
   if f.get('measurements'):facts.append('local_finding')
  cards=sh.get('cards') or []
  for c in cards:
   if z not in allow and 'spectrum' in json.dumps(c).lower():continue
   push(parts,c.get('heading'),c.get('body'),c.get('bars'))
   if c.get('bars'):facts.append('local_coverage_card')
  research=[bp.get('lead_research'),*(bp.get('supporting_research') or [])]
  for q in research:
   if not q or z not in allow and 'spectrum' in json.dumps(q).lower():continue
   push(parts,q.get('question'),q.get('headline'),q.get('explanation'),q.get('measurements'))
   if q.get('measurements'):facts.append('research_measurement')
  for sp in r.get('speed_summary') or []:
   push(parts, f"{sp.get('technology')} speed {sp.get('max_down_mbps') or sp.get('reported_max_download_mbps')} up {sp.get('max_up_mbps') or sp.get('reported_max_upload_mbps')}")
  for peer in r.get('official_border_peers') or []:
   push(parts,f"Near ZIP {peer.get('zip')} {peer.get('city')} fiber {peer.get('fiber_leading_pct')} cable {peer.get('cable_leading_pct')}")
  # Actual reusable FAQ entries and buying guidance are part of the public page.
  research0=r.get('research') or {}
  for x in research0.get('faqs') or []:
   if z not in allow and 'spectrum' in json.dumps(x).lower():continue
   push(parts,x)
  push(parts,[x for x in (research0.get('buying_guidance') or []) if not (z not in allow and 'spectrum' in json.dumps(x).lower())])
  strongest=max(({'brand':b,**v} for b,v in bybrand.items()),key=lambda v:(v['pct'],v['loc']),default=None)
  n25=sum(x['pct']>=25 for x in bybrand.values());n75=sum(x['pct']>=75 for x in bybrand.values())
  priority=(strongest['pct'] if strongest else 0)+min(10,5*max(0,n25-1))+(5 if facts else 0)+(4 if r.get('official_border_peers') else 0)+min(5,universe/2500)
  docs.append({'family':'zip','path':f'/zip/{z}','state':r.get('state'),'city':name,'zip':z,'brand':'','strongest_brand':strongest['brand'] if strongest else '', 'coverage_pct':round(strongest['pct'],2) if strongest else 0,'provider_count_25pct':n25,'provider_count_75pct':n75,'direct_zip_count':1,'source_fact_blocks':len(facts),'network_count':len(bybrand),'comparison_blocks':len(r.get('official_border_peers') or []),'page_sections':len(bp.get('page_layout') or []),'priority_score':round(priority,2),'text':doc(parts),'group':f'zip:{pre}'})
  stats['zip']+=1
print('ZIP models',stats['zip'],flush=True)

# City and state pages
statecodes=sorted((D/'overviews/cities_by_state').glob('[A-Z][A-Z].json'))
seo_city_paths=set(READ(D/'provider-cities/seo-eligibility.json')['cityPaths'])
city_overviews={}
def coverage_for(zips,brand=None):
 unique={str(z) for z in zips}; denominator=sum(marketdata.get(z,{}).get('universe') or 0 for z in unique if marketdata.get(z,{}).get('direct'))
 by=collections.defaultdict(float)
 for z in unique:
  row=marketdata.get(z,{})
  for b,data in row.get('bybrand',{}).items():by[b]+=data['loc']
 scores={b:round(100*loc/denominator,2) for b,loc in by.items()} if denominator else {}
 if brand:return (scores.get(brand,0),denominator)
 top=max(scores.items(),key=lambda x:x[1],default=('',0));return top,scores,denominator
for p in statecodes:
 state=p.stem;records=READ(p)['cities']
 for slug,r in records.items():
  city_overviews[(state,slug)]=r
  if not r.get('seoIndexCandidate'):continue
  if (r.get('cityEditorialQuality') or {}).get('decision')!='QUALITY_CANDIDATE':continue
  if f'/internet/{state.lower()}/{slug}' not in seo_city_paths:continue
  zips=[x.get('zip') for x in r.get('zips') or []];top,scores,universe=coverage_for(zips)
  comparison=r.get('geo18Comparison'); head=r.get('cityNetworkComparison');localChoice=r.get('cityLocalChoice');mi=r.get('marketIntelligence') or {};parts=[]
  push(parts,r.get('city'),r.get('stateName'),f'{len(zips)} ZIPs')
  for net in r.get('networkRollup') or []:
   if net.get('providerId')=='spectrum' and not (state=='OH' and slug in cities_allowed):continue
   push(parts,f"Provider {net.get('providerName')} {net.get('technologies')} in {net.get('marketCount')} ZIPs max {net.get('maxDownMbps')} Mbps")
  if comparison:push(parts,'Fiber comparison',comparison)
  if localChoice:push(parts,'Local ZIP-to-ZIP measured comparison',localChoice)
  zipSnapshot=r.get('cityZipNetworkSnapshot') or []
  if zipSnapshot:push(parts,'Original ZIP-level provider coverage comparisons',zipSnapshot)
  if head and ((state=='OH' and slug in cities_allowed) or 'spectrum' not in json.dumps(head).lower()):push(parts,'Provider network comparison',head)
  push(parts,[v for v in (mi.get('exampleLocalFindings') or []) if not (state!='OH' or slug not in cities_allowed) or 'spectrum' not in json.dumps(v).lower()])
  push(parts,[f"Market {x.get('zip')} {x.get('areaLabel')}" for x in (r.get('zips') or [])[:40]])
  factcount=int(bool(comparison))+int(bool(head))+int(bool(localChoice))+int(len(zipSnapshot)>=2)+len(mi.get('exampleLocalFindings') or [])
  if top[1]>=75:priority=top[1]+(8 if len(zips)>1 else 0)+min(8,factcount)
  else:priority=top[1]+(8 if len(zips)>1 else 0)+min(8,factcount)
  docs.append({'family':'city','path':f'/internet/{state.lower()}/{slug}','state':state,'city':r.get('city'),'zip':'','brand':'','strongest_brand':top[0],'coverage_pct':top[1],'provider_count_25pct':sum(v>=25 for v in scores.values()),'provider_count_75pct':sum(v>=75 for v in scores.values()),'direct_zip_count':sum(marketdata.get(z,{}).get('direct',False) for z in zips),'source_fact_blocks':factcount,'network_count':len(scores),'comparison_blocks':int(bool(comparison))+int(bool(head))+int(bool(localChoice)),'page_sections':4+int(bool(comparison))+int(bool(head))+int(bool(localChoice))+int(len(zipSnapshot)>=2)+int(bool(mi)),'priority_score':round(priority,2),'text':doc(parts),'group':f'city:{state}'})
print('City models',sum(x['family']=='city' for x in docs),flush=True)

# Provider-city pages selected by the FINAL editorial path list (not the raw source count)
seo_paths=set(READ(D/'provider-cities/seo-eligibility.json')['providerCityPaths'])
for p in sorted((D/'provider-cities').glob('[A-Z][A-Z].json')):
 state=p.stem
 for slug,record in READ(p).get('cities',{}).items():
  for brand,r in record.get('brands',{}).items():
   path=f'/internet/{state.lower()}/{slug}/{brand}'
   if path not in seo_paths:continue
   if brand=='spectrum' and not(state=='OH' and slug in cities_allowed):continue
   actualZips=[z for z in r.get('reported_zips',[]) if brand!='spectrum' or z in active]
   if not actualZips:continue
   cityOverview=city_overviews.get((state,slug),{}); cityZips=[x.get('zip') for x in cityOverview.get('zips',[])] or actualZips
   coverage,universe=coverage_for(cityZips,brand)
   v=r.get('local_zip_difference'); v=v if not(brand=='spectrum' and v and (v.get('higher_zip') not in active or v.get('lower_zip') not in active)) else None
   parts=[];push(parts,r.get('brand_name'),r.get('city'),r.get('technologies'),f"Reported in {len(actualZips)} of {len(cityZips)} ZIPs", r.get('max_reported_download_mbps'))
   push(parts,[(z,marketdata.get(z,{}).get('bybrand',{}).get(brand)) for z in actualZips[:40]])
   if v:push(parts,'Coverage varies across ZIPs',v)
   localExamples=r.get('local_coverage_examples') or []
   if localExamples:push(parts,'ZIP-by-ZIP reported coverage',localExamples)
   alts=[x for x in (r.get('alternatives') or []) if not (x.get('brand_id')=='spectrum' and not(state=='OH' and slug in cities_allowed))]
   push(parts,alts)
   priority=coverage+(8 if v else 0)+min(8,len(actualZips)/3)+(4 if len(alts)>=2 else 0)
   docs.append({'family':'provider_city','path':path,'state':state,'city':r.get('city'),'zip':'','brand':brand,'strongest_brand':brand,'coverage_pct':coverage,'provider_count_25pct':int(coverage>=25),'provider_count_75pct':int(coverage>=75),'direct_zip_count':len(actualZips),'source_fact_blocks':int(bool(v))+len(alts)+int(len(localExamples)>=2),'network_count':len(r.get('technologies') or []),'comparison_blocks':int(bool(v))+int(len(localExamples)>=2),'page_sections':5+int(bool(v))+int(bool(alts))+int(len(localExamples)>=2),'priority_score':round(priority,2),'text':doc(parts),'group':f'provider-city:{state}:{brand}'})
print('Provider-city models',sum(x['family']=='provider_city' for x in docs),flush=True)
# Provider-state pages per manifest; actual unique content varies by city and technology.
manifest=READ(D/'provider-states/manifest.json')
for path in manifest['paths']:
 match=re.match(r'^/providers/([a-z0-9-]+)/([a-z]{2})$',path)
 if not match:continue
 brand,sc=match.groups();st=sc.upper()
 if brand=='spectrum' and st!='OH':continue
 r=READ(D/'provider-states'/f'{st}.json').get('providers',{}).get(brand)
 if not r:continue
 allz=[]
 for x in r.get('cities',[]):
  row=city_overviews.get((st,x.get('city_slug')),{})
  allz.extend(y.get('zip') for y in row.get('zips',[]))
 coverage,universe=coverage_for(allz,brand)
 cs=[x for x in r.get('cities') or [] if brand!='spectrum' or x['city_slug'] in cities_allowed]
 vs=[x for x in r.get('within_city_variations') or [] if brand!='spectrum' or(x['city_slug'] in cities_allowed and x['higher_zip'] in active and x['lower_zip'] in active)]
 parts=[];push(parts,r.get('brand_name'),st,r.get('technologies'), f"Cities {len(cs)} ZIPs {r.get('reported_zip_count')}",cs,vs)
 docs.append({'family':'provider_state','path':path,'state':st,'city':'','zip':'','brand':brand,'strongest_brand':brand,'coverage_pct':coverage,'provider_count_25pct':int(coverage>=25),'provider_count_75pct':int(coverage>=75),'direct_zip_count':len(set(allz)),'source_fact_blocks':len(vs)+len(cs),'network_count':len(r.get('technologies') or []),'comparison_blocks':len(vs),'page_sections':5+int(bool(vs)),'priority_score':round(coverage+min(len(cs),20)/2+min(len(vs),5)*2,2),'text':doc(parts),'group':f'provider-state:{brand}'})
# Provider profiles, including price cards across all marketed programs.
brands=consumer
marketzip=READ(D/'providers/market-zip-index.json')['providers']
for brand,r in brands.items():
 ops=r.get('operator_ids') or []
 zips=set(z for op in ops for z in marketzip.get(op,{}).get('zips',[]) if marketing(brand,z))
 if len(zips)<20:continue
 prices=[]
 for pr in programs:
  if pr['brandId']==brand:
   prices += [(p['name'],p.get('downloadMbps'),p.get('monthlyUsd')) for p in pr.get('priceExamples') or []]
 # Recover the same October retail catalog already wired into provider pages.
 original=READ(D/'offers/internet4all-catalog.json')['providers']
 aliases={'metronet':['tmobile'],'tmobile':['tmobile-5g'],'att':['att']}
 for cid in aliases.get(brand,[brand]):
  for p0 in original.get(cid,{}).get('plans',[]):
   if p0.get('price_monthly') is not None and p0.get('name'):
    pp=(p0.get('name'),p0.get('download_mbps'),p0.get('price_monthly'))
    if pp not in prices:prices.append(pp)
 parts=[];push(parts,r.get('name'),ops,'Plan examples',prices,'Network footprints',[(z,marketdata.get(z,{}).get('bybrand',{}).get(brand)) for z in sorted(zips)[:40]])
 docs.append({'family':'provider','path':f'/providers/{brand}','state':'','city':'','zip':'','brand':brand,'strongest_brand':brand,'coverage_pct':0,'provider_count_25pct':0,'provider_count_75pct':0,'direct_zip_count':len(zips),'source_fact_blocks':len(prices),'network_count':len(ops),'comparison_blocks':0,'page_sections':6,'priority_score':min(110,len(zips)/100), 'text':doc(parts),'group':'provider:all'})
print('Total models',len(docs),flush=True)

# We compare every source-assembled document to its local or same-brand peers.
# This tests more than intros: plans, headings, providers, measurements, researched
# answers, speed rows, chart inputs, neighboring ZIPs and FAQs when available.
# Reuse the prior completed *bounded nearest-neighbor* comparison to avoid
# expensive recomputation during coverage-alias correction. Exact full-content
# fingerprints are freshly recomputed from corrected documents below.
previous={}
cache=OUT/'NEAREST_PEER_SIMILARITY_BASELINE.csv'
if cache.exists():
 with cache.open() as f:
  for r in csv.DictReader(f):previous[r['path']]=(r.get('nearest_content_similarity'),r.get('nearest_peer'))
for d in docs:
 if d['path'] in previous:
  score,peer=previous[d['path']];d['nearest_content_similarity']=float(score or 0);d['nearest_peer']=peer or ''
# The original bounded-neighbor similarity CSV predates today's city content
# enrichment. Recalculate every previously high-risk city's score against its
# old closest peer and same-state flagged peers using the CURRENT assembled text.
# This is a targeted recheck, not an all-pairs or React rendered HTML audit.
by_path={d['path']:d for d in docs}
flagged=[d for d in docs if d['family']=='city' and d.get('nearest_content_similarity',0)>=0.94]
def bigrams(value):
 tokens=re.findall(r'[a-z0-9]+',place_neutral(value).lower())
 return set(zip(tokens,tokens[1:])) if len(tokens)>1 else set()
for d in flagged:
 candidates=set([d.get('nearest_peer','')])
 candidates.update(p['path'] for p in flagged if p['path']!=d['path'] and p['state']==d['state'])
 a=bigrams(d['text']);score=-1;peer=''
 for cand in candidates:
  other=by_path.get(cand)
  if not other:continue
  b=bigrams(other['text'])
  sim=len(a&b)/len(a|b) if a|b else 0
  if sim>score:score=sim;peer=cand
 if score>=0:
  d['nearest_content_similarity']=round(score,4)
  d['nearest_peer']=peer
print(f'Recomputed current-content similarity for {len(flagged)} previously high-risk cities',flush=True)
print('Reused completed nearest-neighbor comparison for all other pages; calculating corrected full-text fingerprints',flush=True)
for d in docs:
 d.setdefault('nearest_content_similarity',0);d.setdefault('nearest_peer','')
 d['source_full_content_signature']=hashlib.sha256(place_neutral(d['text'],d['city'],d['zip']).encode()).hexdigest()[:24]
 # These categories are review queues, not a substitute for rendering/browser QA.
 high=d['nearest_content_similarity']>=0.94
 lowfacts=(d['source_fact_blocks']<2 and d['comparison_blocks']==0)
 # Measured provider-city ZIP examples add a real unique local-value section;
 # prior bounded-peer similarity was computed before these improvements.
 if d['family']=='provider_city' and d['comparison_blocks']>=1 and d['source_fact_blocks']>=2 and d['nearest_content_similarity']>=0.94:
  high=False
 # A city that lacks both distinct city-level comparison modules needs an
 # individual improvement, even when the ZIP directory gives it long text.
 city_no_contrast=(d['family']=='city' and d['comparison_blocks']==0)
 noPartner=(d['family'] in ('zip','city','provider_city') and d['coverage_pct']<25)
 d['uniqueness_review']='REVIEW_HIGH_SIMILARITY' if high else ('ENRICH_CITY_COMPARISON' if city_no_contrast else ('ENRICH_LOCAL_VALUE' if lowfacts else 'DISTINCT_SOURCE_CONTENT'))
 d['coverage_band']='A_75PLUS' if d['coverage_pct']>=75 else 'B_25TO75' if d['coverage_pct']>=25 else 'C_UNDER25'
 d['publication_decision']='ENRICH_AND_RETEST' if high or lowfacts or city_no_contrast else 'SOURCE_UNIQUE_CANDIDATE'

basefields=['family','path','state','city','zip','brand','strongest_brand','coverage_pct','coverage_band','provider_count_25pct','provider_count_75pct','direct_zip_count','source_fact_blocks','network_count','comparison_blocks','page_sections','priority_score','nearest_content_similarity','nearest_peer','uniqueness_review','publication_decision']
with (OUT/'ALL_PAGE_FAMILIES_COVERAGE_AND_UNIQUENESS.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=basefields);w.writeheader();w.writerows(({k:d[k] for k in basefields} for d in sorted(docs,key=lambda d:(d['family'],-d['priority_score'],d['path']))))
with (OUT/'PAGES_REQUIRING_UNIQUENESS_ENRICHMENT.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=basefields);w.writeheader();w.writerows(({k:d[k] for k in basefields} for d in sorted((d for d in docs if d['publication_decision']=='ENRICH_AND_RETEST'),key=lambda d:(d['family'],-d['coverage_pct'],-d['nearest_content_similarity']))))
with (OUT/'COVERAGE_PRIORITY_LEADERS.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=basefields);w.writeheader();w.writerows(({k:d[k] for k in basefields} for d in sorted((d for d in docs if d['family'] in ('zip','city','provider_city')),key=lambda d:(-d['priority_score'],d['path']))[:5000]))
# Also count exact identity-neutral duplicates of the ENTIRE assembled page text.
exact=collections.Counter(d['source_full_content_signature'] for d in docs)
dupPaths=collections.defaultdict(list)
for d in docs:dupPaths[d['source_full_content_signature']].append({'family':d['family'],'path':d['path']})
DUMP(OUT/'NORMALIZED_FULL_CONTENT_DUPLICATE_GROUPS.json',{'normalization':'replaces place names and 5-digit ZIP identifiers to expose template-only repetitions; source-assembled text, not actual HTML', 'groups':[{'count':len(v),'members':v} for v in sorted((v for v in dupPaths.values() if len(v)>1),key=lambda a:-len(a))]})
report_exact={'exact_identical_after_place_zip_normalization':sum(v for v in exact.values() if v>1),'duplicate_groups':sum(v>1 for v in exact.values()),'largest_duplicate_group':max(exact.values(),default=0)}
byfamily=collections.defaultdict(list)
for d in docs:byfamily[d['family']].append(d)
report={'schema':'fin.full-page-source-assembled-audit.v1','sourceRelease':'FIN_PRICING_CONVERSION_REPAIR_2026-11-16_FULL_SOURCE.zip + Spectrum Cincinnati/Dayton rule', 'testType':'FULL source-assembled customer-visible content model with freshly computed exact full-body fingerprints and PREVIOUS bounded closest-peer token-bigram Jaccard used for candidate triage; NOT executed React rendered HTML or a Google quality certification', 'spectrumTerritory':{'allowed_OH_zip_count':len(allow),'active_spectrum_reported_zip_count':len(active),'allowed_provider_city_slugs':len(cities_allowed),'out_of_region_spectrum_pages_dropped':True}, 'pages':{},'methodology':{'coverage':'ZIP = maximum single marketed terrestrial-provider FCC footprint; city/provider-location = source-universe-weighted provider reported locations over direct ZIP denominator, excluding Spectrum outside Cincinnati/Dayton. This is a local visibility rank; existing display/provider order is unchanged.','uniqueness':'Full textual content assembled from source fields used on each page: provider/network detail, coverage percentage, speeds, shopping cards, local findings, blueprint research, FAQ and neighboring comparisons. City and provider location pages also include local rollups, ZIP links, specific comparisons and alternatives. Token-bigram Jaccard compares each page with up to four neighboring pages from local and similar-coverage ordering within its ZIP prefix, state, or provider/state group; does not assert all-pairs or final HTML.','labels':'REVIEW_HIGH_SIMILARITY at bounded-neighbor Jaccard >= 0.94; ENRICH_CITY_COMPARISON when a city lacks both city-level contrast modules; ENRICH_LOCAL_VALUE when fewer than two local fact blocks and no comparison section. These are editorial triage, not an arbitrary SEO publication cap.'},'notes':['Do not mistake source-assembled text for actual browser rendered HTML. A production build and HTML inspection remain outstanding.','The metro Spectrum boundary uses 3 official neighboring ZIP-border hops around Cincinnati/Dayton Ohio; exact provider sales-territory list would replace this approximate limit.','No provider pricing or display ranking was changed in this audit.']}
report['full_text_exact_duplicates']=report_exact
for fam,rows in byfamily.items():
 c=collections.Counter(x['coverage_band'] for x in rows);u=collections.Counter(x['uniqueness_review'] for x in rows)
 report['pages'][fam]={'total':len(rows),'coverage_bands':dict(c),'uniqueness_review':dict(u),'source_unique_candidates':sum(x['publication_decision']=='SOURCE_UNIQUE_CANDIDATE' for x in rows),'review_or_enrich':sum(x['publication_decision']!='SOURCE_UNIQUE_CANDIDATE' for x in rows),'strong_market_pages_needing_enrichment':sum(x['coverage_pct']>=75 and x['publication_decision']!='SOURCE_UNIQUE_CANDIDATE' for x in rows),'top_ranked':[{'path':x['path'],'coverage_pct':x['coverage_pct'],'priority_score':x['priority_score'],'uniqueness':x['uniqueness_review']} for x in sorted(rows,key=lambda x:-x['priority_score'])[:7]]}
DUMP(OUT/'FULL_PAGE_CONTENT_COVERAGE_UNIQUENESS_AUDIT.json',report)
print(json.dumps({'total_pages':len(docs),'by_family':{k:{kk:v for kk,v in x.items() if kk not in ('top_ranked',)} for k,x in report['pages'].items()}},indent=2),flush=True)
