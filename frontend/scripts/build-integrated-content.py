#!/usr/bin/env python3
"""Brick11: same-evidence editorial choice across local findings, Research60,
38 supported modules, shopper comparisons, research crosslinks, and SEO review.
No fabricated prices, no alleged current keyword demand, no URL publication.
"""
from __future__ import annotations
import csv, collections, hashlib, json, pathlib, re, gzip, sys, os
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from integrated_research_modules import make_candidates, state_fiber_cohorts
ROOT = pathlib.Path(__file__).resolve().parents[1]
DATA = ROOT/'public/data'
REPORT = ROOT/'reports/content-engine'
CONTRACT = ROOT/'research-contract'
RESEARCH_ARTICLES = {a['slug'] for a in json.loads((DATA/'research/index.json').read_text())['articles']}
FAMILY = {
 'V11_DOWNLOAD_COMPARISON': ('speed', 'SPD23', 'fifty-six-jurisdiction-reported-gigabit-speed-ceilings'),
 'V11_UPLOAD_COMPARISON': ('speed', 'SPD24', 'fifty-six-jurisdiction-reported-gigabit-speed-ceilings'),
 'HIGH_SPEED_QUALIFICATION_GAP': ('speed', 'SPD27', 'fifty-six-jurisdiction-reported-gigabit-speed-ceilings'),
 'CURRENT_NEIGHBOR_FIBER_GAP': ('geography','GEO13','broadband-differences-across-neighboring-zips'),
 'CURRENT_NEIGHBOR_CABLE_GAP': ('geography','GEO13','broadband-differences-across-neighboring-zips'),
 'CURRENT_NEIGHBOR_CHOICE_GAP': ('geography','GEO11','broadband-differences-across-neighboring-zips'),
 'ADJACENT_FIBER_CONTRAST': ('geography','GEO11','broadband-differences-across-neighboring-zips'),
 'WITHIN_MARKET_TECH_PATCHWORK': ('geography','GEO14','broadband-differences-across-neighboring-zips'),
 'DUAL_WIRED': ('network','NET04','meaningful-wired-network-competition'),
 'WIRED_CONCENTRATION': ('network','NET05','meaningful-wired-network-competition'),
 'FEWER_WIRED_CHOICES': ('network','NET02','meaningful-wired-network-competition'),
 'FIBER_CABLE_ASYMMETRY': ('network','NET03','fiber-vs-cable-zip-footprint-comparison'),
 'MULTI_FIBER_BRANDS': ('network','NET07','meaningful-wired-network-competition'),
 'MULTI_TECH_NETWORK': ('network','NET08','fiber-vs-cable-zip-footprint-comparison'),
 'WIRELESS_ALTERNATIVE': ('alternatives','NET09','fixed-wireless-and-wired-internet-alternatives'),
 'SMALL_WIRED_CHALLENGER': ('network','NET06','meaningful-wired-network-competition'),
 'SAME_PROVIDER_DIFFERENT_TECHNOLOGIES': ('network','NET08','fiber-vs-cable-zip-footprint-comparison'),
 'DIFFERENT_REPORTED_SPEED_TIERS': ('speed','SPD21','fifty-six-jurisdiction-reported-gigabit-speed-ceilings'),
 'FIBER_CABLE_REPORTED_SPEED_GAP': ('speed','SPD25','fifty-six-jurisdiction-reported-gigabit-speed-ceilings'),
 'MULTIGIG_NETWORK_SOURCE_CONTEXT': ('speed','SPD26','fifty-six-jurisdiction-reported-gigabit-speed-ceilings'),
 'DSL_AND_FASTER_REPORTED_ALTERNATIVE': ('alternatives','SPD29','fixed-wireless-and-wired-internet-alternatives'),
 'STATE_RELATIVE_FIBER_FOOTPRINT': ('geography','GEO19','fiber-vs-cable-zip-footprint-comparison'),
 'LOCAL_FIBER_CABLE_FOOTPRINT_GAP': ('network','NET03','fiber-vs-cable-zip-footprint-comparison'),
 'SAME_NETWORK_LOCAL_TECHNOLOGY_GAP': ('network','NET08','fiber-vs-cable-zip-footprint-comparison'),
 'LOCAL_WIRED_WIRELESS_FOOTPRINT_GAP': ('alternatives','NET09','fixed-wireless-and-wired-internet-alternatives'),
 'ARCHIVED_OBSERVED_CELL_TECH_MIX': ('archived_spatial','GEO15','broadband-differences-across-neighboring-zips'),
}
# Research60 is a research method inventory, not 60 public pages or claims.
# Feature IDs are linked only when their verified input/calculation overlaps.
APPLICATIONS = {
 'NET02':['A12','A14'], 'NET03':['A10','A14'], 'NET04':['A11','A36'],
 'NET05':['A11','A14'], 'NET07':['A12'], 'NET08':['A17'],
 'NET09':['A35','A42'], 'NET06':[],
 'GEO15':['A19','A20'], 'GEO19':[], 'GEO11':['A09'], 'GEO13':['A09'],
 'GEO14':['A19','A24'], 'SPD23':['A04'], 'SPD24':['A04'], 'SPD27':['A40'],
}
THEME_PRIORITY = {'speed':4,'geography':3,'network':2,'alternatives':1,'archived_spatial':0}
VALID_REVIEW = {'COMPUTED_SOURCE_BOUNDED', 'SOURCE_BOUNDED_PARTIAL'}


