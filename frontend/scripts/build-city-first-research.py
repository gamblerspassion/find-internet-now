#!/usr/bin/env python3
"""Assemble city-level ZIP research from immutable FIN source markets.

Run: python scripts/build-city-first-research.py
Inputs are the canonical V1 city roster and local-page roster, not every ZIP
as an independent publishable landing page. Idempotent, no SEO approval changes.
"""
import csv, json, re
from collections import defaultdict, Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public/data'
SOURCE = ROOT / 'research_inputs/city-first-v1'
OUT = PUBLIC / 'city-research'
CITY_ROSTER = SOURCE / 'canonical-city-zips.csv'
LOCAL_ROSTER = SOURCE / 'independent-local-zips.csv'
VALID_ZIP = re.compile(r'^\d{5}$')
VALID_PATH = re.compile(r'^/internet/([a-z]{2})/([a-z0-9-]+)$')
# The source may contain enterprise and evidently anomalous speed reports
# (e.g. 100,000 Mbps fixed wireless). They stay in the immutable ZIP evidence,
# but must not be used as residential city-page *example* speed headlines.
CITY_SPEED_EXAMPLE_CEILINGS={
    'fiber':10000,'cable':10000,'fixed_wireless':2000,'satellite':1000,'dsl':1000,
}


def read_csv(path):
    with path.open(encoding='utf-8-sig', newline='') as f:
        yield from csv.DictReader(f)


def excerpt(value, limit=340):
    text = ' '.join(str(value or '').split()).strip()
    return text[:limit].rsplit(' ', 1)[0] + '…' if len(text) > limit else text



def polish_city_finding(detail, category):
    """Turn ZIP source summaries into concise shopper-facing city copy.

    Keep each numeric finding and source reference unchanged. Remove repeated
    qualification boilerplate from the *city* presentation only; original ZIP
    source files and technical measurement metadata remain untouched.
    """
    suffixes = {
      'CURRENT_NEIGHBOR_CABLE_GAP': [
        ' The figures compare each ZIP’s strongest network, not unique household coverage across all networks.',
      ],
      'CURRENT_NEIGHBOR_FIBER_GAP': [
        ' The figures compare each ZIP’s strongest network, not unique household coverage across all networks.',
      ],
      'FIBER_CABLE_REPORTED_SPEED_GAP': [
        ' These are different network reports, not speed-test results or a promise that both options are offered at one address.',
      ],
      'STATE_RELATIVE_FIBER_FOOTPRINT': [
        ' The comparison is across ZIP reports, not the percentage of all households in the state served by fiber.',
      ],
      'DSL_AND_FASTER_REPORTED_ALTERNATIVE': [
        ' These networks may serve different addresses. An address check—not the difference between maxima—determines the actual choice.',
      ],
      'MULTIGIG_NETWORK_SOURCE_CONTEXT': [
        ' That is a provider report, not confirmation of a purchasable plan at an address.',
      ],
      'SAME_NETWORK_LOCAL_TECHNOLOGY_GAP': [
        ' Coverage for one technology must not be assumed to include the other at any individual address.',
      ],
      'V11_DOWNLOAD_COMPARISON': [
        ' These are provider-reported network observations, not retail plan quotes or a guarantee at one address.',
      ],
      'SAME_PROVIDER_DIFFERENT_TECHNOLOGIES': [
        ' They are not interchangeable plans and may not be available at the same address.',
      ],
      'CURRENT_NEIGHBOR_CHOICE_GAP': [
        ' These are reporting groups, not a count of purchasable plans at an address.',
      ],
    }
    result = detail
    for tail in suffixes.get(category, []):
        result = result.replace(tail, '')
    if category == 'WIRED_CONCENTRATION':
        result = result.replace('; this is not an independent retail quality ranking.', '.')
    elif category == 'FIBER_CABLE_ASYMMETRY':
        result = result.replace('; these are network footprints, not totals for each technology.', '.')
    elif category == 'HIGH_SPEED_QUALIFICATION_GAP':
        result = result.replace('; it is not a measured performance test.', '.')
    elif category == 'WITHIN_MARKET_TECH_PATCHWORK':
        result = result.replace('; cell counts are not unique households.', '.')
    elif category == 'LOCAL_WIRED_WIRELESS_FOOTPRINT_GAP':
        result = re.sub(r' The [0-9.]+-point gap describes separate reports and not a price, shared-address choice, or combined household count\.$', '', result)
    elif category == 'FEWER_WIRED_CHOICES':
        result = result.replace('; absence from this snapshot does not establish that service cannot be ordered.', '.')
    elif category == 'LOCAL_FIBER_CABLE_FOOTPRINT_GAP':
        result = re.sub(r' The [0-9.]+-point difference is reported network reach, not a shared-address service or price comparison; check the exact address for plans\.$', '', result)
    elif category == 'DUAL_WIRED':
        result = result.replace('; this is not address qualification.', '.')
    elif category == 'DIFFERENT_REPORTED_SPEED_TIERS':
        result = result.replace(' These groups overlap; the smaller high-speed count does not mean those addresses can order a 2-Gig plan.',
                                ' The higher-speed threshold is part of the reported tier comparison.')
    elif category == 'ADJACENT_FIBER_CONTRAST':
        result = result.replace('; do not mix with the newer national snapshot.', '.')
    elif category == 'ARCHIVED_OBSERVED_CELL_TECH_MIX':
        result = result.replace(' with an uncertified observation date,', ',')
        result = result.replace(' These are map-cell observations, not shares of homes, current network availability or independent retail choices.', '')
    return result.strip()


