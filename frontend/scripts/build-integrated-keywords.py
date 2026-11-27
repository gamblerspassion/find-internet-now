#!/usr/bin/env python3
"""Inventory-first keyword strategy, no invented current search metrics or routes.
Join Brick9's existing safe route assignments with original 33-source R9 intent ledger,
retain unanswered intents and assign content tasks to actual page families.
"""
from __future__ import annotations
import collections,csv,json,pathlib,re
R=pathlib.Path(__file__).resolve().parents[1]
REPORT=R/'reports/content-engine'; REPORT.mkdir(exist_ok=True)

def norm(x):return re.sub(r'\s+',' ',re.sub(r'[^a-z0-9]+',' ',str(x).lower())).strip()
def flag(q,rx):return bool(re.search(rx,q))
def classify(q,r):
 if flag(q,r'\b(disconnect|disconnected|reconnect|reconnection|shut off|cut off)\b'): return 'reconnection'
 if flag(q,r'\b(moving|relocating|relocation|move|transfer internet|new apartment)\b'):return 'moving'
 if flag(q,r'\b(lower internet bill|bill too high|reduce internet bill|cheaper internet|save on internet|affordable)\b'):return 'lower_bill'
 if flag(q,r'\b(vs|versus|compare|comparison|better than)\b'):return 'comparison'
 if flag(q,r'\b(deal|deals|promot|promo|coupon|discount|pricing|prices|price|cost|rates|plans|plan|package|packages)\b'):return 'plans_price'
 if flag(q,r'\b(installation|install|serviceability|available|availability|coverage|check address)\b'):return 'availability'
 if flag(q,r'\b(fiber|fibre|cable|satellite|fixed wireless|5g home|dsl)\b'):return 'technology'
 if r['target_type']=='provider':return 'provider_brand'
 if r['target_type'] in ('city','zip','state','provider_city','find'):return 'local_providers'
 return 'general_buyer'

TASK={
 'plans_price':'verified_offers_price_fees_promo_expiry_address_check; do not claim current deals without feed',
 'availability':'network_evidence_plus_address_qualification; never label ZIP presence as address availability',
 'comparison':'two_real_overlapping_providers; explain technology/speed/reach; live price only if verified',
 'reconnection':'alternatives_and_install_timing_if_verified; no unverified reconnection promises',
 'moving':'destination_location_and_install_eligibility; date/transfer terms only if sourced',
 'lower_bill':'cost_comparison_when_verified; historical plans not marketed as active savings',
 'technology':'local_technology_distinctions_and_reported_speed_ceiling_not_guaranteed_plan',
 'provider_brand':'verified_brand_operator_network_mapping_and_local_variation',
 'local_providers':'source_backed_provider_list_network_diff_neighbors_and_address_check',
 'general_buyer':'do_not_create_thin_keyword_page; serve_parent_hub_or_hold'}

original=list(csv.DictReader((R.parent/'research_inputs/Internet4ALL_Keyword_Inventory_Audited_2026-10-23.csv').open(encoding='utf-8-sig')))
assign=list(csv.DictReader((R/'reports/keyword-content/KEYWORD_TO_REAL_PAGE_INVENTORY.csv').open()))
arch=list(csv.DictReader((R.parent/'research_inputs/keyword_intent_review_10926.csv').open()))
arch_by=collections.defaultdict(list)
for a in arch:arch_by[norm(a['keyword'])].append(a)
out=[];by_cluster=collections.Counter();by_action=collections.Counter();unmapped=[];matched_norms=set()
for a in assign:
 q=norm(a['keyword']);orig=original[len(out)] if len(out)<len(original) else {}
 assert norm(orig.get('keyword',''))==q,'Source order changed: cannot silently join keyword rows'
 matches=arch_by.get(q,[]);
 if matches:matched_norms.add(q)
 cluster=classify(q,a)
 status=a['target_status'];route=a['target_route'];tag=a['evidence']
 if status=='excluded':action='EXCLUDE'
 elif status=='review':action='MANUAL_REVIEW'
 elif cluster in ('plans_price','comparison') and (not route or status!='matched'):action='RESEARCH_AND_SOURCE_REQUIRED'
 elif cluster=='plans_price':action='CONTENT_GAP_CURRENT_OFFER_REQUIRED'
 elif cluster in ('reconnection','moving','lower_bill') and route and route.startswith('/'):
  action='EXISTING_INTENT_PAGE_IMPROVE'
 elif status=='matched':action='IMPROVE_EXISTING_TARGET'
 else:action='RESEARCH_AND_SOURCE_REQUIRED'
 # Historical ad keyword volume and R9 known GSC source remain independent.
 record={'keyword':a['keyword'],'cluster':cluster,'routing_status':status,'target_page_family':a['target_type'],
   'target_route':route,'decision':action,'required_content':TASK[cluster],
   'original_33_source_matches':len(matches),'r9_historical_intents':';'.join(sorted(set(m['previous_intent'] for m in matches if m.get('previous_intent')))),
   'r9_external_check':';'.join(sorted(set(m.get('exact_query_gsc_match','') for m in matches if m.get('exact_query_gsc_match')))),
   'historical_planner_volume_not_current_demand':a['historical_volume'],
   'current_organic_demand':'NOT_VERIFIED','reason':tag}
 out.append(record);by_cluster[cluster]+=1;by_action[action]+=1
 if status=='review':unmapped.append(record)
