#!/usr/bin/env python3
"""Retrieve full-resolution official geographies and Harvard CDND official neighborhood polygons.
Network-required optional Phase 1 source-acquisition stage. The dry-run outputs an exact manifest.
Run: python scripts/phase1/fetch_official_boundary_sources.py --output research_inputs/phase1/official --download
Census and Dataverse source licenses/provenance must be kept with every downstream page.
"""
import argparse,hashlib,json,pathlib,sys,time
from urllib.parse import quote
import requests
CENSUS_ZCTA_2020='https://www2.census.gov/geo/tiger/TIGER2020/ZCTA5/tl_2020_us_zcta520.zip'
CENSUS_2025_PLACE_GENERALIZED='https://www2.census.gov/geo/tiger/GENZ2025/shp/cb_2025_us_place_500k.zip'
DATAVERSE='https://dataverse.harvard.edu'
DATASET='doi:10.7910/DVN/02NP1O'

def get_stream(url,target,timeout=120):
 target.parent.mkdir(parents=True,exist_ok=True)
 tmp=target.with_suffix(target.suffix+'.partial')
 h=hashlib.sha256();size=0
 with requests.get(url,timeout=timeout,stream=True) as r:
  r.raise_for_status()
  if not ('zip' in r.headers.get('content-type','').lower() or url.lower().endswith('.zip')):raise RuntimeError('unexpected content type '+url)
  with tmp.open('wb') as f:
   for block in r.iter_content(1024*1024):
    if not block:continue
    h.update(block);f.write(block);size+=len(block)
 if size<100:raise RuntimeError('Downloaded suspiciously small source: '+url)
 tmp.rename(target)
 return {'source_url':url,'path':str(target),'bytes':size,'sha256':h.hexdigest()}

def run():
 ap=argparse.ArgumentParser();ap.add_argument('--output',default='research_inputs/phase1/official');ap.add_argument('--download',action='store_true');ap.add_argument('--cdnd',action='store_true',help='also import city-defined official-neighborhood shapefiles');ap.add_argument('--all-2025-places',action='store_true',help='full TIGER2025 PLACE shapefiles for 50 states and territories');ap.add_argument('--max-cdnd-files',type=int,default=0,help='0 means no limit');a=ap.parse_args()
 root=pathlib.Path(a.output);root.mkdir(parents=True,exist_ok=True)
 req=[('census_2020_full_zcta',CENSUS_ZCTA_2020),('census_2025_places_overview',CENSUS_2025_PLACE_GENERALIZED)]
 if a.all_2025_places:
  # state FIPS list incl territories maintained in the canonical identity audit module
  from build_verified_place_identity import FIPS
  req +=[(f'census_2025_places_state_{state}',f'https://www2.census.gov/geo/tiger/TIGER2025/PLACE/tl_2025_{fips}_place.zip') for state,fips in sorted(FIPS.items())]
 if a.cdnd:
  url=DATAVERSE+'/api/datasets/:persistentId/'
  try:
   r=requests.get(url,params={'persistentId':DATASET},timeout=60);r.raise_for_status()
   files=r.json()['data']['latestVersion']['files']
  except Exception as e:
   print('Unable to read Dataverse metadata; official-neighborhood dataset not acquired:',str(e),file=sys.stderr)
   if a.download:raise
   files=[]
  # ONLY municipal official neighborhood maps; do not mix homeowners association or unstructured RDS sources.
  cdnd=[]
  for f in files:
   d=f.get('dataFile') or {};name=d.get('filename','')
   if not name.lower().endswith('_onm_cleaned.zip'):continue
   ident=d.get('id')
   if not isinstance(ident,int):continue
   cdnd.append((f'cdnd_city_defined_{name}',DATAVERSE+'/api/access/datafile/'+str(ident)))
  cdnd.sort()
  if a.max_cdnd_files>0:cdnd=cdnd[:a.max_cdnd_files]
  req+=cdnd
 manifest={'purpose':'FIN phase1 exact public neighborhood and place source ingestion','mode':'download' if a.download else 'dry_run','census_data':'official US Census; exact street address availability is NOT established','cdnd_doi':DATASET,'neighborhood_file_type':'ONM city-defined only, not homeowners associations','requested_sources':len(req),'items':[]}
 for label,url in req:
  target=root/('cdnd' if label.startswith('cdnd') else 'census')/url.rsplit('/',1)[-1]
  entry={'source_label':label,'url':url,'local_file':str(target),'acquired':False}
  if a.download:
   if target.exists() and target.stat().st_size>100:entry.update({'acquired':True,'bytes':target.stat().st_size,'existing':True,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()})
   else:
    receipt=get_stream(url,target);entry.update({'acquired':True,'bytes':receipt['bytes'],'sha256':receipt['sha256']})
  manifest['items'].append(entry)
 (root/'PHASE1_OFFICIAL_SOURCE_INGEST_MANIFEST.json').write_text(json.dumps(manifest,indent=2))
 print(json.dumps({'requested':len(req),'acquired':sum(x['acquired'] for x in manifest['items']),'manifest':str(root/'PHASE1_OFFICIAL_SOURCE_INGEST_MANIFEST.json')},indent=2))
if __name__=='__main__':run()