def reading_for(zip_code, m):
    if not isinstance(m, dict) or m.get('geo_basis') != '2020_CENSUS_ZCTA':
        return None
    findings=[]
    for f in m.get('findings', []):
        if not isinstance(f,dict): continue
        fid = f.get('finding_id'); category=f.get('category'); refs=f.get('evidence_refs') or []
        summary = f.get('consumer_explanation')
        if isinstance(summary,str) and 'verify retail identities before calling them separate consumer offers' in summary:
            summary = summary.replace('verify retail identities before calling them separate consumer offers',
               'these are separately filed networks, so compare the named shopping programs above')
        # Do not promote anomalous or tiny-sample high-speed reports into
        # residential city editorial. Original ZIP records remain unchanged.
        if category == 'MULTIGIG_NETWORK_SOURCE_CONTEXT':
            metrics = f.get('measurements') or {}
            if float(metrics.get('max_mbps') or 0)>10000 or int(metrics.get('reporting_locations_2000') or 0)<10:
                continue
        if not fid or not category or not summary or not refs: continue
        findings.append({
            'id':fid, 'zip':zip_code, 'category':category,
            'headline':excerpt(f.get('headline_candidate') or f.get('question'),155),
            'detail':excerpt(summary,430),
            'period':f.get('source_period') or (m.get('source_periods') or [None])[0],
            'refs':[str(r)[:120] for r in refs[:4]],
            'score':round(float(f.get('significance_score') or 0),2),
        })
    speed_by_tech={}
    for s in m.get('speed_summary', []):
        tech=s.get('technology')
        down=s.get('reported_max_download_mbps')
        if tech not in {'fiber','cable','fixed_wireless','satellite','dsl'} or not isinstance(down,(float,int)) or not 0<down<=100000:continue
        if not s.get('reporter'):continue
        item={'zip':zip_code,'technology':tech,'reporter':excerpt(s.get('reporter'),80),
              'down_mbps':round(down,1),'up_mbps':s.get('reported_max_upload_mbps'),
              'period':(m.get('source_periods') or [None])[0]}
        existing=speed_by_tech.get(tech)
        if existing is None or down > existing['down_mbps']: speed_by_tech[tech]=item
    # These are individual reporter footprints within a Census ZCTA, NOT the
    # proportion of city residents covered by a technology.  Preserve the
    # reporter and denominator for honest side-by-side local comparisons.
    top_networks={}
    for net in m.get('networks', []):
        if not isinstance(net,dict):continue
        tech=net.get('technology')
        if tech not in {'fiber','cable','fixed_wireless','satellite','dsl'}:continue
        pct=net.get('reported_footprint_pct')
        denominator=net.get('source_location_universe')
        if not isinstance(pct,(float,int)) or not 0 <= pct <= 100:continue
        if not isinstance(denominator,(float,int)) or denominator < 100:continue
        # Tiny one-location or experimental reports should not become
        # headline percentage comparisons on a consumer city page.
        if not isinstance(net.get('reported_location_count'),(float,int)) or net['reported_location_count'] < 10:continue
        if not net.get('reporter'):continue
        profile={
            'technology':tech,'reporter':excerpt(net['reporter'],80),
            'reported_pct':round(float(pct),2),
            'reported_locations':int(net.get('reported_location_count') or 0),
            'source_location_universe':int(denominator),
            'period':net.get('source_period') or (m.get('source_periods') or [None])[0],
            'source_ref':f"FCC:{net.get('source_period') or '2025-12-31'}:ZCTA:{zip_code}",
        }
        old=top_networks.get(tech)
        if old is None or (profile['reported_pct'],profile['reported_locations']) > (old['reported_pct'],old['reported_locations']):
            top_networks[tech]=profile
    return {'findings':findings,'speeds':speed_by_tech, 'networks':top_networks,
        'direct':m.get('network_data_status') == 'DIRECT'}


