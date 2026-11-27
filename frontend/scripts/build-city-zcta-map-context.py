#!/usr/bin/env python3
"""Create source-geography ZIP-outline ids only for planned cities lacking a
Census place ID or an existing city ZIP-context polygon. No inferred borders.
"""
import csv,json,pathlib,re,collections
root=pathlib.Path(__file__).resolve().parents[1]
source=root/'research_inputs/city-first/FIN_LOCKED_SITE_V1_CANONICAL_PAGE_REGISTER_40480.csv'
public=root/'public/signal/assets/region-ids'
target=public/'city-zcta-ids';target.mkdir(parents=True,exist_ok=True)
by_state=collections.defaultdict(dict);counter=collections.Counter();cache={}
with source.open(encoding='utf-8-sig',newline='') as fh:
 for rec in csv.DictReader(fh):
  if not rec['page_family'].startswith('CITY'):continue
  state=rec['state'];slug=rec['canonical_url'].rsplit('/',1)[-1]
  if state not in cache:
   def read(path):
    try:return json.loads(path.read_text()).get('cities',{})
    except FileNotFoundError:return {}
   cache[state]=(read(public/'cities'/f'{state}.json'),read(public/'zip-context'/f'{state}.json'))
  if slug in cache[state][0] or slug in cache[state][1]:continue
  zips=[z for z in rec['associated_zip'].split(',') if re.fullmatch(r'\d{5}',z)]
  if not zips: counter['no_source_zcta']+=1;continue
  by_state[state][slug]=sorted(set(zips));counter['created_city_zip_context']+=1
  counter['referenced_zip_areas']+=len(set(zips))
for state in cache:
 (target/f'{state}.json').write_text(json.dumps({
  'schema':'fin-city-source-zcta-list-v1','state':state,
  'cities':by_state[state]},separators=(',',':'))+'\n')
print(json.dumps({'statistics':dict(counter),'states':len(cache)},indent=2))
