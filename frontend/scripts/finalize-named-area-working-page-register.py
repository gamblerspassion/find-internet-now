#!/usr/bin/env python3
"""Build exact *draft* URL count, preserving uncertain geographic identity and noindex gates."""
from pathlib import Path
from collections import Counter
import csv,json
ROOT=Path(__file__).resolve().parents[1]
QA=ROOT/'release-evidence/named-area-national'
with (QA/'NAMED_AREA_CENSUS_PLACE_IDENTITY_REVIEW.csv').open() as f:
 census={r['url']:r for r in csv.DictReader(f)}
source=QA/'SITE_PAGE_COUNT_WORKING_REGISTER.csv'
output=[];counts=Counter()
with source.open() as f:
 for r in csv.DictReader(f):
  old=r['page_family'];url=r['canonical_url']; c=census.get(url)
  if c:
   new='POTENTIAL_SEPARATE_CENSUS_TOWN_OR_SUBURB_DRAFT' if c['census_place_geoids'] else 'UNVERIFIED_NAMED_NEIGHBORHOOD_DRAFT'
   gate='NOINDEX_CENSUS_PLACE_CANONICAL_REVIEW' if c['census_place_geoids'] else 'NOINDEX_NEIGHBORHOOD_GEOMETRY_ORIGINALITY_REVIEW'
  elif old=='LOCAL_ZIP_DETAIL':new='RETAINED_DIFFERENTIATED_ZIP_LOCAL_REPORT';gate='SOURCE_APPROVED_NOT_NEW_BROWSER_QA'
  else:new=old.upper() if old else 'EXISTING_REFERENCE';gate='ORIGINAL_V1_INDEX_REVIEW'
  output.append({'url':url,'working_page_type':new,'previous_page_family':old,'publication_gate':gate,
    'named_area_census_2020_place_geoids':c['census_place_geoids'] if c else '',
    'name_case':'PLACE_IDENTITY_VS_NEIGHBORHOOD_PENDING' if c else ''})
  counts[new]+=1
assert len(output)==44416 and len({r['url'] for r in output})==len(output)
assert counts['POTENTIAL_SEPARATE_CENSUS_TOWN_OR_SUBURB_DRAFT']==567
assert counts['UNVERIFIED_NAMED_NEIGHBORHOOD_DRAFT']==6287
assert counts['RETAINED_DIFFERENTIATED_ZIP_LOCAL_REPORT']==3645
with (QA/'WORKING_44416_PAGE_REGISTER_WITH_PLACE_TYPE_GATES.csv').open('w',newline='',encoding='utf8') as f:
 w=csv.DictWriter(f,fieldnames=list(output[0]));w.writeheader();w.writerows(output)
report={'source_status':'EXACT_WORKING_DRAFT_URL_REGISTER_NOT_FINAL_PUBLISHED_SEO_COUNT',
'working_url_total':len(output),'pages_by_type':dict(counts),
'proposed_top_line':{'existing_cities_suburbs':26702,'potential_separate_census_places':567,'unverified_named_local_areas':6287,'residual_distinct_zip_reports':3645,'other_existing_pages':7215},
'legacy_32488_seo_zip_audit':'ORIGINAL_32488_ZIP_SEO_MIGRATION_AUDIT.json',
'geographic_integrity':'567 proposed child named-place drafts match actual separate 2020 Census PLACE names; 6,287 have not matched Census PLACE names, which does not make them verified neighborhoods. Current draft URLs not production canonical URLs.',
'publishing_rule':'No named local draft may enter the public sitemap until geographic identity, distinctive content, and commercial offer scope are verified. Do not use the 44,416 figure as a proven final index count.'}
(QA/'44_416_DRAFT_PAGE_COUNT_WITH_GEOGRAPHY_GATES.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
if __name__=='__main__': pass
