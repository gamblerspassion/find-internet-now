#!/usr/bin/env python3
"""Propagate reviewed 2025 Census-place identity to directory, name, and ZIP search.

Preserves old URL rows/ZIP research; does not activate redirects/indexing or
misstate historical ZIPs as municipality-wide coverage.
"""
import json,csv,collections
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];SRC=ROOT/'public/data/named-local-areas';REP=ROOT/'release-evidence/phase1-national/567-2025-census-place-recheck'
rows=list(csv.DictReader((REP/'FIN_567_CENSUS_2025_CITY_IDENTITY_DECISIONS.csv').open()))
wanted={r['source_url']:r for r in rows};assert len(wanted)==567
verified={r['source_url']:r for r in rows if r['official_map_verified']=='YES'}
assert len(verified)==566
updates=collections.Counter();modified=set();seen=collections.defaultdict(set)
for family in ('state-city-index','search-initial','zip-candidate-index'):
 for file in sorted((SRC/family).glob('*.json')):
  doc=json.loads(file.read_text());modified_here=False
  def visit(rec):
   global modified_here
   url=rec.get('url');r=wanted.get(url)
   if not r:return False
   seen[family].add(url)
   is_place=url in verified
   rec['phase1SeparateCensusPlace']=is_place
   rec['phase1HistoricalMergedCommunity']=r['result']=='FORMER_BETHEL_HEIGHTS_CONSOLIDATED_INTO_SPRINGDALE_2020'
   rec['phase1CurrentMunicipality']='Springdale' if rec['phase1HistoricalMergedCommunity'] else ''
   rec['phase1CensusPlace2025Geoid']=r['official_2025_place_geoid'] if is_place else ''
   rec['phase1CensusPlaceSourcePointAgreement']=r['result']
   rec['phase1IdentityStatus']='CONFIRMED_2025_CENSUS_PLACE_NOT_PARENT_CITY_NEIGHBORHOOD' if is_place else 'FORMER_MUNICIPALITY_CONSOLIDATED_INTO_SPRINGDALE_2020'
   rec['phase1CensusPlaceZIPPrecision']='NO_VERIFIED_2020_ZCTA_PLACE_OVERLAP;_HISTORICAL_RESEARCH_ONLY' if is_place else 'NO_INDEPENDENT_PLACE_IDENTITY_APPROVED'
   rec['publicationStatus']='DRAFT_NOINDEX'
   updates[family]+=1
   return True
  if family=='state-city-index':
   for city,items in doc['cities'].items():
    for rec in items:modified_here=visit(rec) or modified_here
  elif family=='search-initial':
   for rec in doc['areas']:modified_here=visit(rec) or modified_here
  else:
   for zip,items in doc['zipCandidates'].items():
    for rec in items:modified_here=visit(rec) or modified_here
  if modified_here:
   file.write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
   modified.add(str(file.relative_to(ROOT)))
assert seen['state-city-index']==set(wanted)
assert seen['search-initial']==set(wanted)
assert seen['zip-candidate-index']==set(wanted)
summary={'candidate_places_propagated':len(wanted),'independent_2025_census_places':len(verified),'identity_holds':len(wanted)-len(verified), 'search_rows_updated':dict(updates), 'no_original_index_entries_deleted':True, 'publication_remains_noindex':True, 'source_files_modified':sorted(modified)}
(REP/'FIN_567_CENSUS_PLACE_SEARCH_INDEX_QA.json').write_text(json.dumps(summary,indent=2)+'\n')
(REP/'FIN_567_INDEX_TOUCHED_SOURCE_FILES.txt').write_text('\n'.join(sorted(modified))+'\n')
print(json.dumps({k:v for k,v in summary.items() if k!='source_files_modified'},indent=2))
