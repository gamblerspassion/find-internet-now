#!/usr/bin/env python3
"""Match archived buyer searches to *real* national website pages, conservatively.

This is a website content-routing inventory, not a prediction of ranking or
permission to publish all routes. Historical ad-planner terms contain ordinary
words that are also U.S. place names ('speed', 'mobile', 'cost', 'me'). Treating
these as location intent makes demonstrably wrong assignments. Never do that.
"""
from __future__ import annotations
import argparse, collections, csv, json, pathlib, re
HERE=pathlib.Path(__file__).resolve().parent; ROOT=HERE.parent; DATA=ROOT/'public/data'

# These words are common internet-shopping language, not reliable place names.
# A city with one of these names is only accepted with EXPLICIT local grammar
# (e.g. 'in Mobile, AL') rather than mere co-occurrence in a keyword phrase.
COMMON_PLACE_HOMONYMS=set('''mobile speed cost check house home deal only me in or hi as near
fast free service services provider providers network networks plan plans price prices
internet broadband fiber cable wireless wifi satellite connection connections
web site line star apple orange state city town area general union center
south north east west new best internet fiber cable phone phones shop stores
business my your available availability local online address zip data map carrier earth cablevision providers
cheapest unlimited popular quick high low better internet speed test secure
live upgrade change buy order coverage streaming smart ask most how what where
monthly contract equipment downtown remote work rural network fast internet
'''.split())
AMBIGUOUS_STATE_CODES={'IN','OR','ME','HI','AS'}
PHONE_ONLY=re.compile(r'\b(?:cell(?:ular)?\s+(?:phone|plan|plans|service)|cell\s+plans?|iphone|smartphone|roaming|postpaid|sim\s+cards?|mobile\s+phones?|phone\s+plans?|phone\s+insurance|unlimited\s+talk|international\s+phone|wireless\s+plans?)\b')
LOCAL_GRAMMAR=re.compile(r'\b(?:in|near|around|by|at)\s+')


def norm(s):return re.sub(r'\s+',' ',re.sub('[^a-z0-9]+',' ',s.lower())).strip()
def contains(q,word):return bool(re.search(r'(?<!\w)'+re.escape(word)+r'(?!\w)',q))

def make_catalog():
    location=json.loads((DATA/'lookup/locations.json').read_text());zips={z['zip'] for z in location['zips']}
    brands=json.loads((DATA/'providers/consumer-brands.json').read_text())['brands'];brand_ids=set(brands)
    aliases={
      'att':['at&t','at t','at and t','att','at&t fiber','at t fiber','at&t internet'],
      'verizon':['verizon fios','verizon 5g home','verizon'],
      'tmobile':['t-mobile home internet','tmobile 5g','t mobile home internet','t-mobile 5g','t mobile'],
      'metronet':['metronet','t-mobile fiber','t mobile fiber'],
      'xfinity':['xfinity','comcast'],
      'spectrum':['spectrum','charter spectrum','charter internet'],
      'frontier':['frontier fiber','frontier internet','frontier'],
      'brightspeed':['brightspeed'],
      'kinetic':['kinetic windstream','kinetic internet','windstream','kinetic'],
      'optimum':['optimum','altice'],
      'altafiber':['altafiber'],
      'starlink':['starlink'],
      'hughesnet':['hughesnet','hughes net'],
      'viasat':['viasat'],
    }
    aliases={k:sorted({norm(x) for x in v},key=len,reverse=True) for k,v in aliases.items() if k in brand_ids}
    state_names={};all_name_index=collections.defaultdict(set);provider_city={}
    for f in sorted((DATA/'overviews/states').glob('*.json')):
        d=json.loads(f.read_text());state_names[d['state']]=norm(d['stateName'])
    for f in sorted((DATA/'overviews/cities_by_state').glob('*.json')):
        d=json.loads(f.read_text());st=d['state']
        for slug,details in d['cities'].items():
            name=norm(details.get('city') or slug.replace('-',' '))
            if name:
                qualified=bool(details.get('seoIndexCandidate')) or len(details.get('zips',[]))>=2
                all_name_index[name].add((st,slug,qualified))
    approved=set(json.loads((DATA/'provider-cities/seo-eligibility.json').read_text())['providerCityPaths'])
    for f in sorted((DATA/'provider-cities').glob('*.json')):
        if not re.fullmatch(r'[A-Z]{2}\.json',f.name):continue
        d=json.loads(f.read_text());provider_city[d['state']]={slug:{brand for brand in detail.get('brands',{}) if f"/internet/{d['state'].lower()}/{slug}/{brand}" in approved} for slug,detail in d['cities'].items()}
    return zips,aliases,state_names,all_name_index,provider_city


