#!/usr/bin/env python3
"""Restore omitted locality point context from retained authoritative evidence.
No new area, ZIP association, offer, publication approval or map boundary."""
import json,math,hashlib,pathlib,collections
from functools import lru_cache
from shapely.geometry import Point,shape
R=pathlib.Path(__file__).resolve().parents[1];D=R/'public/data'; E=R/'release-evidence/reconstruction-2026-11-25'
if (E/'CURRENT_LOCALITY_CONTEXT_RECOVERY_QA.json').exists():
 raise SystemExit('Recovery already recorded; do not overwrite verification evidence.')
@lru_cache(maxsize=32)
def read(p):return json.loads(p.read_text())
plan=set(read(D/'seo/locked-city-first-manifest.json')['familyPaths']['neighborhood']);changed={};restored=[];held=[]
for p in sorted((D/'phase3-neighborhoods/by-city').glob('*/*.json')):
 old=D/'named-local-areas/by-city'/p.parent.name/p.name
 if not old.exists():continue
 d=read(p);orig=read(old)['areas'];dirty=False
 for slug,e in d['areas'].items():
  r=e['research'];a=orig.get(slug)
  if not a or a['url'] not in plan or r.get('localPointContext') or r.get('geographicContext'):continue
  i=a.get('phase1Identity',{});par=i.get('parentMunicipalGeography',{});cls=par.get('classification');z=i.get('originalPointContainedZctas',[]);pt=a.get('legacyGeoNamePoint') or {}
  if cls=='NAMED_AREA_SOURCE_POINT_INSIDE_PARENT_CITY':valid=par.get('sourcePointInsideOriginalParentCensusPlace') is True and par.get('originalParentCityUrl')==a['parentCityUrl']
  elif cls=='NAMED_AREA_POINT_IN_VERIFIED_PARENT_CENSUS_CITY':valid=par.get('sourcePointInsideCurrentParentCensusPlace') is True and par.get('currentParentCityUrl')==a['parentCityUrl'] and i.get('confirmedLocationCityUrl')==a['parentCityUrl'] and set(z)<=set(i.get('verifiedSourcePointZctas',[]))
  else:continue
  if not valid or not i.get('safeOriginalPointCamera') or i.get('originalPointZctaStatus')!='POINT_IN_ASSOCIATED_ZCTA' or len(z)!=1:continue
  zip=z[0];xy=[pt.get('lon'),pt.get('lat')];profiles={x['zip'] for x in r.get('profiles',[])}
  if zip not in a['associatedZips'] or zip not in r['researchZips'] or zip not in profiles or not all(isinstance(n,(float,int)) and math.isfinite(n) for n in xy):continue
  geom=read(R/f'public/signal/assets/boundaries/by-prefix/{zip[:3]}.json')['geometries'].get(zip)
  if not geom or not shape(geom).covers(Point(*xy)):
   held.append({'route':a['url'],'zip':zip,'reason':'POINT_NOT_INSIDE_RETAINED_ZCTA_POLYGON'});continue
  r['localPointContext']={'zip':zip,'containingZips':z,'center':xy,'basis':'CORROBORATED_LOCALITY_POINT_INSIDE_2020_CENSUS_ZCTA','researchProfileAvailable':True};dirty=True
  # Preserve original research scope, publication and commercial decisions; this is a focus hint only.
  restored.append({'route':a['url'],'zip':zip,'center':xy,'parentEvidence':cls})
 if dirty:
  changed[str(p.relative_to(R.parent))]=hashlib.sha256(p.read_bytes()).hexdigest();p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n')
qa={'schema':'fin.recovered-locality-point-context.v1','restored':restored,'held':held,'modifiedFiles':len(changed),'originalAreaAndMarketRecordsChanged':False,'newZipAssociations':0,'publicationApprovalChanged':False,'commercialChanged':False};q=E/'CURRENT_LOCALITY_CONTEXT_RECOVERY_QA.json';changed[str(q.relative_to(R.parent))]=hashlib.sha256(q.read_bytes()).hexdigest() if q.exists() else None;q.write_text(json.dumps(qa,indent=2)+'\n');print(json.dumps({'restored':len(restored),'held':held,'before_sha256':changed},indent=2))
