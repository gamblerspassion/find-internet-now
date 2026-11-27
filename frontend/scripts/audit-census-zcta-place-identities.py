#!/usr/bin/env python3
"""Crosscheck historic FIN named-area drafts against the official 2020 Census ZCTA↔PLACE relationships.

This is a classification/identity *audit*, not a polygon or authoritative neighborhood identification.
Census PLACE entries are incorporated places or CDPs, and must not be mislabeled as city neighborhoods.
"""
from collections import defaultdict, Counter
from pathlib import Path
import csv, json, re, unicodedata
ROOT=Path(__file__).resolve().parents[1]
QA=ROOT/'release-evidence/named-area-national'
DATA=ROOT/'public/data/named-local-areas/by-city'
CENSUS=ROOT/'research_inputs/city-first-v1/tab20_zcta520_place20_natl.txt'

def key(s):
 s=unicodedata.normalize('NFKD',s or '').encode('ascii','ignore').decode().casefold()
 s=re.sub(r'[^a-z0-9]+',' ',s).strip()
 return re.sub(r'\s+',' ',s)
def norm_place(s):
 # The NAMELSAD suffix describes geographic PLACE type, not part of the name.
 s=re.sub(r' (city|town|village|borough|cdp|municipality|township|charter township|unified government|zona urbana|comunidad|balance|urban county)$','',s or '',flags=re.I)
 return key(s)

def main():
 by_zip=defaultdict(list); census_zips=set(); place_names=defaultdict(set); relationships=0
 with CENSUS.open(encoding='utf-8-sig',newline='') as f:
  for row in csv.DictReader(f,delimiter='|'):
   z=row['GEOID_ZCTA5_20']; p=row['GEOID_PLACE_20']; name=row['NAMELSAD_PLACE_20']
   if z and len(z)==5:census_zips.add(z)
   if not (z and p and name):continue
   relationships+=1
   overlap=int(row['AREALAND_PART'] or 0)
   if overlap<10000:continue  # Ignore sliver <1 hectare for labeling confidence.
   city_name=norm_place(name)
   x={'placeId':p,'censusName':name,'overlapAreaSqM':overlap,
     'placeLandAreaSqM':int(row['AREALAND_PLACE_20'] or 0),
     'zipLandAreaSqM':int(row['AREALAND_ZCTA5_20'] or 0)}
   by_zip[z].append(x)
   place_names[city_name].add(p)
 rows=[];stats=Counter();statuses={}
 p=QA/'NAMED_LOCAL_AREA_SOURCE_MATCHED_DRAFTS.csv'
 for candidate in csv.DictReader(p.open()):
  zips=candidate['associated_zips'].split('|'); nm=key(candidate['name']); matches=[]
  for z in zips:
   for c in by_zip.get(z,[]):
    if norm_place(c['censusName'])==nm:
     matches.append({'zip':z,**c})
  places=sorted({x['placeId'] for x in matches})
  status='MATCHED_CENSUS_PLACE_SEPARATE_IDENTITY_REVIEW' if places else 'NO_SAME_NAME_CENSUS_PLACE_ON_ASSOCIATED_ZIPS'
  statuses[candidate['url']]={'status':status,'matches':matches}
  rows.append({'url':candidate['url'],'name':candidate['name'],'parent_city':candidate['parent_city_url'],
    'associated_zips':candidate['associated_zips'],'status':status,
    'census_place_geoids':'|'.join(places),'census_place_names':'|'.join(sorted({x['censusName'] for x in matches})),
    'matching_zips':'|'.join(sorted({x['zip'] for x in matches})),
    'source':'2020 Census ZCTA to PLACE relationship file',
    'action':'CLASSIFY_AS_POTENTIAL_SEPARATE_PLACE_NOT_NEIGHBORHOOD' if places else 'REQUIRE_AUTHENTIC_NEIGHBORHOOD_IDENTITY'})
  stats[status]+=1
 out=QA/'NAMED_AREA_CENSUS_PLACE_IDENTITY_REVIEW.csv'
 with out.open('w',encoding='utf8',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
 files=0
 for data_file in DATA.glob('*/*.json'):
  j=json.loads(data_file.read_text())
  for packet in j['areas'].values():
   found=statuses[packet['url']]
   packet['censusPlaceIdentityStatus']=found['status']
   packet['census2020PlaceMatches']=found['matches'][:8]
   if found['matches']:packet['reviewRequired'].append('CENSUS_2020_PLACE_IDENTITY_AND_PARENT_CHECK')
  data_file.write_text(json.dumps(j,ensure_ascii=False,separators=(',',':'))+'\n')
  files+=1
 report={'source_name':CENSUS.name,'source_date':'2020 Census ZCTA to PLACE relationship',
   'relationship_rows_with_both':relationships,'distinct_zctas':len(census_zips),
   'draft_rows_checked':len(rows),'matched_census_2020_place_name_with_associated_zip':stats['MATCHED_CENSUS_PLACE_SEPARATE_IDENTITY_REVIEW'],
   'without_same_name_census_place_relationship':stats['NO_SAME_NAME_CENSUS_PLACE_ON_ASSOCIATED_ZIPS'],
   'enriched_city_source_files':files,
   'limitation':'This is 2020 Census place identity & ZCTA land overlap, NOT neighborhood boundaries or proof of commercial eligibility. Place matches are classified for separate-city/CDP review, not automatically turned into neighborhood SEO pages. 2025 boundary vintage remains to reconcile.'}
 (QA/'CENSUS_PLACE_IDENTITY_AUDIT.json').write_text(json.dumps(report,indent=2)+'\n')
 print(json.dumps(report,indent=2))
if __name__=='__main__':main()
