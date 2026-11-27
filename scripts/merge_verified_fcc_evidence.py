#!/usr/bin/env python3
"""Idempotently add November 23 FCC wired-gigabit evidence to existing FIN partner candidates.

Run from anywhere: python scripts/merge_verified_fcc_evidence.py
This intentionally does NOT change who is featured, program territory, checkout links, or prices.
2025-12 FCC state-ZCTA geography is research, NOT address qualification or dealer approval.
"""
from __future__ import annotations
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'research_inputs' / 'verified-partner-fcc-2026-11-23'
SHARDS = ROOT / 'frontend' / 'public' / 'data' / 'commercial-candidates'
PATCH = DATA / 'FIN_NON_VERIZON_MISSING_GIG_EVIDENCE_808_SOURCE_PATCH.csv'
UNVERIFIED = DATA / 'FIN_GIG_SPEED_UNVERIFIED_SITE_CANDIDATES_171.csv'
EXPECTED = {'kinetic': 295, 't-mobile-fiber': 290, 'frontier': 72,
            'att-fiber': 68, 'brightspeed': 38, 'xfinity': 33, 'optimum': 12}
REQUIRED = {'program','provider','state','zip','fcc_1g_reported_locations',
 'fcc_2g_reported_locations','fcc_1g_reported_pct','fcc_max_down_mbps',
 'recommended_evidence_action','current_site_candidate_unchanged',
 'rank_unchanged','sales_territory_unchanged'}

def read_rows(path):
    with path.open(newline='', encoding='utf-8-sig') as f:
        reader = csv.DictReader(f)
        if not REQUIRED.issubset(set(reader.fieldnames or [])):
            raise ValueError(f'Invalid patch schema: {path}')
        return list(reader)

def key(row): return (row['provider'], row['state'], row['zip'])

def validate(row):
    if row['program'] not in EXPECTED: raise ValueError(f'Not an expected wired partner: {row}')
    if len(row['zip']) != 5 or not row['zip'].isdigit(): raise ValueError(f'Invalid ZIP: {row}')
    if len(row['state']) != 2 or not row['state'].isalpha(): raise ValueError(f'Invalid state: {row}')
    if any(row[k] != 'YES' for k in ('current_site_candidate_unchanged','rank_unchanged','sales_territory_unchanged')):
        raise ValueError(f'Unexpected authorization/route flag: {row}')
    if row['recommended_evidence_action'] != 'ADD_FCC_WIRED_GIG_NETWORK_EVIDENCE_WITHOUT_CHANGING_SALES_ROUTE':
        raise ValueError(f'Unexpected action: {row}')
    n1 = int(row['fcc_1g_reported_locations']); n2 = int(row['fcc_2g_reported_locations'])
    pct = float(row['fcc_1g_reported_pct']); speed = float(row['fcc_max_down_mbps'])
    if n1 < 1 or not (0 <= n2 <= n1) or not (0 < pct <= 100) or speed < 1000:
        raise ValueError(f'Non-gigabit/wrong metrics: {row}')
    return n1,n2,pct,speed

def evidence(row):
    n1,n2,pct,speed = validate(row)
    return {
      'reported_location_count_1g': n1,
      'reported_location_count_2g': n2,
      'pct_reported_locations_1g': pct,
      'max_advertised_download_mbps': speed,
      'reported_technology': 'FCC_wired_fiber_or_cable_40_50',
      'geography': '2020_CENSUS_ZCTA_APPROX',
      'data_period': '2025-12-31',
      'source': 'STANCE_FCC_GIGABIT_PROVIDER_ZCTA_NATIONAL.csv',
      'address_qualified': False,
      'sales_authorized_by_fcc': False,
    }

def main():
    patch=read_rows(PATCH); review=read_rows(UNVERIFIED)
    counts=Counter(r['program'] for r in patch)
    if dict(counts) != EXPECTED or len(patch) != 808: raise ValueError(f'Unexpected patch totals: {counts}')
    if len(review) != 171 or any(r['program'] != 't-mobile-fiber' for r in review):
        raise ValueError('Unexpected 171-review queue')
    patch_keys = [key(r) for r in patch]
    review_keys = [key(r) for r in review]
    if len(set(patch_keys)) != 808 or len(set(review_keys)) != 171 or set(patch_keys)&set(review_keys):
        raise ValueError('Duplicate or overlapping evidence/review keys')
    grouped=defaultdict(dict)
    for r in patch:
        validate(r)
        grouped[r['zip'][:3]][key(r)]=r
    reviews_by_prefix=defaultdict(set)
    for r in review: reviews_by_prefix[r['zip'][:3]].add(key(r))
    modified=[]; touched=Counter(); unchanged=Counter()
    for prefix in sorted(set(grouped)|set(reviews_by_prefix)):
        fname=SHARDS / f'{prefix}.json'
        if not fname.is_file(): raise ValueError(f'Missing commercial shard: {fname}')
        original=json.loads(fname.read_text(encoding='utf-8'))
        if original.get('schema')!='fin-commercial-candidates-v1': raise ValueError('Unknown commercial schema')
        targets=grouped.get(prefix,{})
        review_set=reviews_by_prefix.get(prefix,set())
        found=set(); seen_review=set(); changed_this_prefix=0
        for zip_,m in original['markets'].items():
            for c in m['candidates']:
                k=(c['provider'],m['state'],zip_)
                if k in targets:
                    if k in found: raise ValueError(f'Duplicate matching candidate: {k}')
                    found.add(k)
                    payload=evidence(targets[k])
                    if 'fcc_wired_1g_evidence' in c:
                        if c['fcc_wired_1g_evidence'] != payload:
                            raise ValueError(f'Conflicting existing FCC evidence: {k}')
                        unchanged[c['provider']]+=1
                    else:
                        c['fcc_wired_1g_evidence']=payload
                        touched[c['provider']]+=1
                        changed_this_prefix+=1
                if k in review_set:
                    if k in seen_review: raise ValueError(f'Duplicate reviewed candidate: {k}')
                    if 'fcc_wired_1g_evidence' in c:
                        raise ValueError(f'Unverified 1G candidate carries matched evidence: {k}')
                    seen_review.add(k)
        if found!=set(targets): raise ValueError(f'Patch target ZIP/provider/state not found in {fname}: {set(targets)-found}')
        if seen_review!=review_set: raise ValueError(f'Review target missing from {fname}: {review_set-seen_review}')
        if changed_this_prefix:
            fname.write_text(json.dumps(original, ensure_ascii=False, separators=(',',':')), encoding='utf-8')
            modified.append(str(fname.relative_to(ROOT)))
    if sum(touched.values()) + sum(unchanged.values()) != 808: raise ValueError('Not all 808 patch targets accounted for')
    print(json.dumps({'total_patch_targets':808,'newly_updated':sum(touched.values()),
     'already_present':sum(unchanged.values()),'strict_1g_unverified_unchanged':171,
     'changed_shard_files':len(modified),'newly_updated_by_provider':dict(touched)},indent=2))
    return modified

if __name__=='__main__': main()