def local_network_comparison(zips, readings):
    """Compare *all* associated ZIP evidence, never just five selected findings.

    All comparisons use the same technology and FCC reporting period. The
    metric is the largest *single network* reported in each ZIP, not summed
    provider coverage or a citywide household statistic.
    """
    technologies=('fiber','cable','fixed_wireless','satellite')
    profiles=[]
    for zip_code in zips:
        r=readings.get(zip_code)
        if not r:continue
        found=r.get('networks',{})
        if not found:continue
        profiles.append({'zip':zip_code, 'network_examples':{t:found[t] for t in technologies if t in found}})
    variations=[]
    technology_zip_counts={t:sum(t in p['network_examples'] for p in profiles) for t in technologies}
    for tech in technologies:
        # Only compare observations within one dated source period.
        by_period=defaultdict(list)
        for row in profiles:
            n=row['network_examples'].get(tech)
            if n and n.get('period'):by_period[n['period']].append({'zip':row['zip'],**n})
        for period,items in by_period.items():
            if len(items)<2:continue
            ordered=sorted(items,key=lambda x:(x['reported_pct'],x['zip']))
            low,high=ordered[0],ordered[-1]
            spread=round(high['reported_pct']-low['reported_pct'],2)
            if spread<8:continue
            variations.append({
                'technology':tech,'period':period,'difference_pp':spread,
                'lower':low,'higher':high,'measured_zips':len(items),
                'same_reporter':low['reporter']==high['reporter'],
                'source_refs':[low['source_ref'],high['source_ref']],
            })
    variations.sort(key=lambda x:(-x['difference_pp'], -x['measured_zips'],x['technology']))
    # Retain broad city evidence for a research table; large cities use a
    # collapsed section so navigation and commercial cards remain prominent.
    if variations:
        lead=variations[0]
        lo,hi=lead['lower'],lead['higher']
        kind={'fiber':'fiber','cable':'cable','fixed_wireless':'fixed-wireless','satellite':'satellite'}[lead['technology']]
        if lead['same_reporter']:
            summary=(f"The reported {kind} footprint for {hi['reporter']} differs between ZIP "
                     f"{lo['zip']} ({lo['reported_pct']:.1f}%) and ZIP {hi['zip']} "
                     f"({hi['reported_pct']:.1f}%), a {lead['difference_pp']:.1f}-point gap. "
                     "Compare the two ZIP-area reports below to see how local network footprints differ.")
        else:
            summary=(f"The leading reported {kind} networks differ across the city’s ZIP areas: "
                     f"{lo['reporter']} in ZIP {lo['zip']} ({lo['reported_pct']:.1f}%) versus "
                     f"{hi['reporter']} in ZIP {hi['zip']} ({hi['reported_pct']:.1f}%). "
                     "The ZIP comparison table below shows additional local network reports.")
    elif len(profiles)>=2:
        summary=(f"The source includes individual network observations for {len(profiles)} ZIP areas. "
                 "Compare each ZIP and its reported connection types in the local network table below.")
    else:
        summary=None
    return {'zip_profiles':profiles, 'comparisons':variations[:4],
            'comparison_summary':summary,'measured_zip_count':len(profiles),
            'technology_zip_counts':technology_zip_counts}


