#!/usr/bin/env python3
"""Reconcile archived 33-file keyword inventory with the *current approved route set*.

No invented November 2026 search volume, no page-query attribution, no new URLs.
Every candidate page has a documented primary consumer task and source-value
reason whether or not an old keyword file explicitly named the route.
"""
import collections,csv,json,pathlib,re
ROOT=pathlib.Path(__file__).resolve().parents[1]; DATA=ROOT/'public/data'; REPORT=ROOT/'reports/content-engine'
rows=list(csv.DictReader((REPORT/'KEYWORD_STRATEGY_ALL_10856.csv').open()))
local=json.loads((DATA/'provider-cities/seo-eligibility.json').read_text())
brands=json.loads((DATA/'providers/consumer-brands.json').read_text())['brands']
static={'/','/find','/providers','/compare','/research','/technology','/moving','/lower-bill','/disconnected','/about','/how-it-works','/methodology','/contact','/privacy','/terms'}
static|={'/technology/'+t for t in ['fiber','cable','fixed-wireless','dsl','satellite']}
static|={'/research/'+r['slug'] for r in json.loads((DATA/'research/index.json').read_text())['articles']}
static|={'/internet/'+st.lower() for st in json.loads((DATA/'provider-cities/manifest.json').read_text())['by_state']}
provider_paths={'/providers/'+id for id in brands}
provider_state_manifest=json.loads((DATA/'provider-states/manifest.json').read_text())
provider_state_paths=set(provider_state_manifest['paths'])
city_paths=set(local['cityPaths']);provider_city_paths=set(local['providerCityPaths'])
zip_records={};quality_zips=set()
for f in sorted((DATA/'editorial').glob('[0-9][0-9][0-9].json')):
 for z,d in json.loads(f.read_text())['pages'].items():
  zip_records[z]=d
  if d['decision']=='QUALITY_CANDIDATE':quality_zips.add('/zip/'+z)
# The SEO generator additionally withholds 31 shopping-ineligible ZIPs.
shopping_restricted=set()
for f in sorted((DATA/'shopping-guidance').glob('[0-9][0-9][0-9].json')):
 for z,r in json.loads(f.read_text())['markets'].items():
  if r.get('index_candidate') is False:shopping_restricted.add('/zip/'+z)
# The national SEO release is authoritative for every family, including
# comparisons. Source candidates and held state guides are NOT page owners.
seo_ledger=json.loads((DATA/'seo/release-manifest.json').read_text())
family=seo_ledger['familyPaths']
static=set(family['static']);provider_paths=set(family['provider'])
provider_state_paths=set(family['provider_state']);city_paths=set(family['city'])
provider_city_paths=set(family['provider_city']);zip_paths=set(family['zip'])
comparison_paths=set(family['comparison'])
valid=static|provider_paths|provider_state_paths|city_paths|provider_city_paths|zip_paths|comparison_paths
alias=[(r'\b(?:at&t|att|at t)\b','att'),(r'\b(?:t[ -]?mobile\s+(?:home|5g|wireless)\s+internet)\b','tmobile'),(r'\b(?:metronet|t[ -]?mobile fiber)\b','metronet'),
 (r'\bfrontier\b','frontier'),(r'\bspectrum\b','spectrum'),(r'\bxfinity\b','xfinity'),(r'\bverizon\b','verizon'),(r'\bbrightspeed\b','brightspeed'),(r'\boptimum\b','optimum'),(r'\bkinetic\b','kinetic'),(r'\bstarlink\b','starlink'),(r'\bhughesnet\b','hughesnet'),(r'\bviasat\b','viasat'),(r'\baltafiber\b','altafiber')]

def recognized(q):
 return list(dict.fromkeys(b for rx,b in alias if re.search(rx,q,flags=re.I) and '/providers/'+b in provider_paths))
def poor_support(q):return bool(re.search(r'\b(login|customer service|contact number|bill pay|support|router setup|equipment return|phone number|store near me|speed test|outage|jobs|careers|business internet)\b',q,flags=re.I))