def get_state(query, raw, state_names):
    exact=[]
    for code,name in state_names.items():
        if name and contains(query,name):exact.append((len(name),code))
    if exact:return max(exact)[1]
    # Abbreviations must be in the final geographic qualifier position.
    # 'near me' must never target Maine and 'providers in' never Indiana.
    last=query.split()[-1] if query.split() else ''
    code=last.upper()
    if code not in state_names:return None
    if code in AMBIGUOUS_STATE_CODES and not re.search(r'[,\s]'+re.escape(code)+r'\s*$',raw) and not re.search(r',\s*'+re.escape(last)+r'\s*$',raw,re.I):return None
    return code


def explicit_city(q,phrase,st,city_state):
    # The state qualifier is not always required for distinctive names, but
    # any phrase used as ordinary shopping language must be anchored as place.
    words=phrase.split()
    common=all(w in COMMON_PLACE_HOMONYMS for w in words)
    if not common:return True
    # 't mobile' and 'mobile plan' are NOT Mobile, Alabama.
    if not LOCAL_GRAMMAR.search(q):return False
    locator=re.compile(r'\b(?:in|near|around|at|by)\s+'+re.escape(phrase)+r'(?=\s|$)')
    if not locator.search(q):return False
    if st and st!=city_state:return False
    return True


def get_city(q,st,name_index):
    tokens=q.split();candidates=[];blocked=False
    for n in range(1,min(6,len(tokens))+1):
      for i in range(len(tokens)-n+1):
        phrase=' '.join(tokens[i:i+n]);
        if len(phrase)<4:continue
        records=name_index.get(phrase,())
        if not records:continue
        for region,slug,qualified in records:
          if st and region!=st:continue
          # A single-ZIP local title should not steal queries such as "internet
          # carrier" just because a hamlet shares that ordinary word.
          if not qualified and not re.search(r'\b(?:in|near|around|at)\s+'+re.escape(phrase)+r'\b',q):
            blocked=True;continue
          if not explicit_city(q,phrase,st,region):
            blocked=True;continue
          # Prefer the longest distinct exact city name; never guess state.
          candidates.append((n,len(phrase),region,slug))
    if not candidates:return None,None,'common_word_not_place' if blocked else 'no_city'
    rank=max((n,length) for n,length,_,_ in candidates)
    best={(region,slug) for n,length,region,slug in candidates if (n,length)==rank}
    if len(best)!=1:return None,None,'ambiguous_city'
    region,slug=next(iter(best))
    return region,slug,'exact_city'


def get_brand(q,aliases):
    pairs=[]
    for id,als in aliases.items():
      for al in als:
        if contains(q,al):pairs.append((id,len(al)));break
    if not pairs:return None,'no_brand'
    pairs.sort(key=lambda p:p[1],reverse=True)
    return pairs[0][0], 'brand' if len(pairs)==1 else 'multi_brand'


def resolve(query,raw,relevance,aliases,state_names,names,provider_city,zips):
    if relevance!='buyer':return 'excluded','','','not_buyer_search'
    if PHONE_ONLY.search(query) and not re.search(r'\b(?:home internet|internet at home|fiber internet|cable internet|5g home)\b',query):
        return 'excluded','','','cellular_phone_shopping_not_home_internet'
    brand,brandtag=get_brand(query,aliases)
    st=get_state(query,raw,state_names)
    cst,city,why=get_city(query,st,names)
    exactzips=re.findall(r'(?<!\d)\d{5}(?!\d)',query)
    if exactzips:
        zip=next((z for z in exactzips if z in zips),None)
        return ('matched','zip',f'/zip/{zip}','exact_zip_match') if zip else ('review','','','zip_not_in_source')
    if brandtag=='multi_brand':return 'review','','','comparison_needs_research_and_provider_overlap'
    if cst and city:
        if brand:
            if brand in provider_city.get(cst,{}).get(city,set()):
                return 'matched','provider_city',f'/internet/{cst.lower()}/{city}/{brand}','editorially_eligible_provider_city_route'
            return 'matched','city',f'/internet/{cst.lower()}/{city}','brand_query_served_by_city_comparison'
        return 'matched','city',f'/internet/{cst.lower()}/{city}','verified_city_route'
    if why=='ambiguous_city' and not st:return 'review','','','city_name_not_state_qualified'
    # Three reusable buyer journeys, not thousands of spun local URLs.
    if re.search(r'\b(?:disconnected|disconnect|reconnect|reconnection|shut off|cut off)\b',query) and ('internet' in query or 'wifi' in query):
        return 'matched','intent','/disconnected','restore_or_replace_disconnected_internet'
    if re.search(r'\b(?:moving|move|relocating|relocation|transfer internet|internet transfer|new apartment)\b',query) and ('internet' in query or 'wifi' in query):
        return 'matched','intent','/moving','moving_or_transferring_internet'
    if re.search(r'\b(?:lower (?:my |the )?internet bill|reduce (?:my |the )?internet bill|internet bill too high|save money on internet|cheaper internet service)\b',query):
        return 'matched','intent','/lower-bill','reduce_monthly_internet_cost'
    if brand:return 'matched','provider',f'/providers/{brand}','brand_topic_without_precise_geo'
    if st:return 'matched','state',f'/internet/{st.lower()}','state_shopping_topic'
    if contains(query,'fiber') or contains(query,'fibre'):
        return 'matched','technology','/technology/fiber','fiber_shopping_topic'
    if contains(query,'cable'):return 'matched','technology','/technology/cable','cable_shopping_topic'
    if contains(query,'wireless') or contains(query,'5g home'):
        return 'matched','technology','/technology/fixed-wireless','wireless_shopping_topic'
    if ('near me' in query or 'in my area' in query or 'by address' in query or
       'at my address' in query or 'at my house' in query or
       ('internet' in query and any(t in query for t in ['provider','availability','available','check','deals','price','cost','cheap','service']))):
        return 'matched','find','/find','national_location_search'
    return 'review','','','buyer_intent_needs_specific_page_research'


