#!/usr/bin/env python3
"""Rank all current five-family SEO candidates primarily by real market coverage.

Market/page priority is independent of the owner's provider display order.
"""
from pathlib import Path
import csv,collections,json
R=Path(__file__).resolve().parents[1];OUT=R/'reports/full-page-uniqueness';q=OUT/'ALL_PAGE_FAMILIES_COVERAGE_AND_UNIQUENESS.csv'
rows=list(csv.DictReader(q.open()))
fields=['coverage_rank','family','path','state','city','zip','brand','strongest_brand','coverage_pct','coverage_band','provider_count_25pct','provider_count_75pct','direct_zip_count','source_fact_blocks','comparison_blocks','nearest_content_similarity','nearest_peer','uniqueness_review','publication_decision']
score=lambda r:(-float(r['coverage_pct']),-int(r['provider_count_75pct']),-int(r['provider_count_25pct']),-int(r['source_fact_blocks']),-int(r['direct_zip_count']),r['path'])
outputs={}
for family in ['zip','city','provider_city','provider_state']:
 selected=sorted((r for r in rows if r['family']==family),key=score)
 name={'zip':'ZIP_PAGES_RANKED_BY_COVERAGE.csv','city':'CITY_PAGES_RANKED_BY_COVERAGE.csv','provider_city':'PROVIDER_CITY_PAGES_RANKED_BY_COVERAGE.csv','provider_state':'PROVIDER_STATE_PAGES_RANKED_BY_COVERAGE.csv'}[family]
 with (OUT/name).open('w',newline='') as fp:
  w=csv.DictWriter(fp,fieldnames=fields);w.writeheader()
  for i,r in enumerate(selected,1):w.writerow({**{k:r.get(k,'') for k in fields},'coverage_rank':i})
 outputs[family]={'count':len(selected),'name':name,'top_five':[{'path':r['path'],'coverage_pct':r['coverage_pct'],'strongest_brand':r['strongest_brand']} for r in selected[:5]]}
with (OUT/'PUBLICATION_COVERAGE_RANKING_SUMMARY.json').open('w') as fp:json.dump({'schema':'fin.national-coverage-publishing-priority.v1','source':'Current 2026-11-17 source-content audit','ranking':'Within each geographic page family: descending strongest marketed terrestrial-provider coverage percentage, then 75%-covered provider count, 25%-covered provider count, distinct local facts and number of direct ZIPs. Provider display order is never altered.','families':outputs},fp,indent=2)
print(json.dumps(outputs,indent=2))
