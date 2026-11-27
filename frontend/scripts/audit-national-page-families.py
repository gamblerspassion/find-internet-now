#!/usr/bin/env python3
"""Read-only national page-family and customer navigation audit; no build/deployment."""
import csv,json,re,glob,collections,argparse
from pathlib import Path

def audit(root):
    root=Path(root); public=root/'public/data'; report=root/'reports/content-engine'/f"PAGE_INTENT_OWNERS_ALL_{json.loads((root/'reports/SEO_PUBLICATION_AUDIT.json').read_text())['totals']['allSelectedPaths']}.csv"
    with report.open(newline='') as f: rows=list(csv.DictReader(f))
    families=collections.Counter(r['family'] for r in rows)
    statuses=collections.Counter(r['publication_status'] for r in rows)
    owner_missing=sum(not r['primary_shopper_intent'].strip() for r in rows)
    sources_missing=sum(not r['distinct_evidence_or_purpose'].strip() for r in rows)
    state_data=[]; bad_links=[]; network_totals=collections.Counter()
    for f in sorted((public/'overviews/states').glob('*.json')):
        state=f.stem; overview=json.loads(f.read_text()); seo=json.loads((public/'provider-cities/seo-cities'/f.name).read_text()); approved=set(seo.get('slugs',[])); cities=overview.get('cities',[])
        bad=[{'state':state,'city':c.get('city'),'slug':c.get('slug'),'route':f"/internet/{state.lower()}/{c.get('slug')}"} for c in cities[:8] if c.get('slug') not in approved]
        bad_links.extend(bad)
        nets=overview.get('networkRollup',[]); raw=[n for n in nets if re.fullmatch(r'\d{8,12}',str(n.get('providerId','')))]
        network_totals.update({'state_network_records':len(nets),'numeric_fcc_operator_records':len(raw)})
        state_data.append({'state':state,'cities':len(cities),'approved_city_slugs':len(approved),'unapproved_hero_links':len(bad),'network_operator_records':len(nets),'numeric_operator_records':len(raw)})
    return {'source':'Current generated SEO route inventory; audit does not imply published pages','page_owner_rows':len(rows),'page_families':dict(families),'publication_statuses':dict(statuses),'missing_primary_intent':owner_missing,'missing_evidence_or_purpose':sources_missing,'state_overviews':len(state_data),'state_hero_unapproved_links_before_fix':len(bad_links),'states_affected':sum(bool(x['unapproved_hero_links']) for x in state_data),'state_network_totals':dict(network_totals),'affected_hero_links':bad_links,'per_state':state_data,'patch_changes':{'state_hero_links':'Use existing approvedStateCities for the prominent state city links','state_city_operator_rows':'Keep FCC research rows but do not link unmapped operators as retail providers','zip_buyer_comparison':'Require mapped consumer brand before ranking wired shopping choices','comparison_table':'Route verified brands to brand profiles; do not label reporting-only operators shoppable'}}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--frontend',required=True);p.add_argument('--output',required=True);a=p.parse_args();r=audit(a.frontend);Path(a.output).write_text(json.dumps(r,indent=2)+'\n');print(json.dumps({k:v for k,v in r.items() if k not in ('affected_hero_links','per_state')},indent=2))
