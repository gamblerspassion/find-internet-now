#!/usr/bin/env python3
"""Reconcile Brick11 editorial holds for ZIP, city, brand-city without hiding lookup routes.

Optional --previous-archive points to the immutable Brick10 release so that the
74 *new* brand-city holds can be separated from the long-standing exclusions.
Neither list authorizes deletion, redirects or sitemap publication.
"""
import argparse,csv,collections,json,pathlib,zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1];DATA=ROOT/'public/data';REPORT=ROOT/'reports/content-engine'
p=argparse.ArgumentParser();p.add_argument('--previous-archive',type=pathlib.Path,required=True);a=p.parse_args()
with zipfile.ZipFile(a.previous_archive) as z:
 old=json.loads(z.read('find-internet-now/frontend/public/data/provider-cities/seo-eligibility.json'))
new=json.loads((DATA/'provider-cities/seo-eligibility.json').read_text())
old_pc=set(old['providerCityPaths']);new_pc=set(new['providerCityPaths']);assert new_pc<=old_pc
recent_pc_holds=old_pc-new_pc; assert len(recent_pc_holds)==74,len(recent_pc_holds)
rows=[]
def add(path,family,reason,existing_data,next_action,priority):
 rows.append({'route':path,'family':family,'reason':reason,'source_evidence_existing':existing_data,'next_rule_action':next_action,'priority':priority,'still_lookup_accessible':'YES','automatic_publication':'HOLD'})
for f in sorted((DATA/'editorial').glob('[0-9][0-9][0-9].json')):
 for z,d in json.loads(f.read_text())['pages'].items():
  if d['decision']!='EDITORIAL_REVIEW':continue
  reason=d['reason']
  action={'same_substantive_evidence_signature_as_other_zip':'Compare neighboring evidence and select a genuinely distinct buyer question or consolidate canonical story',
   'single_undifferentiated_research_topic':'Add a different source-backed comparison or leave lookup-only',
   'no_verified_local_research_selected':'Acquire source evidence; leave context or lookup-only without invented local findings'}[reason]
  add('/zip/'+z,'zip',reason,f"{d.get('evidence_count',0)} evidence references; lead {d.get('lead_topic') or 'none'}",action,'P1' if reason.startswith('no_verified') else 'P2')
for f in sorted((DATA/'overviews/cities_by_state').glob('[A-Z][A-Z].json')):
 for slug,d in json.loads(f.read_text())['cities'].items():
  q=d.get('cityEditorialQuality') or {}
  if q.get('decision')!='EDITORIAL_REVIEW':continue
  add(f'/internet/{f.stem.lower()}/{slug}','city',q.get('reason','no_distinct_city_level_comparison'),
   f"{len(d.get('zips') or [])} associated ZIPs; {q.get('qualified_provider_city_children',0)} qualified brand-city children",
   'Derive genuine cross-ZIP or two-brand source comparison; otherwise keep local search only','P1')
for path in sorted(recent_pc_holds):
 parts=path.split('/');st,slug,brand=parts[2:5]
 rec=json.loads((DATA/'provider-cities'/f'{st.upper()}.json').read_text())['cities'][slug]['brands'][brand]
 add(path,'provider_city','no_specialized_local_shopper_answer',
  f"{rec.get('reported_zip_count')} reported ZIPs; technologies {','.join(rec.get('technologies') or [])}",
  'Find meaningful local provider-vs-alternative or ZIP difference from source; otherwise keep lookup only','P1')
counts=collections.Counter(r['family'] for r in rows)
assert counts['zip']==sum(x['decision']=='EDITORIAL_REVIEW' for f in sorted((DATA/'editorial').glob('[0-9][0-9][0-9].json')) for x in json.loads(f.read_text())['pages'].values()),'ZIP review does not match current editorial source'
REPORT.mkdir(parents=True,exist_ok=True)
out=REPORT/'BRICK12_EDITORIAL_REVIEW_ACTIONS.csv'
with out.open('w',newline='',encoding='utf8') as fd:
 writer=csv.DictWriter(fd,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)
qa={'schema':'fin.brick12-editorial-holds.v1','total_hold_routes':len(rows),'by_family':dict(counts),
 'other_older_source_index_exclusions_not_in_new_queue':True,'lookup_routes_preserved':True,
 'automatic_publication_approved':False,'new_provider_city_exclusions_compared_to_brick10':len(recent_pc_holds),
 'review_csv':out.name}
(REPORT/'BRICK12_EDITORIAL_HOLDS_QA.json').write_text(json.dumps(qa,indent=2)+'\n')
print(json.dumps(qa,indent=2))