def choose_findings(zips, readings, max_count=5):
    all_items = [f for zip_code in zips if zip_code in readings for f in readings[zip_code]['findings']]
    # Select genuine research across ZIPs/categories first; do not repeat
    # same generic question five times or invent a citywide percentage.
    all_items.sort(key=lambda x:(-x['score'],x['zip'],x['category'],x['id']))
    seen_categories=set(); seen_zips=set(); selected=[]; seen_ids=set()
    for mode in (0,1,2):
        for f in all_items:
            if f['id'] in seen_ids:continue
            if mode==0 and f['category'] in seen_categories:continue
            if mode==1 and f['zip'] in seen_zips:continue
            if len(selected)>=max_count:break
            selected.append(f);seen_ids.add(f['id']);seen_categories.add(f['category']);seen_zips.add(f['zip'])
        if len(selected)>=max_count:break
    # Strip sort-only rank before publication.
    return [{k:(polish_city_finding(v, f['category']) if k=='detail' else v)
             for k,v in f.items() if k!='score'} for f in selected]


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    city_by_state=defaultdict(dict); zip_wanted=set()
    for row in read_csv(CITY_ROSTER):
        m=VALID_PATH.fullmatch(row['canonical_url'].strip())
        if not m:raise ValueError('Invalid canonical city path: '+row['canonical_url'])
        state=m.group(1).upper();slug=m.group(2)
        zip_codes=[z for z in row['residential_zips'].split('|') if VALID_ZIP.fullmatch(z)]
        if not zip_codes:raise ValueError('City has no residential ZIP: '+row['canonical_url'])
        if slug in city_by_state[state]:raise ValueError('Duplicate city: '+row['canonical_url'])
        city_by_state[state][slug]={'city':row['city'],'zips':sorted(set(zip_codes))}
        zip_wanted.update(zip_codes)
    local_zips={row['zip'] for row in read_csv(LOCAL_ROSTER) if VALID_ZIP.fullmatch(row['zip'])}
    readings={}
    for path in sorted((PUBLIC/'markets').glob('[0-9][0-9][0-9].json')):
        data=json.loads(path.read_text())
        for z,m in data.get('markets',{}).items():
            if z in zip_wanted:
                v=reading_for(z,m)
                if v: readings[z]=v
    stats=Counter(); files=[]
    for state,cities in sorted(city_by_state.items()):
        out={'schema':'fin-city-research-v1','state':state,'cities':{}}
        for slug,entry in sorted(cities.items()):
            zip_codes=entry['zips']; found=[z for z in zip_codes if z in readings]
            selected=choose_findings(zip_codes,readings,12 if len(zip_codes)>1 else 10)
            # Source-backed local previews: prioritise ZIPs with findings and
            # independent local pages, but do not link unapproved ZIP articles.
            preview=[]
            for z in zip_codes:
                research=readings.get(z,{})
                top=research.get('findings',[])
                best=sorted(top,key=lambda f:(-f['score'],f['category']))[0] if top else None
                preview.append({'zip':z,'independent':z in local_zips,
                    'headline':best['headline'] if best else None,
                    'category':best['category'] if best else None,
                    'period':best['period'] if best else None})
            preview.sort(key=lambda e:(not e['independent'],not bool(e['headline']),e['zip']))
            # Speeds are per ZIP, not fabricated averages.
            speed_items=[]
            for z in zip_codes:
                speed_items.extend(readings.get(z,{}).get('speeds',{}).values())
            excluded=sum(item['down_mbps']>CITY_SPEED_EXAMPLE_CEILINGS[item['technology']]
                         for item in speed_items)
            speed_items=[item for item in speed_items if item['down_mbps']<=CITY_SPEED_EXAMPLE_CEILINGS[item['technology']]]
            speed_items.sort(key=lambda x:(-x['down_mbps'],x['technology'],x['zip']))
            speed_picked=[]; seen_tech=set()
            for item in speed_items:
                if item['technology'] in seen_tech:continue
                speed_picked.append(item);seen_tech.add(item['technology'])
                if len(speed_picked)>=5:break
            record={'city':entry['city'],'state':state,'residential_zip_count':len(zip_codes),
                'research_zip_count':sum(bool(readings.get(z,{}).get('findings')) for z in zip_codes),
                'network_zip_count':sum(bool(readings.get(z,{}).get('direct')) for z in zip_codes),
                'lead':selected[0] if selected else None,
                'supporting':selected[1:],
                'local_areas':preview, 'local_area_count':len(preview),
                'speed_examples':speed_picked,
                'source_periods':sorted({p for p in ([f['period'] for f in selected]+[x.get('period') for x in speed_picked]) if p}),
                'research_status':'SOURCE_BACKED' if selected else 'NEEDS_SOURCE_RESEARCH'}
            # The previous city build picked only 5 findings, suppressing the
            # meaningful variation across large multi-ZIP markets. Keep this
            # complete but size-bounded network breakdown in the city record.
            comparison=local_network_comparison(zip_codes,readings)
            record.update(comparison)
            out['cities'][slug]=record
            stats['cities']+=1
            stats['city_single_zip' if len(zip_codes)==1 else 'city_multi_zip']+=1
            stats['cities_with_research' if selected else 'cities_needing_research']+=1
            stats['cities_with_speed' if speed_picked else 'cities_without_speed']+=1
            stats['city_local_zip_previews']+=len(record['local_areas'])
            stats['independent_local_preview_links']+=sum(e['independent'] for e in record['local_areas'])
            if len(zip_codes)>1:
                stats['multi_zip_with_comparison']+=bool(comparison['comparisons'])
                stats['multi_zip_without_measured_difference']+=not bool(comparison['comparisons'])
            stats['source_network_zip_profiles']+=comparison['measured_zip_count']
            stats['city_outlier_speed_rows_excluded_from_examples']+=excluded
        dst=OUT/f'{state}.json'
        dst.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
        files.append({'state':state,'cities':len(out['cities']),'bytes':dst.stat().st_size})
    stats['source_market_zips']=len(readings)
    stats['roster_zip_ids']=len(zip_wanted)
    stats['local_zip_ids']=len(local_zips)
    stats['states']=len(files)
    manifest={'schema':'fin-city-research-build-qa-v1','statistics':dict(stats),'files':files,
      'publication_note':'Generated content is source-backed; no global SEO editorial approval or redirect is applied.'}
    (OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    print(json.dumps(manifest['statistics'],indent=2))

if __name__=='__main__':build()
