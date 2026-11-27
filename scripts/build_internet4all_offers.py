#!/usr/bin/env python3
"""Compile Internet4All's R13 public plan inventory and national FCC ZIP-market evidence
into compact, public, request-only Find Internet Now market-offer shards.

No compensation, payouts, internal market-ranking score, customer data, or lead data
are published. R20 is used solely to select historically researched plan IDs.
"""
from __future__ import annotations
import csv, gzip, hashlib, json, re
from pathlib import Path
from collections import defaultdict

ROOT = Path(__file__).resolve().parents[1]
F = ROOT / 'frontend'
SRC = F/'data/source-archives/internet4all/recovered-national-sources/raw'
MARKETS = F/'public/data/markets'
OUT = F/'public/data/offers'


def slug(x): return re.sub(r'[^a-z0-9]+','-',str(x or '').lower()).strip('-')

def provider_identity(network):
    """Resolve a NETWORK identity using code/data fields, not random name inclusion."""
    op = str(network.get('operator_key','')).lower()
    rep = str(network.get('reporter','')).lower()
    tech = str(network.get('technology','')).lower()
    both = op+' '+rep
    if op in ('att_air','att-internet-air'): return 'att-air'
    if op in ('att','att_fiber') or rep == 'at&t': return 'att-air' if tech in ('fixed_wireless','5g') else 'att'
    if 't-mobile' in both or op in ('0006945950','tmobile'):return 'tmobile-5g' if tech=='fixed_wireless' else 'tmobile'
    if 'metronet' in both:return 'metronet'
    if 'verizon' in both: return 'verizon'
    if 'spectrum' in both or 'charter communications' in both:return 'spectrum'
    if 'brightspeed' in both:return 'brightspeed'
    if 'frontier' in both:return 'frontier'
    if 'kinetic' in both or 'windstream' in both:return 'kinetic'
    if 'optimum' in both or 'altice' in both:return 'optimum'
    if 'altafiber' in both or 'cincinnati bell' in both:return 'altafiber'
    if 'comcast' in both or 'xfinity' in both:return 'xfinity'
    if 'starlink' in both:return 'starlink'
    for name in ('cox','wow','fidium','google-fiber','mediacom','astound','ziply','hughesnet','viasat','earthlink','lumen','sparklight','geolinks','uscellular','consolidated-communications'):
        if name.replace('-',' ') in both or name in op:return name
    return op if op and not op.isdigit() else None

approved=json.loads((SRC/'R13/public/approved_pv_catalog.json').read_text())
other=json.loads((SRC/'R13/public/other_provider_reference_catalog.json').read_text())
combined={p['provider_id']:p for p in other['providers']}
combined.update({p['provider_id']:p for p in approved['providers']})
approved_ids=set(p['provider_id'] for p in approved['providers'])
# Import exactly the approved R13 record when both snapshots exist; preserve legacy
# price-status flag for other carriers. Never implicitly set sellable/qualified.
catalog={'schema':'fin-internet4all-reference-catalog-v1','sources':{'approved':'Internet4All R13 public catalog (Oct 2026)','reference':'Internet4All archived provider catalog (2026)'},'providers':{}}
for key,p in combined.items():
    plans=[]
    for pl in p.get('plans',[]):
        price=pl.get('monthly_price')
        if not isinstance(price,(int,float)) or price <= 0:continue
        plans.append({'plan_id':str(pl['plan_id']),'name':pl.get('name') or pl['plan_id'],'download_mbps':pl.get('download_mbps'), 'price_monthly':price, 'regular_price':pl.get('regular_price'), 'promo_terms':'; '.join(pl.get('features',[])[:3])[:300], 'price_kind':pl.get('price_kind'), 'technology':pl.get('technology') or ('fiber' if 'fiber' in str(pl.get('name','')).lower() else None)})
    catalog['providers'][key]={'provider_id':key,'name':p.get('public_name',key),'price_status':p.get('price_status'),'source_basis':p.get('source_basis'),'recorded':'2026-10','plans':plans}