# A brand with no approved consumer profile cannot be silently turned into a
# generic fiber article or an entirely different ISP's retail profile.
UNMAPPED_BRANDS=(
 ('google_fiber',r'\b(?:google\s+fiber|gfiber)\b'),
 ('ziply',r'\bziply\b'),('fidium',r'\bfidium\b'),
 ('cox',r'\bcox\b'),('mediacom',r'\bmediacom\b'),
 ('wow',r'\bwow!?\s+(?:internet|fiber)\b'),
 ('earthlink',r'\bearthlink\b'),
 ('uscellular',r'\b(?:us\s?cellular|u\.?s\.?\s?cellular)\b'),
 ('sonic',r'\bsonic\s+(?:fiber|internet)\b'),
 ('astound',r'\bastound\b'),('breezeline',r'\bbreezeline\b'),
)
PHONE_ONLY=re.compile(
 r'\b(?:cell\s?phone|mobile\s+(?:plans?|deals?|data|unlimited|lines?|service|promotions?|phones?|prices?|internet\s+plans?)|wireless\s+phone|'
 r'magenta|go5g|essentials\s+plan|unlimited\s+(?:data|plans?|lines?)|'
 r'(?:two|three|four|[2345])\s+lines?|sim\s+cards?|ipad|'
 r'international\s+(?:data|roaming)|family\s+plans?|military\s+plans?|'
 r'first\s+responder\s+plans?)\b',re.I)

def customer_home_internet(q):
 return bool(re.search(r'\b(?:home\s+internet|fiber|broadband|cable\s+internet|fixed\s+wireless|5g\s+home|internet\s+air|internet\s+providers?)\b',q,re.I))

def source_intent_hold(q):
 # These are historical demand signals, but not license to create or assign
 # a misleading provider, plan, or service page.
 for brand,rx in UNMAPPED_BRANDS:
  if re.search(rx,q,re.I):return ('HOLD_UNMAPPED_CONSUMER_BRAND','Explicit brand '+brand+' lacks a verified consumer profile/offer relationship')
 if PHONE_ONLY.search(q) and not (customer_home_internet(q) and not re.search(r'\bmobile\s+(?:plan|data|unlimited|phone)',q,re.I)):
  return ('HOLD_WIRELESS_PHONE_INTENT','Wireless phone/device/plan intent is outside fixed home internet')
 if re.search(r'\b(?:t[ -]?mobile|verizon|spectrum|optimum)\s+(?:plans?|deals?|prices?|promos?|promotions?)\b',q,re.I) and not customer_home_internet(q):
  return ('HOLD_AMBIGUOUS_MOBILE_OR_HOME_PLANS','Brand plan query has no evidence it concerns home internet rather than wireless phone service')
 return None

def correct_existing_target(r,owner):
 q=r['keyword'].lower()
 explicit=source_intent_hold(q)
 if explicit:return '',explicit[0],explicit[1]
 v=recognized(q)
 # Recognized brand-specific needs should not be routed to a generic
 # technology explainer when a real consumer-brand hub exists.
 if owner.startswith('/technology/') and len(v)==1:
  return '/providers/'+v[0],'REASSIGNED_TO_BRAND_HUB','Explicit consumer brand has a verified profile; technology hub cannot answer brand-specific availability'
 # A head-to-head question is not answered by either brand's profile.
 if len(v)>=2 and re.search(r'\b(?:vs\.?|versus|compare|comparison)\b',q,re.I):
  return '/compare','COMPARE_HUB_ONLY_HOLD_PAIR_PAGE','Brand pair recognized, but no independent pair landing page approved'
 if owner.startswith('/providers/') and len(v)==1 and owner!='/providers/'+v[0]:
  return '/providers/'+v[0],'CORRECTED_PROVIDER_BRAND_OWNER','Previous destination pointed to a different provider than the query'
 return owner,'EXISTING_TARGET_VERIFIED','Existing destination is relevant to recognized shopping intent and current publication set'

