#!/usr/bin/env python3
"""Flag ZIP-context clones before any named-area draft is allowed to index."""
from pathlib import Path
from collections import defaultdict,Counter
import csv,json,hashlib
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'public/data/named-local-areas'
QA=ROOT/'release-evidence/named-area-national'
rows=list(csv.DictReader((QA/'NAMED_LOCAL_AREA_SOURCE_MATCHED_DRAFTS.csv').open()))
groups=defaultdict(list)
for r in rows:
 key=(r['parent_city_url'], '|'.join(sorted(r['associated_zips'].split('|'))))
 groups[key].append(r)
q=[];status_by_url={}
for (parent,zipset),items in groups.items():
 if len(items)>1:
  for r in items:
   status_by_url[r['url']]='SAME_PARENT_AND_ZIP_EVIDENCE_AS_OTHER_NAMED_DRAFT'
   q.append({'url':r['url'],'name':r['name'],'parent_city_url':parent,'shared_zips':zipset,
     'other_same_zip_area_names':'|'.join(x['name'] for x in items if x['url']!=r['url']),
     'requirement':'INDEPENDENT_PLACE_GEOMETRY_AND_DISTINCT_EDITORIAL_EVIDENCE_BEFORE_INDEXING'})
 else:status_by_url[items[0]['url']]='SINGLE_NAME_FOR_THIS_PARENT_ZIP_SET_NOT_GEOGRAPHY_APPROVED'
# Persist per-page QA state in page payload, without promoting any page.
count=Counter()
for p in (DATA/'by-city').glob('*/*.json'):
 j=json.loads(p.read_text())
 for a in j['areas'].values():
  a['originalityStatus']=status_by_url[a['url']]
  a['sourceEvidenceNotSufficientForUniqueNeighborhoodArticle']=a['originalityStatus'].startswith('SAME_PARENT')
  count[a['originalityStatus']]+=1
 p.write_text(json.dumps(j,ensure_ascii=False,separators=(',',':'))+'\n')
assert sum(count.values())==len(rows)
with (QA/'NAMED_AREA_SAME_ZIP_CONTEXT_ORIGINALITY_REVIEW.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=q[0]);w.writeheader();w.writerows(q)
report={'total_named_drafts':len(rows),'parent_city_plus_ZIP_context_groups':len(groups),
 'rows_in_duplicated_context_groups':len(q),'excess_rows_beyond_one_per_shared_ZIP_context':len(rows)-len(groups),
 'duplicated_context_group_count':sum(len(v)>1 for v in groups.values()),
 'single_name_context_rows':count['SINGLE_NAME_FOR_THIS_PARENT_ZIP_SET_NOT_GEOGRAPHY_APPROVED'],
 'verified_neighborhood_geographic_identities':0,'ready_for_indexing':0,
 'decision':'Do not auto-canonicalize unrelated real neighborhood names to one random group member. First verify geometry and independent facts, then retain distinct pages, consolidate, or city-anchor.'}
(QA/'NAMED_AREA_ORIGINALITY_GATE.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