def main():
    a=argparse.ArgumentParser();a.add_argument('--keywords',default=str(ROOT.parent/'research_inputs/Internet4ALL_Keyword_Inventory_Audited_2026-10-23.csv'));a.add_argument('--out',default=str(ROOT/'reports/keyword-content'));opts=a.parse_args()
    out=pathlib.Path(opts.out);out.mkdir(parents=True,exist_ok=True)
    zips,aliases,state_names,names,provider_city=make_catalog()
    counters=collections.Counter();assignments=[];targets=collections.Counter()
    with open(opts.keywords,encoding='utf-8-sig',newline='') as f:
      for r in csv.DictReader(f):
        raw=r['keyword'].strip();q=norm(raw)
        status,kind,route,reason=resolve(q,raw,r['relevance'],aliases,state_names,names,provider_city,zips)
        assignments.append({'keyword':raw,'historical_volume':r['volume'],'legacy_source':r['sources'],'buyer_intent':r['intents'],
          'target_status':status,'target_type':kind,'target_route':route,'evidence':reason,
          'note':'Historical research only; assignment does not authorize indexing or publish plan pricing.'})
        counters[(r['relevance'],status,reason)]+=1
        if route:targets[(kind,route)]+=1
    with open(out/'KEYWORD_TO_REAL_PAGE_INVENTORY.csv','w',encoding='utf-8',newline='') as f:
      wr=csv.DictWriter(f,fieldnames=list(assignments[0]));wr.writeheader();wr.writerows(assignments)
    bytype=collections.Counter()
    for (t,route),n in targets.items():bytype[t]+=n
    report={'source':'Internet4ALL_Keyword_Inventory_Audited_2026-10-23.csv',
      'source_keyword_count':len(assignments),'original_buyer_keyword_count':sum(1 for a in assignments if a['target_status']!='excluded' or a['evidence']=='cellular_phone_shopping_not_home_internet'),
      'in_scope_buyer_keyword_count':sum(x['target_status']!='excluded' for x in assignments),
      'assigned_buyer_keywords':sum(x['target_status']=='matched' for x in assignments),
      'needs_review':sum(x['target_status']=='review' for x in assignments),
      'excluded':sum(x['target_status']=='excluded' for x in assignments),'distinct_target_routes':len(targets),
      'by_page_family':bytype,
      'reasons':{f'{rel}:{status}:{reason}':n for (rel,status,reason),n in counters.most_common()},
      'top_routes':[{'route':route,'type':kind,'matched_terms':n} for (kind,route),n in targets.most_common(40)],
      'rules':['Historical buyer search terms are routed to actual pages only.','Common English words are not treated as town names or state abbreviations.','Phone-only shopping is excluded from this home internet site.','Only documented provider-city records can earn a local brand route.','Unknown geography routes visitors to location search rather than inventing a city.','Historical volumes are not current organic-search forecasts.']}
    (out/'KEYWORD_CONTENT_ROUTE_AUDIT.json').write_text(json.dumps(report,indent=2))
    print(json.dumps({k:v for k,v in report.items() if k not in ('top_routes','reasons')},indent=2))

if __name__=='__main__':main()