def classify_review(r):
 q=r['keyword'].lower();cluster=r['cluster'];v=recognized(q)
 if poor_support(q):return '','HOLD_SUPPORT_OR_NONSHOPPING_QUERY','Support/diagnostic terms need a separate useful purpose; no spam page'
 hold=source_intent_hold(q)
 if hold:return '',hold[0],hold[1]
 z=re.findall(r'\b\d{5}\b',q)
 if z:
  p='/zip/'+z[0]
  if p in valid:return p,'EXISTING_QUALITY_ZIP_OWNER','Matching ZIP with a validated content candidate'
  if z[0] in zip_records:return '','HOLD_CONTEXT_OR_EDITORIAL_ZIP','ZIP lookup available but not automatically SEO-eligible'
 if cluster=='lower_bill':return '/lower-bill','EXISTING_INTENT_GUIDE_ONLY','Cost comparison cannot promise live savings without verified price/terms'
 if cluster=='comparison':
  if len(v)>=2:return '/compare','COMPARE_HUB_ONLY_HOLD_PAIR_PAGE','Both brands recognized, but local evidence and offers need pair-specific review'
  return '','HOLD_UNVERIFIED_COMPARISON','No defensible consumer-brand pair from recognized source identities'
 if cluster=='plans_price':
  if v:return '/providers/'+v[0],'HOLD_CURRENT_RETAIL_QUOTE_REQUIRED','Brand hub is the nearest owner; historical prices cannot fulfill current-plan intent'
  return '','HOLD_UNVERIFIED_RETAIL_PRICE_INTENT','No current verified provider/price record supports the price query'
 if cluster=='availability':
  if v:return '/providers/'+v[0],'BRAND_SHOPPING_ADDRESS_CHECK','Reported network presence does not confirm an address'
  if re.search(r'\binternet\b',q):return '/find','GENERAL_ADDRESS_SEARCH_ONLY','Requires an address check rather than source-unsupported availability claim'
  return '','HOLD_AMBIGUOUS_SERVICE_AVAILABILITY','No identified consumer service/brand'
 if cluster=='technology':
  for tech in ('fiber','cable','satellite','dsl'):
   if re.search(r'\b'+tech+r'\b',q):return '/technology/'+tech,'EXISTING_TECH_GUIDE','Technology guide plus ZIP shopping; no generated technology×location URLs'
  if re.search(r'\b(?:fixed wireless|5g home)\b',q):return '/technology/fixed-wireless','EXISTING_TECH_GUIDE','Technology guide plus ZIP shopping'
  return '','HOLD_UNCLEAR_TECHNOLOGY_INTENT','No verified local technology page owner'
 if v:
  return '/providers/'+v[0],'BRAND_EXPLAINER_ONLY','Consumer brand is recognized; do not claim user support or current promotions'
 if cluster=='general_buyer' and re.search(r'\b(?:internet|wifi|wi-fi)\b',q):return '/find','GENERAL_SHOPPER_ENTRY','Use search, not a standalone keyword page'
 return '','HOLD_UNCLEAR_BUYER_INTENT','Insufficient task clarity to create a page'

actions=collections.Counter();families=collections.Counter();assigned=collections.Counter();resolved=[]
for r in rows:
 if r['decision']=='EXCLUDE':owner='';decision='EXCLUDED_NONBUYER';reason=r['reason']
 elif r['decision']=='MANUAL_REVIEW':owner,decision,reason=classify_review(r)
 else:
  owner=r['target_route'];decision='EXISTING_TARGET_VERIFIED' if owner in valid else 'HOLD_TARGET_NOT_IN_PUBLICATION_INVENTORY'
  reason='Existing Brick10 destination is in the currently approved page inventory' if owner in valid else 'Former route is not a currently approved SEO target'
  if owner in valid:
   owner,decision,reason=correct_existing_target(r,owner)
  if owner not in valid and decision=='HOLD_TARGET_NOT_IN_PUBLICATION_INVENTORY':
   # Informational shopper destinations can exist as lookup even when noindex.
   if owner.startswith('/zip/') and owner[5:] in zip_records:decision='HOLD_NONINDEXABLE_ZIP_ROUTE'
   owner=''
 actions[decision]+=1
 if owner:assigned[owner]+=1;families[owner.split('/')[1] if '/' in owner else 'other']+=1
 resolved.append({**r,'brick11_primary_route':owner,'brick11_decision':decision,'brick11_reason':reason,'old_site_gsc_attribution':'NOT_CLAIMED','current_new_site_query_demand':'UNKNOWN'})
REPORT.mkdir(parents=True,exist_ok=True)
with (REPORT/'KEYWORD_OWNER_DECISIONS_ALL_10856.csv').open('w',newline='',encoding='utf8') as f:
 w=csv.DictWriter(f,fieldnames=list(resolved[0]));w.writeheader();w.writerows(resolved)
# Full route ownership, independent of whether the old site ever saw the query.
profiles={};
for p in sorted((DATA/'provider-cities').glob('[A-Z][A-Z].json')):
 st=p.stem
 for slug,city in json.loads(p.read_text())['cities'].items():
  for brand,rec in city['brands'].items():profiles[f'/internet/{st.lower()}/{slug}/{brand}']=rec
cities={}
for p in sorted((DATA/'overviews/cities_by_state').glob('[A-Z][A-Z].json')):
 st=p.stem
 for slug,city in json.loads(p.read_text())['cities'].items():cities[f'/internet/{st.lower()}/{slug}']=city