def atomic_json(path, obj):
 tmp=path.with_suffix(path.suffix+".tmp")
 tmp.write_text(json.dumps(obj,separators=(",",":")),encoding="utf8")
 os.replace(tmp,path)

def shorthash(obj):
 return hashlib.sha256(json.dumps(obj,sort_keys=True,separators=(',',':'),default=str).encode()).hexdigest()[:20]
def category(f): return f.get('category','')
def family(f):return FAMILY.get(category(f),('other',None,None))
def measured(f):
 x=f.get('measurements') or {}
 return isinstance(x,dict) and any(isinstance(v,(int,float)) and not isinstance(v,bool) for v in x.values())
def valid(f):
 return bool(f.get('finding_id') and category(f) in FAMILY and f.get('evidence_refs')
             and f.get('consumer_explanation') and f.get('source_period') and measured(f))
def story(f,score=0):
 theme,module,article=family(f)
 return {'finding_id':f['finding_id'],'category':category(f),'question_family':theme,
         'module':module,'score':round(score,2),'related_research':article if article in RESEARCH_ARTICLES else None}

def select(blue, market, approved_modules, app_status):
 z=blue['zip']; direct=blue.get('data_status')=='DIRECT' and market.get('network_data_status')=='DIRECT'
 findings=[f for f in market.get('findings',[]) if valid(f)] if direct else []
 blocked=[]; candidates=[]
 for f in findings:
  theme,module,_=family(f)
  if module not in approved_modules: blocked.append((category(f),'unknown_module'));continue
  apps=APPLICATIONS.get(module,[])
  # Partial and externally blocked modules are never auto-promoted by this bridge.
  if any(app_status.get(a)=='BLOCKED_EXTERNAL_SOURCE' for a in apps):blocked.append((category(f),'external_block'));continue
  points=float(f.get('significance_score') or 0)
  relevance=(7 if f.get('selection_status')=='lead' else 0)
  diversity=THEME_PRIORITY.get(theme,0)*0.2
  score=points+relevance+diversity
  candidates.append((score,f))
 candidates.sort(key=lambda p:(-p[0],p[1]['finding_id']))
 picked=[];themes=set();cats=set();ids=set()
 # A ZIP's main story and accompanying findings must answer distinct questions.
 for score,f in candidates:
  theme,module,_=family(f)
  if f['finding_id'] in ids or category(f) in cats or theme in themes:continue
  picked.append(story(f,score));themes.add(theme);cats.add(category(f));ids.add(f['finding_id'])
  if len(picked)==4:break
 # Historical R25 cell data is supplementary: it cannot be the main reason a
 # contemporary ZIP page qualifies for the search index.
 if picked and picked[0]['question_family']=='archived_spatial':
  picked=picked[1:]+picked[:1] if len(picked)>1 else []
 # If only one question theme is supplied, don't manufacture others.
 primary=picked[0] if picked else None
 comparisons=[p for p in blue.get('comparison_provider_ids',[]) if isinstance(p,str) and p.strip() and not p.isdigit()]
 # Explicit provider identity, not rank-derived from a historic sales program.
 in_market={n.get('operator_key') for n in market.get('networks',[]) if n.get('technology') not in ('satellite',) and isinstance(n.get('operator_key'),str) and not n['operator_key'].isdigit()}
 comparisons=[p for p in comparisons if p in in_market][:2]
 numeric=[];evidence=[];networks=[];neighbors=[]
 f_by_id={f['finding_id']:f for f in findings}
 for p in picked:
  f=f_by_id[p['finding_id']];m=f.get('measurements') or {}
  numeric.append([(k,round(v,1)) for k,v in sorted(m.items()) if isinstance(v,(int,float)) and not isinstance(v,bool)])
  evidence.extend(f.get('evidence_refs') or [])
  for k,v in m.items():
   if k.startswith('network_') and isinstance(v,str):networks.append(v.lower())
   if 'neighbor_zip'==k and isinstance(v,str):neighbors.append(v)
 # ZIP IDs/source reference names must NOT make two pages appear unique by themselves.
 # An evidence fingerprint uses what shoppers can compare (measurements, operator
 # identities, categories), independently of URL spelling or source-row IDs.
 uniq=shorthash([p['category'] for p in picked]+[sorted(set(networks+comparisons)),numeric])
 shared=shorthash([p['category'] for p in picked]+[sorted(set(networks+comparisons))])
 if not direct: decision,why='LOOKUP_ONLY','context_only_no_direct_local_evidence'
 elif not picked:decision,why='EDITORIAL_REVIEW','no_verified_local_research_selected'
 elif len([p for p in picked if p['question_family'] != 'archived_spatial']) < 2 and not comparisons:decision,why='EDITORIAL_REVIEW','single_undifferentiated_research_topic'
 else:decision,why='QUALITY_CANDIDATE','source_backed_distinct_shopper_questions'
 links=list(dict.fromkeys(s['related_research'] for s in picked if s['related_research']))
 return {'zip':z,'state':blue.get('state'),'city':blue.get('city'),'decision':decision,'reason':why,'source_periods':blue.get('source_periods',[]),
         'lead_id':primary['finding_id'] if primary else None,'lead_topic':primary['question_family'] if primary else None,
         'selected':picked,'comparison_provider_ids':comparisons,'research_links':links,
         'evidence_count':len(set(evidence)),'evidence_fingerprint':uniq,'topic_fingerprint':shared,
         'research60_methods':list(dict.fromkeys(a for p in picked for a in APPLICATIONS.get(p['module'],[]))),
         'historical_prices_are_active_offers':False}