with (REPORT/'KEYWORD_STRATEGY_ALL_10856.csv').open('w',newline='',encoding='utf-8') as f:
 w=csv.DictWriter(f,fieldnames=list(out[0]));w.writeheader();w.writerows(out)
with (REPORT/'KEYWORD_RESEARCH_AND_REVIEW_QUEUE.csv').open('w',newline='',encoding='utf-8') as f:
 w=csv.DictWriter(f,fieldnames=list(out[0]));w.writeheader();w.writerows([r for r in out if r['decision'] in ('MANUAL_REVIEW','RESEARCH_AND_SOURCE_REQUIRED','CONTENT_GAP_CURRENT_OFFER_REQUIRED')])
contracts={
 'zip':{'primary_intent':'internet providers in ZIP','data':'source-backed networks plus selected local findings','canonical':'/zip/{zip}','uniqueness':'at least one distinguishable consumer answer with numbers/links, not only ZIP substitution'},
 'city':{'primary_intent':'internet providers in city','data':'rollup of quality ZIPs and local provider-city relationships','canonical':'/internet/{state}/{city}','uniqueness':'distinct provider roster, city ZIP variation, local lead findings'},
 'provider_city':{'primary_intent':'brand internet availability in city','data':'verified brand alias + 2+ ZIP local evidence','canonical':'/internet/{state}/{city}/{brand}','uniqueness':'provider-specific geographic or technology difference'},
 'provider':{'primary_intent':'provider internet connection types and reach','data':'validated consumer brand mapping','canonical':'/providers/{brand}','uniqueness':'brand-specific technology, local market and verifiable offers'},
 'comparison':{'primary_intent':'provider A vs provider B','data':'actual overlap + network differences + source dates','canonical':'/compare/{a}-vs-{b}','uniqueness':'verified competing options; remain noindex without distinct useful content'},
 'research':{'primary_intent':'original broadband findings','data':'national research with dated datasets and methodology','canonical':'/research/{slug}','uniqueness':'evidence-driven original result, not templated city copy'},
 'intent':{'primary_intent':'moving / reduce bill / reconnect','data':'task-specific decision guidance + address lookup','canonical':'/{intent}','uniqueness':'distinct shopper decision path and sourced terms'}
}
(REPORT/'KEYWORD_TO_CONTENT_CONTRACT.json').write_text(json.dumps({'scope':'Research-grounded historical keyword planning only','page_families':contracts,'intents':TASK},indent=2))
# Preserve the source differences rather than silently discarding extra phrases.
original_norms={norm(x['keyword']) for x in original}
archive_extra=[a for a in arch if norm(a['keyword']) not in original_norms]
with (REPORT/'R9_ARCHIVED_TERMS_NOT_IN_BRICK9_KEYWORD_AUDIT.csv').open('w',newline='',encoding='utf-8') as f:
 w=csv.DictWriter(f,fieldnames=list(arch[0]));w.writeheader();w.writerows(archive_extra)
route_groups=collections.defaultdict(list)
for r in out:
 if r['target_route'] and r['routing_status']=='matched':route_groups[r['target_route']].append(r)
briefs=[]
for route,rows in sorted(route_groups.items()):
 counts=collections.Counter(x['cluster'] for x in rows)
 needs_price=any(x['decision']=='CONTENT_GAP_CURRENT_OFFER_REQUIRED' for x in rows)
 briefs.append({'route':route,'assigned_historical_terms':len(rows),'intent_clusters':dict(counts),
  'most_common_cluster':counts.most_common(1)[0][0],
  'price_offer_verification_needed':needs_price,
  'content_brief':TASK[counts.most_common(1)[0][0]],
  'keyword_examples':[x['keyword'] for x in rows[:8]],'current_demand':'UNKNOWN','publication_approval':False})
(REPORT/'ROUTE_KEYWORD_CONTENT_BRIEFS.json').write_text(json.dumps({'schema':'fin.keyword-route-briefs.v1','routes':briefs},indent=2))
result={'original_audited_rows':len(original),'brick9_assigned_rows':len(assign),'r9_keyword_rows_from_33_sources':len(arch),
        'r9_normalized_unique_terms':len(arch_by),'crossmatched_with_r9':sum(bool(arch_by.get(norm(r['keyword']))) for r in out),
        'by_keyword_cluster':by_cluster,'by_content_action':by_action,'manual_review_rows':len(unmapped),
        'existing_distinct_target_routes':len(set(r['target_route'] for r in out if r['target_route'])),
        'new_unapproved_routes_created':0,'archived_unmatched_row_count':len(archive_extra),'archived_unmatched_unique_phrases':len(set(norm(a['keyword']) for a in archive_extra)),'current_volume_verified':False,
        'why':'Original inventory and 33-source historical intent are joined, but current GSC/page-query data is not established.'}
(REPORT/'KEYWORD_INTEGRATION_AUDIT.json').write_text(json.dumps(result,indent=2))
print(json.dumps(result,indent=2))
