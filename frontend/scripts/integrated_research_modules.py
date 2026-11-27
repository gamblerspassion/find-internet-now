"""Independent, source-bounded customer-comparison candidates for Brick11.

No new source snapshots or household counts. Archived R36/H3 data are a
separately labeled background study; current FCC network/speed values come
from the same market release. Never mix their percentages into one total.
"""
import collections, hashlib, json, statistics

def fid(z,category,values):
 raw=json.dumps([z,category,values],sort_keys=True,default=str).encode()
 return 'fi_'+hashlib.sha256(raw).hexdigest()[:14]

def result(z, category, module, family, question, explanation, measurements, refs, score, period, scope, chart='comparison',article=None):
 if not refs or not any(isinstance(v,(int,float)) for v in measurements.values()):return None
 return dict(category=category,headline_candidate=question,question=question,significance_score=round(score,1),consumer_explanation=explanation,measurements=measurements,evidence_source=scope,scope=scope,chart=chart,source_period=period,consumer_question_family=family,finding_id=fid(z,category,measurements),selection_status='source_bridge_candidate',evidence_refs=list(dict.fromkeys(refs)),research_module=module,related_research=article)

def source_facts(bridge,z):
 row=bridge.get(z,{});return row.get('r36',{}),row

def make_candidates(market,bridge,state_fiber):
 z=market['zip'];periods=market.get('source_periods') or []
 if market.get('network_data_status')!='DIRECT' or len(periods)!=1:return [],{'excluded_not_comparable_direct_market_release':1}
 period=periods[0];refs=[f'FCC:{period}:ZCTA:{z}'];data=market.get('networks',[])
 # Same release and recognizable provider/operator identifiers; raw numeric FRNs
 # are not treated as independent consumer brands.
 nets=[n for n in data if n.get('source_period')==period and isinstance(n.get('reported_footprint_pct'),(int,float)) and n.get('operator_key') and not str(n['operator_key']).isdigit()]
 groups=collections.defaultdict(list)
 for n in nets:groups[n['operator_key']].append(n)
 wired=[]
 for k,v in groups.items():
  w=[n for n in v if n['technology'] in ('fiber','cable','dsl')]
  if w:
   best=max(w,key=lambda n:n['reported_footprint_pct']);wired.append((k,best))
 wired.sort(key=lambda p:-p[1]['reported_footprint_pct'])
 out=[];audit=collections.Counter();R='FCC-reported ZIP-area network records; not address-qualified retail availability'
 def add(x):
  if x:out.append(x);audit[x['research_module']]+=1
 # Local technology reach is a different consumer question from the widest
 # advertised speed. Only compare directly reported, same-release ZCTA shares
 # with an identical source-location denominator and verified consumer brands.
 # Never add footprints: the same location may be counted by multiple networks.
 def compatible(a,b):
  da=a.get('source_location_universe');db=b.get('source_location_universe')
  return (a.get('source_period')==period==b.get('source_period')
          and isinstance(da,int) and da>0 and da==db
          and a.get('reporting_basis')==b.get('reporting_basis')
          and isinstance(a.get('reported_footprint_pct'),(int,float))
          and isinstance(b.get('reported_footprint_pct'),(int,float)))
 def pct(n):return round(n['reported_footprint_pct'],2)
 # Highest consumer-mapped fiber and cable network reports, not unidentified
 # numeric FRNs or any assumed address-eligible retail choices.
 fibers=sorted((n for n in nets if n['technology']=='fiber'),key=lambda n:-pct(n))
 cables=sorted((n for n in nets if n['technology']=='cable'),key=lambda n:-pct(n))
 cross=next(((f,c) for f in fibers for c in cables
             if f['operator_key']!=c['operator_key'] and compatible(f,c)
             and min(pct(f),pct(c))>=10 and max(pct(f),pct(c))>=40
             and abs(pct(f)-pct(c))>=10),None)
 if cross:
  f,c=cross;gap=abs(pct(f)-pct(c));winner=f if pct(f)>pct(c) else c
  add(result(z,'LOCAL_FIBER_CABLE_FOOTPRINT_GAP','NET03','network',
   'Which fiber and cable networks have different reported local reach?',
   f"{f['reporter']}'s fiber report covers {pct(f):.1f}% of locations in this ZIP-area report, while {c['reporter']}'s cable report covers {pct(c):.1f}%. The {gap:.1f}-point difference is reported network reach, not a shared-address service or price comparison; check the exact address for plans.",
   {'fiber_network':f['operator_key'],'fiber_pct':pct(f),'cable_network':c['operator_key'],
    'cable_pct':pct(c),'difference_pp':round(gap,2),'source_universe':f['source_location_universe']},
   refs,64+min(gap/5,12),period,R,'local_footprint','fiber-vs-cable-zip-footprint-comparison'))
 # A brand's reporting across technologies is not proof of one address having
 # both. Large local differences can still give buyers a useful next question.
 candidates=[]
 for key,group in sorted(groups.items()):
  for major,minor in [('cable','fiber'),('dsl','fiber'),('fiber','dsl')]:
   for a in group:
    for b in group:
     if a['technology']!=major or b['technology']!=minor or not compatible(a,b):continue
     gap=abs(pct(a)-pct(b))
     if max(pct(a),pct(b))>=45 and min(pct(a),pct(b))>=2 and gap>=20:
      candidates.append((gap,key,a,b))
 if candidates:
  gap,key,a,b=max(candidates,key=lambda x:x[0])
  add(result(z,'SAME_NETWORK_LOCAL_TECHNOLOGY_GAP','NET08','network',
   'Does this provider report the same reach for different connection types?',
   f"{a['reporter']} reports {pct(a):.1f}% of reported locations in this ZIP for {a['technology'].replace('_',' ')} and {pct(b):.1f}% for {b['technology'].replace('_',' ')}—a {gap:.1f}-point difference. Coverage for one technology must not be assumed to include the other at any individual address.",
   {'network':key,'technology_a':a['technology'],'pct_a':pct(a),
    'technology_b':b['technology'],'pct_b':pct(b),'difference_pp':round(gap,2),
    'source_universe':a['source_location_universe']},
   refs,59+min(gap/5,12),period,R,'local_technology_reach','fiber-vs-cable-zip-footprint-comparison'))
 # Wired and fixed-wireless source footprints provide an additional *alternative*
 # question, without claiming overlap or summing served homes.
 wireless=sorted((n for n in nets if n['technology']=='fixed_wireless'),key=lambda n:-pct(n))
 allwired=sorted((n for n in nets if n['technology'] in ('fiber','cable')),key=lambda n:-pct(n))
 alt=next(((w,n) for w in wireless for n in allwired
           if w['operator_key']!=n['operator_key'] and compatible(w,n)
           and min(pct(w),pct(n))>=15 and abs(pct(w)-pct(n))>=25),None)
 if alt:
  w,n=alt;gap=abs(pct(w)-pct(n))
  add(result(z,'LOCAL_WIRED_WIRELESS_FOOTPRINT_GAP','NET09','alternatives',
   'How do fixed-wireless and wired network footprints compare locally?',
   f"The local provider records show {w['reporter']} fixed wireless at {pct(w):.1f}% and {n['reporter']} {n['technology'].replace('_',' ')} at {pct(n):.1f}%. The {gap:.1f}-point gap describes separate reports and not a price, shared-address choice, or combined household count.",
   {'wireless_network':w['operator_key'],'wireless_pct':pct(w),'wired_network':n['operator_key'],
    'wired_technology':n['technology'],'wired_pct':pct(n),'difference_pp':round(gap,2),
    'source_universe':w['source_location_universe']},
   refs,57+min(gap/6,13),period,R,'technology_alternatives','fixed-wireless-and-wired-internet-alternatives'))
 if wired:
  top=wired[0]
  for challenger in wired[1:]:
   top_pct=top[1]['reported_footprint_pct'];small=challenger[1]['reported_footprint_pct'];gap=top_pct-small
   if top_pct>=65 and 5<=small<=60 and gap>=30:
    add(result(z,'SMALL_WIRED_CHALLENGER','NET06','network',
     'Is there a smaller wired-network alternative?',
     f"{challenger[1]['reporter']} has a smaller reported {challenger[1]['technology'].replace('_',' ')} footprint ({small:.1f}%) than {top[1]['reporter']} ({top_pct:.1f}%) in this ZIP-area source. A smaller reported footprint can still mean service at some addresses; check yours before choosing.",
     {'network_a':top[0],'pct_a':round(top_pct,1),'network_b':challenger[0],'pct_b':round(small,1),'difference_pp':round(gap,1)},refs,55+min(gap/5,15),period,R,article='meaningful-wired-network-competition'))
    break
 for k,v in sorted(groups.items()):
  types=sorted(set(n['technology'] for n in v if n['technology'] not in ('satellite',)))
  if len(types)>=2 and ('fiber' in types or 'cable' in types):
   name=next((n['reporter'] for n in v if n['technology']=='fiber'),v[0]['reporter'])
   add(result(z,'SAME_PROVIDER_DIFFERENT_TECHNOLOGIES','NET08','network',
    'Does one network report more than one connection type?',
    f"{name} reports more than one connection technology in this ZIP-area research ({', '.join(types).replace('_',' ')}). They are not interchangeable plans and may not be available at the same address.",
    {'network':k,'technology_count':len(types),'technologies':types},refs,52+min(6,len(types)*2),period,R,article='fiber-vs-cable-zip-footprint-comparison'))
   break
 # Source V11 per provider + technology: counts are overlapping reported locations,
 # not separate homes and not an advertised retail plan ladder.
 speeds=[s for s in market.get('speed_summary',[]) if s.get('reported_max_download_mbps') is not None and '2025' in str(s.get('period','')) and s.get('source')]
 valid_speeds=[s for s in speeds if s.get('technology') in ('fiber','cable','dsl','fixed_wireless')]
 if valid_speeds:
  for s in sorted(valid_speeds,key=lambda x:-(x.get('reported_max_download_mbps') or 0)):
   t=s.get('speed_tier_reporting_locations') or {};a=int(t.get('1000') or 0);b=int(t.get('2000') or 0);denom=int(s.get('source_reported_locations') or 0)
   if a>=100 and 0<b<a and denom>=a and (a-b)>=max(50, a*.1):
    add(result(z,'DIFFERENT_REPORTED_SPEED_TIERS','SPD21','speed',
     'Does the top reported speed tier cover the same locations?',
     f"For {s['reporter']}'s {s['technology'].replace('_',' ')} network, FCC speed records show {a:,} source locations reported at the 1,000 Mbps threshold and {b:,} at 2,000 Mbps. These groups overlap; the smaller high-speed count does not mean those addresses can order a 2-Gig plan.",
     {'network':s['reporter'],'mbps_1000_locations':a,'mbps_2000_locations':b,'source_network_locations':denom},
     [f"V11:{period}:{z}:{s['source']}"],62,period,'FCC V11 provider-by-technology advertised-speed thresholds','speed_tiers','fifty-six-jurisdiction-reported-gigabit-speed-ceilings'))
    break
  bytech={}
  for s in valid_speeds:
   tech=s['technology'];v=s['reported_max_download_mbps']
   if tech not in bytech or v>bytech[tech]['reported_max_download_mbps']:bytech[tech]=s
  if 'fiber' in bytech and 'cable' in bytech:
   f,c=bytech['fiber'],bytech['cable'];fv=f['reported_max_download_mbps'];cv=c['reported_max_download_mbps'];gap=abs(fv-cv)
   if max(fv,cv)>=500 and gap>=300 and max(fv,cv)/max(min(fv,cv),1)>=1.5:
    add(result(z,'FIBER_CABLE_REPORTED_SPEED_GAP','SPD25','speed',
     'How do reported fiber and cable speed ceilings differ?',
     f"The ZIP-area speed source lists a fiber network's advertised maximum as {fv:,.0f} Mbps ({f['reporter']}) and a cable network's as {cv:,.0f} Mbps ({c['reporter']}). These are different network reports, not speed-test results or a promise that both options are offered at one address.",
     {'fiber_mbps':fv,'cable_mbps':cv,'fiber_reporter':f['reporter'],'cable_reporter':c['reporter'],'difference_mbps':gap},
     [f"V11:{period}:{z}:{f['source']}",f"V11:{period}:{z}:{c['source']}"],65+min(15,gap/500),period,'FCC V11 reported maximum speeds by technology','speed_comparison','fifty-six-jurisdiction-reported-gigabit-speed-ceilings'))
  high=[s for s in valid_speeds if s['reported_max_download_mbps']>=2000 and int((s.get('speed_tier_reporting_locations') or {}).get('2000') or 0)>0]
  if high:
   s=max(high,key=lambda s:s['reported_max_download_mbps']);num=int(s['speed_tier_reporting_locations']['2000'])
   add(result(z,'MULTIGIG_NETWORK_SOURCE_CONTEXT','SPD26','speed',
    'Is multi-gigabit speed reported in this ZIP?',
    f"{s['reporter']} reports an advertised {s['reported_max_download_mbps']:,.0f} Mbps ceiling for its {s['technology'].replace('_',' ')} network, with {num:,} source locations appearing in the 2,000 Mbps threshold. That is a provider report, not confirmation of a purchasable plan at an address.",
    {'network':s['reporter'],'max_mbps':s['reported_max_download_mbps'],'reporting_locations_2000':num},
    [f"V11:{period}:{z}:{s['source']}"],53+min(18,s['reported_max_download_mbps']/500),period,'FCC V11 advertised speed-tier reporting','speed_tiers','fifty-six-jurisdiction-reported-gigabit-speed-ceilings'))
  slow=[s for s in valid_speeds if s['technology']=='dsl' and 0<s['reported_max_download_mbps']<100]
  alt=[s for s in valid_speeds if s['technology'] in ('fiber','cable','fixed_wireless') and s['reported_max_download_mbps']>=300]
  if slow and alt:
   s=max(slow,key=lambda x:x['reported_max_download_mbps']);f=max(alt,key=lambda x:x['reported_max_download_mbps']);
   add(result(z,'DSL_AND_FASTER_REPORTED_ALTERNATIVE','SPD29','alternatives',
    'What should customers compare where DSL is still reported?',
    f"{s['reporter']} reports a DSL maximum of {s['reported_max_download_mbps']:,.0f} Mbps in this ZIP-area source; {f['reporter']} reports a {f['technology'].replace('_',' ')} network maximum of {f['reported_max_download_mbps']:,.0f} Mbps. These networks may serve different addresses. An address check—not the difference between maxima—determines the actual choice.",
    {'slow_network':s['reporter'],'dsl_mbps':s['reported_max_download_mbps'],'alternative_network':f['reporter'],'alternative_mbps':f['reported_max_download_mbps']},
    [f"V11:{period}:{z}:{s['source']}",f"V11:{period}:{z}:{f['source']}"],61,period,'FCC V11 provider-technology advertised speed ceilings','speed_comparison','fixed-wireless-and-wired-internet-alternatives'))
 # State-relative original comparison uses same-source ZIP samples, no FCC household
 # totals summed across overlapping brands.
 state=market.get('state');fiber=[n['reported_footprint_pct'] for n in nets if n['technology']=='fiber']
 cohort=state_fiber.get(state,[])
 if fiber and len(cohort)>=50:
  top=max(fiber);less=sum(p<top for p in cohort);percentile=round(100*less/len(cohort),1);median=round(statistics.median(cohort),1)
  if (percentile>=90 or percentile<=10) and abs(top-median)>=20:
   add(result(z,'STATE_RELATIVE_FIBER_FOOTPRINT','GEO19','geography',
    'How does this ZIP compare with other ZIP areas in the state?',
    f"The largest single fiber-network footprint reported in this ZIP is {top:.1f}%, versus a {median:.1f}% median of the largest reported fiber footprints among {len(cohort):,} source ZIP areas in {state}. The comparison is across ZIP reports, not the percentage of all households in the state served by fiber.",
    {'zip_max_single_fiber_pct':round(top,1),'state_median_max_single_fiber_pct':median,'state_zip_sample_count':len(cohort),'zip_percentile_of_state_sample':percentile},
    refs,59+min(abs(top-median)/4,15),period,'Same-release FCC ZIP-area network footprints; median across direct ZIPs','state_comparison','fiber-vs-cable-zip-footprint-comparison'))
 r,sp=source_facts(bridge,z);a=r.get('share_of_observed_h3_cells_reporting_fiber');b=r.get('share_observed_h3_cells_with_cable_not_fiber')
 # This genuinely different archived period is never treated as current FCC
 # address availability or combined arithmetically with current network reach.
 if a and b and a.get('denominator')==b.get('denominator') and (a.get('denominator') or 0)>=20 and 10<=a['value']<=90 and b['value']>=10:
  count=int(a['denominator']);
  add(result(z,'ARCHIVED_OBSERVED_CELL_TECH_MIX','GEO15','archived_spatial',
   'Did the archived network-cell source show differing connection types nearby?',
   f"In an archived FCC cell-level research source with an uncertified observation date, {a['value']:.1f}% of {count:,} observed map cells reported fiber and {b['value']:.1f}% reported cable without fiber. These are map-cell observations, not shares of homes, current network availability or independent retail choices.",
   {'fiber_cell_pct':a['value'],'cable_without_fiber_cell_pct':b['value'],'observed_cells':count},
   [a['id'],b['id']],45+min(10,b['value']/5),'archived R25; reporting date unverified','Original R36 Research60 FCC H3 source archive; percentages of observed cells only','map_cell_comparison','broadband-differences-across-neighboring-zips'))
 # Actual R35 border membership can independently verify the market's already-
 # selected neighborhood claims; absence is a provenance hold, not deletion.
 if sp:
  borders={n[0] for n in sp.get('borders',[])};listed={n.get('zip') for n in market.get('official_border_peers',[])}
  if listed and not listed.issubset(borders):audit['R35_BORDER_MISMATCH']+=1
  elif listed:audit['R35_BORDER_MATCH']+=1
 return out,dict(audit)

def state_fiber_cohorts(market_shards):
 out=collections.defaultdict(list)
 for shard in market_shards:
  for m in shard.values():
   if m.get('network_data_status')!='DIRECT' or m.get('source_periods')!=['2025-12-31']:continue
   vs=[n['reported_footprint_pct'] for n in m.get('networks',[]) if n.get('technology')=='fiber' and n.get('source_period')=='2025-12-31' and isinstance(n.get('reported_footprint_pct'),(int,float))]
   if vs:out[m['state']].append(max(vs))
 return dict(out)