owners=[]
def add(path,kind,intent,value,period='source period on page'):
 owners.append({'path':path,'family':kind,'primary_shopper_intent':intent,'distinct_evidence_or_purpose':value,
 'historical_keyword_count_direct_route':assigned[path], 'current_query_volume':'UNKNOWN','publication_status':'EDITORIAL_CANDIDATE_NOT_PUBLISHED','period':period})
for p in sorted(zip_paths):
 d=zip_records[p[-5:]];modules=','.join(s['module'] for s in d['selected'] if s.get('question_family')!='archived_spatial')
 add(p,'zip',f"Which internet networks and connections are reported in ZIP {p[-5:]}?",'Source-backed local comparisons '+modules,','.join(d.get('source_periods') or []))
for p in sorted(city_paths):
 d=cities[p];q=d.get('cityEditorialQuality') or {};
 add(p,'city',f"Which reported internet options differ across {d['city']}, {d['state']}?",q.get('reason','distinct city research'),'2025-12-31')
for p in sorted(provider_city_paths):
 d=profiles[p];sig='measured provider footprint ZIP variation' if d.get('local_zip_difference') else ('source-supported overlapping competitor ZIP areas' if d.get('local_competitor_contrast') else 'distinct documented connection technologies')
 add(p,'provider_city',f"Where does {d['brand_name']} report internet around {d['city']}, {d['state']}?",sig,'2025-12-31')
for p in sorted(provider_state_paths):
 _,_,brand,st=p.split('/')
 rec=json.loads((DATA/'provider-states'/f'{st.upper()}.json').read_text())['providers'][brand]
 add(p,'provider_state',f"Which ZIP areas and cities in {st.upper()} report {rec['brand_name']} networks?",
     f"{rec['city_count']} source-backed city guides, {rec['reported_zip_count']} distinct ZIP areas and {len(rec['within_city_variations'])} measured within-city comparisons",rec['source_period'])
for p in sorted(comparison_paths):
 pair=p.split('/')[-1];a,b=pair.split('-vs-')
 add(p,'comparison',f"How do {brands[a]['name']} and {brands[b]['name']} internet networks and plans compare?",
     'Curated overlapping ZIP footprints for two mapped consumer brands; separate address check required','2025-12-31')
for p in sorted(provider_paths):
 add(p,'provider',f"What network technologies does {brands[p.split('/')[-1]]['name']} report, and where can I check availability?",'Curated consumer brand identity and source network footprint','source period on provider profile')
for p in sorted(static):
 kind='research' if p.startswith('/research/') else ('technology' if p.startswith('/technology/') else ('state' if re.match(r'^/internet/[a-z]{2}$',p) else 'static'))
 add(p,kind,('Research and source methodology' if kind=='research' else 'Browse local internet options or service guidance'), 'Distinct hub/guide or source-backed study; no generated keyword permutation')
seo=json.loads((ROOT/'reports/SEO_PUBLICATION_AUDIT.json').read_text())
assert len(owners)==seo['totals']['allSelectedPaths'],(len(owners),seo['totals'])
assert len(set(o['path'] for o in owners))==len(owners)
with (REPORT/f'PAGE_INTENT_OWNERS_ALL_{len(owners)}.csv').open('w',newline='',encoding='utf8') as f:
 w=csv.DictWriter(f,fieldnames=list(owners[0]));w.writeheader();w.writerows(owners)
result={'schema':'fin.keyword-page-owner-v1','historical_audited_terms':len(rows),'manual_review_before':sum(x['decision']=='MANUAL_REVIEW' for x in rows),
 'current_route_owner_count':len(owners),'route_family_counts':dict(collections.Counter(o['family'] for o in owners)),'keyword_decisions':dict(actions),
 'keywords_with_direct_specific_route':sum(bool(x['brick11_primary_route']) for x in resolved),'keywords_held_or_excluded':sum(not x['brick11_primary_route'] for x in resolved),
 'keyword_owner_paths_in_publication_set':len(assigned),'candidate_paths_with_no_explicit_archived_keyword':sum(not assigned[o['path']] for o in owners),
 'no_new_routes_created':True,'current_search_volume_verified':False,'publication_approved':False,
 'note':'Historic ad volume and old-site GSC are not new-domain demand. Research and content intent owner are separate; a keyword may be on hold even though its nearest shopping hub exists.'}
(REPORT/'KEYWORD_PAGE_OWNER_RECONCILIATION_QA.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