def disposition(rows):
 # Public claims need more than a source-computed research number. The latest new-site
 # ledger's per-row status (36/20/2/2) is retained, separate from older 47/9 rollups.
 out=[]
 historic_hold={'A29','A30','A31','A32','A33','A34','A47','A52'}
 commercial_hold={'A39','A41','A43','A55'}
 for r in rows:
  a,status,role=r['application'],r['r36_original_status'],r['recommended_role']
  if status=='BLOCKED_EXTERNAL_SOURCE':decision='HOLD_EXTERNAL'
  elif status=='ON_DEMAND_INPUT_REQUIRED':decision='ON_DEMAND_ONLY'
  elif a in historic_hold:decision='HOLD_CROSS_PERIOD_CLAIMS'
  elif a in commercial_hold:decision='INTERNAL_UNTIL_CURRENT_OFFER_PROVEN'
  elif a in {'A54','A56'}:decision='SEO_INTERNAL_ONLY'
  elif status=='SOURCE_BOUNDED_PARTIAL':decision='CONDITIONAL_VERIFIED_COMPONENTS_ONLY'
  elif role=='seo/research-output':decision='RESEARCH_HUB_OR_EDITORIAL_INPUT'
  elif role=='spatial-geography':decision='MAP_OR_LOCAL_SECTION_EVIDENCE'
  else:decision='LOCAL_EVIDENCE_POOL'
  out.append({**r,'brick10_decision':decision,'why':r.get('source_limitation') or r.get('missing_source') or 'Source-bounded evidence only; never address-qualified retail claim.'})
 return out