OUT.mkdir(exist_ok=True)
(OUT/'internet4all-catalog.json').write_text(json.dumps(catalog,separators=(',',':')),encoding='utf-8')
# R20 is internal and may contain payout_reference, payouts or scores. Keep ONLY
# ZIP + provider + plan_id from that file; NEVER put the original CSV on /public.
ranked=defaultdict(lambda:defaultdict(set))
with gzip.open(SRC/'R20/SIGNAL_R20/outputs/internal/ranked_plan_market.csv.gz','rt',newline='') as f:
 for row in csv.DictReader(f):
    zip_=row['zip'];prov=row['brand'];pid=row['plan_id']
    if len(zip_)==5 and prov in approved_ids and any(p['plan_id']==pid for p in combined[prov]['plans']):ranked[zip_][prov].add(pid)

stats=defaultdict(int);market_count=0;offer_count=0;prices_count=0
for file in sorted(MARKETS.glob('???.json')):
    obj=json.loads(file.read_text())
    output={}
    for z,market in obj.get('markets',{}).items():
        if market.get('network_data_status')!='DIRECT':continue
        per_operator={}
        for network in market.get('networks',[]):
            original_id=str(network.get('operator_key') or network.get('frn') or '')
            brand=provider_identity(network)
            if brand not in catalog['providers']:continue
            # Preserve the real FCC operator key, because ZIP page joins offers by operator ID.
            if not original_id:continue
            evidence=network.get('reported_location_count') or 0
            if not isinstance(evidence,(int,float)) or evidence<=0:continue
            tech=str(network.get('technology',''))
            key=(original_id,brand)
            old=per_operator.get(key)
            if not old or evidence>old['reported_locations']:
                per_operator[key]={'provider_id':original_id,'catalog_provider_id':brand,'technology':tech,'reported_locations':int(evidence)}
        if not per_operator:continue
        offers=[]
        for o in per_operator.values():
            brand=o['catalog_provider_id']
            plans=catalog['providers'][brand]['plans']
            # R20's market-specific shortlist wins for the R13 carriers when present.
            choice=ranked.get(z,{}).get(brand)
            if choice:plans=[p for p in plans if p['plan_id'] in choice]
            # Wireline FCC footprint cannot support a 5G plan or vice versa.
            # When technology was not captured in the archived catalog, retain as
            # historical plan examples (not a verified technology match).
            if o['technology']=='fixed_wireless':
                plans=[p for p in plans if p['technology'] in (None,'fixed_wireless','5g') and ('fiber' not in p['name'].lower())]
            elif o['technology']=='fiber':
                plans=[p for p in plans if p['technology'] in (None,'fiber')]
            if not plans:continue
            offers.append({'provider_id':o['provider_id'],'catalog_provider_id':brand,'plan_ids':[p['plan_id'] for p in plans[:9]],'fcc_zip_geography_only':True,'historical_only':True})
            prices_count+=len(plans[:9])
        if offers:output[z]={'offers':offers};market_count+=1;offer_count+=len(offers)
    if output:
        (OUT/'by-prefix').mkdir(exist_ok=True)
        (OUT/'by-prefix'/file.name).write_text(json.dumps({'schema':'fin-internet4all-market-research-v1','prefix':file.stem,'markets':output},separators=(',',':')),encoding='utf-8')
        stats['prefixes']+=1
stats.update(zip_markets=market_count,network_offers=offer_count,plan_rows=prices_count,r20_ranked_zip_count=len(ranked),catalog_providers=len(catalog['providers']),catalog_plans=sum(len(p['plans']) for p in catalog['providers'].values()))
(OUT/'COMPILE_AUDIT.json').write_text(json.dumps(dict(stats),indent=2)+'\n')
print(json.dumps(dict(stats),indent=2))