def main():
 REPORT.mkdir(parents=True,exist_ok=True); (DATA/'editorial').mkdir(exist_ok=True)
 catalog=list(csv.DictReader((CONTRACT/'CONTENT_MODULE_CATALOG_38.csv').open()))
 ledgers=list(csv.DictReader((CONTRACT/'RESEARCH60_APPLICATION_DISPOSITION.csv').open()))
 module_ids={r['module_id'] for r in catalog}
 statuses={r['application']:r['r36_original_status'] for r in ledgers}
 decisions=disposition(ledgers)
 with (REPORT/'RESEARCH60_IN_OUT_DECISIONS.csv').open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(decisions[0]));w.writeheader();w.writerows(decisions)
 counts=collections.Counter();topic=collections.Counter();membership=collections.Counter();unique=collections.Counter();quality_unique=collections.Counter();
 bridge_path=CONTRACT/'source-bridge/r36_r35_accepted_zip_context.json.gz'
 if not bridge_path.exists(): raise RuntimeError('Missing versioned original R36/R35 source bridge; run build-research60-source-bridge.py first')
 with gzip.open(bridge_path,'rt',encoding='utf8') as f: source_bridge=json.load(f)
 original_market_shards=(json.loads(p.read_text())['markets'] for p in sorted((DATA/'markets').glob('[0-9][0-9][0-9].json')))
 state_fiber=state_fiber_cohorts(original_market_shards)
 source_stats=collections.Counter(); module_candidate_stats=collections.Counter();source_mismatch=[]
 print('Computing ZIP editorial decisions against original Research60/R35 and national V11+FCC market records...',flush=True)
 review=[]; examples=[];total=0; topic_counts=collections.Counter(); topic_example=collections.defaultdict(list)
 for bp in sorted((DATA/'page-blueprints').glob('[0-9][0-9][0-9].json')):
  pre=bp.stem; mp=DATA/'markets'/bp.name
  if not mp.exists(): continue
  bb=json.loads(bp.read_text())['pages'];market_shard=json.loads(mp.read_text());mm=market_shard['markets'];sel={}
  for z,blue in bb.items():
   record=mm.get(z)
   if not record:continue
   # Rebuilt source-backed comparisons live alongside the original findings.
   # Idempotent: remove only previous bridge-produced findings, not source records.
   originals=[f for f in record.get('findings',[]) if not str(f.get('finding_id','')).startswith('fi_')]
   record['findings']=originals
   additional,audit_source=make_candidates(record,source_bridge,state_fiber)
   source_stats.update(audit_source)
   module_candidate_stats.update(x['research_module'] for x in additional)
   record['findings']=originals+additional
   d=select(blue,record,module_ids,statuses); sel[z]=d;total+=1
   counts[d['decision']]+=1;unique[d['evidence_fingerprint']]+=1
   if d['decision']=='QUALITY_CANDIDATE':
    quality_unique[d['evidence_fingerprint']]+=1
    topic_counts[d['topic_fingerprint']]+=1
    if len(topic_example[d['topic_fingerprint']])<5:topic_example[d['topic_fingerprint']].append(z)
   for s in d['selected']:topic[s['module']]+=1;membership[s['question_family']]+=1
   if d['decision']=='EDITORIAL_REVIEW' and len(review)<10000:review.append({'zip':z,'state':blue['state'],'city':blue.get('city',''),'reason':d['reason'],'lead_topic':d['lead_topic'],'evidence_count':d['evidence_count']})
   if z in ['45240','45218','40502','43215','10001','90210','77002','33101']:examples.append({'zip':z,'city':blue.get('city'),**d})
  atomic_json(DATA/'editorial'/f'{pre}.json', {'schema':'fin.editorial-decisions.v1','prefix':pre,'pages':sel})
  # Source-additive market release: original findings and ZIP lookup remain intact.
  atomic_json(mp,market_shard)
 # Exact same numeric/operator/question signature across two source ZIP records
 # is a review hold, not proof that either location is fictitious. The owner
 # can restore a page after evaluating meaningful local geography differences.
 duplicate_hashes={key for key,count in quality_unique.items() if count>1}
 duplicate_queue=[]
 if duplicate_hashes:
  for fn in sorted((DATA/'editorial').glob('[0-9][0-9][0-9].json')):
   shard=json.loads(fn.read_text());modified=False
   for z,d in shard['pages'].items():
    if d['decision']=='QUALITY_CANDIDATE' and d['evidence_fingerprint'] in duplicate_hashes:
     d['decision']='EDITORIAL_REVIEW';d['reason']='same_substantive_evidence_signature_as_other_zip'
     duplicate_queue.append({'zip':z,'evidence_fingerprint':d['evidence_fingerprint'],'topic':d['lead_topic']})
     review.append({'zip':z,'state':d.get('state',''),'city':d.get('city',''),'reason':d['reason'],'lead_topic':d['lead_topic'],'evidence_count':d['evidence_count']})
     counts['QUALITY_CANDIDATE']-=1;counts['EDITORIAL_REVIEW']+=1;modified=True
   if modified:atomic_json(fn,shard)
 with (REPORT/'SEMANTIC_DUPLICATE_REVIEW_QUEUE.csv').open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=['zip','evidence_fingerprint','topic']);w.writeheader();w.writerows(duplicate_queue)
 report={'schema':'fin.editorial-national-audit.v1','source':'actual Brick9 market + blueprint shards','zip_examined':total,
         'decisions':counts,'selected_modules':topic,'selected_question_families':membership,
         'distinct_evidence_fingerprints':len(quality_unique),'evidence_fingerprint_collision_groups':sum(v>1 for v in quality_unique.values()),
         'source_substantive_duplicate_candidate_count':sum(v for v in quality_unique.values() if v>1),
         'source_substantive_duplicate_candidate_groups':sum(v>1 for v in quality_unique.values()),
         'semantic_duplicate_routes_held_for_review':len(duplicate_queue),
         'repeated_topic_groups_gt_10':sum(v>10 for v in topic_counts.values()),
         'quality_candidates_in_repeated_topic_groups_gt_10':sum(v for v in topic_counts.values() if v>10),
         'top_repeated_topic_groups':[{'pattern_fingerprint':k,'count':v,'example_zips':topic_example[k]} for k,v in topic_counts.most_common(40)],
         'research60_decisions':collections.Counter(x['brick10_decision'] for x in decisions),
         'five_research_hub_articles':len(RESEARCH_ARTICLES),
 'original_r36_r35_source_bridge':str(bridge_path.relative_to(ROOT)),
 'source_validation_decisions':dict(source_stats),
 'new_source_bounded_module_candidates':dict(module_candidate_stats),
 'content_policy':{
          'display':'1 lead + up to 3 evidence-backed complementary questions; no duplicate category/theme',
          'compare':'explicit local operator IDs only, no automatic shopper prices from network data',
          'quality':'review is not a deletion/noindex instruction; manual publication gate remains',
          'history':'cross-period inference is held until independent releases are validated',
          'context':'postal context never represented as address qualification'},
         'examples':examples}
 # Retain the entire 38-feature catalog. "Not currently selected" is not
 # synonymous with "no value"; each module has a concrete staged decision.
 triage=[]
 for module in catalog:
  code=module['module_id']
  if topic[code]:use='IN_NOW_SOURCE_BACKED_ZIP';why=f"{topic[code]} supported local selections"
  elif code.startswith('COM'):use='HOLD_UNTIL_LIVE_OFFER_TERMS';why='No authorized dated address-qualified offer feed is proven'
  elif code in {'GEO12','GEO15','GEO16','GEO17','GEO20','RES37'}:
   use='HOLD_PENDING_SPATIAL_SOURCE_QA';why='Source-grain and H3/county exactness need separate verification'
  elif code in {'RES36','RES38','EDT35'}:
   use='RESEARCH_HUB_OR_SUPPORTING_COMPONENT';why='Existing five original studies and citation/method components; no spun research pages'
  else:use='NEXT_SOURCE_BACKED_FEATURE_CANDIDATE';why='Feature in the master catalog but not yet selected from the current ZIP finding pool'
  triage.append({**module,'brick10_decision':use,'actual_zip_selections':topic[code], 'decision_reason':why})
 with (REPORT/'MODULE38_IN_OUT_DECISIONS.csv').open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(triage[0]));w.writeheader();w.writerows(triage)
 (REPORT/'NATIONAL_INTEGRATED_CONTENT_AUDIT.json').write_text(json.dumps(report,indent=2))
 (REPORT/'LOCAL_EDITORIAL_REVIEW_QUEUE.csv').write_text('zip,state,city,reason,lead_topic,evidence_count\n'+''.join(f"{r['zip']},{r['state']},{r['city'].replace(',',' ')},{r['reason']},{r['lead_topic'] or ''},{r['evidence_count']}\n" for r in review))
 print(json.dumps({k:v for k,v in report.items() if k not in {'examples','content_policy'}},indent=2,default=dict))
if __name__=='__main__':main()
